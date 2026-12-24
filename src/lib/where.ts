import type { Day } from '../data'
import { ROUTE_NODES } from '../data/places'
import { rideFor } from './days'
import { baseEvents, type TimedEvent } from './engine'
import { zEpoch } from './time'

/** Station names in the timetable → stops on the overview map. */
const NODE: Record<string, string> = {
  'Zürich Flughafen': 'ZRH', 'Basel SBB': 'Basel', 'Bern, Rosengarten': 'Bern', 'Bern, Bahnhof': 'Bern', 'Zermatt GGB': 'Zermatt',
  'Kandersteg, Bahnhof': 'Kandersteg', 'Blausee BE': 'Blausee', 'Interlaken Ost': 'Interlaken', 'Interlaken West': 'Interlaken', 'Lauterbrunnen BLM': 'Lauterbrunnen', 'Mürren BLM': 'Mürren', 'Mürren (Schilthornbahn)': 'Mürren', 'Lauterbrunnen, Bahnhof': 'Lauterbrunnen', 'Iseltwald, Dorfplatz': 'Iseltwald',
}
const START: Record<number, string> = { 1: 'ZRH', 2: 'Bern', 3: 'Bern', 4: 'Bern', 5: 'Interlaken', 6: 'Interlaken', 7: 'Interlaken' }
const HOPS: Record<string, [string, string]> = { 'd3-taxi1': ['Colmar', 'Eguisheim'], 'd3-taxi2': ['Eguisheim', 'Colmar'], 'd4-lift': ['Kandersteg', 'Oeschinensee'], 'd4-down': ['Oeschinensee', 'Kandersteg'] }

interface P { t: number; node: string }
const cache = new WeakMap<Day, P[]>()
function track(day: Day): P[] {
  const hit = cache.get(day)
  if (hit) return hit
  const evs = baseEvents(day)
  const out: P[] = [{ t: evs[0].s, node: START[day.cid ?? day.n] }]
  for (const e of evs) {
    const hop = HOPS[e.id]
    if (hop) out.push({ t: e.s, node: hop[0] }, { t: e.e, node: hop[1] })
    for (const leg of rideFor(e.id) ?? []) for (const [name, hm] of leg.stops) {
      const node = NODE[name] ?? name
      if (ROUTE_NODES[node]) out.push({ t: zEpoch(day.date, hm), node })
    }
  }
  out.sort((a, b) => a.t - b.t)
  cache.set(day, out)
  return out
}

/** Where the group is at a moment of the planned day, for the overview map. */
export function whereAt(day: Day, t: number): { lat: number; lng: number; ride: boolean; ev?: TimedEvent } {
  const evs = baseEvents(day)
  const ev = [...evs].reverse().find((e) => e.s <= t) ?? evs[0]
  const pts = track(day)
  const i = pts.findIndex((p) => p.t > t)
  const [a, b] = i < 0 ? [pts[pts.length - 1], pts[pts.length - 1]] : [pts[Math.max(0, i - 1)], pts[i]]
  const moving = !!ev?.depart && t < ev.e && a.node !== b.node
  const [p, q] = [ROUTE_NODES[a.node], ROUTE_NODES[b.node]]
  const k = moving && b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0
  return { lat: p[0] + (q[0] - p[0]) * k, lng: p[1] + (q[1] - p[1]) * k, ride: !!ev?.depart && t < ev.e, ev }
}
