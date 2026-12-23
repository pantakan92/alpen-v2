import type { Day, LatLng } from '../data'
import { TOWNS } from '../data/near'
import { useNow } from './clock'
import { days as allDays, useDays } from './days'
import { tripStatus } from './engine'
import { distance, useGeoWhen, type Fix } from './geo'
import { planPlace, townOf } from './near'
import { routeNow } from './router'
import { useStore } from './store'
import { zEpoch } from './time'
import { useSyncExternalStore } from 'react'

/** The trip day whose page is open (a day page or one of its walks). */
export function viewedDay(r: string[] = routeNow()): number | null {
  if (r[0] === 'day') { const n = Number(r[1]); return n >= 1 && n <= 7 ? n : null }
  if (r[0] === 'walk') return allDays().find((d) => d.walks.some((w) => w.id === r[1]))?.n ?? null
  return null
}

export interface Here { at: LatLng; name: string; next: LatLng | null; via: 'gps' | 'pick' | 'plan'; acc?: number }

/** A town chosen by hand stays chosen for a while, on every sheet that asks "where are you". */
const KEEP = 40 * 60000
let picked: { id: string; day: number; ts: number } | null = null
const subs = new Set<() => void>()
export function pickTown(id: string | null, day: number) { picked = id ? { id, day, ts: Date.now() } : null; subs.forEach((f) => f()) }

export const pickedTown = (day: number) => (picked && picked.day === day && Date.now() - picked.ts < KEEP ? picked.id : null)

/** A position is only of use along the route: from home in Bangkok it says nothing. */
export const onRoute = (p: LatLng) => TOWNS.some((t) => distance(p, t) < 30_000)
export const usable = (f: Fix | null): f is Fix => !!f && Date.now() - f.ts < 5 * 60000 && f.acc <= 1500

export function resolveHere(o: { day: Day; now: number; fix: Fix | null; pick: string | null; st: Parameters<typeof planPlace>[2] }): Here | null {
  const t = o.pick ? TOWNS.find((x) => x.id === o.pick) : undefined
  if (t) return { at: { lat: t.lat, lng: t.lng }, name: t.name, next: null, via: 'pick' }
  const plan = planPlace(o.day, o.now, o.st)
  if (usable(o.fix) && onRoute(o.fix)) return { at: { lat: o.fix.lat, lng: o.fix.lng }, name: townOf(o.fix)?.name ?? 'จุดที่ยืนอยู่', next: plan?.next ?? null, via: 'gps', acc: o.fix.acc }
  return plan ? { at: plan.at, name: plan.name, next: plan.next, via: 'plan' } : null
}

/** Day, moment and place that "near me" and "take me back" work from. Before the trip: the day being read, at two in the afternoon. */
export function useHere(n?: number) {
  const real = useNow(20)
  const days = useDays()
  const s = useStore((x) => x)
  const gps = s.settings.gps
  const { fix, error } = useGeoWhen(gps)
  const p = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => picked)
  const live = tripStatus(real).day
  const day = live ?? days[(n ?? viewedDay() ?? 1) - 1]
  const now = live ? real : zEpoch(day.date, '14:00')
  const pick = p ? pickedTown(day.n) : null
  const here = resolveHere({ day, now, fix, pick, st: s })
  return { day, now, live: !!live, here, pick, gps, error, far: usable(fix) && !onRoute(fix), s }
}
