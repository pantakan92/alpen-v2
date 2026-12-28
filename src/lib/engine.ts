import type { Day, TripEvent } from '../data'
import { days } from './days'
import { PLAN_B, planStepsForDay } from '../data/planb'
import type { State } from './store'
import { addDays, daysBetween, toMin, zEpoch, zParts } from './time'
import { applyAdjust, type Shifted } from './replan'

export type Phase = 'pre' | 'trip' | 'post'

export interface TripStatus {
  phase: Phase
  day?: Day
  /** days until trip start (pre) */
  daysToGo: number
  zDate: string
  zMin: number
}

/** Late-night (before 04:00) still belongs to the previous trip day. */
export function tripStatus(now: number): TripStatus {
  const p = zParts(now)
  let date = p.date
  if (p.minutes < 4 * 60) date = addDays(date, -1)
  const all = days()
  const day = all.find((d) => d.date === date)
  if (day) return { phase: 'trip', day, daysToGo: 0, zDate: p.date, zMin: p.minutes }
  // after the last day (flight 1 Jan evening) → post once 2 Jan
  if (date > all[6].date) return { phase: 'post', daysToGo: 0, zDate: p.date, zMin: p.minutes }
  return { phase: 'pre', daysToGo: daysBetween(p.date, all[0].date), zDate: p.date, zMin: p.minutes }
}

export interface TimedEvent extends TripEvent {
  s: number
  e: number
  idx: number
  planB?: boolean
  /** set when a correction moved or checked this event (see lib/replan) */
  shift?: Shifted
}

function nextDayFlag(hhmm: string) {
  return toMin(hhmm) < 4 * 60
}

export function planBEvents(day: Day, planId: string): TimedEvent[] {
  const plan = PLAN_B.find((p) => p.id === planId)
  if (!plan) return []
  const timed = planStepsForDay(plan, day.cid ?? day.n).filter(([t]) => /^\d{1,2}:\d{2}$/.test(t))
  return timed.map(([t, txt], i) => {
    const s = zEpoch(day.date, t)
    const nt = timed[i + 1]?.[0]
    const e = nt ? zEpoch(day.date, nt) : s + 90 * 60000
    return { id: `${day.n}-${planId}-${i}`, start: t, kind: 'visit', title: txt, detail: `แผน ${plan.id} · ${plan.title} · เวลาโดยประมาณ`, s, e, idx: i, planB: true }
  })
}

type PlanState = Pick<State, 'planB'> & Partial<Pick<State, 'adjust'>>

/** The day's events with times, after plan B and any re-planning corrections. */
export function timedEvents(day: Day, st?: PlanState): TimedEvent[] {
  const pb = st?.planB?.[day.n]
  if (pb) {
    const ev = planBEvents(day, pb)
    if (ev.length) return applyAdjust(ev, st?.adjust?.[day.n])
  }
  const base = baseEvents(day)
  return st?.adjust?.[day.n]?.length ? applyAdjust(base, st.adjust[day.n]) : base
}

/** The day's events exactly as planned (no plan B, no corrections). */
export function baseEvents(day: Day): TimedEvent[] {
  const list = day.events.map((ev, idx) => {
    const s = zEpoch(day.date, ev.start, nextDayFlag(ev.start) && idx > 0)
    return { ...ev, s, e: 0, idx }
  })
  list.forEach((ev, i) => {
    if (ev.end) {
      const nd = nextDayFlag(ev.end) && !nextDayFlag(ev.start)
      ev.e = zEpoch(day.date, ev.end, nd || (nextDayFlag(ev.end) && i > 0))
      if (ev.e < ev.s) ev.e += 86400000
    } else {
      const nx = list[i + 1]
      ev.e = nx ? Math.max(nx.s, ev.s + 5 * 60000) : ev.s + 60 * 60000
    }
  })
  return list
}

export type Urgency = 'green' | 'yellow' | 'orange' | 'red'
export function urgency(minLeft: number): Urgency {
  if (minLeft < 0) return 'red'
  if (minLeft <= 15) return 'orange'
  if (minLeft <= 30) return 'yellow'
  return 'green'
}

export interface TodayView {
  events: TimedEvent[]
  current?: TimedEvent
  next?: TimedEvent
  /** most recent unconfirmed departure */
  confirm?: TimedEvent
  /** the next fixed thing the group must make */
  target?: { ev: TimedEvent; leaveAt: number; label: string }
  past: Set<string>
  progress: number
  finished: boolean
  notStarted: boolean
}

/** Minutes to be on the platform before a departure. A change shorter than that has no spare time: go straight across. */
export function platformBuffer(ev: TimedEvent, events: TimedEvent[]): { min: number; change?: number } {
  const i = events.findIndex((e) => e.id === ev.id)
  const before = events[i - 1]
  const change = before && ev.kind === 'train' && before.kind === 'train' ? Math.round((ev.s - before.e) / 60000) : Infinity
  return change <= 8 ? { min: 1, change } : { min: 5 }
}

