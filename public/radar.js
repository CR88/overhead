import { connect, units } from './live.js'
import { LIVE_FOR, GONE_AFTER } from './layout.js'
import { makePanel } from './panel.js'
import { bar, overRow, dayName, el } from './shared.js'
import { markCanvas, markImage } from './marks.js'
import { height, speed, distance, compass, say } from './units.js'

const $ = id => document.getElementById(id), MI = 1.609344, KM = 111.195
const canvas = $('map'), g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches
const ICON = Object.fromEntries(Object.entries({
  airliner: 'M0-11C1.4-11 1.8-8.5 1.8-7V-2.5L11 3.5V6L1.8 3V7.5L4.5 9.8V11.5L0 10.2L-4.5 11.5V9.8L-1.8 7.5V3L-11 6V3.5L-1.8-2.5V-7C-1.8-8.5-1.4-11 0-11Z',
  prop: 'M0-10C1.6-10 2-8.4 2-7V-3.6H11V-.6L2 1V7L5 8.6V10.4H-5V8.6L-2 7V1L-11-.6V-3.6H-2V-7C-2-8.4-1.6-10 0-10Z',
  light: 'M0-8C1-8 1.4-7 1.4-5.5V-4H10V-.8H1.4L.9 5.5H4V7.6H-4V5.5H-.9L-1.4-.8H-10V-4H-1.4V-5.5C-1.4-7-1-8 0-8Z',
  heli: 'M0-6C2-6 2.6-4 2.6-2S1.6 3 .8 3.6V10H2.5V11.4H-2.5V10H-.8V3.6C-1.6 3-2.6 0-2.6-2S-2-6 0-6ZM-8.6-9.2L-7.6-10.2L8.6 5.2L7.6 6.2ZM7.6-10.2L8.6-9.2L-7.6 6.2L-8.6 5.2Z',
  jet: 'M0-11L1.6-4L2 0L8.5 6V8L2 6.5L3.8 10V11.2L0 10L-3.8 11.2V10L-2 6.5L-8.5 8V6L-2 0L-1.6-4Z',
  glider: 'M0-7L1-3H12V-1.4L1-.6L.6 6H3V7.4H-3V6H-.6L-1-.6L-12-1.4V-3H-1Z',
}).map(([k, d]) => [k, new Path2D(d)]))
ICON.bizjet = ICON.airliner; ICON.high = ICON.light

let map = null, picked = null, pick = 'latest', week = null, range = +localStorage.range || 35, path, pathKey
const was = new Map(), trails = new Map()
let movedAt = 0, W = 0, H = 0

const live = connect(onData)
const { nav, openSettings } = bar('radar', { snap: live.snap, redraw: () => live.snap() && lists() })
document.body.append(nav)
$('guess').onclick = openSettings
fetch('/map.json').then(r => r.json()).then(m => { map = m; draw() })

function onData(s) {
  const t = ease()
  for (const p of s.planes) {
    const o = was.get(p.hex)
    was.set(p.hex, { from: o ? mid(o, t) : [p.lat, p.lon], to: [p.lat, p.lon] })
    const tr = trails.get(p.hex) || trails.set(p.hex, []).get(p.hex), end = tr.at(-1)
    if (!end || end[0] !== p.lat || end[1] !== p.lon) tr.push([p.lat, p.lon])
    if (tr.length > 40) tr.shift()
  }
  for (const hex of was.keys()) if (!s.planes.some(p => p.hex === hex)) { was.delete(hex); trails.delete(hex) }
  movedAt = performance.now()
  $('guess').hidden = !s.home.approx
  lists(); animate()
}
const ease = () => still ? 1 : Math.min(1, (performance.now() - movedAt) / 900)
const mid = (o, t) => [o.from[0] + (o.to[0] - o.from[0]) * t, o.from[1] + (o.to[1] - o.from[1]) * t]
function animate() { draw(); if (ease() < 1) requestAnimationFrame(animate) }

