// Keeps one live connection to the server while the screen is showing, and remembers the units choice.
// Written for a spare screen with nobody to press refresh: it keeps the screen awake, reconnects by itself
// and loads a new version when there is one.
export const units = { get: () => localStorage.units || 'aviation', flip() { localStorage.units = units.get() === 'metric' ? 'aviation' : 'metric' } }

let lock = null
async function stayAwake() { // the browser drops this whenever it likes, so ask again
  if (document.hidden || lock || !navigator.wakeLock) return
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null }) } catch { lock = null }
}

export function connect(onData) {
  let es, build, snap = null, got = 0, tried = 0, loading = false
  const open = () => {
    es?.close(); tried = Date.now()
    es = new EventSource('/api/live')
    es.onmessage = e => {
      snap = JSON.parse(e.data); got = Date.now()
      if (build && build !== snap.build) return renew()
      build = snap.build; onData(snap)
    }
    stayAwake()
  }
  // a newer version is ready: make sure the page can really be fetched before letting go of this one
  const renew = async () => {
    if (loading) return
    loading = true
    try { const r = await fetch(location.pathname, { cache: 'no-store' }); if (r.ok) return location.reload() } catch {}
    loading = false
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) es.close(); else open() })
  for (const e of ['pointerdown', 'fullscreenchange']) document.addEventListener(e, stayAwake)
  addEventListener('online', open)
  setInterval(() => { if (document.hidden) return; stayAwake(); if (Date.now() - Math.max(got, tried) > 25e3) open() }, 5e3)
  if (isSecureContext) navigator.serviceWorker?.register('/sw.js').catch(() => {})
  open()
  return { snap: () => snap, since: () => Date.now() - got, age: () => snap?.age == null ? null : snap.age + Date.now() - got }
}