export function todayView(day: Day, now: number, st: Pick<State, 'done' | 'board' | 'planB'> & Partial<Pick<State, 'adjust'>>): TodayView {
  const events = timedEvents(day, st)
  const past = new Set<string>()
  let confirm: TimedEvent | undefined
  for (const ev of events) {
    const manual = st.done[ev.id] || st.board[ev.id]
    if (manual) {
      // boarded transit stays "current" while travelling
      if (st.board[ev.id] === 'boarded' && now < ev.e) continue
      past.add(ev.id)
      continue
    }
    if (ev.depart) {
      if (now >= ev.s && now < ev.e && now - ev.s < 15 * 60000) confirm = ev
      if (now >= ev.e) past.add(ev.id) // elapsed timetable, not a confirmed boarding
    } else if (now >= ev.e) past.add(ev.id)
  }
  const pending = events.filter((e) => !past.has(e.id))
  const current = pending.find((e) => e.s <= now)
  const next = pending.find((e) => e !== current && e.s > (current ? current.s : now - 1))
  // target: the next departure / meet in the future
  let target: TodayView['target']
  const fixed = pending.find((e) => (e.depart || e.kind === 'meet') && e.s > now && e !== current)
  if (current?.leaveBy && !current.depart) {
    const la = zEpoch(day.date, current.leaveBy)
    target = { ev: fixed ?? current, leaveAt: la, label: 'ต้องออกจากที่นี่ภายใน' }
  } else if (fixed) {
    const buffer = fixed.kind === 'meet' ? 0 : platformBuffer(fixed, events).min * 60000
    target = { ev: fixed, leaveAt: fixed.s - buffer, label: fixed.kind === 'meet' ? 'ไปถึงจุดนัดภายใน' : 'ไปถึงชานชาลาภายใน' }
  }
  const doneCount = events.filter((e) => past.has(e.id)).length
  return {
    events,
    current,
    next,
    confirm,
    target,
    past,
    progress: events.length ? doneCount / events.length : 0,
    finished: pending.length === 0,
    notStarted: !!events[0] && now < events[0].s,
  }
}

/** Morning briefing: is it before the first event of the day? */
export function isMorning(day: Day, now: number) {
  const first = zEpoch(day.date, day.events[0].start)
  return now < first
}

/** The journeys around the seven days, in absolute time (local airport times converted once). */
export interface FlightLeg { no: string; from: string; to: string; fromCity: string; toCity: string; dep: number; arr: number; depHM: string; arrHM: string; tzFrom: string; tzTo: string }
const at = (iso: string) => Date.parse(iso)
export const FLIGHT_LEGS: FlightLeg[] = [
  { no: 'SQ713', from: 'BKK', to: 'SIN', fromCity: 'กรุงเทพฯ', toCity: 'สิงคโปร์', dep: at('2026-12-25T20:00:00+07:00'), arr: at('2026-12-25T23:30:00+08:00'), depHM: '20:00', arrHM: '23:30', tzFrom: 'Asia/Bangkok', tzTo: 'Asia/Singapore' },
  { no: 'SQ346', from: 'SIN', to: 'ZRH', fromCity: 'สิงคโปร์', toCity: 'ซูริก', dep: at('2026-12-26T01:30:00+08:00'), arr: at('2026-12-26T08:00:00+01:00'), depHM: '01:30', arrHM: '08:00', tzFrom: 'Asia/Singapore', tzTo: 'Europe/Zurich' },
  { no: 'WY154', from: 'ZRH', to: 'MCT', fromCity: 'ซูริก', toCity: 'มัสกัต', dep: at('2027-01-01T20:35:00+01:00'), arr: at('2027-01-02T05:50:00+04:00'), depHM: '20:35', arrHM: '05:50', tzFrom: 'Europe/Zurich', tzTo: 'Asia/Muscat' },
  { no: 'WY817', from: 'MCT', to: 'BKK', fromCity: 'มัสกัต', toCity: 'กรุงเทพฯ', dep: at('2027-01-02T22:00:00+04:00'), arr: at('2027-01-03T06:45:00+07:00'), depHM: '22:00', arrHM: '06:45', tzFrom: 'Asia/Muscat', tzTo: 'Asia/Bangkok' },
]
export const HOME_AT = FLIGHT_LEGS[3].arr

export type Travel =
  | { kind: 'before'; leg: FlightLeg; dir: 'out' }
  | { kind: 'air'; leg: FlightLeg; dir: 'out' | 'back' }
  | { kind: 'layover'; leg: FlightLeg; prev: FlightLeg; dir: 'out' | 'back' }

/** Are we on the way there or back? Covers the flight day before the trip and the two days after it. */
export function travelNow(now: number): Travel | null {
  const [a, b, c, d] = FLIGHT_LEGS
  if (now >= a.dep - 12 * 3600000 && now < a.dep) return { kind: 'before', leg: a, dir: 'out' }
  for (const [leg, dir] of [[a, 'out'], [b, 'out'], [c, 'back'], [d, 'back']] as const) if (now >= leg.dep && now < leg.arr) return { kind: 'air', leg, dir }
  if (now >= a.arr && now < b.dep) return { kind: 'layover', leg: b, prev: a, dir: 'out' }
  if (now >= c.arr && now < d.dep) return { kind: 'layover', leg: d, prev: c, dir: 'back' }
  return null
}
