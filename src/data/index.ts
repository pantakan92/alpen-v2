import { DAY1 } from './day1'
import { DAY2, DAY3, DAY4 } from './days-a'
import { DAY5 } from './days-b'
import { DAY6 } from './day6'
import { DAY7 } from './day7'
import { EXPLORE } from './explore'
import type { Day, Walk, TripEvent } from './types'

export const DAYS: Day[] = [DAY1, DAY2, DAY3, DAY4, DAY5, DAY6, DAY7]
export const TRIP_START = '2026-12-26'
export const TRIP_END = '2027-01-01'

export const dayByN = (n: number): Day => DAYS[Math.min(Math.max(n, 1), 7) - 1]
export const dayByDate = (iso: string): Day | undefined => DAYS.find((d) => d.date === iso)

export function walkById(id: string): { walk: Walk; day: Day } | undefined {
  if (id === 'zermatt-village') id = 'zermatt-village-pm'
  for (const day of DAYS) {
    const walk = day.walks.find((w) => w.id === id)
    if (walk) return { walk, day }
  }
  const kept = EXPLORE.find((x) => x.walk.id === id)
  return kept ? { walk: kept.walk, day: DAYS[kept.day - 1] } : undefined
}

export function eventById(id: string): { ev: TripEvent; day: Day } | undefined {
  for (const day of DAYS) {
    const ev = day.events.find((e) => e.id === id)
    if (ev) return { ev, day }
  }
  return undefined
}

export { EXPLORE }
export * from './types'
