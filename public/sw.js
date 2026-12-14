// Keeps a copy of the pages on the device, so a screen that restarts while the server or the Wi-Fi is off
// still opens and carries on trying. The newest version is always used when the server can be reached.
const STORE = 'overhead'
const FILES = ['/', '/radar', '/style.css', '/map.json', '/manifest.json', '/icon.png', ...['wall', 'radar', 'live', 'layout', 'panel', 'preview', 'shared', 'units', 'position', 'marks', 'art', 'art-military', 'fonts'].map(n => `/${n}.js`)]
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(STORE).then(c => c.addAll(FILES))) })
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  const key = url.origin + url.pathname
  e.respondWith(fetch(e.request, { signal: AbortSignal.timeout?.(8000) }).then(r => {
    if (!r.ok) throw Error(r.status)
    const copy = r.clone(); e.waitUntil(caches.open(STORE).then(c => c.put(key, copy)))
    return r
  }).catch(() => caches.match(key).then(r => r || Response.error())))
})
