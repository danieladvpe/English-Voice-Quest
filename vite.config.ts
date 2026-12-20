import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { buildServiceWorkerSource } from './src/swTemplate.ts'

/** Hash FNV-1a curto (8 hex chars) sem dependência de módulos Node no tsconfig. */
function shortHash(input: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

/**
 * Emite `dist/sw.js` em tempo de build com precache determinístico
 * dos assets iniciais (entry JS/CSS) e cache versionado por hash.
 */
function swPrecachePlugin(): Plugin {
  return {
    name: 'speakquest-sw-precache',
    apply: 'build',
    generateBundle(_, bundle) {
      const precacheAssets: string[] = []
      const allAssetNames: string[] = []

      for (const item of Object.values(bundle)) {
        if (!item.fileName.startsWith('assets/')) continue
        allAssetNames.push(item.fileName)
        // Precacheia o bundle principal de entrada + CSS (chunks dinâmicos de unidades entram sob demanda)
        const isEntryChunk = item.type === 'chunk' && item.isEntry
        const isCssAsset = item.type === 'asset' && item.fileName.endsWith('.css')
        if (isEntryChunk || isCssAsset) {
          precacheAssets.push(`./${item.fileName}`)
        }
      }

      precacheAssets.sort()
      allAssetNames.sort()
      const cacheName = `speakquest-${shortHash(allAssetNames.join('|'))}`
      const source = buildServiceWorkerSource(cacheName, precacheAssets)

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source,
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), swPrecachePlugin()],
  server: {
    host: true,
    port: 5173,
  },
})
