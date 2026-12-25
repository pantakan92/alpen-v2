import type { LatLng } from '../data'
import { delta } from './aim'
import { distance } from './geo'
import type { Leg, Pt } from './path'

/** Maths for walking along the drawn line. Distances are metres. */
/** The full-screen map is open: it shows arrivals itself, so no message needs to pop up over it. */
export const screen = { open: false }

const RAD = Math.PI / 180
const ll = (p: Pt): LatLng => ({ lat: p[0], lng: p[1] })

/**
 * The nearest point of a line: how far it is, where, on which piece, and how many metres from the start.
 * Where a line passes the same spot twice, `hint` (how far along we were) picks the right pass.
 */
export function nearest(pts: Pt[], me: LatLng, hint?: number): { m: number; at: Pt; seg: number; done: number } {
  const kx = 111_320 * Math.cos(me.lat * RAD), ky = 110_574
  let best = { m: Infinity, at: pts[0], seg: 0, done: 0 }
  const all: typeof best[] = []
  let sum = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = (pts[i][1] - me.lng) * kx, ay = (pts[i][0] - me.lat) * ky
    const bx = (pts[i + 1][1] - me.lng) * kx, by = (pts[i + 1][0] - me.lat) * ky
    const dx = bx - ax, dy = by - ay
    const t = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
    const m = Math.hypot(ax + dx * t, ay + dy * t)
    const l = Math.hypot(dx, dy), x = { m, at: [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t] as Pt, seg: i, done: sum + l * t }
    sum += l
    all.push(x)
    if (m < best.m) best = x
  }
  if (hint == null) return best
  return all.filter((x) => x.m <= best.m + 12).reduce((a, x) => (Math.abs(x.done - hint) < Math.abs(a.done - hint) - 1 ? x : a), best)
}
const long = (pts: Pt[]) => pts.slice(1).reduce((a, p, i) => a + distance(ll(pts[i]), ll(p)), 0)

/** Cut a leg where we stand: what is behind us, what is ahead, and how much of it is left to walk. */
export function cut(pts: Pt[], me: LatLng, hint?: number): { gone: Pt[]; left: Pt[]; m: number; off: number; at: Pt; done: number } {
  const n = nearest(pts, me, hint)
  const left: Pt[] = [n.at, ...pts.slice(n.seg + 1)]
  return { gone: [...pts.slice(0, n.seg + 1), n.at], left, m: long(left), off: n.m, at: n.at, done: n.done }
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
/** How far from the middle of a street still counts as being on it. A phone between houses is easily 15 m out. */
export const slack = (acc: number) => 30 + Math.min(60, acc) * 0.7
/**
 * Are we on the route? What lies ahead counts, so walking on early is fine; so does being in a shop beside a stop.
 * The part already behind us (`from`: first leg that still counts) does not: being there means we went back.
 * A side street closer than about 35 m cannot be told from ours: no phone is that exact in an old town.
 */
export function where(legs: Leg[], stops: LatLng[], me: LatLng & { acc: number }, from = 0): Where {
  const ahead = legs.slice(from)
  let best = { m: Infinity, at: [me.lat, me.lng] as Pt, limit: 45 }
  for (const l of ahead) { const n = nearest(l.pts, me); if (n.m < best.m) best = { m: n.m, at: n.at, limit: l.kind === 'path' ? slack(me.acc) : 90 + me.acc * 0.5 } }
  const m = Math.min(best.m, ...stops.map((s) => distance(me, s)), ...legs.slice(0, from).map((l) => nearest(l.pts, me).m))
  if (m > 3000) return { is: 'far', m }
  const spot = Math.min(...stops.slice(from).map((s) => distance(me, s)))
  if (!ahead.length || spot < 45 + me.acc * 0.3 || me.acc > 60 || best.m < best.limit) return { is: 'on' }
  return { is: 'off', m: best.m, at: best.at }
}
