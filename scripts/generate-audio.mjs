#!/usr/bin/env node
/**
 * Gerador incremental de áudios pré-gerados ($0) para o SpeakQuest.
 *
 * Pipeline:
 *  - Lê src/data/units/u1.ts .. u12.ts (180 prompts + 84 sugestões de Roleplay = 264 clipes);
 *  - Calcula hash determinístico: sha256(voiceId + '|' + normalizedText).slice(0, 10);
 *  - Pula arquivos já existentes em public/audio/<unit>/<hash>.{opus,mp3} (incremental);
 *  - Sintetiza localmente via `edge-tts` ($0) + transcodifica via `ffmpeg`:
 *      * .opus (24 kbps mono VBR voip, loudnorm -16 LUFS)
 *      * .mp3  (48 kbps mono, loudnorm -16 LUFS)
 *  - Mede durationMs real via `ffprobe` e atualiza src/data/audioManifest.ts.
 *
 * Uso:
 *   npm run audio:generate                  # gera todas as 12 unidades (incremental)
 *   node scripts/generate-audio.mjs --dry-run
 *   node scripts/generate-audio.mjs --unit=u1
 *   node scripts/generate-audio.mjs --core-only   # apenas os 180 prompts (sem sugestões)
 *   node scripts/generate-audio.mjs --prune       # remove órfãos não referenciados
 */

import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const ROOT = process.cwd()
const UNITS_DIR = join(ROOT, 'src', 'data', 'units')
const AUDIO_OUT_DIR = join(ROOT, 'public', 'audio')
const MANIFEST_PATH = join(ROOT, 'src', 'data', 'audioManifest.ts')

const DEFAULT_VOICE = 'en-US-AriaNeural'
const FEMALE_VOICES = ['en-US-JennyNeural', 'en-US-AriaNeural', 'en-US-MichelleNeural', 'en-US-AnaNeural']
const MALE_VOICES = ['en-US-GuyNeural', 'en-US-AndrewNeural', 'en-US-ChristopherNeural', 'en-US-EricNeural']

const MALE_EMOJI_RE = /👨|🧔|👮|🧑🏻‍💼|🧑🏽|🧑🏾|🧑🏻‍🍳/

function normalizeText(text) {
  return text.trim().replace(/\s+/g, ' ')
}

function hashPhrase(voice, normalizedText) {
  return createHash('sha256').update(`${voice}|${normalizedText}`).digest('hex').slice(0, 10)
}

function pickCharacterVoice(character) {
  const seed = `${character?.name ?? ''}:${character?.emoji ?? ''}`
  const sum = [...seed].reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  const isMale = MALE_EMOJI_RE.test(character?.emoji ?? '') || /\b(Mike|Lucas|Jake|Officer|Tom|Ray|Leo|Raj|David|Carlos|Mark|Ben|Sam|Alex)\b/i.test(character?.name ?? '')
  const pool = isMale ? MALE_VOICES : FEMALE_VOICES
  return pool[sum % pool.length]
}

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    coreOnly: false,
    prune: false,
    unitFilter: null,
    concurrency: 3,
  }
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true
    else if (arg === '--core-only') opts.coreOnly = true
    else if (arg === '--prune') opts.prune = true
    else if (arg.startsWith('--unit=')) opts.unitFilter = arg.slice('--unit='.length).trim()
    else if (arg.startsWith('--concurrency=')) {
      const n = Number(arg.slice('--concurrency='.length))
      if (Number.isInteger(n) && n >= 1 && n <= 8) opts.concurrency = n
    }
  }
  return opts
}

function loadUnitObjects() {
  const units = []
  for (let u = 1; u <= 12; u++) {
    const file = join(UNITS_DIR, `u${u}.ts`)
    if (!existsSync(file)) continue
    const src = readFileSync(file, 'utf8')
    const jsExpr = src
      .replace(/^import .*$/gm, '')
      .replace(/const unit\d+:\s*Unit\s*=\s*/, '')
      .replace(/export default unit\d+\s*$/, '')
      .trim()
    const unit = new Function(`return (${jsExpr})`)()
    units.push(unit)
  }
  return units
}

