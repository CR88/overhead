// Turns raw positions into what the screens show: who it is, where to look, which plane the wall
// should feature, and the list of what has just gone over.
import { dist, bearing, flat, lookUp, closest, routeFits } from './geo.mjs'
import { TYPES, AIRLINES, RESCUE, RESCUE_OWNER, PLACES, shapeOf, milHex, milOwner, milOperator, milType, flagOf } from './names.mjs'

const MI = 1.609344
export const OVER_KM = 10 * MI // "went over" = came within 10 miles
const WEEK = 7 * 864e5
const SHAPE_NAME = { light: 'Light aircraft', high: 'Light aircraft', heli: 'Helicopter', glider: 'Glider', bizjet: 'Private jet', prop: 'Propeller aircraft', jet: 'Fast jet', airliner: 'Aircraft' }
const KIND_COLOUR = { airline: '#ffb020', private: '#4fd8d0', mil: '#5cf060', rescue: '#ff7ac0' }

const plainPlace = s => ({ code: s.code, name: PLACES[s.code] || s.name.split(/[/(]/)[0].trim().replace(/ (Island|International)$/, ''), country: s.country })

export function makeTracker({ config, look, passes = [], onPass = () => {} }) {
  const tracks = new Map() // hex -> last known state
  const open = new Map()   // hex -> pass in progress
  let wall = null
  for (const p of passes.filter(p => p.open)) open.set(p.hex, p)

  function describe(t) {
    const ac = look('aircraft', t.hex)
    const code = t.code || ac?.code || '', reg = t.reg || ac?.reg || ''
    const bare = reg.replace(/-/g, ''), named = t.cs && t.cs !== bare && t.cs !== reg
    const prefix = named && /^[A-Z]{3}\d[0-9A-Z]{0,4}$/.test(t.cs) ? t.cs.slice(0, 3) : null
    // the emergency services are never military, whatever a feed says; the register can add military ones a feed misses
    const rescue = RESCUE_OWNER.find(([re]) => re.test(ac?.owner || ''))?.[1] || (!t.mil && !milOwner(ac?.owner) && RESCUE.find(([re]) => re.test(t.cs))?.[1]) || null
    const mil = !rescue && (t.mil || milHex(t.hex) || milOwner(ac?.owner))
    const known = AIRLINES.get(prefix)
    // airline codes get reused, so a looked-up name only counts if it comes from the same country as the aircraft
    const listed = prefix && !mil && !rescue && !known ? look('airline', prefix) : null
    const airline = prefix && !mil && !rescue ? known?.name || (listed?.country && ac?.country && listed.country !== ac.country ? null : listed?.name) || null : null
    const kind = mil ? 'mil' : rescue ? 'rescue' : airline ? 'airline' : 'private'
    const shape = shapeOf(code, t.cat, t.alt, t.gs, !!airline)
    const owner = ac?.owner && !/^(private|unknown)/i.test(ac.owner) ? ac.owner : null

    const force = mil && { ...milType(code, flagOf(t.hex), shape), flag: flagOf(t.hex), op: milOperator(ac?.owner, t.cs) }

    // a from/to is only shown once it fits where the plane is and the way it is heading
    let route = null, routeState = kind === 'airline' ? 'unknown' : 'private'
    const r = prefix && !mil && !rescue ? look('callsign', t.cs) : null
    if (r?.stops?.length > 1) {
      let leg = -1
      for (let i = 0; i < r.stops.length - 1 && leg < 0; i++) if (routeFits(t, r.stops[i], r.stops[i + 1])) leg = i
      if (t.leg == null && t.misfits > 8) leg = -1 // seen flying something else first: an airport coming near doesn't make it true
      if (leg >= 0) { t.leg = leg; t.misfits = 0 }
      else if (t.leg != null && ++t.misfits < 4) leg = t.leg // one odd turn doesn't lose the route
      else { if (t.leg == null) t.misfits++; t.leg = null; routeState = 'misfit' }
      if (leg >= 0) {
        const [a, b] = [r.stops[leg], r.stops[leg + 1]], done = dist(a, t), left = dist(t, b)
        route = { from: plainPlace(a), to: plainPlace(b), part: +(done / (done + left)).toFixed(3) }
        routeState = 'known'
      }
    }
    const flight = /^(?=.?[A-Z])[A-Z0-9]{2}\d+$/.test(r?.iata) && /^[A-Z]{3}\d+$/.test(t.cs) ? r.iata : t.cs // "RYR416C" is a callsign, not a flight number
    return {
      hex: t.hex, kind, shape, mil, reg, cs: t.cs, code,
      title: kind === 'private' && !named ? reg || t.cs || t.hex.toUpperCase() : flight || reg || t.hex.toUpperCase(),
      who: mil ? force.op || 'Military' : airline || rescue || owner || SHAPE_NAME[shape],
      label: mil ? 'Military' : kind === 'airline' ? null : rescue || SHAPE_NAME[shape],
      owner: owner, type: force?.name || TYPES.get(code)?.name || ac?.name || t.desc || SHAPE_NAME[shape],
      colour: kind === 'airline' && known ? known.colour : KIND_COLOUR[kind], photo: ac?.photo || null, route, routeState,
      ...(mil ? { flag: force.flag, art: force.art, role: force.role, short: force.short } : {}),
    }
  }

  function notePass(t, now) {
    let p = open.get(t.hex)
    if (p && now - p.last > 600e3) { endPass(t.hex); p = null } // left over from before a restart
    if (t.ground || t.km > OVER_KM * (p ? 1.1 : 1)) return p && endPass(t.hex)
    if (!p) open.set(t.hex, p = { hex: t.hex, open: true, km: Infinity })
    p.last = now
    // closest point on the line between the last two fixes, so a fast jet isn't missed between checks
    let { x, y } = flat(config, t), at = t.at
    if (t.prev && t.at > t.prev.at && t.at - t.prev.at < 40e3) {
      const a = flat(config, t.prev), dx = x - a.x, dy = y - a.y, L = dx * dx + dy * dy
      const f = L ? Math.min(1, Math.max(0, -(a.x * dx + a.y * dy) / L)) : 1
      x = a.x + f * dx; y = a.y + f * dy; at = t.prev.at + f * (t.at - t.prev.at)
    }
    const km = Math.hypot(x, y)
    if (km < p.km) Object.assign(p, { km: +km.toFixed(3), t: Math.round(at), brg: Math.round((Math.atan2(x, y) * 180 / Math.PI + 360) % 360), alt: t.alt, trk: t.trk == null ? null : Math.round(t.trk), gs: t.gs })
    const d = t.info
    Object.assign(p, { title: d.title, who: d.who, label: d.label, flag: d.flag, role: d.role, type: d.type, reg: d.reg, cs: d.cs, mil: d.mil, kind: d.kind, shape: d.shape, colour: d.colour, route: d.route ? [d.route.from, d.route.to] : p.route ?? null })
  }
  function endPass(hex) {
    const p = open.get(hex)
    open.delete(hex); delete p.open; delete p.last
    if (!passes.includes(p)) passes.push(p)
    onPass()
  }

  function update(list, now = Date.now()) {
    for (const raw of list) {
      if (raw.cat.startsWith('C')) continue // ground vehicles and masts
      const old = tracks.get(raw.hex)
      if (old && raw.at < old.at) continue // a backup feed can be a little behind
      const t = { ...raw, leg: old?.leg ?? null, misfits: old?.misfits ?? 0, cs: raw.cs || old?.cs || '', // OpenSky leaves these out, so keep what the last feed said
        reg: raw.reg || old?.reg || '', code: raw.code || old?.code || '', desc: raw.desc || old?.desc || '', cat: raw.cat || old?.cat || '', mil: raw.mil || !!old?.mil, prev: old && old.at < raw.at ? { lat: old.lat, lon: old.lon, at: old.at } : old?.prev }
      t.km = dist(config, t)
      tracks.set(t.hex, t)
    }
    for (const t of tracks.values()) {
      if (now - t.at > 60e3) { tracks.delete(t.hex); continue }
      t.km = dist(config, t)
      t.info = describe(t)
      notePass(t, now)
    }
    for (const [hex, p] of open) if (!tracks.has(hex) && now - (p.last || 0) > 60e3) endPass(hex)
    const cut = now - WEEK
    while (passes.length && passes[0].t < cut) passes.shift()
    wall = pickWall([...tracks.values()].filter(t => !t.ground && now - t.at < (t.info.mil ? 45e3 : 30e3)), wall, config.nearMiles * MI, config, now)
  }

  const shown = (t, now) => ({
    ...t.info, lat: t.lat, lon: t.lon, alt: t.alt, gs: t.gs, trk: t.trk, vr: t.vr, ground: t.ground, at: t.at,
    km: +t.km.toFixed(2), brg: +bearing(config, t).toFixed(1), up: t.alt == null ? null : +lookUp(t.km, t.alt).toFixed(1),
  })

  return {
    update,
    planes: now => [...tracks.values()].filter(t => now - t.at < 60e3).map(t => shown(t, now)).sort((a, b) => a.km - b.km),
    wall: () => wall,
    // finished passes, plus any plane that is clearly on its way out again
    over: () => [...passes.filter(p => !p.open), ...[...open.values()].filter(p => tracks.has(p.hex) && tracks.get(p.hex).km > p.km + 0.8)].sort((a, b) => b.t - a.t),
    all: () => [...passes.filter(p => !p.open), ...open.values()],
  }
}

// The nearest plane, without flicking between two: a rival must be clearly closer, and each gets 10 seconds.
// Anything military within 15 miles comes first, even if an airliner is nearer, and stays until it has gone.
// With nothing near, the next one whose course brings it close to the house in the next 20 minutes.
const MIL_KM = 15 * MI
export function pickWall(list, cur, nearKm, home, now) {
  const closestOf = (pool, limit) => {
    const was = cur?.mode === 'near' && pool.find(t => t.hex === cur.hex), near = pool.filter(t => t.km <= limit).sort((a, b) => a.km - b.km)[0]
    if (was && was.km <= limit * 1.1) {
      const beats = near && near.hex !== was.hex && near.km < was.km * 0.8 && near.km < was.km - 0.8
      return beats && now - cur.since >= 10e3 ? { mode: 'near', hex: near.hex, since: now } : cur
    }
    return near && { mode: 'near', hex: near.hex, since: now }
  }
  const first = closestOf(list.filter(t => t.info ? t.info.mil : t.mil), MIL_KM) || closestOf(list, nearKm)
  if (first) return first
  const coming = list.filter(t => t.gs > 40 && t.trk != null).map(t => ({ hex: t.hex, ...closest(home, t) }))
    .filter(c => c.secs > 0 && c.secs < 1200 && c.km < nearKm * (c.hex === cur?.hex ? 0.9 : 0.7)).sort((a, b) => a.secs - b.secs)
  const same = cur?.mode === 'coming' && coming.find(c => c.hex === cur.hex)
  const next = same && coming[0].secs > same.secs - 120 ? same : coming[0]
  return next ? { mode: 'coming', hex: next.hex, secs: Math.round(next.secs), since: next === same ? cur.since : now } : { mode: 'quiet', since: cur?.mode === 'quiet' ? cur.since : now }
}
