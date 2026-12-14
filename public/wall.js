import { connect, units } from './live.js'
import { view } from './layout.js'
import { makePanel } from './panel.js'
import { makePreview } from './preview.js'
import { bar, overRow, el } from './shared.js'
import { height, speed, distance, compass, say } from './units.js'

const main = document.querySelector('main'), canvas = document.getElementById('led'), recent = document.getElementById('recent')
const head = recent.querySelector('h2'), list = recent.querySelector('ol'), root = document.documentElement
const panel = makePanel(canvas), preview = makePreview(), live = connect(refresh)
const { nav } = bar('wall', { snap: live.snap, redraw: () => live.snap() && refresh(live.snap()), play })
document.body.append(nav)

let showing = false // is the preview on?
function play() { preview.play(); refresh(live.snap()) }
function refresh(s) {
  const u = units.get(), made = preview.view(), v = made || view(s, live.age()), p = v.plane
  showing = !!made
  head.textContent = made ? 'Preview' : 'Just went over'
  list.replaceChildren(...(made ? [el('li', { className: 'made' }, el('b', { textContent: 'Made-up aircraft, not live' }), el('p', { textContent: 'An A400M, a Merlin and a Typhoon, to show the military look. Nothing here is saved.' }), el('div', { className: 'row' }, el('button', { type: 'button', textContent: 'Stop preview', onclick() { preview.stop(); refresh(live.snap()) } })))]
    : s?.over.length ? s.over.slice(0, 6).map(o => overRow(o, u)) : [el('li', { className: 'none', textContent: 'Nothing within 10 miles since this started watching. Each plane that goes over will be listed here for 7 days.' })]))
  canvas.ariaLabel = p ? `${made ? 'Preview, not a live aircraft. ' : ''}${p.mil && p.who !== 'Military' ? 'Military, ' : ''}${p.who} ${p.title}, ${p.type}${p.role ? `, ${p.role}` : ''}${p.route ? `, ${p.route.from.name} to ${p.route.to.name}` : ''}. ${p.alt == null ? '' : say(height(p.alt, u)) + ', '}${p.gs == null ? '' : say(speed(p.gs, u)) + ', '}${say(distance(p.km, u))} to the ${compass(p.brg, true)}.` : v.mode === 'nodata' ? 'No live data' : 'No aircraft nearby'
}

// The whole picture creeps round a small circle, about one dot across, so nothing sits on the same spot for weeks
const reach = () => Math.max(2, Math.round(innerWidth / 140))
const size = () => panel.size(main.clientWidth - 2 * reach(), main.clientHeight - (innerWidth > innerHeight ? 2 * reach() : 0))
const creep = () => { const a = Date.now() / 120e3 % 8 | 0, r = reach(); root.style.setProperty('--dx', Math.round(r * Math.cos(a * Math.PI / 4)) + 'px'); root.style.setProperty('--dy', Math.round(r * Math.sin(a * Math.PI / 4)) + 'px') }
new ResizeObserver(size).observe(main); size(); creep(); setInterval(creep, 20e3)

// on a wall the buttons fade out until somebody touches the screen or moves the mouse
let idle
const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 20e3) }
for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, wake)
wake()

if (new URLSearchParams(location.search).has('preview')) { history.replaceState(null, '', '/'); play() } // a reload later goes back to live
;(function frame() {
  const made = preview.view()
  if (!made && showing && live.snap()) refresh(live.snap())
  panel.paint(made || view(live.snap(), live.age()), Date.now(), units.get()); requestAnimationFrame(frame)
})()
