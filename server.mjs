// One small server: asks the plane feed, works everything out here, and shares the result with any open screen.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { makeFeeds } from './lib/feeds.mjs'
import { makeLookups } from './lib/lookups.mjs'
import { makeTracker } from './lib/tracker.mjs'

const ROOT = import.meta.dirname, PUB = path.join(ROOT, 'public')
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png' }
const HEAD = { 'Content-Security-Policy': "default-src 'self'; img-src 'self' data:", 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' }
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return d } }
const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(v, null, 1)); fs.renameSync(f + '.tmp', f) }

export function start({ port = 4620, dir = ROOT, fetch = globalThis.fetch } = {}) {
  const at = f => path.join(dir, f)
  const config = { nearMiles: 15, ...readJson(at('config.local.json'), null) }
  if (!(config.lat && config.lon)) throw Error('config.local.json needs lat and lon')
  const look = makeLookups({ file: at('cache/lookups.json'), fetch })
  const tracker = makeTracker({ config, look, passes: readJson(at('data/passes.json'), []), onPass: savePasses })
  const getPlanes = makeFeeds({ fetch, off: readJson(at('data/feeds-off.json'), []), onOff: off => writeJson(at('data/feeds-off.json'), off) })
  function savePasses() { writeJson(at('data/passes.json'), tracker.all()) }

  const build = fs.readdirSync(PUB).map(f => fs.statSync(path.join(PUB, f)).mtimeMs).reduce((a, b) => a + b, 0).toString(36)
  const screens = new Set()
  let source = null, updated = 0, timer = null, busy = false, savedAt = Date.now()

  // ages, not clock times, so a screen with a wrong clock still knows how old the data is
  const snapshot = () => { const now = Date.now(); return { build, age: updated ? now - updated : null, source, home: { lat: config.lat, lon: config.lon, approx: !!config.approx }, nearMiles: config.nearMiles,
    wall: tracker.wall(), planes: tracker.planes(now).map(({ at, ...p }) => ({ ...p, age: now - at })), over: tracker.over().slice(0, 8) } }
  const send = (to = screens) => { const s = `data: ${JSON.stringify(snapshot())}\n\n`; for (const r of to) r.writableLength > 1e6 ? r.destroy() : r.write(s) } // drop a screen that has stopped listening

  async function tick() {
    if (busy) return
    busy = true; clearTimeout(timer)
    const began = Date.now()
    try {
      const got = await getPlanes(config, screens.size > 0)
      if (got) { source = got.source; updated = Date.now(); tracker.update(got.planes, updated) }
      else tracker.update([], Date.now())
      send()
      if (Date.now() - savedAt > 60e3) { savedAt = Date.now(); savePasses() }
    } catch (e) { console.error(new Date().toISOString(), e) }
    busy = false
    timer = setTimeout(tick, Math.max(1000, (screens.size ? 5000 : 10000) - (Date.now() - began)))
  }

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x'), host = (req.headers.host || '').replace(/:\d+$/, '')
    const reply = (code, body, type = 'application/json') => res.writeHead(code, { ...HEAD, 'Content-Type': type }).end(body)
    // only answer to this computer's own addresses, so a web page elsewhere can't reach in through a trick name
    if (!(/^[\d.]+$/.test(host) || host === 'localhost' || host.endsWith('.ts.net') || !host.includes('.'))) return reply(403, '{}')
    if (url.pathname === '/api/live') {
      res.writeHead(200, { ...HEAD, 'Content-Type': 'text/event-stream' })
      screens.add(res); req.on('close', () => screens.delete(res))
      send([res])
      if (Date.now() - updated > 4500) tick()
    } else if (url.pathname === '/api/now') reply(200, JSON.stringify(snapshot()))
    else if (url.pathname === '/api/over') reply(200, JSON.stringify(tracker.over()))
    else if (url.pathname === '/api/config' && req.method === 'POST') {
      if (!(req.headers['content-type'] || '').startsWith('application/json')) return reply(415, '{"error":"JSON only"}')
      let body = ''
      req.on('data', d => { if ((body += d).length > 2000) req.destroy() })
      req.on('end', () => {
        let c; try { c = JSON.parse(body) } catch { return reply(400, '{"error":"Not readable"}') }
        if (c.lat !== undefined || c.lon !== undefined) {
          if (!(c.lat > 49 && c.lat < 61 && c.lon > -9 && c.lon < 2.5)) return reply(400, '{"error":"That position is outside the UK."}')
          Object.assign(config, { lat: +c.lat, lon: +c.lon, approx: false })
        }
        if ([5, 10, 15, 25].includes(c.nearMiles)) config.nearMiles = c.nearMiles
        writeJson(at('config.local.json'), config)
        tracker.update([], Date.now()); send()
        reply(200, '{"ok":true}')
      })
    } else {
      const name = { '/': 'index.html', '/radar': 'radar.html' }[url.pathname] || url.pathname.slice(1)
      if (!/^[\w-]+\.\w+$/.test(name)) return reply(404, '{}')
      fs.readFile(path.join(PUB, name), (e, d) => e ? reply(404, '{}') : reply(200, d, MIME[path.extname(name)] || 'application/octet-stream'))
    }
  })
  server.listen(port, '127.0.0.1', () => console.log(new Date().toISOString(), `ready on 127.0.0.1:${port}`))
  tick()
  return { server, tick, snapshot, tracker, stop() { clearTimeout(timer); busy = true; savePasses(); server.close(); server.closeAllConnections() } }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const app = start({ port: +process.env.PORT || 4620 })
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { app.stop(); process.exit(0) })
}
