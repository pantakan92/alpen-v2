import type { LatLng } from '../data'
import { bearing } from './follow'
import { distance } from './geo'
import type { Pt } from './path'

/**
 * Turns along a walking line, worked out on the phone from the shape of the line, so they need no connection.
 * Street names and real junctions come from the router when there is one (lib/route.ts).
 */
export interface Turn { /** metres from the start of the line */ at: number; p: Pt; /** degrees, right is positive */ a: number }
/** A junction on the way as the router names it. */
export type Mark = [lat: number, lng: number, name: string]

const ll = (p: Pt): LatLng => ({ lat: p[0], lng: p[1] })
export const cum = (pts: Pt[]): number[] => { const out = [0]; for (let i = 1; i < pts.length; i++) out.push(out[i - 1] + distance(ll(pts[i - 1]), ll(pts[i]))); return out }
export function pointAt(pts: Pt[], len: number[], m: number): Pt {
  if (m <= 0) return pts[0]
  const i = len.findIndex((x) => x >= m)
  if (i < 1) return pts[pts.length - 1]
  const k = (m - len[i - 1]) / (len[i] - len[i - 1] || 1)
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]
}
/** how much of the line before and after a corner decides its angle: long enough to ignore a wobble of a few metres */
const ARM = 12
export const swing = (a: number, b: number) => ((b - a + 540) % 360) - 180

export function turnsOf(pts: Pt[]): Turn[] {
  const len = cum(pts), end = len[len.length - 1]
  const all: Turn[] = []
  for (let i = 1; i < pts.length - 1; i++) {
    const at = len[i]
    // the first and last metres only join the pin to the street
    if (at < 10 || end - at < 12 || len[i] === len[i - 1]) continue
    const p = ll(pts[i])
    const a = swing(bearing(ll(pointAt(pts, len, at - ARM)), p), bearing(p, ll(pointAt(pts, len, at + ARM))))
    if (Math.abs(a) >= 38) all.push({ at, p: pts[i], a: Math.round(a) })
  }
  // one corner is often drawn with several points: the sharpest speaks for all within a few steps
  const out: Turn[] = []
  for (const t of [...all].sort((x, y) => Math.abs(y.a) - Math.abs(x.a))) if (!out.some((o) => Math.abs(o.at - t.at) < 14)) out.push(t)
  return out.sort((x, y) => x.at - y.at)
}

export const markOf = (t: Turn, marks: Mark[] | undefined): Mark | undefined => marks?.map((m) => ({ m, d: distance(ll(t.p), { lat: m[0], lng: m[1] }) })).filter((x) => x.d < 18).sort((x, y) => x.d - y.d)[0]?.m
/** "เลี้ยวขวา". On a mountain path, or where the router knows no junction, the way simply bends. */
export function turnTh(t: Turn, bend = false): string {
  const s = t.a > 0 ? 'ขวา' : 'ซ้าย', x = Math.abs(t.a)
  if (bend) return x > 130 ? `ทางหักกลับไปทาง${s}` : `ตามทางโค้ง${s}`
  return x < 60 ? `เบี่ยง${s}` : x > 145 ? `หักกลับทาง${s}` : `เลี้ยว${s}`
}
export const nextTurns = (all: Turn[], done: number) => all.filter((t) => t.at > done - 4)
/** Close by, five metres matter; further on, ten do. */
export const near5 = (m: number) => `${m < 100 ? Math.max(5, Math.round(m / 5) * 5) : Math.round(m / 10) * 10} ม.`

/* ---- walking the wrong way ---- */
export interface Drift { /** furthest we got on this line */ peak: number; /** furthest back since */ low: number; back: boolean }
export const START: Drift = { peak: 0, low: 0, back: false }
/** Going back along the line by more than the phone's doubt means the wrong way; a few steps forward clear it. */
export function drift(d: Drift, done: number, acc: number): Drift {
  if (d.back) return done > d.low + 12 ? { peak: done, low: done, back: false } : { ...d, low: Math.min(d.low, done) }
  if (done >= d.peak) return { peak: done, low: done, back: false }
  return { peak: d.peak, low: done, back: acc <= 35 && d.peak - done > 30 + acc * 0.7 }
}
