import { FX_DATES, FX_PLACES } from '../data/forecast'
import { LIGHT_HOURS, type Raw } from './daylight'
import { local } from './safe'
import { stayFor, stayHours } from './stay'
import { basisNow } from './weather'

/**
 * The European centre runs its model 51 times from slightly different starting points. How far the runs drift apart is an honest
 * measure of how open a date still is. Asked for one place at a time, only when wanted: each request counts for many at the service.
 * The grid is about 25 km, so it speaks for the area, not for one summit. It never touches the score.
 */
export interface Runs { at: number; time: string[]; cloud: number[][]; rain: number[][] }
/** `good` clear for most of our hours, or a town that stays dry; `wet` snow or rain in at least half of them (a town: in any) */
export interface Spread { n: number; good: number; wet: number; mid: number }
const KEY = 'alpen:runs1'
const TTL = 3 * 3600_000
const store: Record<string, Runs> = (() => { try { return JSON.parse(local.get(KEY) ?? '{}') ?? {} } catch { return {} } })()

export function readRuns(h: Raw, at: number): Runs {
  const of = (v: string) => Object.keys(h).filter((k) => k === v || new RegExp(`^${v}_member\\d+$`).test(k)).sort().map((k) => (h[k] as (number | null)[]).map((x) => (x == null ? -1 : Math.round(x * 10) / 10)))
  return { at, time: h.time, cloud: of('cloud_cover'), rain: of('precipitation') }
}
export function spreadOf(r: Runs, date: string, want: number[], town: boolean): Spread | null {
  const at = (h: number) => r.time.indexOf(`${date}T${String(h).padStart(2, '0')}:00`)
  const out: Spread = { n: 0, good: 0, wet: 0, mid: 0 }
  r.cloud.forEach((c, i) => {
    const cloud = want.map((h) => c[at(h)] ?? -1)
    // amounts are stamped at the end of their hour
    const rain = want.map((h) => r.rain[i]?.[at(h + 1)] ?? -1)
    if (!want.length || [...cloud, ...rain].some((x) => x < 0)) return
    out.n++
    const wet = rain.filter((x) => x >= 0.1).length
    if (town ? wet > 0 : wet >= want.length / 2) out.wet++
    else if (town || cloud.reduce((a, b) => a + b, 0) / cloud.length <= 50) out.good++
    else out.mid++
  })
  return out.n >= 20 ? out : null
}
export const hoursFor = (place: string, date: string) => { const st = basisNow() === 'stay' ? stayFor(place, date) : null; return st ? stayHours(st) : LIGHT_HOURS }
export const savedRuns = (place: string): Runs | null => store[place] ?? null

export async function loadRuns(place: string): Promise<Runs> {
  const old = store[place]
  if (old && Date.now() - old.at < TTL) return old
  const [lat, lng, m] = FX_PLACES[place]
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  try {
    for (const model of ['ecmwf_ifs025_ensemble', 'ecmwf_ifs025']) {
      const res = await fetch(`https://ensemble-api.open-meteo.com/v1/ensemble?latitude=${lat}&longitude=${lng}&elevation=${m}&hourly=cloud_cover,precipitation&models=${model}&timezone=Europe%2FZurich&start_date=${FX_DATES[0]}&end_date=${FX_DATES[FX_DATES.length - 1]}`, { signal: ctrl.signal })
      if (res.status === 400) continue
      if (!res.ok) throw new Error(res.status === 429 ? 'limit' : `HTTP ${res.status}`)
      const got = readRuns(((await res.json()) as { hourly: Raw }).hourly, Date.now())
      if (got.cloud.length < 20 || got.cloud.length !== got.rain.length) throw new Error('format')
      store[place] = got
      // keep a few places only: each is some 100 kB
      for (const k of Object.keys(store).sort((a, b) => store[b].at - store[a].at).slice(4)) delete store[k]
      local.set(KEY, JSON.stringify(store))
      return got
    }
    throw new Error('name')
  } finally {
    clearTimeout(timer)
  }
}
