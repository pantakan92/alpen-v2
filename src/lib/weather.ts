import { useSyncExternalStore } from 'react'
import type { Day } from '../data'
import { FX_DATES, FX_PLACES, FX_SAVED, FX_SAVED_AT, type DayFx } from '../data/forecast'
import { canShine, condense, hourNo, hoursOf, LAYERS, LEVELS, LIGHT_HOURS, SKY_TH, skyWord, type Hour, type Raw } from './daylight'
import { nowMs } from './clock'
import { can } from './env'
import { local } from './safe'
import { stayFor, stayHours } from './stay'
import { getState } from './store'
import { zParts } from './time'

/**
 * One forecast for the whole trip: every place on every date in a single request, so days can be compared.
 * Newest first: live → last download on this phone → the forecast saved with the app.
 */
export type { Hour }
export interface Board {
  source: 'live' | 'saved' | 'bundled'
  at: number
  fx: Record<string, Record<string, DayFx>>
  hours?: Record<string, Record<string, Hour[]>>
  /** the same places scored from each weather model on its own */
  models?: Models
  /** places and dates the last download did not bring; older numbers stand in */
  missing?: number
  error?: string
}
/** 'stay' = the hours we are there, 'day' = all daylight 08–16 */
export type Basis = 'stay' | 'day'
export const basisNow = (): Basis => getState().settings.skyBy ?? 'stay'
export type Sky = 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'

const KEY = 'alpen:fx4'
/** scores of earlier downloads, to tell whether a day is getting better or worse */
const LOG = 'alpen:fxlog'
const TTL = 60 * 60 * 1000
const bundled: Board = { source: 'bundled', at: FX_SAVED_AT, fx: FX_SAVED }

export function wmo(code: number): { th: string; icon: Sky } {
  if (code === 0) return { th: 'ฟ้าใส', icon: 'sun' }
  if (code <= 2) return { th: 'เมฆบางส่วน', icon: 'partly' }
  if (code === 3) return { th: 'เมฆมาก', icon: 'cloud' }
  if (code <= 48) return { th: 'หมอก', icon: 'fog' }
  if (code <= 57) return { th: 'ฝนปรอย', icon: 'rain' }
  if (code <= 67) return { th: 'ฝน', icon: 'rain' }
  if (code <= 77) return { th: 'หิมะ', icon: 'snow' }
  if (code <= 82) return { th: 'ฝนเป็นช่วง', icon: 'rain' }
  if (code <= 86) return { th: 'หิมะหนัก', icon: 'snow' }
  return { th: 'พายุ', icon: 'storm' }
}

/**
 * How likely a mountain view is, 0–100.
 * With daylight hours: cloud at our height and at the peaks decides, sunshine helps, thin high cloud hardly matters.
 * With whole-day numbers only: sunshine proves the cloud was thin or came at night, so it softens the cloud.
 */
export function viewScore(d: DayFx): number {
  const gust = Math.max(0, d.wind - 35) * 0.8
  const lit = d.day ? d.day.lit ?? 1 - d.day.shut / 100 : Math.min(1, (d.sun || 0) / 7.5)
  const s = d.day
    ? 100 - d.day.shut * 0.65 - (1 - lit) * 25 - (d.day.high ?? 0) * 0.1 - gust
    : 100 - d.cloud * (1 - lit * 0.45) * 0.5 - (1 - lit) * 40 - Math.min(18, d.snow * 2) - gust
  return Math.round(Math.max(0, Math.min(100, s)))
}
export const scoreTone = (n: number): 'go' | 'wait' | 'stop' => (n >= 65 ? 'go' : n >= 40 ? 'wait' : 'stop')
export const SCORE_TH = { go: 'น่าจะเห็นวิว', wait: 'ลุ้น', stop: 'วิวน่าจะปิด' } as const