// --- map ---
const scale = () => Math.min(W, H) / 2 / (range * MI) * 0.94
function spot(lat, lon) { const h = live.snap().home, k = scale(); return [W / 2 + (lon - h.lon) * Math.cos(h.lat * Math.PI / 180) * KM * k, H / 2 - (lat - h.lat) * KM * k] }

function draw() {
  const s = live.snap(); if (!W || !s) return
  const dpr = devicePixelRatio || 1, u = units.get(), dead = live.age() == null || live.age() > GONE_AFTER
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.fillStyle = '#070d17'; g.fillRect(0, 0, W, H)
  if (map) {
    const key = [W, H, range, s.home.lat, s.home.lon].join()
    if (key !== pathKey) {
      pathKey = key; path = new Path2D()
      for (const ring of map.land) { for (let i = 0; i < ring.length; i += 2) { const [x, y] = spot(ring[i + 1], ring[i]); i ? path.lineTo(x, y) : path.moveTo(x, y) } path.closePath() }
    }
    g.fillStyle = '#131a24'; g.fill(path); g.strokeStyle = '#4b5f78'; g.lineWidth = 1.2; g.lineJoin = 'round'; g.stroke(path)
  }
  // distance rings
  const unit = u === 'metric' ? 1 : MI, whole = range * MI / unit, step = [2, 5, 10, 20, 25, 50].find(v => whole / v <= 3.6) || 50
  const ringNames = []
  for (let r = step; r * unit * scale() < Math.hypot(W, H) / 2; r += step) {
    const q = r * unit * scale()
    g.beginPath(); g.arc(W / 2, H / 2, q, 0, 7); g.strokeStyle = '#26364b'; g.lineWidth = 1; g.stroke()
    if (H / 2 - q > 16) ringNames.push([`${r} ${u === 'metric' ? 'km' : 'mi'}`, H / 2 - q - 4])
  }
  const taken = [[W - 60, H - 112, W, H], [0, 0, 190, 44]], free = b => !taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]), labels = []
  const t = ease(), at = new Map(dead ? [] : s.planes.map(p => [p.hex, spot(...mid(was.get(p.hex), t))]))
  for (const [x, y] of at.values()) taken.push([x - 10, y - 10, x + 10, y + 10])
  taken.push([W / 2 - 9, H / 2 - 9, W / 2 + 9, H / 2 + 9])
  // plane names win over town names
  if (!dead) for (const p of [...s.planes].sort((a, b) => b.mil - a.mil)) {
    const [x, y] = at.get(p.hex); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue
    const a = p.title, b = p.ground ? 'on the ground' : p.alt == null ? '' : say(height(p.alt, u))
    g.font = '600 13px "Avenir Next", system-ui, sans-serif'
    const w = Math.max(g.measureText(a).width, g.measureText(b).width)
    const gap = p.hex === picked ? 21 : p.mil ? 18 : 14
    for (const [lx, ly] of [[x + gap, y - 12], [x - gap - w, y - 12], [x - w / 2, y + 13], [x - w / 2, y - 44]]) {
      const box = [lx - 2, ly - 2, lx + w + 2, ly + 30]
      if (box[0] < 0 || box[2] > W || box[1] < 0 || box[3] > H || !(free(box) || p.hex === picked)) continue
      taken.push(box); labels.push([a, b, lx, ly, p]); break
    }
  }
  g.font = '12px "Avenir Next", system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#7189a6'
  for (const [name, y] of ringNames) { const box = [W / 2 - 18, y - 12, W / 2 + 18, y + 3]; if (free(box)) { taken.push(box); g.fillText(name, W / 2, y) } }
  if (map) {
    g.textAlign = 'left'
    for (const [name, lat, lon, rank] of [...map.towns].sort((a, b) => a[3] - b[3])) {
      if (rank === 3 && range > 22 || rank === 2 && range > 48) continue
      const [x, y] = spot(lat, lon); if (x < 0 || y < 0 || x > W || y > H) continue
      g.font = `${rank === 1 ? 13 : 12}px "Avenir Next", system-ui, sans-serif`
      const w = g.measureText(name).width, box = [x - 3, y - 8, x + w + 8, y + 8]
      if (!free(box)) continue
      taken.push(box)
      g.fillStyle = '#8fa0b5'; g.fillRect(x - 1.5, y - 1.5, 3, 3); g.fillText(name, x + 6, y + 4)
    }
    if (range < 50) for (const [name, lat, lon] of map.fields) {
      const [x, y] = spot(lat, lon); if (x < 0 || y < 0 || x > W || y > H) continue
      g.strokeStyle = '#5d7390'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.moveTo(x - 6, y + 3); g.lineTo(x + 6, y - 3); g.stroke()
      g.font = 'italic 11px "Avenir Next", system-ui, sans-serif'
      const w = g.measureText(name).width, box = [x - 7, y - 8, x + w + 12, y + 8]
      if (range < 30 && free(box)) { taken.push(box); g.fillStyle = '#7189a6'; g.fillText(name, x + 9, y + 4) }
    }
  }
  // the house
  g.fillStyle = '#ffb020'; g.beginPath(); g.moveTo(W / 2, H / 2 - 8); g.lineTo(W / 2 + 8, H / 2 - 1); g.lineTo(W / 2 + 5, H / 2 - 1); g.lineTo(W / 2 + 5, H / 2 + 6); g.lineTo(W / 2 - 5, H / 2 + 6); g.lineTo(W / 2 - 5, H / 2 - 1); g.lineTo(W / 2 - 8, H / 2 - 1); g.closePath(); g.fill()
  pulses(dead ? [] : s.planes.filter(p => p.mil && !p.ground), at)
  if (dead) return
  for (const p of [...s.planes].reverse().sort((a, b) => a.mil - b.mil)) {
    const [x, y] = at.get(p.hex), tr = trails.get(p.hex), old = p.age + live.since() > LIVE_FOR
    g.globalAlpha = old ? 0.4 : 1
    if (tr?.length > 1 && !p.ground) { g.beginPath(); tr.slice(0, -1).forEach((q, i) => { const [a, b] = spot(...q); i ? g.lineTo(a, b) : g.moveTo(a, b) }); g.lineTo(x, y); g.strokeStyle = p.colour; g.lineWidth = 1.5; g.globalAlpha *= 0.45; g.stroke(); g.globalAlpha = old ? 0.4 : 1 }
    g.save(); g.translate(x, y)
    if (p.hex === picked) { g.beginPath(); g.arc(0, 0, 17, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke() }
    if (p.ground || p.trk == null) { g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fillStyle = p.colour; g.globalAlpha *= p.ground ? 0.6 : 1; g.fill() }
    else { g.rotate(p.trk * Math.PI / 180); const k = (['light', 'high'].includes(p.shape) || p.shape === 'bizjet' || p.shape === 'glider' ? 0.9 : 1.1) * (p.mil ? 1.45 : 1); g.scale(k, k); g.strokeStyle = '#05080d'; g.lineWidth = 3; g.stroke(ICON[p.shape]); g.fillStyle = p.colour; g.fill(ICON[p.shape]) }
    g.restore()
    if (p.mil && !p.ground) { const m = markCanvas(p.flag), h = 11, w = h * m.width / m.height; g.drawImage(m, x - w / 2, y - h / 2, w, h) }
  }
  g.globalAlpha = 1; g.textAlign = 'left'
  for (const [a, b, x, y, p] of labels) {
    g.globalAlpha = p.age + live.since() > LIVE_FOR ? 0.5 : 1
    g.lineWidth = 3; g.strokeStyle = '#070d17'
    g.font = '600 13px "Avenir Next", system-ui, sans-serif'; g.strokeText(a, x, y + 11); g.fillStyle = p.mil ? '#8dff86' : '#f3e7d2'; g.fillText(a, x, y + 11)
    g.font = '12px "Avenir Next", system-ui, sans-serif'; g.strokeText(b, x, y + 25); g.fillStyle = '#b9ab92'; g.fillText(b, x, y + 25)
  }
  g.globalAlpha = 1
}

