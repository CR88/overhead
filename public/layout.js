// The 128 x 64 wall picture. draw() only fills a block of pixels, so the same code can feed a browser
// canvas today or a real LED panel later.
import { FONTS } from './fonts.js'
import { height, speed, distance, compass } from './units.js'
import { ART } from './art.js'
import { MIL_ART } from './art-military.js'
import { mark } from './marks.js'

export const W = 128, H = 64
export const GREEN = '#5cf060'
export const LIVE_FOR = 20e3, GONE_AFTER = 60e3 // past the first we say how old it is, past the second we stop showing it

const C = { text: [255, 236, 205], amber: [255, 176, 32], dim: [150, 118, 72], faint: [66, 54, 36], mil: [123, 227, 90], red: [255, 70, 60], blue: [70, 120, 255], white: [255, 255, 255] }
const DAY = { text: C.text, dim: C.dim, faint: C.faint, main: C.amber }
const NIGHT = { text: [205, 255, 185], dim: [52, 168, 64], faint: [20, 74, 28], main: [92, 240, 96] } // night-vision green
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const SPECIAL = { ß: 'ss', ø: 'o', Ø: 'O', æ: 'ae', ł: 'l', Ł: 'L', đ: 'd', ı: 'i' }
const plain = s => String(s ?? '').replace(/[ßøØæłŁđı]/g, c => SPECIAL[c]).normalize('NFD').replace(/[^\x20-\x7e]/g, '').toUpperCase()

// what the wall should say about this snapshot, given how old it is now
export function view(s, age) {
  if (!s || s.age == null || age > GONE_AFTER) return { mode: 'nodata', age: s?.age == null ? null : age, over: s?.over || [] }
  const p = s.planes.find(p => p.hex === s.wall?.hex)
  return p ? { mode: s.wall.mode, plane: p, secs: s.wall.secs, old: age > LIVE_FOR ? age : 0, over: s.over } : { mode: 'quiet', old: age > LIVE_FOR ? age : 0, over: s.over }
}

