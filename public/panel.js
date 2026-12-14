// Draws the 128 x 64 picture as a block of LEDs on a canvas.
import { W, H, makeScreen } from './layout.js'

// calm: no entrances or moving background, for the small picture beside the map
export function makePanel(canvas, calm = false) {
  const still = calm || matchMedia('(prefers-reduced-motion: reduce)').matches
  const screen = makeScreen(still), g = canvas.getContext('2d'), small = document.createElement('canvas')
  small.width = W; small.height = H
  const s = small.getContext('2d'), img = s.createImageData(W, H)
  let pitch = 0, mask, key, from, began = 0, last = 0, alerting = false
  const when = Float32Array.from({ length: W * H }, (_, i) => (i % W) / W * 0.6 + Math.random() * 0.36) // order in which dots change over

  function size(maxW, maxH) {
    const dpr = devicePixelRatio || 1, p = Math.max(2, Math.floor(Math.min(maxW * dpr / W, maxH * dpr / H)))
    canvas.style.width = p * W / dpr + 'px'; canvas.style.height = p * H / dpr + 'px'
    if (p === pitch) return
    pitch = p; canvas.width = p * W; canvas.height = p * H
    const t = document.createElement('canvas'); t.width = t.height = p
    const c = t.getContext('2d')
    c.fillStyle = '#000'; c.fillRect(0, 0, p, p)
    c.globalCompositeOperation = 'destination-out'
    c.beginPath(); c.arc(p / 2, p / 2, p * (p < 5 ? 0.5 : 0.43), 0, 7); c.fill()
    mask = g.createPattern(t, 'repeat'); last = 0
  }

  function paint(v, now, u) {
    const k = (v.preview ? 'p' : v.mode[0]) + (v.plane?.hex ?? '')
    if (k !== key) {
      alerting = !calm && !!v.plane?.mil && v.mode === 'near'
      from = (key === undefined && !alerting) || (still && !alerting) ? null : img.data.slice(); key = k; began = now
    }
    const t = now - began
    if (t >= (alerting ? 2000 : 500) || t < 0) { from = null; alerting = false }
    if (!from && now - last < 120) return
    last = now
    if (alerting) { // dots sweep in to say MILITARY, hold, then turn into the details
      const first = t < 1400, alert = screen.alert(v, now).slice(), next = first ? alert : screen.draw(v, now, u), was = first ? from : alert
      const f = still ? 1 : (first ? t : t - 1400) / 600
      for (let i = 0; i < W * H; i++) { const gap = f - when[i]; gap > 0 && gap < 0.04 ? img.data.set([205, 255, 185, 255], i * 4) : img.data.set((gap > 0 ? next : was).subarray(i * 4, i * 4 + 4), i * 4) }
    } else {
      img.data.set(screen.draw(v, now, u))
      const edge = t / 500 * (W + 4) | 0
      if (from) for (let y = 0; y < H; y++) for (let x = Math.max(0, edge - 3); x < W; x++) { // a new plane sweeps in from the left
        const i = (y * W + x) * 4
        if (x < edge) img.data.set([255, 176, 32, 200 - (edge - x) * 50], i); else for (let j = 0; j < 4; j++) img.data[i + j] = from[i + j]
      }
    }
    s.putImageData(img, 0, 0)
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1
    g.fillStyle = v.plane?.mil ? '#0c150d' : '#15130f'; g.fillRect(0, 0, canvas.width, canvas.height)
    g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, canvas.width, canvas.height)
    g.fillStyle = mask; g.fillRect(0, 0, canvas.width, canvas.height)
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.28; g.imageSmoothingEnabled = true // a little glow
    g.drawImage(small, 0, 0, canvas.width, canvas.height)
  }
  return { size, paint }
}
