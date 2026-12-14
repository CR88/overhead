// Distances in km, angles in degrees. All sums are done here.
const R = 6371.0088, rad = Math.PI / 180

export function dist(a, b) {
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function bearing(a, b) {
  const dLon = (b.lon - a.lon) * rad, y = Math.sin(dLon) * Math.cos(b.lat * rad)
  const x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos(dLon)
  return (Math.atan2(y, x) / rad + 360) % 360
}

export const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180)

// flat east/north km from a centre point: fine for the 100 km or so we look at
export const flat = (c, p) => ({
  x: (p.lon - c.lon) * rad * R * Math.cos((c.lat + p.lat) / 2 * rad),
  y: (p.lat - c.lat) * rad * R,
})

// degrees above the horizon, allowing for the curve of the earth
export const lookUp = (km, feet) => Math.atan2(feet * 0.0003048 - km * km / (2 * R), Math.max(km, 0.05)) / rad

// where and when a plane will be closest if it holds its course
export function closest(home, p) {
  const { x, y } = flat(home, p), v = p.gs * 1.852 / 3600
  const vx = v * Math.sin(p.trk * rad), vy = v * Math.cos(p.trk * rad)
  const secs = -(x * vx + y * vy) / (v * v)
  return { secs, km: Math.hypot(x + vx * secs, y + vy * secs) }
}

// Does this from/to make sense for where the plane is and which way it is going?
export function routeFits(p, from, to) {
  const whole = dist(from, to), done = dist(from, p), left = dist(p, to)
  if (whole < 20) return false
  if (done + left - whole > Math.max(30, Math.min(80, whole / 2), whole * 0.12)) return false
  if (p.alt < 15000 && (left < 75 && left < done && p.vr > 500 || done < 75 && done < left && p.vr < -500)) return false // climbing out of where it should be landing, or the reverse
  if (done < 75 || left < 75 || p.trk == null) return true // turning near an airport
  return turn(p.trk, bearing(p, to)) <= 60
}
