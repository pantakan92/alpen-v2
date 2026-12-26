import type { Day, LatLng, Stop, Walk } from '../data'
import { walkById } from '../data'
import { LIFTS, TAXI, WAYS, WAY_OF, type Way } from '../data/onward'
import { stayById } from '../data/places'
import { rideFor, servicesFor } from './days'
import type { TimedEvent } from './engine'
import { boardAt, walkMinutes } from './geo'
import { decode, type Leg, type Pt } from './path'
import type { State } from './store'

const MIN = 60000

/** What comes after a walk: a vehicle to catch, a lift, the next place on foot, or the bed. */
export type Onward =
  | { is: 'ride'; ev: TimedEvent; meet?: TimedEvent }
  | { is: 'lift'; ev: TimedEvent; walkId?: string }
  | { is: 'walk'; ev: TimedEvent; walkId: string }
  | { is: 'stay'; ev: TimedEvent }
  /** back at the bed only to pick up the bags, then out to the station */
  | { is: 'bags'; ev: TimedEvent }

/** The step of today's plan after this one. Meeting points are kept with the ride they are for. */
export function after(events: TimedEvent[], i: number): Onward | null {
  let meet: TimedEvent | undefined
  for (const ev of events.slice(i + 1)) {
    if (ev.kind === 'meet') { meet = ev; continue }
    if (ev.depart) return { is: 'ride', ev, ...(meet ? { meet } : {}) }
    if (ev.kind === 'lift' || (LIFTS[ev.id]?.dir === 'up' && ev.walkId)) return { is: 'lift', ev, ...(ev.walkId ? { walkId: ev.walkId } : {}) }
    if (ev.kind === 'stay') return { is: 'stay', ev }
    if (ev.kind === 'bags' && WAY_OF[ev.id]?.out) return { is: 'bags', ev }
    if (ev.walkId) return { is: 'walk', ev, walkId: ev.walkId }
    // lunch beside the stop, or bags out of a locker in the station: the ride after it is still what comes next
    if (ev.id === 'd6-isenfluh' || ev.kind === 'bags') continue
    return null
  }
  return null
}
export function afterWalk(events: TimedEvent[], walkId: string): Onward | null {
  const i = events.map((e) => e.walkId).lastIndexOf(walkId)
  return i < 0 ? null : after(events, i)
}
export function afterEvent(events: TimedEvent[], id: string): Onward | null {
  const i = events.findIndex((e) => e.id === id)
  return i < 0 ? null : after(events, i)
}

/** First vehicle of a ride: its line and platform, also when another service was picked. */
export function firstLeg(ev: TimedEvent): { line?: string; pl?: string; lines: string[] } {
  const legs = ev.shift && ev.s !== ev.shift.orig.s ? undefined : rideFor(ev.id)
  if (legs) return { line: legs[0].line, pl: legs[0].pl || undefined, lines: legs.map((l) => l.line) }
  const s = servicesFor(ev.id).find(([dep]) => dep === ev.start)
  return s ? { line: s[2], pl: s[3] || undefined, lines: [s[2]] } : { lines: [] }
}
export const stopWord = (ev: { kind: string }) => (ev.kind === 'bus' ? 'ป้ายรถ' : ev.kind === 'lift' ? 'สถานีกระเช้า' : ev.kind === 'taxi' ? 'จุดนัด' : 'สถานี')

/** When we should be standing at the stop: the meeting time if there is one, else a few minutes before it leaves. */
export const bySoon = (o: Extract<Onward, { is: 'ride' }>) => Math.min(o.meet?.s ?? Infinity, o.ev.s - 5 * MIN)
export const stopAt = (o: Onward): LatLng | null => (o.is === 'ride' ? TAXI[o.ev.id]?.at ?? boardAt(o.ev) : o.is === 'lift' ? LIFTS[o.ev.id]?.at ?? null : null)

/* ---- the walks between a station and the bed ---- */
export interface WayWalk { id: string; way: Way; out: boolean; walk: Walk; list: { s: Stop; i: number; key: string }[]; legs: Leg[]; to: string }
const built = new Map<string, WayWalk>()
export function wayWalk(evId: string): WayWalk | null {
  const w = WAY_OF[evId]
  if (!w) return null
  const hit = built.get(evId)
  if (hit) return hit
  const way = WAYS[w.way]
  const out = !!w.out
  const stay = stayById(way.stay)
  const stop = (name: string, p: LatLng, note: string): Stop => ({ name, ...p, at: '', walk: Math.round(way.m / 65), stay: 0, imp: 'must', note })
  const home = stop(stay.name, way.b, out ? '' : way.hint), station = stop(way.from, way.a, out ? way.back ?? '' : '')
  const [a, b] = out ? [home, station] : [station, home]
  const mid = decode(way.enc)
  const pts: Pt[] = [[a.lat, a.lng], ...(out ? mid.reverse() : mid), [b.lat, b.lng]]
  const walk = { id: `way-${evId}`, title: b.name, subtitle: '', start: '', marks: [], stops: [a, b], totals: { walk: 0, stay: 0, buffer: 0 }, area: stay.city } as Walk
  const res: WayWalk = { id: evId, way, out, walk, list: [a, b].map((s, i) => ({ s, i, key: `way-${evId}:${i}` })), legs: [{ from: 0, to: 1, pts, m: way.m, kind: 'path' }], to: b.name }
  built.set(evId, res)
  return res
}
export const wayDone = (evId: string) => `way:${evId}`
/** On foot with bags, at an easy pace. */
export const wayMinutes = (way: Way, relaxed: boolean) => walkMinutes(way.m / 1.3, relaxed)

/** Lift down: the last moment to join the queue at the top and still make the next fixed thing. */
export function downBy(events: TimedEvent[], evId: string): { at: number; for: TimedEvent } | null {
  const lead = LIFTS[evId]?.lead
  const i = events.findIndex((e) => e.id === evId)
  if (!lead || i < 0) return null
  const ev = events.slice(i + 1).find((e) => e.depart) 
  return ev ? { at: ev.s - lead * MIN, for: ev } : null
}

/** One line about what to do when we get off this ride. */
export function offThen(day: Day, events: TimedEvent[], ev: TimedEvent, st: Pick<State, 'checks'>): string | null {
  const next = events[events.findIndex((e) => e.id === ev.id) + 1]
  if (!next) return null
  const w = wayWalk(next.id)
  if (w && !w.out && !st.checks[wayDone(next.id)]) return `เดินเข้าที่พัก ${stayById(w.way.stay).name} ราว ${wayMinutes(w.way, false)} นาที`
  if (next.depart) return `ต่อ ${firstLeg(next).line ?? next.title} ออก ${next.start}${firstLeg(next).pl ? ` ชานชาลา ${firstLeg(next).pl}` : ''}`
  if (next.walkId) { const x = walkById(next.walkId); return x ? `เดินต่อที่ ${x.walk.title}` : null }
  void day
  return next.title
}
