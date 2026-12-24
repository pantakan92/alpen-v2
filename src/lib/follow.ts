import type { LatLng } from '../data'
import { delta } from './aim'
import { distance } from './geo'
import type { Leg, Pt } from './path'

/** Maths for walking along the drawn line. Distances are metres. */
/** The full-screen map is open: it shows arrivals itself, so no message needs to pop up over it. */
export const screen = { open: false }

const RAD = Math.PI / 180
const ll = (p: Pt): LatLng => ({ lat: p[0], lng: p[1] })

/** The nearest point of a line: how far it is, where, and on which piece. */
export function nearest(pts: Pt[], me: LatLng): { m: number; at: Pt; seg: number } {
  const kx = 111_320 * Math.cos(me.lat * RAD), ky = 110_574
  let best = { m: Infinity, at: pts[0], seg: 0 }
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = (pts[i][1] - me.lng) * kx, ay = (pts[i][0] - me.lat) * ky
    const bx = (pts[i + 1][1] - me.lng) * kx, by = (pts[i + 1][0] - me.lat) * ky
    const dx = bx - ax, dy = by - ay
    const t = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
    const m = Math.hypot(ax + dx * t, ay + dy * t)
    if (m < best.m) best = { m, at: [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t], seg: i }
  }
  return best
}
const long = (pts: Pt[]) => pts.slice(1).reduce((a, p, i) => a + distance(ll(pts[i]), ll(p)), 0)

/** Cut a leg where we stand: what is behind us, what is ahead, and how much of it is left to walk. */
export function cut(pts: Pt[], me: LatLng): { gone: Pt[]; left: Pt[]; m: number; off: number; at: Pt } {
  const n = nearest(pts, me)
  const left: Pt[] = [n.at, ...pts.slice(n.seg + 1)]
  return { gone: [...pts.slice(0, n.seg + 1), n.at], left, m: long(left), off: n.m, at: n.at }
}

/** Degrees from north, from one point to another. */
export function bearing(a: LatLng, b: LatLng): number {
  const y = Math.sin((b.lng - a.lng) * RAD) * Math.cos(b.lat * RAD)
  const x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((b.lng - a.lng) * RAD)
  return (Math.atan2(y, x) / RAD + 360) % 360
}
const POINTS = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ']
/** Which way to go, said from where the phone points; as a compass direction when it does not know. */
export function side(to: number, heading: number | null): string {
  if (heading == null) return `ทางทิศ${POINTS[Math.round(to / 45) % 8]}`
  const d = delta(to, heading)
  return Math.abs(d) < 40 ? 'ข้างหน้า' : Math.abs(d) > 140 ? 'ข้างหลัง' : d > 0 ? 'ทางขวา' : 'ทางซ้าย'
}

export type Where = { is: 'far'; m: number } | { is: 'on' } | { is: 'off'; m: number; at: Pt }
/**
 * Are we on the route? Any part of it counts, so walking ahead or back is fine; so does being in a shop beside a stop.
 * Streets between houses throw a position off by tens of metres, so the limit grows with the phone's own doubt.
 */
export function where(legs: Leg[], stops: LatLng[], me: LatLng & { acc: number }): Where {
  const spot = Math.min(...stops.map((s) => distance(me, s)))
  let best = { m: Infinity, at: [me.lat, me.lng] as Pt, limit: 45 }
  for (const l of legs) { const n = nearest(l.pts, me); if (n.m < best.m) best = { m: n.m, at: n.at, limit: l.kind === 'path' ? 45 : 90 } }
  const m = Math.min(best.m, spot)
  if (m > 3000) return { is: 'far', m }
  if (!legs.length || spot < 70 || me.acc > 60 || best.m < best.limit + me.acc * 0.5) return { is: 'on' }
  return { is: 'off', m: best.m, at: best.at }
}
