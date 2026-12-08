// Funciona sin conexión: muestra lo guardado al instante y lo actualiza en segundo plano.
const CACHE = 'curso-piloto-v1'
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('curso-piloto-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)
  if (url.origin !== self.location.origin && !fonts) return
  // La página: primero la red (para tener siempre la última versión), y si no hay conexión, la copia guardada.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((r) => { const c = r.clone(); caches.open(CACHE).then((k) => k.put('./index.html', c)); return r })
        .catch(() => caches.match('./index.html')),
    )
    return
  }
  // Iconos y fuentes: la copia guardada, actualizándola en segundo plano.
  event.respondWith(
    caches.match(request).then((hit) => {
      const net = fetch(request).then((r) => { if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(CACHE).then((k) => k.put(request, c)) } return r }).catch(() => hit)
      return hit || net
    }),
  )
})