// a slow ring round each military aircraft; the browser animates it, so the map needn't be redrawn
const rings = new Map()
function pulses(list, at) {
  for (const [hex, r] of rings) if (!list.some(p => p.hex === hex)) { r.remove(); rings.delete(hex) }
  for (const p of list) {
    if (!rings.has(p.hex)) { const r = el('i', { className: 'pulse' }); rings.set(p.hex, r); canvas.after(r) }
    const [x, y] = at.get(p.hex); rings.get(p.hex).style.translate = `${x}px ${y}px`
  }
}

const zoom = f => { range = Math.min(80, Math.max(4, range * f)); localStorage.range = range; draw() }
$('in').onclick = () => zoom(1 / 1.5); $('out').onclick = () => zoom(1.5)
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.002)) }, { passive: false })
const fingers = new Map(); let spread = 0, pinched = false
canvas.addEventListener('pointerdown', e => { fingers.set(e.pointerId, e); if (fingers.size === 1) pinched = false; spread = 0 })
canvas.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) return
  fingers.set(e.pointerId, e)
  if (fingers.size !== 2) return
  const [a, b] = [...fingers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  if (spread) zoom(spread / d); spread = d; pinched = true
})
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { fingers.delete(e.pointerId); spread = 0 })
canvas.addEventListener('click', e => {
  const s = live.snap(); if (!s || pinched) return
  const hit = s.planes.map(p => { const [x, y] = spot(p.lat, p.lon); return [Math.hypot(x - e.offsetX, y - e.offsetY), p] }).filter(([d]) => d < 30).sort((a, b) => a[0] - b[0])[0]
  choose(hit ? hit[1].hex : null)
})
new ResizeObserver(() => { const d = devicePixelRatio || 1; W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * d; canvas.height = H * d; draw() }).observe(canvas)

