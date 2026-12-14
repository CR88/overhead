// Feet, knots and miles, or metres, km/h and km. Each returns [number, unit].
const n = v => Math.round(v).toLocaleString('en-GB')
export const height = (ft, u) => u === 'metric' ? [n(ft * 0.3048 / 10) === '0' ? n(ft * 0.3048) : n(Math.round(ft * 0.3048 / 10) * 10), 'm'] : [n(ft), 'ft']
export const speed = (kt, u) => u === 'metric' ? [n(kt * 1.852), 'km/h'] : [n(kt), 'kt']
export const distance = (km, u) => { const d = u === 'metric' ? km : km / 1.609344; return [d < 9.95 ? d.toFixed(1) : n(d), u === 'metric' ? 'km' : 'mi'] }
const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']
const WORDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
export const compass = (deg, words) => words ? WORDS[Math.round(deg / 45) % 8] : POINTS[Math.round(deg / 22.5) % 16]
export const say = ([v, unit]) => `${v} ${unit}`
