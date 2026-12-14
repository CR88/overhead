// Reads a position from whatever gets pasted: decimal, degrees-minutes-seconds (iPhone Compass) or a maps link.
export function parsePosition(text) {
  let t = String(text); try { t = decodeURIComponent(t) } catch {}
  let m = t.match(/(\d+)\s*°\s*(\d+)\s*[′'’]\s*(\d+(?:\.\d+)?)\s*[″"”]?\s*([NS])[\s,]+(\d+)\s*°\s*(\d+)\s*[′'’]\s*(\d+(?:\.\d+)?)\s*[″"”]?\s*([EW])/i)
  if (m) return ok((+m[1] + m[2] / 60 + m[3] / 3600) * (/s/i.test(m[4]) ? -1 : 1), (+m[5] + m[6] / 60 + m[7] / 3600) * (/w/i.test(m[8]) ? -1 : 1))
  m = t.match(/(\d+\.\d+)\s*°?\s*([NS])[\s,]+(\d+\.\d+)\s*°?\s*([EW])/i)
  if (m) return ok(m[1] * (/s/i.test(m[2]) ? -1 : 1), m[3] * (/w/i.test(m[4]) ? -1 : 1))
  m = t.match(/(-?\d{1,2}\.\d{2,})\s*°?\s*[,\s]\s*(-?\d{1,3}\.\d{2,})/)
  return m ? ok(+m[1], +m[2]) : null
}
const ok = (lat, lon) => lat > 49 && lat < 61 && lon > -9 && lon < 2.5 ? { lat: +lat.toFixed(5), lon: +lon.toFixed(5) } : null

export function gapBetween(a, b) {
  const x = (b.lon - a.lon) * 111.195 * Math.cos(a.lat * Math.PI / 180), y = (b.lat - a.lat) * 111.195
  return { km: Math.hypot(x, y), brg: (Math.atan2(x, y) * 180 / Math.PI + 360) % 360 }
}