// --- the side panel ---
const led = el('canvas', { role: 'img', ariaLabel: 'Wall view of this aircraft' }), panel = makePanel(led, true), facts = el('dl')
const actions = el('div', { className: 'row' })
$('card').append(led, facts, actions)
function choose(hex) { picked = hex; lists(); draw(); if (hex) document.querySelector('aside').scrollTo({ top: 0 }) }

function card(s, u) {
  const p = picked && live.age() < GONE_AFTER && s.planes.find(p => p.hex === picked)
  $('card').hidden = !p
  if (!p) { picked = null; return }
  const route = p.route ? `${p.route.from.name} to ${p.route.to.name}. Looked up from the callsign, and it fits the plane's position and heading.`
    : { unknown: 'Not known.', misfit: "Not known. The one on file doesn't fit where it is heading.", private: 'No public flight plan for this one.' }[p.routeState]
  const up = p.up == null ? '' : p.up > 60 ? ', almost overhead' : p.up < 3 ? ', very low on the horizon' : `, ${Math.round(p.up)}° up`
  const age = Math.round((p.age + live.since()) / 1000)
  const rows = { 'Where to look': `${compass(p.brg, true)}${up}`, Route: route, Aircraft: p.type + (p.role ? `, ${p.role}` : ''), Operator: p.mil ? (p.who === 'Military' ? 'Military, not listed' : p.who) : p.owner || (p.who !== p.label ? p.who : 'Private or not listed'), Registration: p.reg || 'Not given', Callsign: p.cs || 'Not given',
    Heading: p.trk == null ? 'Not given' : `${compass(p.trk, true)}, ${Math.round(p.trk)}°`, Climb: p.ground ? 'On the ground' : Math.abs(p.vr) < 300 ? 'Level' : `${p.vr > 0 ? 'Up' : 'Down'} ${u === 'metric' ? `${Math.round(Math.abs(p.vr) * 0.00508)} m a second` : `${Math.round(Math.abs(p.vr) / 100) * 100} ft a minute`}`, Position: age < 3 ? 'Just now' : `${age} seconds ago` }
  facts.replaceChildren(...Object.entries(rows).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v[0].toUpperCase() + v.slice(1) })]))
  actions.replaceChildren(...[p.photo && /^https:/.test(p.photo) && el('a', { href: p.photo, target: '_blank', rel: 'noreferrer', textContent: 'Photo of this aircraft' }), el('button', { type: 'button', textContent: 'Close', onclick: () => choose(null) })].filter(Boolean))
  const room = document.querySelector('aside'); panel.size(room.clientWidth - (innerWidth > 860 ? 32 : 24), 400)
  panel.paint({ mode: 'near', plane: p, old: age > 20 ? age * 1000 : 0 }, Date.now(), u)
}

