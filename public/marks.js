// National markings in dots. Only the ones that can be drawn truthfully this small: everyone else gets a plain star.
const RED = [255, 60, 60], WHITE = [255, 255, 255], BLUE = [70, 120, 255], YELLOW = [255, 214, 60], GREEN = [40, 190, 90], PLAIN = [190, 255, 170]
const RINGS = { UK: [BLUE, WHITE, RED], FR: [RED, WHITE, BLUE], IT: [GREEN, WHITE, RED], ES: [RED, YELLOW, RED], BE: [RED, YELLOW, null], DK: [RED, WHITE, WHITE] }
const STAR = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.##...##.', '.#.....#.']
const SMALL_STAR = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.']
const CROSS = ['..#...#..', '..#...#..', '###...###', '.........', '.........', '.........', '###...###', '..#...#..', '..#...#..']
const from = (rows, c, dx = 0, dy = 0) => rows.flatMap((r, y) => [...r].flatMap((ch, x) => ch === '#' ? [[x + dx, y + dy, c]] : []))
const disc = (cx, pick) => { const o = []; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.hypot(x, y); if (r < 4.5) { const c = pick(r); if (c) o.push([cx + x, 4 + y, c]) } } return o }

export function mark(flag) {
  if (RINGS[flag]) { const [a, b, c] = RINGS[flag]; return { w: 9, dots: disc(4, r => r < 1.2 ? c : r < 2.6 ? b : a) } }
  if (flag === 'DE') return { w: 9, dots: from(CROSS, WHITE) }
  if (flag === 'US') {
    const bars = []; for (const x of [0, 1, 2, 12, 13, 14]) for (const y of [3, 4, 5]) bars.push([x, y, y === 4 ? RED : WHITE])
    return { w: 15, dots: [...bars, ...disc(7, () => BLUE), ...from(SMALL_STAR, WHITE, 4, 1)] }
  }
  return { w: 9, dots: from(STAR, PLAIN) }
}

const made = new Map(), urls = new Map()
const css = ([r, g, b]) => `rgb(${r},${g},${b})`
export function markCanvas(flag) { // the same markings with smooth edges, for the map and the lists
  if (!made.has(flag)) {
    const wide = flag === 'US', c = document.createElement('canvas'), g = c.getContext('2d'), x = wide ? 50 : 30
    c.width = x * 2; c.height = 60
    const ring = (r, col) => { g.beginPath(); g.arc(x, 30, r, 0, 7); g.fillStyle = css(col); g.fill() }
    const star = (r, col) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.4 : r, a = i * Math.PI / 5; g.lineTo(x + q * Math.sin(a), 30 - q * Math.cos(a)) } g.fillStyle = css(col); g.fill() }
    if (RINGS[flag]) { const [a, b, inner] = RINGS[flag]; ring(30, a); ring(19, b); inner ? ring(9, inner) : ring(9, [0, 0, 0]) }
    else if (flag === 'DE') { g.fillStyle = css(WHITE); for (const a of [0, 1, 2, 3]) { g.save(); g.translate(x, 30); g.rotate(a * Math.PI / 2); g.fillRect(-13, -30, 6, 23); g.fillRect(7, -30, 6, 23); g.restore() } }
    else if (wide) { g.fillStyle = css(WHITE); g.fillRect(0, 19, 100, 22); g.fillStyle = css(RED); g.fillRect(0, 26, 100, 8); ring(30, BLUE); star(27, WHITE) }
    else star(30, PLAIN)
    made.set(flag, c)
  }
  return made.get(flag)
}
export function markImage(flag) { // for the lists; the delay keeps its slow pulse in step when the list is redrawn
  if (!urls.has(flag)) urls.set(flag, markCanvas(flag).toDataURL())
  const i = Object.assign(new Image(), { src: urls.get(flag), alt: '', className: 'mark' })
  i.style.animationDelay = `-${performance.now() % 3000}ms`
  return i
}