function collectUtterances(units, { coreOnly, unitFilter }) {
  /** @type {Map<string, { text: string, unitId: string, voice: string, hash: string, relPath: string }>} */
  const items = new Map()

  const add = (rawText, unitId, voice) => {
    const text = normalizeText(rawText)
    if (!text || items.has(text)) return
    const hash = hashPhrase(voice, text)
    items.set(text, { text, unitId, voice, hash, relPath: `${unitId}/${hash}` })
  }

  for (const unit of units) {
    if (unitFilter && unit.id !== unitFilter) continue
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) {
        if (ex.type === 'listening') {
          add(ex.audio, unit.id, DEFAULT_VOICE)
        } else if (ex.type === 'speaking') {
          add(ex.text, unit.id, DEFAULT_VOICE)
        } else if (ex.type === 'roleplay') {
          add(ex.question, unit.id, pickCharacterVoice(ex.character))
          if (!coreOnly) {
            for (const s of ex.suggestedResponses) {
              add(s.text, unit.id, DEFAULT_VOICE)
            }
          }
        }
      }
    }
  }

  return Array.from(items.values())
}

async function detectEdgeTtsRunner() {
  const candidates = [
    { cmd: 'edge-tts', prefixArgs: [] },
    { cmd: 'python', prefixArgs: ['-m', 'edge_tts'] },
    { cmd: 'py', prefixArgs: ['-m', 'edge_tts'] },
  ]
  for (const c of candidates) {
    try {
      await execFileAsync(c.cmd, [...c.prefixArgs, '--version'])
      return c
    } catch {
      /* tenta o próximo */
    }
  }
  return null
}

async function verifyFfmpeg() {
  try {
    await execFileAsync('ffmpeg', ['-version'])
    await execFileAsync('ffprobe', ['-version'])
    return true
  } catch {
    return false
  }
}

async function probeDurationMs(filePath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath,
  ])
  const sec = Number.parseFloat(stdout.trim())
  return Number.isFinite(sec) && sec > 0 ? Math.round(sec * 1000) : 3000
}

async function generateOne(item, runner) {
  const unitDir = join(AUDIO_OUT_DIR, item.unitId)
  mkdirSync(unitDir, { recursive: true })

  const opusPath = join(unitDir, `${item.hash}.opus`)
  const mp3Path = join(unitDir, `${item.hash}.mp3`)

  const hasOpus = existsSync(opusPath) && statSync(opusPath).size > 0
  const hasMp3 = existsSync(mp3Path) && statSync(mp3Path).size > 0

  if (hasOpus && hasMp3) {
    const durationMs = await probeDurationMs(opusPath)
    return { status: 'cached', durationMs, codecs: ['opus', 'mp3'] }
  }

  const tempRaw = join(tmpdir(), `speakquest-${item.hash}-${Date.now()}.mp3`)
  try {
    await execFileAsync(runner.cmd, [
      ...runner.prefixArgs,
      '--voice',
      item.voice,
      '--text',
      item.text,
      '--write-media',
      tempRaw,
    ])

    // .opus (24 kbps mono VBR voip, loudnorm -16 LUFS)
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      tempRaw,
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-ac',
      '1',
      '-c:a',
      'libopus',
      '-b:a',
      '24k',
      '-vbr',
      'on',
      '-application',
      'voip',
      '-f',
      'ogg',
      opusPath,
    ])

    // .mp3 (48 kbps mono, fallback universal Safari/WebViews)
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      tempRaw,
      '-af',
      'loudnorm=I=-16:TP=-1.5:LRA=11',
      '-ac',
      '1',
      '-ar',
      '24000',
      '-c:a',
      'libmp3lame',
      '-b:a',
      '48k',
      mp3Path,
    ])

    const durationMs = await probeDurationMs(opusPath)
    return { status: 'generated', durationMs, codecs: ['opus', 'mp3'] }
  } finally {
    if (existsSync(tempRaw)) {
      try {
        unlinkSync(tempRaw)
      } catch {
        /* ignore */
      }
    }
  }
}

function readExistingManifest() {
  if (!existsSync(MANIFEST_PATH)) return {}
  const src = readFileSync(MANIFEST_PATH, 'utf8')
  const match = src.match(/export const AUDIO_MANIFEST:\s*Record<string,\s*AudioManifestEntry>\s*=\s*(\{[\s\S]*\})/)
  if (!match) return {}
  try {
    return JSON.parse(match[1])
  } catch {
    return {}
  }
}

