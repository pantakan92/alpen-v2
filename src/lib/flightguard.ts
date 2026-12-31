import type { Day } from '../data'
import { toAirport } from '../data/flight'
import { timedEvents } from './engine'
import { AIRPORT_BY, AIRPORT_LAST } from './home'
import type { State } from './store'
import { zEpoch } from './time'

export interface Run { dep: number; depHM: string; arr: number; arrHM: string; how: string; /** minutes left before check-in gets risky */ spare: number }
export interface Guard {
  from: string
  flight: number
  by: number; last: number
  /** the first one that can still be caught, the one after it, and the last that is safe */
  next?: Run; after?: Run; safe?: Run
  /** the plan's own ride, when it still leaves in time */
  plan?: Run
  tone: 'ok' | 'warn' | 'stop'
  /** the lake line is out: the way round through Bern */
  bern: Run[]
}
export const FLIGHT_AT = '20:35'

/** Where the last day has got to: at Interlaken until the panorama train has left, then at Luzern, then at Zürich HB. */
export function guardFrom(day: Day, now: number, st: Pick<State, 'done' | 'board' | 'planB' | 'adjust'>): string {
  if (st.planB[day.n]) return 'Interlaken West'
  const evs = timedEvents(day, st), lie = evs.find((e) => e.id === 'd7-lie'), zh = evs.find((e) => e.id === 'd7-zh')
  if (zh && (now >= zh.s || st.done['d7-zh'])) return 'Zürich HB'
  return lie && (now >= lie.s || st.done['d7-lie']) ? 'Luzern' : 'Interlaken Ost'
}

/** Pure sums on the saved timetable: nothing here asks the network. */
export function flightGuard(day: Day, now: number, from: string, planned?: string): Guard {
  const at = (hm: string) => zEpoch(day.date, hm)
  const last = at(AIRPORT_LAST)
  const runs = toAirport(from).map(([d, a, how]): Run => ({ dep: at(d), depHM: d, arr: at(a), arrHM: a, how, spare: Math.round((last - at(a)) / 60000) }))
  const ahead = runs.filter((r) => r.dep >= now)
  const good = ahead.filter((r) => r.arr <= last)
  const plan = good.find((r) => r.depHM === planned)
  const next = good[0]
  return {
    from, flight: at(FLIGHT_AT), by: at(AIRPORT_BY), last, next, after: good[1], safe: runs.filter((r) => r.arr <= last).at(-1), plan,
    bern: from === 'Interlaken Ost' ? good.filter((r) => r.how.includes('Bern')).slice(0, 4) : [],
    tone: !next && now > runs[0].dep ? 'stop' : good.length < 2 ? 'warn' : 'ok',
  }
}
