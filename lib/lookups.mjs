// Airline, route and aircraft details from adsbdb.com, asked once and kept in cache/lookups.json
import fs from 'node:fs'
import path from 'node:path'
const DAY = 864e5, UA = { 'User-Agent': 'personal-plane-display/0.1' }
const KEEP = { callsign: [7 * DAY, DAY], aircraft: [90 * DAY, 7 * DAY], airline: [90 * DAY, 30 * DAY] } // [found, not found]

const place = a => ({ code: a.iata_code || a.icao_code, name: a.municipality || a.name, country: a.country_name, lat: a.latitude, lon: a.longitude })
const tidy = {
  callsign: r => { const f = r.flightroute; return { iata: f.callsign_iata, airline: f.airline?.name ?? null, stops: [f.origin, f.midpoint, f.destination].filter(Boolean).map(place) } },
  aircraft: r => { const a = r.aircraft; return { reg: a.registration, code: a.icao_type, name: `${a.manufacturer} ${a.type}`.trim(), owner: a.registered_owner, country: a.registered_owner_country_iso_name, photo: a.url_photo } },
  airline: r => ({ name: r[0].name, country: r[0].country_iso }),
}

export function makeLookups({ file, fetch = globalThis.fetch, gapMs = 400 }) {
  let cache = {}, saving = null, running = false, pauseUntil = 0
  try { cache = JSON.parse(fs.readFileSync(file, 'utf8')) } catch {}
  const queue = new Map()

  const save = () => { saving ??= setTimeout(() => {
    saving = null
    for (const k in cache) if (Date.now() > cache[k].until) delete cache[k]
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file + '.tmp', JSON.stringify(cache)); fs.renameSync(file + '.tmp', file)
  }, 20e3); saving.unref?.() }

  async function run() {
    if (running) return
    running = true
    for (const [key, [kind, id]] of queue) {
      if (Date.now() < pauseUntil) break
      try {
        const r = await fetch(`https://api.adsbdb.com/v0/${kind}/${encodeURIComponent(id)}`, { headers: UA, signal: AbortSignal.timeout(8000) })
        if (r.status !== 404 && !r.ok) throw Error('HTTP ' + r.status)
        const v = r.ok ? tidy[kind]((await r.json()).response) : null
        cache[key] = { v, until: Date.now() + KEEP[kind][v ? 0 : 1] }
        save()
      } catch (e) { // not an answer, so don't remember it: leave the service alone for two minutes
        pauseUntil = Date.now() + 120e3
        console.log(new Date().toISOString(), 'adsbdb', e.message)
      }
      queue.delete(key) // only now, so the same question can't be asked twice
      await new Promise(r => setTimeout(r, gapMs))
    }
    running = false
  }

  // undefined = not known yet, null = looked up and not listed
  return function look(kind, id) {
    if (!id || id.startsWith('~')) return null
    const key = kind + ':' + id, hit = cache[key]
    if (hit && Date.now() < hit.until) return hit.v
    if (!queue.has(key)) queue.set(key, [kind, id])
    run()
    return undefined
  }
}
