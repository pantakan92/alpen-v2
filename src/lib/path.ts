import type { LatLng, Walk } from '../data'
import { PATHS } from '../data/paths'
import { cut } from './follow'
import { distance } from './geo'

/** Real walking paths between the stops of a walk, from OpenStreetMap; straight and marked when none is known. */
export type Pt = [number, number]
export interface Leg { from: number; to: number; pts: Pt[]; m: number; kind: 'path' | 'lift' | 'guess' }

export function decode(s: string): Pt[] {
  const out: Pt[] = []
  let i = 0, a = 0, b = 0
  const next = () => {
    let r = 0, h = 0, c: number
    do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << h; h += 5 } while (c >= 32)
    return r & 1 ? ~(r >> 1) : r >> 1
  }
  while (i < s.length) { a += next(); b += next(); out.push([a / 1e5, b / 1e5]) }
  return out
}

const same = (p: LatLng, q: LatLng) => Math.abs(p.lat - q.lat) < 2e-5 && Math.abs(p.lng - q.lng) < 2e-5
const cache = new Map<string, Leg>()

export function leg(w: Walk, from: number, to: number): Leg {
  const key = `${w.id}:${from}-${to}`
  const hit = cache.get(key)
  if (hit) return hit
  const [a, b] = [w.stops[from], w.stops[to]]
  let out: Leg | null = null
  if (!b.liftUrl) {
    // the way back is often the way there: use the same path the other way round
    const pool: [Record<string, [number, string]> | undefined, Walk][] = [[PATHS[w.id], w]]
    for (const [paths, ww] of pool) for (const [k, [m, enc]] of Object.entries(paths ?? {})) {
      const [x, y] = k.split('-').map(Number)
      if (same(ww.stops[x], a) && same(ww.stops[y], b)) { out = { from, to, pts: decode(enc), m, kind: 'path' }; break }
      if (!out && same(ww.stops[y], a) && same(ww.stops[x], b)) out = { from, to, pts: decode(enc).reverse(), m, kind: 'path' }
    }
    // Oeschinensee gondola base ↔ Kandersteg station is the morning walk of the walk next door
    if (!out && w.id === 'oeschinensee' && from === 5) { const p = PATHS.kandersteg['0-2']; out = { from, to, pts: decode(p[1]).reverse(), m: p[0], kind: 'path' } }
  }
  // stops left out in a shorter mode: the way still runs past them
  if (!out && !b.liftUrl && to - from > 1) {
    const parts = Array.from({ length: to - from }, (_, k) => leg(w, from + k, from + k + 1))
    if (parts.every((l) => l.kind === 'path')) out = { from, to, pts: parts.flatMap((l) => l.pts), m: parts.reduce((s, l) => s + l.m, 0), kind: 'path' }
  }
  const straight: Pt[] = [[a.lat, a.lng], [b.lat, b.lng]]
  out = out ? { ...out, pts: [straight[0], ...out.pts, straight[1]] } : { from, to, pts: straight, m: Math.round(distance(a, b)), kind: b.liftUrl ? 'lift' : 'guess' }
  cache.set(key, out)
  return out
}

export const legsOf = (w: Walk, list: { i: number }[]): Leg[] => list.slice(1).map((x, k) => leg(w, list[k].i, x.i))
export const metres = (legs: Leg[]) => legs.reduce((a, l) => a + (l.kind === 'lift' ? 0 : l.m), 0)
export const fmtM = (m: number) => (m >= 950 ? `${(m / 1000).toFixed(1)} กม.` : `${Math.max(10, Math.round(m / 10) * 10)} ม.`)

const D = (p: Pt, q: Pt) => distance({ lat: p[0], lng: p[1] }, { lat: q[0], lng: q[1] })
/** Point at a share (0–1) of a line. */
export function along(pts: Pt[], t: number): Pt {
  const seg = pts.slice(1).map((p, i) => D(pts[i], p))
  let left = seg.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, t))
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] && seg[i] > 0) { const k = left / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k] }
    left -= seg[i]
  }
  return pts[pts.length - 1]
}
/** Metres still to walk on this leg from where the phone is, the same sum as on the full-screen map; null when the phone is well off the path. */
export function remaining(l: Leg, me: LatLng): number | null {
  const c = cut(l.pts, me)
  return c.off >= 150 ? null : c.m + (c.off > 25 ? c.off : 0)
}