function lists() {
  const s = live.snap(), u = units.get()
  card(s, u)
  const rows = pick === 'latest' ? s.over : (week || []).filter(p => pick === 'week' || p.mil)
  let day = pick === 'latest' ? null : ''
  $('over').replaceChildren(...(rows.length ? rows.flatMap(p => { const d = dayName(p.t), head = day !== null && d !== day && el('li', { className: 'day', textContent: d }); if (head) day = d; return [head, overRow(p, u)].filter(Boolean) })
    : [el('li', { className: 'none', textContent: pick === 'mil' ? 'No military aircraft within 10 miles yet.' : 'Nothing within 10 miles yet.' })]))
  const flying = live.age() > GONE_AFTER ? [] : s.planes.filter(p => !p.ground)
  $('count').textContent = `${live.age() > LIVE_FOR ? 'Last seen in the air' : 'In the air now'}: ${flying.length}`
  const focus = document.activeElement?.dataset?.hex
  $('air').replaceChildren(...flying.map(p => {
    const b = el('button', { type: 'button', onclick: () => choose(p.hex) }, p.mil ? markImage(p.flag) : el('i'), el('div', {}, p.title, ' ', el('span', { textContent: [(p.mil || p.kind === 'rescue') && p.label, p.type].filter(Boolean).join(', ') })), el('span', { textContent: `${say(distance(p.km, u))} ${compass(p.brg)}` }))
    b.dataset.hex = p.hex; if (p.mil) b.className = 'mil'; b.style.setProperty('--c', p.colour)
    return el('li', {}, b)
  }))
  if (focus) $('air').querySelector(`[data-hex="${focus}"]`)?.focus()
}
async function loadWeek() { week = await fetch('/api/over').then(r => r.json()).catch(() => week); lists() }
for (const b of document.querySelectorAll('[data-pick]')) b.onclick = () => {
  pick = b.dataset.pick; document.querySelectorAll('[data-pick]').forEach(x => { x.ariaPressed = x === b })
  pick === 'latest' ? lists() : loadWeek()
}
setInterval(() => { if (pick !== 'latest' && !document.hidden) loadWeek() }, 60e3)

setInterval(() => {
  const s = live.snap(), box = $('status'); if (!s) return
  const a = live.age(), sec = Math.round(a / 1000)
  box.className = a == null || a > LIVE_FOR ? 'bad' : ''
  box.textContent = a == null ? 'No data yet' : a > LIVE_FOR ? `Not live: last update ${sec < 120 ? sec + ' seconds' : Math.round(sec / 60) + ' minutes'} ago${a > GONE_AFTER ? ', so no planes are shown' : ''}` : `Live, from ${s.source}`
  if (picked) card(s, units.get())
  if (a > LIVE_FOR) draw()
}, 1000)
