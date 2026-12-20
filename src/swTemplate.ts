/**
 * Gera o Service Worker (`dist/sw.js`) em tempo de build com:
 *  - Cache versionado por hash determinístico dos chunks (`speakquest-<hash>`);
 *  - Cache dedicado e persistente de áudios pré-gerados (`speakquest-audio-v1`),
 *    preservado entre deploys de código JS/CSS;
 *  - Validação estrita `res.ok && (basic | default)` (nunca cacheia 404/500).
 */
export const AUDIO_CACHE_NAME = 'speakquest-audio-v1'

export function buildServiceWorkerSource(cacheName: string, precacheAssets: string[]): string {
  const precacheList = [
    './',
    './index.html',
    './manifest.webmanifest',
    './icon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png',
    ...precacheAssets,
  ]

  return `// SpeakQuest Service Worker — gerado automaticamente em build com precache determinístico.
const CACHE = ${JSON.stringify(cacheName)}
const AUDIO_CACHE = ${JSON.stringify(AUDIO_CACHE_NAME)}
const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            const res = await fetch(new Request(url, { cache: 'reload' }))
            if (res.ok) await cache.put(url, res)
          } catch {
            /* recurso indisponível durante install; será cacheado sob demanda */
          }
        }),
      )
    }),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE && k !== AUDIO_CACHE).map((k) => caches.delete(k))),
    ),
  )
  self.clients.claim()
})

function isCacheableResponse(res) {
  return !!res && res.ok && (res.type === 'basic' || res.type === 'default')
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return

  const url = new URL(request.url)

  // Áudios pré-gerados (/audio/<unit>/<hash>.{opus,mp3}): cache dedicado e imutável (preservado entre deploys)
  if (url.pathname.includes('/audio/')) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then((audioCache) =>
        audioCache.match(request).then((cached) => {
          if (cached) return cached
          return fetch(request).then((res) => {
            if (isCacheableResponse(res)) {
              audioCache.put(request, res.clone())
            }
            return res
          })
        }),
      ),
    )
    return
  }

  // Assets hasheados e ícones: cache-first com validação res.ok
  if (url.pathname.includes('/assets/') || url.pathname.includes('/icons/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then((res) => {
          if (isCacheableResponse(res)) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(request, copy))
          }
          return res
        })
      }),
    )
    return
  }

  // Navegações / app shell: network-first com fallback offline seguro (nunca cacheia 404/500)
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (isCacheableResponse(res)) {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(request, copy))
        }
        return res
      })
      .catch(() => caches.match(request).then((r) => r || caches.match('./index.html'))),
  )
})
`
}