/** Forecast points where we walk in a town: cloud hardly matters there, rain does. */
const TOWN = new Set(['Colmar', 'Bern', 'Luzern', 'Interlaken', 'Thun', 'Spiez', 'Iseltwald', 'Brienz'])
export function townScore(d: DayFx): number {
  const s = 100 - d.rain * 0.75 - Math.min(15, d.snow * 2) - Math.max(0, d.wind - 35) * 0.8 - (d.hi < -3 ? 10 : 0)
  return Math.round(Math.max(0, Math.min(100, s)))
}
const TOWN_TH = { go: 'เดินเมืองสบาย', wait: 'อาจเปียก', stop: 'น่าจะเปียก' } as const
export interface Rating { n: number; tone: 'go' | 'wait' | 'stop'; th: string; town: boolean }
/** One number for any place, judged by what we go there for. */
export function rate(place: string, d: DayFx): Rating {
  const town = TOWN.has(place)
  const n = town ? townScore(d) : viewScore(d)
  const tone = scoreTone(n)
  return { n, tone, th: town ? TOWN_TH[tone] : SCORE_TH[tone], town }
}

/** The place whose sky decides whether each plan is worth it (null = a town day, weather matters less). */
export const VIEW_PLACE: Record<number, string> = { 1: 'Gruyères', 2: 'Gornergrat', 3: 'Colmar', 4: 'Oeschinensee', 5: 'Kleine Scheidegg', 6: 'Mürren', 7: 'Rigi Kulm' }

let board: Board = (() => {
  try {
    // fx3 and fx2 are downloads of the versions before this one: still newer than what came with the app
    const b = JSON.parse(local.get(KEY) ?? local.get('alpen:fx3') ?? local.get('alpen:fx2') ?? 'null') as Board | null
    // a download scored by daylight is worth more than the plain numbers in the app, unless it is a day older; places it does not know come from the app
    return b?.fx?.Bern && b.at > bundled.at - (Object.values(b.fx.Bern).some((f) => f.day) ? 86_400_000 : 0) ? { ...b, source: 'saved', fx: { ...bundled.fx, ...b.fx } } : bundled
  } catch {
    return bundled
  }
})()
let loading = false
let snap = { board, loading }
const subs = new Set<() => void>()
const emit = () => { snap = { board, loading }; subs.forEach((f) => f()) }

interface OM {
  daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; sunshine_duration?: (number | null)[] }
  hourly: Raw
}

/** True when the numbers come from daylight hours, not from whole days. */
export const isDaylight = (b: Board) => !!b.fx.Bern && Object.values(b.fx.Bern).some((f) => f.day)

/** Downloads of earlier versions lack the hourly detail that the time-of-visit score needs, or the towns kept in reserve. */
const detailed = (b: Board) => isDaylight(b) && Object.keys(FX_PLACES).every((p) => Object.values(b.fx[p] ?? {}).some((f) => f.day)) && !!b.hours?.Bern && Object.values(b.hours.Bern).some((h) => h.some((x) => x.sun != null))

