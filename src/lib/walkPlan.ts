import type { Walk } from '../data'
import type { Energy } from './store'
import type { TimedEvent } from './engine'
import { fmtClock, zEpoch, zParts } from './time'

export type Mode = 'express' | 'classic' | 'explorer' | 'easy'
export const defaultMode = (energy: Energy): Mode =>
  energy === 'relax' ? 'easy' : energy === 'explorer' ? 'explorer' : 'classic'

export function walkPlan(walk: Walk, mode: Mode) {
  const list = walk.stops.map((s, i) => ({ s, i, key: `${walk.id}:${i}` }))
    .filter(({s}) => mode === 'explorer' || s.imp === 'must'
      || (mode === 'classic' && s.imp === 'should')
      || (mode === 'easy' && /พัก|อุ่น|ห้องน้ำ/.test(s.name)))
  return { list, minutes: list.reduce((a, x) => a + (x.s.liftUrl ? 0 : x.s.walk), 0) }
}

/** When the visit starts later or gets shorter than planned, the times of its stops move and shrink with it. */
export function retime(walk: Walk, ev: TimedEvent | undefined): Walk {
  const o = ev?.shift?.orig
  if (!ev || !o || (o.s === ev.s && o.e === ev.e) || o.e <= o.s) return walk
  const date = zParts(o.s).date
  const k = Math.max(0, (ev.e - ev.s) / (o.e - o.s))
  return { ...walk, stops: walk.stops.map((x) => ({ ...x, at: fmtClock(ev.s + (zEpoch(date, x.at, x.at < '04:00') - o.s) * k), stay: k < 1 ? Math.round(x.stay * k) : x.stay })) }
}

/**
 * Where we stand on a walk: the furthest stop ticked off, and the one after it. Stops we walked past are treated as skipped.
 * The last stop is usually the first one again (the bus stop), so on its own it does not mean the walk is over.
 */
export function progress(list: { key: string }[], stops: Record<string, boolean>): { last: number; next: number } {
  const seen = list.map((x) => !!stops[x.key])
  const end = list.length - 1
  const early = seen[end] && seen.slice(0, end).filter(Boolean).length * 2 < end
  const last = (early ? seen.slice(0, end) : seen).lastIndexOf(true)
  return { last, next: last < end ? last + 1 : -1 }
}
