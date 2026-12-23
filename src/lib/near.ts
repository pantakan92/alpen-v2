import type { Day, LatLng } from '../data'
import { NEAR, TOWNS, type NearKind, type NearSpot, type Town } from '../data/near'
import { walkById } from '../data'
import type { TimedEvent } from './engine'
import { todayView } from './engine'
import { distance, placeCoord, walkMinutes } from './geo'
import type { State } from './store'
import { zEpoch, zParts } from './time'
import { retime } from './walkPlan'

export type OpenState = 'open' | 'soon' | 'shut' | 'unknown'
export interface NearHit { s: NearSpot; m: number; min: number; dir: string; state: OpenState; until?: string; /** extra minutes compared with walking straight to the next stop of the plan */ detour?: number }

const DIR = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ']
export function direction(a: LatLng, b: LatLng): string {
  const r = Math.PI / 180
  const y = Math.sin((b.lng - a.lng) * r) * Math.cos(b.lat * r)
  const x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lng - a.lng) * r)
  return DIR[Math.round(((Math.atan2(y, x) / r + 360) % 360) / 45) % 8]
}

/** Further than this is a ride, not a walk. */
export const WALKABLE = 2500

export function openState(s: NearSpot, now: number): { state: OpenState; until?: string } {
  const { date } = zParts(now)
  if (s.shut?.includes(date)) return { state: 'shut' }
  if (!s.open) return { state: 'unknown' }
  const from = zEpoch(date, s.open[0]), to = zEpoch(date, s.open[1])
  if (now < from) return from - now <= 45 * 60000 ? { state: 'soon', until: s.open[0] } : { state: 'shut' }
  return now < to ? { state: 'open', until: s.open[1] } : { state: 'shut' }
}

/** The closest places of one kind, shortest walk first; places known to be closed go last. */
export function nearby(kind: NearKind, at: LatLng, now: number, o: { next?: LatLng | null; relaxed?: boolean; limit?: number } = {}): NearHit[] {
  const straight = o.next ? distance(at, o.next) : 0
  return NEAR.filter((s) => s.kinds.includes(kind))
    .map((s): NearHit => {
      const m = distance(at, s)
      // a detour only means something when the next stop is itself within a walk
      const extra = o.next && straight < WALKABLE ? m + distance(s, o.next) - straight : undefined
      return { s, m, min: m < 40 ? 1 : walkMinutes(m, o.relaxed), dir: direction(at, s), ...openState(s, now), ...(extra != null ? { detour: Math.round((extra * 1.3) / (o.relaxed ? 45 : 55)) } : {}) }
    })
    .filter((h) => h.m <= WALKABLE)
    .sort((a, b) => Number(a.state === 'shut') - Number(b.state === 'shut') || a.m - b.m)
    .slice(0, o.limit ?? 6)
}

/** Only for guests or ticket holders: worth a few more minutes to a public one. */
export const guests = (s: NearSpot) => /ลูกค้า|ต้องมีบัตร/.test(s.note)
/** The one to take: open, and the least walking once the way onward is counted. */
export function pick(list: NearHit[], kind?: NearKind): NearHit | undefined {
  const cost = (h: NearHit) => Math.max(h.min, h.detour ?? h.min) + (kind === 'wc' && guests(h.s) ? 3 : 0)
  return [...list].filter((h) => h.state !== 'shut' && h.state !== 'soon').sort((a, b) => cost(a) - cost(b) || a.min - b.min)[0]
}

export interface Where { at: LatLng; name: string; next: LatLng | null; from: 'gps' | 'plan' | 'pick' }

/** Where the plan puts us right now, and where it goes next. */
export function planPlace(day: Day, now: number, st: Pick<State, 'done' | 'board' | 'planB' | 'adjust'>): Where | null {
  const v = todayView(day, now, st)
  const ev = v.current ?? v.next ?? v.events[v.events.length - 1]
  if (!ev) return null
  const spot = place(ev, now)
  if (!spot) {
    const i = v.events.findIndex((e) => e.id === ev.id)
    for (const e of [...v.events.slice(0, i).reverse(), ...v.events.slice(i + 1)]) {
      const p = e.to ? placeCoord(e.to) : null
      if (p) return { at: p, name: townOf(p)?.name ?? e.to!, next: null, from: 'plan' }
    }
    return null
  }
  return { ...spot, from: 'plan' }
}
function place(ev: TimedEvent, now: number): Omit<Where, 'from'> | null {
  if (ev.walkId) {
    const w = walkById(ev.walkId)
    if (w) {
      const stops = retime(w.walk, ev).stops
      const date = zParts(ev.s).date
      const i = Math.max(0, stops.findLastIndex((x) => zEpoch(date, x.at, x.at < '04:00') <= now))
      return { at: stops[i], name: stops[i].name, next: stops[i + 1] ?? null }
    }
  }
  const aboard = ev.depart && now >= ev.s
  const name = aboard ? ev.to : ev.from
  const p = placeCoord(name)
  return p && name ? { at: p, name, next: null } : null
}

export const townOf = (p: LatLng): Town | undefined => {
  const best = TOWNS.map((t) => ({ t, m: distance(p, t) })).sort((a, b) => a.m - b.m)[0]
  return best && best.m < 4000 ? best.t : undefined
}
export const townsFor = (day: Day): Town[] => TOWNS.filter((t) => t.cid.includes(day.cid ?? day.n))
