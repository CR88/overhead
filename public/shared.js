// The bar, the settings box and the "Just went over" rows used by both screens.
import { units } from './live.js'
import { height, distance, compass, say } from './units.js'
import { parsePosition, gapBetween } from './position.js'
import { markImage } from './marks.js'

export function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props)
  e.append(...kids.filter(k => k != null && k !== false))
  return e
}

const clock = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
export const dayName = t => {
  const d = new Date(t).toDateString(), now = new Date()
  return d === now.toDateString() ? 'Today' : d === new Date(now - 864e5).toDateString() ? 'Yesterday' : new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function overRow(p, u) {
  const today = dayName(p.t) === 'Today'
  const row = el('li', { className: p.mil ? 'over mil' : 'over' },
    el('time', { textContent: (today ? '' : new Date(p.t).toLocaleDateString('en-GB', { weekday: 'short' }) + ' ') + clock(p.t) }),
    el('b', {}, p.mil && markImage(p.flag), p.type, (p.mil || p.kind === 'rescue') && el('em', { textContent: p.label || 'Military' })),
    el('span', { textContent: [p.who !== p.type && p.who !== (p.label || 'Military') && p.who, p.title !== p.reg && p.title, p.reg].filter(Boolean).join(', ') }),
    el('span', { textContent: `${say(distance(p.km, u))} ${compass(p.brg)}${p.alt == null ? '' : ` at ${say(height(p.alt, u))}`}${p.trk == null ? '' : `, heading ${compass(p.trk, true)}`}` }),
    p.route && el('span', { textContent: `${p.route[0].name} to ${p.route[1].name}` }))
  row.style.setProperty('--c', p.colour)
  return row
}

export function bar(page, { snap, redraw, play = () => { location.href = '/?preview' } }) {
  const box = el('dialog', { id: 'settings' })
  const unitBtn = el('button', { type: 'button', onclick() { units.flip(); label(); redraw() } })
  const label = () => { unitBtn.textContent = units.get() === 'metric' ? 'm, km/h' : 'ft, knots'; unitBtn.ariaLabel = `Units: ${unitBtn.textContent}. Switch` }
  label()
  const link = (href, text, here) => { const a = el('a', { href, textContent: text }); if (here) a.ariaCurrent = 'page'; return a }
  const nav = el('nav', {}, link('/', 'Wall', page === 'wall'), link('/radar', 'Radar', page === 'radar'), unitBtn,
    el('button', { type: 'button', textContent: 'Settings', onclick: openSettings }),
    document.documentElement.requestFullscreen && el('button', { type: 'button', className: 'full', textContent: 'Full screen', onclick: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen() }),
    el('small', {}, 'Planes: ', el('a', { href: 'https://adsb.fi', target: '_blank', rel: 'noreferrer', textContent: 'adsb.fi' }), ', adsb.lol'))
  document.body.append(box)

  async function post(body) {
    const r = await fetch('/api/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!r.ok) throw Error((await r.json().catch(() => ({}))).error || 'That did not save. Try again.')
  }
  function openSettings() {
    const s = snap(); if (!s) return
    const note = el('p', { className: 'note', role: 'status' }), save = el('button', { type: 'submit', textContent: 'Save position', disabled: true })
    let pos = null
    const check = () => {
      pos = parsePosition(input.value); save.disabled = !pos
      if (!pos) return note.textContent = input.value.trim() ? 'No position found in that yet.' : ''
      const g = gapBetween(s.home, pos)
      note.textContent = `${g.km < 1 ? Math.round(g.km * 1000) + ' m' : g.km.toFixed(1) + ' km'} ${compass(g.brg, true)} of the position in use now.`
    }
    const input = el('input', { id: 'pos', autocomplete: 'off', placeholder: '50.12345, -4.12345', oninput: check })
    const here = navigator.geolocation && isSecureContext && el('button', { type: 'button', textContent: "Use this phone's location", onclick() {
      note.textContent = 'Finding this phone...'
      navigator.geolocation.getCurrentPosition(g => { input.value = `${g.coords.latitude.toFixed(5)}, ${g.coords.longitude.toFixed(5)}`; check(); note.textContent += ` Accurate to about ${Math.round(g.coords.accuracy)} m.` },
        () => { note.textContent = 'This phone would not share its location. Paste the position instead.' }, { enableHighAccuracy: true, timeout: 15000 })
    } })
    const near = el('select', { id: 'near', onchange: () => post({ nearMiles: +near.value }).catch(e => { note.textContent = e.message }) }, ...[5, 10, 15, 25].map(n => el('option', { value: n, textContent: `${n} miles`, selected: n === s.nearMiles })))
    box.replaceChildren(
      el('div', { className: 'row top' }, el('h2', { textContent: 'Where the house is' }), el('button', { type: 'button', textContent: 'Close', onclick: () => box.close() })),
      el('p', { textContent: s.home.approx ? `Using ${s.home.lat}, ${s.home.lon}. This is approximate.` : `Using ${s.home.lat}, ${s.home.lon}.` }),
      el('p', { textContent: 'To correct it, stand at the house and open Compass on your iPhone. Copy the position at the bottom and paste it here. A dropped pin copied from Maps works too.' }),
      el('form', { onsubmit: async e => { e.preventDefault(); try { await post(pos); box.close() } catch (x) { note.textContent = x.message } } },
        el('label', { htmlFor: 'pos', textContent: 'Position' }), input, note, el('div', { className: 'row' }, save, here)),
      el('p', { className: 'quiet', textContent: 'The exact position stays on your own computer. The plane feeds only get an area, rounded to about 7 miles.' }),
      el('h2', { textContent: 'Wall screen' }),
      el('label', { htmlFor: 'near', textContent: 'Show a plane when it is within' }), near,
      el('p', { className: 'quiet', textContent: 'Military aircraft take over the wall within 15 miles, whatever is set here.' }),
      el('div', { className: 'row' }, el('button', { type: 'button', textContent: 'Preview the military look', onclick() { box.close(); play() } })),
      el('p', { className: 'quiet' }, 'Plane positions: adsb.fi, with adsb.lol (ODbL) and OpenSky as backups. Routes and aircraft: adsbdb.com. Coast: Office for National Statistics, Open Government Licence v3.0, contains OS data © Crown copyright and database right 2024. Towns: GeoNames, CC BY 4.0. Airfields: OurAirports.'))
    box.showModal()
  }
  return { nav, openSettings }
}
