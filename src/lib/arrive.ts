import { walkById, type EventKind, type LatLng, type Stop } from '../data'
import { HOPS, TAIL, type HopData } from '../data/arrive'
import { LIFTS } from '../data/onward'
import { legPass, LIFT_PASS, type PassKind } from '../data/pass'
import { rideFor } from './days'
import type { TimedEvent } from './engine'
import { distance } from './geo'
import { firstLeg } from './onward'
import { decode, type Pt } from './path'

/** One vehicle on the way to a walk. */
export interface ArrLeg { ev: string; kind: EventKind; line: string; from: string; to: string; dep: string; arr: string; pl?: string; pass: PassKind; note?: string }
export interface Hop extends HopData { pts: Pt[] }
export interface Arrival {
  legs: ArrLeg[]
  /** the hop from the station to the first stop, when the two are not the same place */
  hop?: Hop
  tail?: { t: string; sub: string }
  /** the walk we come from on foot */
  before?: { id: string; title: string; m: number }
}

const vehicle = (line: string, kind: EventKind): EventKind => (/^B \d/.test(line) ? 'bus' : line === 'กระเช้า' ? 'lift' : kind === 'taxi' ? 'taxi' : 'train')
export const lineTh = (l: { line: string; kind: EventKind }) => (l.kind === 'bus' ? l.line.replace(/^B /, 'บัส ') : l.line || (l.kind === 'taxi' ? 'แท็กซี่' : l.kind === 'lift' ? 'กระเช้า' : 'รถไฟ'))

/** How we get to the first stop of a walk: every vehicle since the last place or locker we were at, and the hop at the end. */
export function arrivalOf(events: TimedEvent[], walkId: string): Arrival | null {
  const walk = walkById(walkId)?.walk
  const i = events.findIndex((e) => e.walkId === walkId)
  if (!walk || i < 0) return null
  const legs: ArrLeg[] = []
  let before: Arrival['before']
  const h = HOPS[walkId]
  for (const e of events.slice(0, i).reverse()) {
    if (e.walkId) {
      const w = walkById(e.walkId)?.walk
      if (w) before = { id: w.id, title: w.title, m: distance(w.stops[w.stops.length - 1], h?.by === 'lift' ? h.at : walk.stops[0]) }
      break
    }
    // a stop at the lockers starts a new journey
    if (e.kind === 'stay' || e.kind === 'flight' || (e.kind === 'bags' && legs.length)) break
    if (!e.depart) continue
    const moved = e.shift && e.s !== e.shift.orig.s
    const ride = rideFor(e.id)
    if (ride && !moved) legs.unshift(...ride.map((l): ArrLeg => {
      const [a, b] = [l.stops[0], l.stops[l.stops.length - 1]]
      return { ev: e.id, kind: vehicle(l.line, e.kind), line: l.line, from: a[0], to: b[0], dep: a[1], arr: b[1], ...(l.pl ? { pl: l.pl } : {}), pass: legPass(l) }
    }))
    else {
      const f = firstLeg(e)
      const pass = ride ? legPass(ride[ride.length - 1]) : 'none'
      legs.unshift({ ev: e.id, kind: e.kind, line: f.lines.join(' + '), from: e.from ?? e.title.split(' → ')[0], to: e.to ?? e.title.split(' → ').pop()!, dep: e.start, arr: e.end ?? '', ...(f.pl ? { pl: f.pl } : {}), pass })
    }
  }
  const s0 = walk.stops[0]
  const hop: Hop | undefined = h && { ...h, pts: [[h.at.lat, h.at.lng], ...(h.enc ? decode(h.enc) : []), [s0.lat, s0.lng]] }
  const lift = LIFTS[events[i].id]
  if (h?.by === 'lift' && lift) legs.push({ ev: events[i].id, kind: 'lift', line: lift.name.split(' ')[0], from: h.name, to: s0.name, dep: '', arr: '', pass: LIFT_PASS[events[i].id] ?? 'free', note: `${lift.every} · นั่ง${lift.ride}` })
  const tail = TAIL[walkId]
  if (!legs.length && !before) return null
  return { legs, ...(hop ? { hop } : {}), ...(tail ? { tail } : {}), ...(before ? { before } : {}) }
}

/** Words on the pins: where we step out, and where the walk begins. */
export function arriveTags(a: Arrival): { start?: string; from?: string } {
  const last = a.legs[a.legs.length - 1]
  const off = (l: ArrLeg) => `${l.kind === 'taxi' ? 'ลงแท็กซี่' : l.kind === 'bus' ? 'ลงบัส' : l.kind === 'lift' ? (l.arr ? 'ลงกระเช้า' : `ลง${l.line}`) : 'ลงรถไฟ'}${l.arr ? ` ${l.arr}` : ''}`
  if (!last) return { start: 'เริ่มตรงนี้' }
  if (!a.hop) return { start: a.tail ? 'เริ่มตรงนี้' : off(last) }
  if (a.hop.by === 'walk') return { from: off(last), start: 'ที่พัก' }
  const prev = a.legs[a.legs.length - 2]
  return { from: a.hop.by === 'lift' ? 'ขึ้นรถราง' : prev ? off(prev) : a.hop.name, start: off(last) }
}

/** The next departure of the hop at a time of day ("HH:MM"), the planned one first. */
export const hopTime = (h: HopData, hm: string) => h.times?.find((t) => t >= hm)
export const nearHop = (h: HopData, me: LatLng) => distance(me, h.at) < 190
export type { Stop }