function writeManifestFile(manifestMap) {
  const sortedEntries = Object.entries(manifestMap).sort(([a], [b]) => a.localeCompare(b))
  const ordered = Object.fromEntries(sortedEntries)
  const content = `// =====================================================================
// Manifesto de áudios pré-gerados (public/audio/<unit>/<hash>.{opus,mp3})
// Gerado de forma incremental por \`npm run audio:generate\` ($0, sem chaves
// no cliente). Frases ausentes do mapa caem automaticamente no nativeTTS.
// =====================================================================

export type AudioCodec = 'opus' | 'mp3'

export interface AudioManifestEntry {
  /** Caminho relativo a \`./audio/\`, sem extensão (ex.: "u1/a8f3c19b2e"). */
  path: string
  /** Identificador da voz usada na geração (ex.: "en-US-AriaNeural"). */
  voice: string
  /** Duração real do áudio em ms (usada pelo watchdog sem heurística). */
  durationMs: number
  /** Codecs disponíveis em public/audio/. */
  codecs: AudioCodec[]
}

/** Normaliza texto para lookup determinístico no manifesto. */
export function normalizeAudioText(text: string): string {
  return text.trim().replace(/\\s+/g, ' ')
}

/** Busca uma entrada no manifesto pelo texto normalizado. */
export function lookupAudioManifest(
  text: string,
  manifest: Record<string, AudioManifestEntry> = AUDIO_MANIFEST,
): AudioManifestEntry | undefined {
  return manifest[normalizeAudioText(text)]
}

/**
 * Mapa preenchido automaticamente por \`scripts/generate-audio.mjs\`.
 * Enquanto vazio ou parcial, \`createStaticAudioTTS\` faz fallback silencioso
 * para \`SpeechSynthesis\` (nativeTTS).
 */
export const AUDIO_MANIFEST: Record<string, AudioManifestEntry> = ${JSON.stringify(ordered, null, 2)}
`
  writeFileSync(MANIFEST_PATH, content, 'utf8')
}

function pruneOrphanFiles(validRelPaths) {
  if (!existsSync(AUDIO_OUT_DIR)) return 0
  let removed = 0
  for (const unitEntry of readdirSync(AUDIO_OUT_DIR, { withFileTypes: true })) {
    if (!unitEntry.isDirectory()) continue
    const unitDir = join(AUDIO_OUT_DIR, unitEntry.name)
    for (const file of readdirSync(unitDir)) {
      const base = file.replace(/\.(opus|mp3)$/, '')
      const rel = `${unitEntry.name}/${base}`
      if (!validRelPaths.has(rel)) {
        unlinkSync(join(unitDir, file))
        removed++
      }
    }
  }
  return removed
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const units = loadUnitObjects()
  const items = collectUtterances(units, opts)

  console.log(`SpeakQuest Audio Generator ($0) — ${items.length} frases únicas${opts.unitFilter ? ` (${opts.unitFilter})` : ''}`)

  if (opts.dryRun) {
    for (const item of items.slice(0, 10)) {
      console.log(`  [dry-run] ${item.relPath}.{opus,mp3} (${item.voice}) <- "${item.text}"`)
    }
    if (items.length > 10) console.log(`  ... e mais ${items.length - 10} frases.`)
    return
  }

  const [runner, hasFfmpeg] = await Promise.all([detectEdgeTtsRunner(), verifyFfmpeg()])
  if (!runner) {
    console.error('ERRO: `edge-tts` não encontrado. Instale gratuitamente com: pip install edge-tts')
    process.exit(1)
  }
  if (!hasFfmpeg) {
    console.error('ERRO: `ffmpeg` e `ffprobe` são obrigatórios no PATH para gerar .opus (24k) + .mp3 (48k).')
    process.exit(1)
  }

  // Preserva entradas de outras unidades ao rodar com --unit=uX
  const manifest = opts.unitFilter ? readExistingManifest() : {}
  let generated = 0
  let cached = 0
  let failed = 0

  const queue = [...items]
  const workers = Array.from({ length: opts.concurrency }, async () => {
    while (queue.length > 0) {
      const item = queue.shift()
      if (!item) break
      try {
        const res = await generateOne(item, runner)
        manifest[item.text] = {
          path: item.relPath,
          voice: item.voice,
          durationMs: res.durationMs,
          codecs: res.codecs,
        }
        if (res.status === 'generated') {
          generated++
          console.log(`  [+] ${item.relPath} (${res.durationMs}ms · ${item.voice})`)
        } else {
          cached++
        }
      } catch (err) {
        failed++
        console.error(`  [!] Falha em ${item.relPath} ("${item.text}"):`, err instanceof Error ? err.message : err)
      }
    }
  })

  await Promise.all(workers)
  writeManifestFile(manifest)

  if (opts.prune && !opts.unitFilter) {
    const validRelPaths = new Set(Object.values(manifest).map((m) => m.path))
    const removed = pruneOrphanFiles(validRelPaths)
    if (removed > 0) console.log(`Prune: ${removed} arquivo(s) órfão(s) removido(s).`)
  }

  console.log(`\nConcluído: ${generated} gerados, ${cached} em cache, ${failed} falhas.`)
  console.log(`Manifesto atualizado em: ${resolve(MANIFEST_PATH)}`)
  if (failed > 0) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
