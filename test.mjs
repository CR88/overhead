// node --test test.mjs : no network needed
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { dist, bearing, lookUp, closest, routeFits } from './lib/geo.mjs'
import { makeFeeds, roundedArea } from './lib/feeds.mjs'
import { makeTracker, pickWall } from './lib/tracker.mjs'
import { makeLookups } from './lib/lookups.mjs'
import { makeScreen, view, W, H } from './public/layout.js'
import { parsePosition } from './public/position.js'
import { makePreview } from './public/preview.js'
import { MIL_ART } from './public/art-military.js'
import { mark } from './public/marks.js'
import { start } from './server.mjs'

const home = { lat: 50.45, lon: -4.95 }, near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} is not near ${b}`)
const kmNorth = k => home.lat + k / 111.195, kmEast = k => home.lon + k / 111.195 / Math.cos(home.lat * Math.PI / 180)
const raw = (hex, n, e, o = {}) => ({ hex, cs: '', reg: 'G-' + hex, code: 'C172', desc: '', mil: false, cat: 'A1', ground: false, alt: 2000, gs: 100, trk: 0, vr: 0, lat: kmNorth(n), lon: kmEast(e), at: 0, ...o })
const ACE = { lat: 28.9455, lon: -13.6052 }, NUE = { lat: 49.4987, lon: 11.078 }, DUB = { lat: 53.4213, lon: -6.2701 }, FAO = { lat: 37.0144, lon: -7.9659 }
const reply = (body, status = 200) => ({ ok: status < 400, status, headers: new Headers(), json: async () => body })

test('distance, direction and angle', () => {
  near(dist({ lat: 51.4700, lon: -0.4543 }, { lat: 40.6413, lon: -73.7781 }), 5540, 10) // Heathrow to JFK
  near(bearing(home, { lat: 51.45, lon: -4.95 }), 0, 0.01); near(bearing(home, { lat: 50.45, lon: -3.95 }), 90, 0.5)
  near(lookUp(10, 32808), 45, 0.5)
})

test('a route is only believed if it fits position and heading', () => {
  const p = { lat: 50.5, lon: -5.0 }
  assert.equal(routeFits({ ...p, trk: 185 }, DUB, FAO), true)
  assert.equal(routeFits({ ...p, trk: 5 }, DUB, FAO), false)     // flying the wrong way
  assert.equal(routeFits({ ...p, trk: 195 }, ACE, NUE), false)   // nowhere near that line
  const byFaro = { lat: 37.3, lon: -7.8, alt: 6000, trk: 20 }
  assert.equal(routeFits({ ...byFaro, vr: -900 }, DUB, FAO), true); assert.equal(routeFits({ ...byFaro, vr: 1800 }, DUB, FAO), false) // landing, or just left
})

test('only a rounded area is sent to every feed', async () => {
  const asked = []
  const get = makeFeeds({ fetch: async u => { asked.push(String(u)); return reply({}, 500) } })
  await get({ lat: 51.46543, lon: -1.93456 }, true, () => 1e12)
  assert.equal(asked.length, 3)
  for (const u of asked) for (const n of u.match(/-?\d+\.\d+/g)) assert.match(n, /^-?\d+\.\d$/)
  assert.deepEqual(roundedArea({ lat: 51.46543, lon: -1.93456 }), { lat: 51.5, lon: -1.9 })
})

test('falls back in order, rests a broken feed, and drops adsb.lol for good if refused', async () => {
  let now = 1e12; const asked = [], saved = []
  let mode = { fi: 500, lol: 200 }
  const ac = () => reply({ now, ac: [{ hex: 'a', lat: 50.3, lon: -5, alt_baro: 900, seen_pos: 2 }] })
  const get = makeFeeds({ onOff: o => saved.push([...o]), fetch: async u => {
    const n = u.includes('adsb.fi') ? 'fi' : u.includes('adsb.lol') ? 'lol' : 'sky'; asked.push(n)
    return n === 'sky' ? reply({ time: now / 1000, states: [['b', 'X', '', now / 1000, 0, -5, 50.3, 1000, false, 100, 90, 0]] }) : mode[n] === 200 ? ac() : reply({}, mode[n])
  } })
  const clock = () => now
  assert.equal((await get(home, true, clock)).source, 'adsb.lol')
  now += 5000; assert.equal((await get(home, true, clock)).source, 'adsb.lol')
  assert.deepEqual(asked, ['fi', 'lol', 'lol'])
  mode = { fi: 500, lol: 403 }; now += 5000
  const r = await get(home, true, clock)
  assert.equal(r.source, 'OpenSky'); near(r.planes[0].gs, 194.4, 0.1); near(r.planes[0].alt, 3275, 25)
  assert.deepEqual(saved, [['adsb.lol']])
  now += 5000; assert.equal(await get(home, true, clock), null) // OpenSky only every 30 s
  mode = { fi: 200, lol: 200 }; now += 7200e3
  assert.equal((await get(home, true, clock)).source, 'adsb.fi')
  assert.equal(asked.filter(a => a === 'lol').length, 3)
})

test('OpenSky stays inside 400 calls a day when nobody is watching', async () => {
  let now = 1e12, n = 0
  const get = makeFeeds({ off: ['adsb.lol'], fetch: async u => { if (u.includes('opensky')) { n++; return reply({ time: now / 1000, states: [] }) } return reply({}, 500) } })
  for (let t = 0; t < 86400; t += 10) { await get(home, false, () => now); now += 10e3 }
  assert.ok(n <= 360, n + ' calls')
})

test('a frozen feed counts as broken', async () => {
  const get = makeFeeds({ fetch: async u => u.includes('adsb.fi') ? reply({ now: 1e12 - 300e3, ac: [] }) : reply({ now: 1e12, ac: [] }) })
  assert.equal((await get(home, true, () => 1e12)).source, 'adsb.lol')
})

test('the wall does not flick between two planes', () => {
  const T = (hex, km, o = {}) => ({ hex, km, gs: 100, trk: 0, ...raw(hex, km, 0), ...o }), pick = (l, c, now) => pickWall(l, c, 24, home, now)
  let w = pick([T('a', 8), T('b', 8.3)], null, 0); assert.equal(w.hex, 'a')
  w = pick([T('a', 8.4), T('b', 8)], w, 20e3); assert.equal(w.hex, 'a')    // a little closer: stay
  w = pick([T('a', 9), T('b', 5)], w, 25e3); assert.equal(w.hex, 'b')      // clearly closer: change
  w = pick([T('a', 2), T('b', 5)], w, 30e3); assert.equal(w.hex, 'b')      // but not within 10 seconds
  w = pick([T('a', 2), T('b', 5)], w, 36e3); assert.equal(w.hex, 'a')
  assert.equal(pick([T('a', 40, { trk: 180, gs: 400 })], null, 0).mode, 'coming')
  assert.equal(pick([T('a', 40, { trk: 0, gs: 400 })], null, 0).mode, 'quiet')
  near(closest(home, { ...raw('a', 40, 5), gs: 400, trk: 180 }).km, 5, 0.05)
})

test('a military aircraft takes over within 15 miles and stays until it has gone', () => {
  const T = (hex, miles, mil) => ({ hex, gs: 100, trk: 0, ...raw(hex, miles, 0), km: miles * 1.609344, info: { mil } }), pick = (l, c, now, near = 24) => pickWall(l, c, near, home, now)
  let w = pick([T('jet', 5)], null, 0); assert.equal(w.hex, 'jet')
  w = pick([T('jet', 2), T('raf', 15.5, true)], w, 2e3); assert.equal(w.hex, 'jet')  // not yet
  w = pick([T('jet', 2), T('raf', 14.9, true)], w, 4e3); assert.equal(w.hex, 'raf')  // at once, though the airliner is nearer
  for (let i = 0; i < 20; i++) { w = pick([T('jet', 1), T('raf', i % 2 ? 14.8 : 15.4, true)], w, 10e3 + i * 5e3); assert.equal(w.hex, 'raf') } // on the edge: no flicking
  w = pick([T('jet', 1), T('raf', 10, true), T('navy', 9, true)], w, 200e3); assert.equal(w.hex, 'raf') // nor between two military
  assert.equal(pick([T('jet', 1), T('raf', 17, true)], w, 210e3).hex, 'jet'); assert.equal(pick([T('jet', 1)], w, 210e3).hex, 'jet')
  assert.equal(pick([T('raf', 12, true)], null, 0, 8).hex, 'raf') // 15 miles even if the wall is set to 5
})

test('military: who flies it only when the data says so, and the emergency services are not military', () => {
  const owners = { a: 'Royal Air Force', b: 'Army Air Corps', c: 'Ministry of Defence', d: null, e: 'Wiltshire Air Ambulance', f: 'National Police Air Service', g: 'HM Coastguard', h: 'A Private Company Ltd', i: 'United States Air Force' }
  const t = makeTracker({ config: { ...home, nearMiles: 15 }, look: (k, id) => k === 'aircraft' && owners[id] ? { owner: owners[id] } : null })
  const rows = [['a', { code: 'A400' }], ['b', { code: 'LYNX', hex: 'b' }], ['c', { code: 'G115', cs: 'UAU606' }], ['d', { code: 'H47', cs: 'VORTEX1' }], ['e', {}], ['f', {}], ['g', { mil: true }], ['h', { cs: 'NVYABC' }], ['i', { code: 'V22' }]]
  t.update(rows.map(([hex, o], i) => raw(hex, 20 + i, 0, { mil: !'efgh'.includes(hex), at: 1e12, ...o })), 1e12)
  const by = Object.fromEntries(t.planes(1e12).map(p => [p.hex, p]))
  assert.deepEqual('abcdhi'.split('').map(h => by[h].who), ['RAF', 'Army', 'UK military', 'Military', 'A Private Company Ltd', 'US Air Force'])
  assert.deepEqual('efg'.split('').map(h => [by[h].mil, by[h].label]), [[false, 'Air ambulance'], [false, 'Police'], [false, 'Coastguard']])
  t.update([raw('c', 20, 0, { mil: true, code: 'G115', cs: 'AAC823', at: 1e12 + 5e3 })], 1e12 + 5e3); assert.equal(t.planes(1e12 + 5e3).find(p => p.hex === 'c').who, 'Army')
  assert.equal(by.c.mil, true); assert.equal(by.c.role, 'trainer'); assert.equal(by.h.mil, false)
  for (const p of Object.values(by)) if (p.mil) assert.equal(p.route, null)
})

test('the preview always says so, and ends by itself', () => {
  const real = Date.now; let now = 1e12; Date.now = () => now
  try {
    const p = makePreview(), s = makeScreen(), seen = []; assert.equal(p.view(), null); p.play()
    for (; now < 1e12 + 60e3; now += 500) {
      const v = p.view(); if (!v) continue
      assert.equal(v.preview, true); if (seen.at(-1) !== v.plane.type) seen.push(v.plane.type)
      for (const px of [s.draw(v, now, 'aviation').slice(), s.alert(v, now).slice()]) { let amber = 0; for (let i = 0; i < px.length; i += 4) if (px[i] === 255 && px[i + 1] === 176) amber++; assert.ok(amber > 150) }
    }
    assert.deepEqual(seen, ['A400M Atlas', 'Merlin', 'Typhoon']); assert.equal(p.view(), null)
  } finally { Date.now = real }
})

test('military drawings and markings fit the space kept for them', () => {
  for (const [k, a] of Object.entries(MIL_ART)) { assert.ok(a.length <= 20 && a[0].length <= 62, k); assert.ok(a.every(r => r.length === a[0].length && /^[.#+o|-]+$/.test(r)), k) }
  for (const f of ['UK', 'US', 'FR', 'DE', 'IT', 'ES', 'BE', 'DK', null]) assert.ok(mark(f).dots.every(([x, y]) => x >= 0 && x < mark(f).w && y >= 0 && y < 9), f)
})

test('a pass is saved once, with its true closest point, and kept 7 days', () => {
  const passes = [{ hex: 'old', t: 1e12 - 8 * 864e5 }]; let saves = 0
  const t = makeTracker({ config: { ...home, nearMiles: 15 }, look: () => null, passes, onPass: () => saves++ })
  // a 480 knot jet, 3 km east of the house, checked every 10 seconds: it is never sampled at its closest
  let now = 1e12
  for (let n = -21; n < 60; n += 2.47) { t.update([raw('jet', n, 3, { gs: 480, trk: 0, mil: true, code: 'HAWK', at: now })], now); now += 10e3 }
  const [p, ...rest] = t.over()
  assert.equal(rest.length, 0); assert.equal(saves, 1)
  near(p.km, 3, 0.03); near(p.brg, 90, 1); assert.equal(p.mil, true); assert.equal(p.type, 'Hawk'); assert.equal(p.who, 'Military')
  near(p.t, 1e12 + 21 / 2.47 * 10e3, 300)
})

test('a plane that vanishes mid-pass is still listed, and the ground does not count', () => {
  const t = makeTracker({ config: { ...home, nearMiles: 15 }, look: () => null })
  t.update([raw('a', 4, 0, { at: 1e12 }), raw('g', 1, 0, { ground: true, at: 1e12 })], 1e12)
  assert.equal(t.over().length, 0)
  t.update([], 1e12 + 61e3); t.update([], 1e12 + 130e3)
  assert.deepEqual(t.over().map(p => p.hex), ['a']); assert.equal(t.planes(1e12 + 130e3).length, 0)
})

test('labels: civil, military, airline callsign and unlisted route', () => {
  const book = { 'callsign:RYR416C': { iata: 'FR416C', stops: [{ code: 'ACE', name: 'Lanzarote Island', ...ACE }, { code: 'NUE', name: 'Nuremberg', ...NUE }] }, 'callsign:EIN1': { iata: 'EI1', stops: [{ code: 'DUB', name: 'Dublin', ...DUB }, { code: 'FAO', name: 'Faro', ...FAO }] } }
  const t = makeTracker({ config: { ...home, nearMiles: 15 }, look: (k, id) => book[k + ':' + id] ?? null })
  t.update([raw('1', 3, 0, { cs: 'RYR416C', code: 'B738', cat: 'A3', trk: 195, at: 1e12 }), raw('2', 4, 0, { cs: 'EIN1', code: 'A320', cat: 'A3', trk: 185, at: 1e12 }), raw('3', 5, 0, { cs: 'G3', reg: 'G-3', at: 1e12 }), raw('4', 6, 0, { mil: true, cs: 'JIGSW91', code: 'A400', at: 1e12 })], 1e12)
  const [a, b, c, d] = t.planes(1e12)
  assert.equal(a.route, null); assert.equal(a.routeState, 'misfit'); assert.equal(a.title, 'RYR416C')
  assert.equal(b.route.to.name, 'Faro'); assert.equal(b.title, 'EI1')
  assert.equal(c.title, 'G-3'); assert.equal(c.who, 'Light aircraft')
  assert.equal(d.kind, 'mil'); assert.equal(d.type, 'A400M Atlas'); assert.equal(d.who, 'Military'); assert.equal(d.role, 'transport')
})

test('a reused airline code from another country is not believed', () => {
  const book = { 'airline:AIH': { name: 'Alpine Air Chile', country: 'CL' }, 'airline:RAM': { name: 'Royal Air Maroc', country: 'MA' }, 'aircraft:k': { owner: 'Asiana Airlines', country: 'KR' }, 'aircraft:m': { owner: 'Royal Air Maroc', country: 'MA' }, 'callsign:AIH587': { iata: '587', stops: [] } }
  const t = makeTracker({ config: { ...home, nearMiles: 15 }, look: (k, id) => book[k + ':' + id] ?? null })
  t.update([raw('k', 3, 0, { cs: 'AIH587', code: 'B744', at: 1e12 }), raw('m', 4, 0, { cs: 'RAM818I', code: 'B738', at: 1e12 })], 1e12)
  assert.deepEqual(t.planes(1e12).map(p => [p.title, p.who]), [['AIH587', 'Asiana Airlines'], ['RAM818I', 'Royal Air Maroc']])
})

test('a route that was wrong all along is not believed later', () => {
  const ISC = { code: 'ISC', name: "St. Mary's", lat: 49.9133, lon: -6.2917 }, LEQ = { code: 'LEQ', name: "Land's End", lat: 50.1028, lon: -5.6706 }
  const t = makeTracker({ config: { ...home, nearMiles: 15 }, look: (k, id) => k === 'callsign' ? { iata: 'GR114P', stops: [ISC, LEQ] } : null })
  const at = (lat, lon, now) => { t.update([raw('a', 0, 0, { cs: 'AUR114P', code: 'DHC6', trk: 250, lat, lon, at: now })], now); return t.planes(now)[0].routeState }
  assert.equal(at(50.22, -5.26, 1e12), 'misfit')
  for (let i = 1; i < 12; i++) at(50.5, -4.1 - i * 0.05, 1e12 + i * 5e3)
  assert.equal(at(50.09, -5.75, 1e12 + 70e3), 'misfit')
})

test('old data is never shown as live', () => {
  const s = { age: 0, planes: [{ hex: 'a' }], wall: { mode: 'near', hex: 'a' }, over: [] }
  assert.equal(view(s, 5e3).old, 0); assert.equal(view(s, 30e3).old, 30e3); assert.equal(view(s, 61e3).plane, undefined); assert.equal(view(null, null).mode, 'nodata')
})

test('every wall layout draws inside 128 x 64, even with awkward names', () => {
  const s = makeScreen(), p = { kind: 'airline', shape: 'airliner', title: 'EZY1234X', who: 'Société Régionale de Transport Aérien', type: 'Very Long Manufacturer Name Model 12345 Special', colour: '#ffb020', alt: 41000, gs: 999, vr: 900, trk: 10, km: 123.4, brg: 337, route: { from: { code: 'EGXX', name: 'Puerto del Rosario y Más' }, to: { code: 'DUS', name: 'Düsseldorf' }, part: 0 } }
  for (const plane of [p, { ...p, route: null }, { ...p, kind: 'mil', mil: true, route: null, shape: 'nonsense' }, { ...p, alt: null, gs: null, trk: null, route: null, kind: 'private', owner: null }])
    for (const u of ['aviation', 'metric']) assert.equal(s.draw({ mode: 'near', plane, over: [] }, Date.now(), u).length, W * H * 4)
})

test('every page file is stored for opening while the server is off', () => {
  const sw = fs.readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8'), files = fs.readdirSync(new URL('./public', import.meta.url)).filter(f => f !== 'sw.js' && !f.startsWith('.'))
  for (const f of files) { const n = f.replace(/\.\w+$/, ''); assert.ok(sw.includes(`'${n}'`) || sw.includes(`/${f}'`) || f === 'index.html' || sw.includes(`'/${n}'`), f + ' is missing from sw.js') }
})

