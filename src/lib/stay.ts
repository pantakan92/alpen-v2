import { DAYS } from '../data'
import { days } from './days'
import { getState } from './store'
import { FRAME, MINUTES, REGIONS } from '../data/regions'

/**
 * When we would really be standing at a place, so its sky can be judged for those hours instead of the whole day.
 * On its plan date (and the other half of the Zermatt/Colmar swap) that is the visit in the plan.
 * On any other date it is from the earliest arrival after leaving the bed of that night until the light goes.
 */
export interface Stay { from: string; to: string; plan: boolean }

/** The visits that make up each place, by walk id. Only those at the height that is scored: Riffelberg lies 500 m lower and is judged on its own. */
const VISITS: Record<string, string[]> = {
  gornergrat: ['gornergrat'], oeschinen: ['oeschinensee'], jungfrau: ['kleine-scheidegg'], murren: ['murren', 'allmendhubel'], isenfluh: ['sulwald'], thun: ['thun'],
  luzern: ['luzern-town'], iseltwald: ['iseltwald'], colmar: ['eguisheim', 'colmar'],
}
/** out of the door; on the first day the train leaves the airport */
const START: Record<string, number> = { '2026-12-26': 526 }
const DUSK = 960
const PAIR = ['2026-12-27', '2026-12-28']
const min = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5))
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

const PLAN: Record<string, { cid: number; date: string; from: string; to: string }> = Object.fromEntries(REGIONS.flatMap((r) => {
  const day = DAYS.find((d) => d.n === r.cid) ?? DAYS.find((d) => d.walks.some((w) => VISITS[r.id]?.includes(w.id)))
  const evs = day?.events.filter((e) => e.kind === 'visit' && VISITS[r.id]?.some((v) => v === e.walkId || v === e.id)) ?? []
  if (!day || !evs.length) return []
  return [[r.id, { cid: day.n, date: day.date, from: evs.map((e) => e.start).sort()[0], to: evs.map((e) => e.leaveBy ?? e.end ?? e.start).sort().at(-1)! }]]
}))

export function stayOf(id: string, date: string): Stay | null {
  const p = PLAN[id]
  const now = p && days().find((d) => d.cid === p.cid)?.date
  if (p && (now === date || (!getState().swap23 && PAIR.includes(p.date) && PAIR.includes(date)))) return { from: p.from, to: p.to, plan: true }
  const fr = FRAME[date]
  const ride = fr && MINUTES[fr.from][id]
  if (ride == null) return null
  const from = Math.ceil(Math.max((START[date] ?? 450) + ride, 540) / 5) * 5
  return from > DUSK - 60 ? null : { from: hm(from), to: hm(DUSK), plan: false }
}
/** by forecast point instead of place id */
export const stayFor = (fx: string, date: string): Stay | null => { const r = REGIONS.find((x) => x.fx === fx); return r ? stayOf(r.id, date) : null }

/** The whole hours a stay covers. An hour counts when we are there for at least 20 minutes of it. */
export function stayHours(s: Stay): number[] {
  const [a, b] = [min(s.from), min(s.to)]
  const out = Array.from({ length: 14 }, (_, i) => i + 7).filter((h) => Math.min(b, h * 60 + 60) - Math.max(a, h * 60) >= 20)
  return out.length ? out : [Math.floor(a / 60)]
}