const BASE = ['temperature_2m', 'weather_code', 'cloud_cover', 'wind_speed_10m']
const RAIN = ['precipitation_probability', 'snowfall']
/** Best first. If the service ever refuses a name, the next shorter list still gives a forecast. */
const ASK = [
  [...BASE, ...RAIN, 'sunshine_duration', 'wind_gusts_10m', 'apparent_temperature', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', ...LEVELS.map((l) => `cloud_cover_${l}hPa`)],
  [...BASE, ...RAIN, 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high'],
  [...BASE, 'precipitation_probability'],
]

/** Turn the answer of the service into days and hours of light. */
export function readForecast(rows: OM[], names: string[]): Pick<Board, 'fx' | 'hours'> {
  const fx: Board['fx'] = {}
  const hours: NonNullable<Board['hours']> = {}
  rows.forEach((r, i) => {
    const name = names[i]
    fx[name] = {}
    hours[name] = {}
    r.daily.time.forEach((date, k) => {
      const [hi, lo] = [r.daily.temperature_2m_max[k], r.daily.temperature_2m_min[k]]
      if (!Number.isFinite(hi) || !Number.isFinite(lo) || hi == null || lo == null) return
      const list = hoursOf(name, r.hourly, date)
      // no hourly sunshine: spread the day's total over the hours that can have sun
      if (list.length && list.every((x) => x.sun == null)) {
        const share = Math.min(1, (r.daily.sunshine_duration?.[k] ?? 0) / 27000)
        list.forEach((x) => { x.sun = Math.round(canShine(hourNo(x)) * share * 60) })
      }
      const got = condense(list, LIGHT_HOURS)
      if (!got) return
      fx[name][date] = { hi: Math.round(hi), lo: Math.round(lo), ...got }
      hours[name][date] = list
    })
  })
  return { fx, hours }
}

export async function loadForecast(force = false): Promise<Board> {
  if (loading || !can.net || getState().settings.saver) return board
  // a download made before daylight scores existed is due for a new one straight away
  if (!force && board.source !== 'bundled' && detailed(board) && Date.now() - board.at < TTL) return board
  if (navigator.onLine === false) {
    board = { ...board, error: 'ออฟไลน์' }
    emit()
    return board
  }
  loading = true
  emit()
  const names = Object.keys(FX_PLACES)
  const col = (i: 0 | 1 | 2) => names.map((n) => FX_PLACES[n][i]).join(',')
  const url = (vars: string[]) => `https://api.open-meteo.com/v1/forecast?latitude=${col(0)}&longitude=${col(1)}&elevation=${col(2)}`
    + '&daily=temperature_2m_max,temperature_2m_min,sunshine_duration'
    + `&hourly=${vars.join(',')}`
    + `&timezone=Europe%2FZurich&start_date=${FX_DATES[0]}&end_date=${FX_DATES[FX_DATES.length - 1]}`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 15_000)
  try {
    let res!: Response
    for (const vars of ASK) {
      res = await fetch(url(vars), { signal: ctrl.signal })
      if (res.status !== 400) break
    }
    if (!res.ok) throw new Error(res.status === 429 ? 'limit' : `HTTP ${res.status}`)
    const rows = (await res.json()) as OM[]
    if (!Array.isArray(rows) || rows.length !== names.length) throw new Error('format')
    const got = readForecast(rows, names)
    const total = names.length * FX_DATES.length
    const missing = total - names.reduce((n, p) => n + Object.keys(got.fx[p] ?? {}).length, 0)
    if (missing > total / 2) throw new Error('empty')
    if (missing) keepOld(got, board)
    board = { source: 'live', at: Date.now(), ...got, ...(missing && { missing }), ...(board.models && { models: board.models }) }
    save()
    remember(board)
  } catch (e) {
    // the free service counts requests per connection: a shared Wi-Fi can use up its share for the day
    board = { ...board, error: (e as Error)?.message === 'limit' ? 'เน็ตนี้ขอพยากรณ์ครบโควตาแล้ว ลองสลับ Wi-Fi กับเน็ตมือถือ' : 'โหลดพยากรณ์ใหม่ไม่สำเร็จ' }
  } finally {
    clearTimeout(timer)
    loading = false
    emit()
  }
  // the comparison is an extra: the forecast is already on screen while it loads
  if (board.source === 'live' && !board.error) await loadModels(force)
  return board
}
const save = () => { local.set(KEY, JSON.stringify(board)); local.del('alpen:fx3'); local.del('alpen:fx2') }

/** Fill what a partial download did not bring with the numbers we had. */
export function keepOld(got: Pick<Board, 'fx' | 'hours'>, old: Board) {
  for (const p of Object.keys(FX_PLACES)) for (const d of FX_DATES) {
    if (got.fx[p]?.[d] || !old.fx[p]?.[d]) continue
    ;(got.fx[p] ??= {})[d] = old.fx[p][d]
    const h = old.hours?.[p]?.[d]
    if (h && got.hours) (got.hours[p] ??= {})[d] = h
  }
}

/* ------------------------------------------------------------------ what each model says on its own */
export type ModelId = 'ch' | 'de' | 'eu' | 'us'
export interface Models { at: number; /** model → forecast point → date → score by the hours we are there and by all daylight */ by: Partial<Record<ModelId, Record<string, Record<string, { stay?: number; day?: number }>>>> }
export const MODELS: { id: ModelId; name: string; org: string; ask: string[] }[] = [
  { id: 'ch', name: 'สวิส', org: 'MeteoSwiss ICON-CH', ask: ['meteoswiss_icon_seamless'] },
  { id: 'de', name: 'เยอรมนี', org: 'DWD ICON', ask: ['icon_seamless'] },
  { id: 'eu', name: 'ยุโรป', org: 'ECMWF IFS', ask: ['ecmwf_ifs025', 'ecmwf_ifs'] },
  { id: 'us', name: 'สหรัฐฯ', org: 'NOAA GFS', ask: ['gfs_seamless'] },
]
const MODEL_VARS = ['weather_code', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'wind_speed_10m', 'precipitation', 'snowfall', 'sunshine_duration']

/** One model's score for some hours. All models are judged by the same three cloud layers, and towns by how many hours are wet. */
export function modelScore(place: string, hours: Hour[], want: number[]): number | undefined {
  const c = condense(hours, want)
  if (!c?.day) return undefined
  const wet = c.day.wet / (c.day.n ?? want.length)
  return rate(place, { hi: 5, lo: 0, ...c, rain: wet ? Math.round(40 + 55 * wet) : 5 }).n
}
export function readModel(rows: { hourly: Raw }[], names: string[]) {
  const out: Record<string, Record<string, { stay?: number; day?: number }>> = {}
  rows.forEach((r, i) => {
    const p = names[i]
    out[p] = {}
    for (const date of FX_DATES) {
      const h = hoursOf(p, r.hourly, date, true)
      const st = stayFor(p, date)
      const day = modelScore(p, h, LIGHT_HOURS)
      const stay = st ? modelScore(p, h, stayHours(st)) : day
      if (day != null || stay != null) out[p][date] = { ...(stay != null && { stay }), ...(day != null && { day }) }
    }
  })
  return out
}
const SCORED = Object.keys(FX_PLACES).filter((p) => p !== 'Zermatt' && p !== 'Grindelwald')
async function loadModels(force: boolean) {
  if (!force && board.models && Date.now() - board.models.at < TTL) return
  const col = (i: 0 | 1 | 2) => SCORED.map((n) => FX_PLACES[n][i]).join(',')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  const one = async (m: (typeof MODELS)[number]) => {
    for (const name of m.ask) {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${col(0)}&longitude=${col(1)}&elevation=${col(2)}&hourly=${MODEL_VARS.join(',')}&models=${name}&timezone=Europe%2FZurich&start_date=${FX_DATES[0]}&end_date=${FX_DATES[FX_DATES.length - 1]}`, { signal: ctrl.signal })
      if (res.status === 400) continue
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const rows = (await res.json()) as { hourly: Raw }[]
      if (!Array.isArray(rows) || rows.length !== SCORED.length) throw new Error('format')
      return [m.id, readModel(rows, SCORED)] as const
    }
    throw new Error('name')
  }
  const got = (await Promise.allSettled(MODELS.map(one))).flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []))
  clearTimeout(timer)
  if (!got.length) return
  board = { ...board, models: { at: Date.now(), by: Object.fromEntries(got) } }
  save()
  emit()
}

/** A single hour on the same 0–100 scale as the day. */
export function hourScore(place: string, x: Hour): number {
  const c = condense([x], [hourNo(x)])!
  return rate(place, { hi: x.temp, lo: x.temp, ...c }).n
}

export type Agree = 'same' | 'near' | 'split'
export interface Views { list: { id: ModelId; n: number | null }[]; agree: Agree; spread: number }
/** Do the models tell the same story for this place and date? Null until at least two of them reach that far. */
export function modelViews(b: Board, place: string, date: string, basis: Basis = basisNow()): Views | null {
  if (!b.models) return null
  const list = MODELS.map((m) => ({ id: m.id, n: b.models!.by[m.id]?.[place]?.[date]?.[basis] ?? null }))
  const n = list.flatMap((x) => (x.n == null ? [] : [x.n]))
  if (n.length < 2) return null
  const spread = Math.max(...n) - Math.min(...n)
  const tones = new Set(n.map(scoreTone))
  return { list, spread, agree: tones.has('go') && tones.has('stop') ? 'split' : tones.size === 1 || spread <= 15 ? 'same' : 'near' }
}
/** "สวิสและยุโรปว่าเปิด · เยอรมนีว่าปิด": who is on which side when they disagree. */
export function sides(v: Views, town = false): string {
  const who = (f: (n: number) => boolean) => v.list.flatMap((x) => (x.n != null && f(x.n) ? [MODELS.find((m) => m.id === x.id)!.name] : [])).join(' ')
  const [up, mid, down] = [who((n) => scoreTone(n) === 'go'), who((n) => scoreTone(n) === 'wait'), who((n) => scoreTone(n) === 'stop')]
  return [up && `${up} ว่า${town ? 'แห้ง' : 'เปิด'}`, mid && `${mid} ว่าก้ำกึ่ง`, down && `${down} ว่า${town ? 'เปียก' : 'ปิด'}`].filter(Boolean).join(' · ')
}
export const AGREE_TH: Record<Agree, string> = { same: 'ทุกโมเดลเห็นตรงกัน', near: 'โมเดลเห็นต่างกันบ้าง', split: 'โมเดลขัดกัน' }

/* ------------------------------------------------------------------ better or worse than last time */
/** `n` = score by all daylight, `s` = by the hours we are there */
export interface Snap { at: number; n: Record<string, Record<string, number>>; s?: Record<string, Record<string, number>> }
const GAP = 3 * 60 * 60 * 1000
let log: Snap[] = (() => {
  try {
    const x = JSON.parse(local.get(LOG) ?? '[]') as Snap[]
    return Array.isArray(x) ? x.filter((s) => Number.isFinite(s?.at) && s.n) : []
  } catch {
    return []
  }
})()
const table = (b: Board, basis: Basis) => Object.fromEntries(Object.entries(b.fx).map(([p, days]) => [p, Object.fromEntries(Object.keys(days).map((d) => [d, rate(p, fxFor(b, p, d, basis)!).n]))]))
const scores = (b: Board): Snap => ({ at: b.at, n: table(b, 'day'), s: table(b, 'stay') })
/** The models run every few hours: keep one snapshot per three hours, enough for the whole trip. */
export const addSnap = (list: Snap[], s: Snap): Snap[] => (list.length && s.at - list[list.length - 1].at < GAP ? list : [...list, s].slice(-40))
function remember(b: Board) {
  log = addSnap(log, scores(b))
  local.set(LOG, JSON.stringify(log))
}

export interface Trend { by: number; since: number; /** highest minus lowest over the snapshots */ swing: number }
/** Every score we have seen for a place and date, oldest first, the current one last. */
export function history(b: Board, place: string, date: string, list: Snap[] = log, basis: Basis = basisNow()): { at: number; n: number }[] {
  const f = b.fx[place]?.[date]
  if (!f?.day) return []
  const old = list.flatMap((s) => { const n = (basis === 'stay' ? s.s : s.n)?.[place]?.[date]; return b.at - s.at >= GAP && n != null ? [{ at: s.at, n }] : [] })
  return [...old, { at: b.at, n: rate(place, fxFor(b, place, date, basis)!).n }]
}
/** Change against the last forecast that is at least three hours older. Null until there is one. */
export function trend(b: Board, place: string, date: string, list: Snap[] = log, basis: Basis = basisNow()): Trend | null {
  const h = history(b, place, date, list, basis)
  if (h.length < 2) return null
  const [last, now] = h.slice(-2)
  const all = h.map((x) => x.n)
  return { by: now.n - last.n, since: last.at, swing: Math.max(...all) - Math.min(...all) }
}
/** Smaller moves than this are noise. */
export const MOVE = 6

/** What the cloud layers mean for this viewpoint, in words. Null for towns and for whole-day numbers. */
export function layerWord(b: Board, place: string, date: string) {
  const v = LAYERS[place]?.valley
  const st = basisNow() === 'stay' ? stayFor(place, date) : null
  const at = (p: string) => (st ? within(b, p, date, stayHours(st)) : b.fx[p]?.[date])
  const w = skyWord(place, b.fx[place]?.[date]?.day && at(place), v ? at(v) : undefined)
  return w && { id: w, ...SKY_TH[w] }
}

export function useForecast() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => snap)
}

export const currentBoard = () => board
/** The forecast of a place boiled down to some hours of a date; the whole day when the hours are not known. */
function within(b: Board, place: string, date: string, want: number[]): DayFx | undefined {
  const f = b.fx[place]?.[date]
  const h = b.hours?.[place]?.[date]
  if (!f?.day || !h?.some((x) => x.sun != null)) return f
  const c = condense(h, want)
  return c ? { hi: f.hi, lo: f.lo, ...c } : f
}
/** The numbers every screen uses: judged by the hours we are there or by all daylight, as chosen on the forecast sheet. */
export function fxFor(b: Board, place: string, date: string, basis: Basis = basisNow()): DayFx | undefined {
  const st = basis === 'stay' ? stayFor(place, date) : null
  return (st ? within(b, place, date, stayHours(st)) : b.fx[place]?.[date]) ?? FX_SAVED[place]?.[date]
}
export const dayScore = (b: Board, d: Day): number | null => {
  const fx = fxFor(b, VIEW_PLACE[d.cid ?? d.n], d.date)
  return fx ? rate(VIEW_PLACE[d.cid ?? d.n], fx).n : null
}

/** The two days can trade places until the first of them has begun. */
export const swapOpen = (today: string) => today < '2026-12-27'

/**
 * Both orders of the Zermatt and Colmar days, each judged by both days together: a clear summit is not worth
 * the trade when it costs as much in Colmar. Positive gain = the other order looks better.
 */
export function swapAdvice(b: Board, swapped: boolean, today = zParts(nowMs()).date) {
  const at = (place: string, date: string) => { const f = fxFor(b, place, date); return f ? rate(place, f).n : null }
  const [A, B] = ['2026-12-27', '2026-12-28']
  const [d27, d28, c27, c28] = [at('Gornergrat', A), at('Gornergrat', B), at('Colmar', A), at('Colmar', B)]
  if (d27 == null || d28 == null || c27 == null || c28 == null) return null
  const [plain, traded] = [d27 + c28, d28 + c27]
  const gain = swapped ? plain - traded : traded - plain
  const up = swapped ? d27 - d28 : d28 - d27
  const views = { d27: modelViews(b, 'Gornergrat', A), d28: modelViews(b, 'Gornergrat', B) }
  const [here, there] = swapped ? [views.d28, views.d27] : [views.d27, views.d28]
  // every model likes the other date while they quarrel about this one: trading removes the gamble
  const safer = here?.agree === 'split' && !!there?.list.every((x) => x.n == null || x.n >= 65)
  const known = there?.list.filter((x) => x.n != null).length ?? 0
  /** who says the other date is clear; a model that does not reach that far has no vote */
  const backers = known === MODELS.length ? 'ทุกโมเดล' : `${known} โมเดลที่ทำนายไปถึงแล้ว`
  const split = !safer && (here?.agree === 'split' || there?.agree === 'split')
  return { d27, d28, c27, c28, views, safer, backers, split, plain: Math.round(plain / 2), traded: Math.round(traded / 2), gain, better: swapOpen(today) && gain >= 15 && up >= 10, sure: Math.abs(gain) >= 35 && !split }
}