test('positions can be pasted in any usual form', () => {
  for (const t of ['51.1789, -1.8262', '51.17890° N, 1.82620° W', '51°10′44″ N  1°49′34″ W', `51°10'44.0"N 1°49'34.3"W`, 'https://www.google.com/maps/@51.1789,-1.8262,17z', 'https://maps.apple.com/?ll=51.1789%2C-1.8262']) {
    const p = parsePosition(t); assert.ok(p, t); near(p.lat, 51.1789, 0.001); near(p.lon, -1.8262, 0.001)
  }
  assert.equal(parsePosition('hello'), null); assert.equal(parsePosition('12.5, 99.1'), null)
})

test('lookups: one request each, "not listed" is remembered, a failure is not', async () => {
  const asked = [], file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fw-')), 'l.json')
  const look = makeLookups({ file, gapMs: 1, fetch: async u => { asked.push(u); return reply({}, u.includes('BAD') ? 500 : 404) } })
  look('airline', 'ZZZ'); look('airline', 'ZZZ'); await new Promise(r => setTimeout(r, 30))
  assert.equal(look('airline', 'ZZZ'), null); assert.equal(asked.length, 1)
  look('airline', 'BAD'); await new Promise(r => setTimeout(r, 30)); assert.equal(look('airline', 'BAD'), undefined)
})

