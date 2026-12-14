/* Service worker Asy-Syaikhoni.
 *
 * - Navigasi HTML: network-first, cache halaman yang pernah dibuka, fallback
 *   /offline.html.
 * - Asset Vite ber-hash: cache-first.
 * - /admin, /login, /api, /uploads: tidak pernah disentuh. Halaman admin dan
 *   respons auth berisi data pribadi dan tidak boleh tersimpan di cache.
 */
const VERSION = 'asyaikhoni-2'
const PAGES = `${VERSION}-pages`
const ASSETS = `${VERSION}-assets`
const OFFLINE_URL = '/offline.html'

const PRECACHE = [
  OFFLINE_URL,
  '/manifest.webmanifest',
  '/logo-mark.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => undefined)
      .then(() => {
        if (!self.registration.active) return self.skipWaiting()
        return undefined
      }),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !key.startsWith(VERSION))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING' || event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

function isPrivate(url) {
  return (
    url.pathname.startsWith('/admin') ||
    url.pathname.startsWith('/login') ||
    url.pathname.startsWith('/kiosk') ||
    url.pathname.startsWith('/daftar') ||
    url.pathname.startsWith('/santri') ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/uploads/')
  )
}

async function networkFirst(request) {
  const cache = await caches.open(PAGES)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const cached = await cache.match(request)
    if (cached) return cached
    return caches.match(OFFLINE_URL)
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin || isPrivate(url)) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request))
    return
  }

  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/') ||
    /\.(?:css|js|woff2?|png|jpg|jpeg|webp|avif|svg)$/.test(url.pathname)
  ) {
    event.respondWith(cacheFirst(request))
  }
})