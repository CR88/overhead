// Three made-up military aircraft, to see the look at any time. This runs only in the page that asked for it:
// nothing is sent to the server, so it can't reach the history or any other screen.
const EACH = 13e3
const MADE_UP = [
  { art: 'a400m', type: 'A400M Atlas', short: 'transport', role: 'transport', who: 'RAF', title: 'DEMO1', alt: 1200, gs: 210, vr: 0, trk: 20, brg: 285, km: 6 },
  { art: 'merlin', type: 'Merlin', short: 'helicopter', role: 'helicopter', who: 'Royal Navy', title: 'DEMO2', alt: 650, gs: 120, vr: 0, trk: 100, brg: 190, km: 3 },
  { art: 'typhoon', type: 'Typhoon', short: 'fighter', role: 'fighter', who: 'RAF', title: 'DEMO3', alt: 8400, gs: 430, vr: 2400, trk: 240, brg: 40, km: 9 },
]
export function makePreview() {
  let began = 0
  return {
    play() { began = Date.now() },
    stop() { began = 0 },
    view() {
      const t = Date.now() - began, p = began && MADE_UP[t / EACH | 0]
      if (!p) { began = 0; return null }
      const s = (t % EACH) / 1000, hop = p.gs * 0.000514 * s, side = Math.cos((p.trk - p.brg) * Math.PI / 180) // moves along its course
      return { mode: 'near', preview: true, old: 0, over: [], plane: { ...p, hex: p.title, kind: 'mil', mil: true, shape: 'jet', flag: 'UK', colour: '#5cf060', reg: 'XX000', label: 'Military', route: null,
        alt: p.alt + p.vr / 60 * s, km: p.km + hop * side, brg: (p.brg + Math.sin((p.trk - p.brg) * Math.PI / 180) * hop / p.km * 57.3 + 360) % 360 } }
    },
  }
}
