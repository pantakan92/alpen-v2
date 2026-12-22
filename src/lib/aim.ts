import { PEAKS, VIEWS, type View } from '../data/peaks'
import { bearing } from './window'

const R = Math.PI / 180
const EARTH = 6371000
const dist = (a: { lat: number; lng: number }, lat: number, lng: number) => {
  const h = Math.sin(((lat - a.lat) * R) / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(lat * R) * Math.sin(((lng - a.lng) * R) / 2) ** 2
  return 2 * EARTH * Math.asin(Math.sqrt(h))
}
export interface Mark { name: string; m: number; d: number; az: number; up: number }
/** Direction, distance and angle above the horizon from any spot (curvature and refraction included). */
export function markFrom(at: { lat: number; lng: number; m: number }, name: string): Mark {
  const [lat, lng, m] = PEAKS[name]
  const d = dist(at, lat, lng)
  return { name, m, d, az: bearing([at.lat, at.lng], [lat, lng]), up: Math.atan2(m - at.m - (d * d * 0.87) / (2 * EARTH), d) / R }
}
/** The viewpoint we are standing on, if any. */
export const viewNear = (p: { lat: number; lng: number }): View | undefined => VIEWS.map((v) => ({ v, d: dist(p, v.lat, v.lng) })).filter((x) => x.d < 2500).sort((a, b) => a.d - b.d)[0]?.v
/** Curated list on a known viewpoint. Elsewhere: summits that clearly rise above the horizon, where nearer hills may still hide them. */
export function marksAt(p: { lat: number; lng: number; m: number }, view?: View): Mark[] {
  if (view) return view.peaks.map((n) => markFrom(p, n)).sort((a, b) => a.az - b.az)
  return Object.keys(PEAKS).map((n) => markFrom(p, n)).filter((x) => x.d > 400 && x.d < 70_000 && x.up > 0.6).sort((a, b) => b.up - a.up).slice(0, 14).sort((a, b) => a.az - b.az)
}
/** Where the back of the phone points: compass direction and tilt, from the browser's orientation angles. */
export function aim(alpha: number, beta: number, gamma: number): { az: number; up: number } {
  const [a, b, g] = [alpha * R, beta * R, gamma * R]
  const x = -(Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g))
  const y = -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g))
  const z = -(Math.cos(b) * Math.cos(g))
  return { az: (Math.atan2(x, y) / R + 360) % 360, up: Math.asin(Math.max(-1, Math.min(1, z))) / R }
}
/** Shortest way from b to a, −180…180. */
export const delta = (a: number, b: number) => ((a - b + 540) % 360) - 180
/** Magnetic north lies this far east of true north in the Swiss Alps in the winter of 2026/27. */
export const DECLINATION = 3.4
