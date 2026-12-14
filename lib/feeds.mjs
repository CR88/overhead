// Where the planes come from. Only a rounded area is ever sent, never the house.
const UA = { 'User-Agent': 'personal-plane-display/0.1' }
const NM = 60

export const roundedArea = home => ({ lat: +home.lat.toFixed(1), lon: +home.lon.toFixed(1) })

function readsb(d, now) {
  if (!Array.isArray(d.ac)) throw Error('no plane list')
  if (d.now && Math.abs(now - d.now) > 60e3) throw Error('feed is frozen')
  return d.ac.filter(a => a.lat != null && a.lon != null).map(a => ({
    hex: a.hex, cs: (a.flight || '').trim(), reg: a.r || '', code: a.t || '', desc: a.desc || '',
    mil: !!(a.dbFlags & 1), cat: a.category || '', ground: a.alt_baro === 'ground',
    alt: typeof a.alt_baro === 'number' ? a.alt_baro : a.alt_geom ?? null,
    gs: a.gs ?? null, trk: a.track ?? null, vr: a.baro_rate ?? a.geom_rate ?? 0,
    lat: a.lat, lon: a.lon, at: now - (a.seen_pos ?? 0) * 1000,
  }))
}

function opensky(d, now) {
  if (d.time && Math.abs(now / 1000 - d.time) > 60) throw Error('feed is frozen')
  return (d.states || []).filter(s => s[5] != null && s[6] != null).map(s => ({
    hex: s[0], cs: (s[1] || '').trim(), reg: '', code: '', desc: '', mil: false, cat: '', ground: s[8],
    alt: s[7] == null && s[13] == null ? null : Math.round((s[7] ?? s[13]) / 0.3048 / 25) * 25,
    gs: s[9] == null ? null : s[9] * 1.94384, trk: s[10], vr: (s[11] || 0) * 196.85,
    lat: s[6], lon: s[5], at: (s[3] || d.time) * 1000,
  }))
}

// off: names of feeds that have refused us for good. onOff is called when that list grows.
export function makeFeeds({ fetch = globalThis.fetch, off = [], onOff = () => {} } = {}) {
  const list = [
    { name: 'adsb.fi', gap: () => 1000, parse: readsb, url: a => `https://opendata.adsb.fi/api/v3/lat/${a.lat}/lon/${a.lon}/dist/${NM}` },
    { name: 'adsb.lol', gap: () => 1000, parse: readsb, url: a => `https://api.adsb.lol/v2/point/${a.lat}/${a.lon}/${NM}`, oneRefusal: true },
    // 400 free calls a day: every 30 s while someone is looking, every 4 minutes otherwise
    { name: 'OpenSky', gap: watching => watching ? 30e3 : 240e3, parse: opensky, url: a => `https://opensky-network.org/api/states/all?lamin=${(a.lat - 1).toFixed(1)}&lamax=${(a.lat + 1).toFixed(1)}&lomin=${(a.lon - 1.6).toFixed(1)}&lomax=${(a.lon + 1.6).toFixed(1)}` },
  ].map(s => ({ ...s, last: 0, rest: off.includes(s.name) ? Infinity : 0, fails: 0 }))

  // Tries each feed in order. Returns {source, planes}, or null if nothing answered or nothing was due.
  return async function getPlanes(home, watching, clock = Date.now) {
    const area = roundedArea(home)
    for (const s of list) {
      const start = clock()
      if (start < s.rest || start - s.last < s.gap(watching)) {
        if (s.name === 'OpenSky' || start < s.rest) continue
        return null // asked too soon: wait, don't spill over to a backup
      }
      s.last = start
      try {
        const r = await fetch(s.url(area), { headers: UA, signal: AbortSignal.timeout(6000) })
        if (!r.ok) throw Object.assign(Error('HTTP ' + r.status), { status: r.status, wait: +(r.headers.get('retry-after') || r.headers.get('x-rate-limit-retry-after-seconds')) || 0 })
        const planes = s.parse(await r.json(), clock())
        s.fails = 0
        return { source: s.name, planes }
      } catch (e) {
        const refused = [401, 403, 451].includes(e.status)
        s.fails++
        if (refused && s.oneRefusal) { s.rest = Infinity; off.push(s.name); onOff(off) }
        else s.rest = clock() + Math.max(e.wait * 1000 || 0, refused ? 3600e3 : e.status === 429 ? 120e3 : Math.min(30e3 * 2 ** (s.fails - 1), 600e3))
        console.log(new Date().toISOString(), s.name, e.message, s.rest === Infinity ? '(switched off)' : `(resting ${Math.round((s.rest - clock()) / 1000)} s)`)
      }
    }
    return null
  }
}