test('server: outage ages the data, strangers are refused, the position can be corrected', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fw-')); fs.writeFileSync(path.join(dir, 'config.local.json'), JSON.stringify({ ...home, approx: true }))
  const app = start({ port: 4699, dir, fetch: async () => { throw Error('offline') } }), at = 'http://127.0.0.1:4699'
  try {
    await new Promise(r => setTimeout(r, 200))
    const s = await (await fetch(at + '/api/now')).json(); assert.equal(s.age, null); assert.deepEqual(s.planes, [])
    const post = (b, h = { 'content-type': 'application/json' }) => fetch(at + '/api/config', { method: 'POST', headers: h, body: JSON.stringify(b) })
    assert.equal((await post({ lat: 1, lon: 1 })).status, 400); assert.equal((await post({ lat: 51.5, lon: -1.9 }, {})).status, 415)
    assert.equal((await post({ lat: 51.5, lon: -1.9 })).status, 200)
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'config.local.json'))), { nearMiles: 15, lat: 51.5, lon: -1.9, approx: false })
    for (const p of ['/..%2fconfig.local.json', '/../config.local.json', '/config.local.json']) assert.equal((await fetch(at + p)).status, 404)
    const http = await import('node:http')
    assert.equal(await new Promise(r => http.get({ port: 4699, host: '127.0.0.1', path: '/api/now', headers: { Host: 'evil.example.com' } }, x => r(x.statusCode))), 403)
  } finally { app.stop() }
})