export function makeScreen(still = false) {
  const px = new Uint8ClampedArray(W * H * 4)
  const dot = (x, y, c, k = 1) => {
    x |= 0; y |= 0
    if (x < 0 || y < 0 || x >= W || y >= H) return
    const i = (y * W + x) * 4; px[i] = c[0] * k; px[i + 1] = c[1] * k; px[i + 2] = c[2] * k; px[i + 3] = 255
  }
  const off = (x, y) => px.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4)
  const width = (s, f) => { let w = 0; for (const ch of plain(s)) w += FONTS[f].g[ch]?.[0] ?? 0; return w - 1 }
  function text(s, x, y, c, f = 'M', { right, centre, scale = 1 } = {}) {
    const w = width(s, f) * scale
    if (right) x -= w; if (centre) x -= w >> 1
    for (const ch of plain(s)) {
      const g = FONTS[f].g[ch]; if (!g) continue
      for (let i = 1; i < g.length; i += 2) for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) dot(x + g[i] * scale + a, y + g[i + 1] * scale + b, c)
      x += g[0] * scale
    }
    return x
  }
  // biggest font that fits, then whole words, then a plain cut
  function fit(s, max, fonts = ['M', 'S', 'T']) {
    for (const f of fonts) if (width(s, f) <= max) return [s, f]
    const f = fonts.at(-1); let t = plain(s)
    while (t.includes(' ') && width(t, f) > max) t = t.slice(0, t.lastIndexOf(' '))
    while (t.length > 1 && width(t, f) > max) t = t.slice(0, -1)
    return [t, f]
  }
  const fitted = (s, x, y, c, max, o = {}) => { const [t, f] = fit(s, max, o.fonts); return text(t, x, y + (f === 'T' ? 1 : 0), c, f, o) }
  function art(a, right, bottom, c, now, glass = C.text) {
    const x0 = right - a[0].length + 1, y0 = bottom - a.length + 1, spin = (now / 120 | 0) % 2
    a.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '#') dot(x0 + x, y0 + y, c, 0.85)
      else if (ch === '+') dot(x0 + x, y0 + y, c, 0.45)
      else if (ch === 'o') dot(x0 + x, y0 + y, glass)
      else if (ch === '|' || ch === '-') dot(x0 + x, y0 + y, c, (x + y + spin) % 2 ? 0.7 : 0.2)
    }))
  }
  // tail fin in the airline's colour
  function badge(c) {
    for (let y = 0; y < 8; y++) { const a = y >> 1; for (let x = a; x <= Math.min(8, 4 + (y * 0.7 | 0)); x++) dot(x + 1, y + 1, c, y > 5 ? 0.55 : 1) }
  }
  // a filled label at the top right; returns the room it takes
  function flagTag(t, fill) {
    const w = width(t, 'S')
    for (let y = 0; y < 9; y++) for (let x = 127 - w - 3; x < 128; x++) dot(x, y, fill)
    text(t, 126, 2, [12, 14, 0], 'S', { right: true })
    return w + 5
  }
  function dial(brg, P) {
    const c = P.main
    const cx = 119, cy = 56
    for (let a = 0; a < 360; a += 4) dot(Math.round(cx + 7 * Math.sin(a * Math.PI / 180)), Math.round(cy - 7 * Math.cos(a * Math.PI / 180)), P.faint)
    dot(cx, cy - 7, P.text); dot(cx, cy - 6, P.dim)
    for (let r = 0; r <= 6; r += 0.5) dot(Math.round(cx + r * Math.sin(brg * Math.PI / 180)), Math.round(cy - r * Math.cos(brg * Math.PI / 180)), c, r < 3 ? 0.5 : 1)
  }
  // numbers bright, their units quieter
  const measure = ([n, unit], x, y, P, o = {}) => {
    if (o.right) x -= width(n, 'M') + 2 + width(unit, 'S')
    const e = text(n, x, y, P.text)
    return text(unit, e + 1, y + 1, P.dim, 'S')
  }

  function plane(v, now, u) {
    const p = v.plane, c = rgb(p.colour)
    const x0 = p.kind === 'airline' ? (badge(c), 13) : 1
    let used = 0
    if (v.mode === 'coming') used = flagTag('NEXT', C.amber)
    else if (p.kind === 'rescue') used = flagTag(p.label, c) // coastguard, police, air ambulance
    else if (p.route) { text(p.title, 127, 2, C.dim, 'S', { right: true }); used = width(p.title, 'S') + 5 }
    fitted(p.kind === 'rescue' && used < 60 && p.owner ? p.owner : p.who, x0, 1, c, 127 - x0 - used)

    if (p.route) {
      const { from, to, part } = p.route
      text(from.code, 0, 12, C.text, 'L'); text(to.code, 127, 12, C.text, 'L', { right: true })
      const a = width(from.code, 'L') + 5, b = 126 - width(to.code, 'L') - 5, at = Math.round(a + 4 + (b - a - 8) * part)
      for (let x = a; x <= b; x++) if (x < at ? true : (x - (now / 250 | 0)) % 4 === 0) dot(x, 18, c, x < at ? 0.45 : 0.75)
      ART.marker.forEach((row, y) => [...row].forEach((ch, x) => { if (Math.abs(x - 4) < 6) ch === '#' ? dot(at - 4 + x, 14 + y, C.text) : off(at - 4 + x, 14 + y) }))
      fitted(from.name, 1, 29, C.dim, 62, { fonts: ['S', 'T'] }); fitted(to.name, 127, 29, C.dim, 62, { fonts: ['S', 'T'], right: true })
    } else {
      const [t, f] = fit(p.title, 80, ['L', 'M'])
      text(t, 0, f === 'L' ? 12 : 16, C.text, f)
      art(ART[p.shape] || ART.light, 126, 26, c, now)
      fitted(p.kind === 'airline' ? 'Route not known' : p.trk == null ? p.owner || '' : `Heading ${compass(p.trk, true)}`, 1, 29, C.dim, 126, { fonts: ['S', 'T'] })
    }

    if (v.old) text(`${Math.round(v.old / 1000)} SEC OLD`, 1, 38, C.red)
    else fitted(p.type, 1, 38, c, 126)

    numbers(v, u, DAY)
  }

  // height, speed, distance and which way to look: the same place on every aircraft
  function numbers(v, u, P) {
    const p = v.plane, e = measure(p.alt == null ? ['--', ''] : height(p.alt, u), 1, 48, P)
    if (Math.abs(p.vr) > 300) for (let y = 0; y < 3; y++) for (let x = -y; x <= y; x++) dot(e + 4 + x, p.vr > 0 ? 50 + y : 53 - y, p.vr > 0 ? C.mil : P.main)
    if (v.mode === 'coming') text(v.secs < 90 ? 'IN 1 MIN' : `IN ${Math.round(v.secs / 60)} MIN`, 1, 57, P.main)
    else measure(p.gs == null ? ['--', ''] : speed(p.gs, u), 1, 57, P)
    measure(distance(p.km, u), 109, 48, P, { right: true })
    text(compass(p.brg), 108, 57, P.main, 'M', { right: true })
    dial(p.brg, P)
  }

  // --- military: night-vision green, a slow radar sweep behind, and the country's own marking ---
  function sweep(now) {
    const at = now / 9000 % 1 * 360
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = x - 63.5, dy = y - 31.5, r = Math.hypot(dx, dy), lag = (at - Math.atan2(dx, -dy) * 180 / Math.PI + 720) % 360
      const glow = still ? 0 : lag < 80 ? 0.5 * (1 - lag / 80) ** 2 : 0, ring = Math.abs(r % 21 - 20) < 0.5 ? 0.2 : 0
      if (glow + ring > 0.13) dot(x, y, NIGHT.dim, glow + ring)
    }
  }
  const stamp = (flag, x, y) => mark(flag).dots.forEach(([a, b, c]) => dot(x + a, y + b, c))

  function military(v, now, u) {
    const p = v.plane, P = NIGHT, m = mark(p.flag)
    sweep(now); stamp(p.flag, 0, 0)
    let used = 0
    if (v.preview) used = flagTag('PREVIEW', C.amber)
    else if (v.mode === 'coming') used = flagTag('NEXT', P.main)
    else if (!/military/i.test(p.who)) { text('MILITARY', 127, 2, P.dim, 'S', { right: true }); used = 43 }
    fitted(p.who, m.w + 4, 1, P.main, 127 - m.w - 4 - used)
    fitted(p.type, 1, 11, P.text, 126, { fonts: ['B', 'M', 'S', 'T'] })
    const pic = MIL_ART[p.art] || ART[p.art] || MIL_ART.transport
    art(pic, 127, 33 + (pic.length >> 1), P.main, now, P.text)
    const room = 125 - pic[0].length
    if (v.old) text(`${Math.round(v.old / 1000)} SEC OLD`, 1, 23, C.red, 'S')
    else fitted(p.short || (p.trk == null ? '' : `Going ${compass(p.trk)}`), 1, 23, P.main, room, { fonts: ['S', 'T'] })
    fitted(p.title, 1, 31, P.text, room)
    if (p.reg && p.reg !== p.title) fitted(p.reg, 1, 40, P.dim, room, { fonts: ['S', 'T'] })
    numbers(v, u, P)
  }

  // the two seconds before the details
  function alert(v, now) {
    px.fill(0); sweep(now)
    const p = v.plane, m = mark(p.flag), run = still ? 0 : now / 110 % 8 | 0
    stamp(p.flag, 64 - (m.w >> 1), 1)
    for (const y0 of [2, 55]) for (let x = 0; x < 64; x++) for (let y = 0; y < 7; y++) {
      if (x > (y0 === 2 ? 50 : 63) || (x - run + Math.abs(y - 3) + 16) % 8 > 2) continue
      for (const q of [x, 127 - x]) dot(q, y0 + y, NIGHT.main, 0.75)
    }
    text('MILITARY', 64, 16, NIGHT.text, 'B', { centre: true, scale: 2 })
    const [t, f] = fit(p.type, 124); text(t, 64, 41, NIGHT.main, f, { centre: true })
    if (v.preview) { for (let y = 52; y < 63; y++) for (let x = 39; x < 90; x++) dot(x, y, C.amber); text('PREVIEW', 64, 54, [12, 14, 0], 'M', { centre: true }) }
    return px
  }

  function clock(v, now, dead) {
    const d = new Date(now), mx = 64 + [0, 3, 5, 3, 0, -3, -5, -3][now / 180e3 % 8 | 0] // a few dots over every 3 minutes, so it can't burn in
    const two = n => String(n).padStart(2, '0')
    text(`${two(d.getHours())}:${two(d.getMinutes())}`, mx + 1, 1, dead ? C.dim : C.text, 'L', { centre: true, scale: 2 })
    text(d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' }).replace(',', ''), mx, 32, C.dim, 'M', { centre: true })
    if (dead || v.old) {
      text('NO LIVE DATA', mx, 46, C.red, 'M', { centre: true })
      const m = v.age ?? v.old, t = m == null ? 'WAITING FOR THE FEED' : m < 120e3 ? `LAST UPDATE ${Math.round(m / 1000)} SEC AGO` : m < 72e5 ? `LAST UPDATE ${Math.round(m / 6e4)} MIN AGO` : `LAST UPDATE ${Math.round(m / 36e5)} HR AGO`
      text(t, mx, 56, C.dim, 'S', { centre: true })
      return
    }
    const last = v.over[0]
    if (!last) return text('QUIET SKIES', mx, 50, C.amber, 'M', { centre: true })
    const l = new Date(last.t)
    text(`LAST OVER ${d.toDateString() === l.toDateString() ? 'AT' : l.toLocaleDateString('en-GB', { weekday: 'short' })} ${two(l.getHours())}:${two(l.getMinutes())}`, mx, 46, C.dim, 'S', { centre: true })
    const [t, f] = fit(last.mil ? `Military ${last.type}` : last.type, 126)
    text(t, mx, 55, rgb(last.colour), f, { centre: true })
  }

  return { px, alert, draw(v, now, u) { px.fill(0); v.plane ? (v.plane.mil ? military : plane)(v, still ? 0 : now, u) : clock(v, now, v.mode === 'nodata'); return px } }
}
