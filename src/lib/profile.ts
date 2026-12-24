import type { Day } from '../data'
import { ALT, PEAK } from '../data/elevation'
import { rideFor } from './days'
import { baseEvents } from './engine'
import { zEpoch } from './time'

export interface AltPoint { t: number; m: number; label?: string }

/** Where the group is, in metres above sea level, through the planned day. */
export function altPath(day: Day): AltPoint[] {
  const pts: AltPoint[] = []
  const add = (t: number, m: number, label?: string) => pts.push({ t, m, label })
  for (const ev of baseEvents(day)) {
    const ride = rideFor(ev.id)
    if (ride) {
      let last = -Infinity
      for (const leg of ride) for (const [name, hm] of leg.stops) {
        const m = ALT[name]
        let t = zEpoch(day.date, hm)
        if (t < last) t = last
        last = t
        if (m != null) add(t, m, name)
      }
      continue
    }
    const prev = pts[pts.length - 1]?.m ?? ALT[startPlace(day)] ?? 500
    if (ev.id === 'd3-taxi1') { add(ev.s, prev); add(ev.e, ALT.Eguisheim); continue }
    if (ev.id === 'd3-taxi2') { add(ev.s, prev); add(ev.e, ALT.Colmar); continue }
    if (ev.id === 'd4-down') { add(ev.s, prev); add(ev.e, ALT.Kandersteg); continue }
    const peak = PEAK[ev.id]
    if (peak != null) {
      const dur = ev.e - ev.s
      add(ev.s, prev)
      add(ev.s + dur * 0.35, peak, ev.title)
      if (ev.id === 'd4-lift') add(ev.e, 1600)
      else if (ev.id === 'd4-lake') add(ev.e, peak)
      else { add(ev.s + dur * 0.7, peak); add(ev.e, prev) }
    } else {
      add(ev.s, prev)
      if (ev.kind !== 'stay') add(Math.max(ev.s, ev.e), prev)
    }
  }
  return pts.sort((a, b) => a.t - b.t)
}
const startPlace = (d: Day) => ({ 1: 'Zürich Flughafen', 2: 'Bern', 3: 'Bern', 4: 'Bern', 5: 'Interlaken West', 6: 'Interlaken West', 7: 'Interlaken West' })[d.cid ?? d.n] ?? 'Bern'

export function altAt(pts: AltPoint[], t: number): number {
  if (!pts.length) return 0
  if (t <= pts[0].t) return pts[0].m
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]]
    if (t <= b.t) return b.t === a.t ? b.m : a.m + ((b.m - a.m) * (t - a.t)) / (b.t - a.t)
  }
  return pts[pts.length - 1].m
}
export const highest = (pts: AltPoint[]) => pts.reduce((a, b) => (b.m > a.m ? b : a), pts[0])
