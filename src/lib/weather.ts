import { useSyncExternalStore } from 'react'
import type { Day } from '../data'
import { FX_DATES, FX_PLACES, FX_SAVED, FX_SAVED_AT, type DayFx } from '../data/forecast'
import { daylight, LAYERS, LEVELS, SKY_TH, skyWord, type Hour, type Raw } from './daylight'
import { can } from './env'
import { local } from './safe'
import { getState } from './store'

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
  error?: string
}
export type Sky = 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'

const KEY = 'alpen:fx3'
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
  const lit = d.day?.lit ?? Math.min(1, (d.sun || 0) / 7.5)
  const s = d.day
    ? 100 - d.day.shut * 0.65 - (1 - lit) * 25 - (d.day.high ?? 0) * 0.1 - gust
    : 100 - d.cloud * (1 - lit * 0.45) * 0.5 - (1 - lit) * 40 - Math.min(18, d.snow * 2) - gust
  return Math.round(Math.max(0, Math.min(100, s)))
}
export const scoreTone = (n: number): 'go' | 'wait' | 'stop' => (n >= 65 ? 'go' : n >= 40 ? 'wait' : 'stop')
export const SCORE_TH = { go: 'น่าจะเห็นวิว', wait: 'ลุ้น', stop: 'วิวน่าจะปิด' } as const

/** Forecast points where we walk in a town: cloud hardly matters there, rain does. */
const TOWN = new Set(['Colmar', 'Bern', 'Luzern', 'Interlaken'])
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
    // fx2 is the download of the version before this one: still newer than what came with the app
    const b = JSON.parse(local.get(KEY) ?? local.get('alpen:fx2') ?? 'null') as Board | null
    return b?.fx?.Bern && b.at > bundled.at ? { ...b, source: 'saved' } : bundled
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

const BASE = ['temperature_2m', 'weather_code', 'cloud_cover', 'wind_speed_10m']
const RAIN = ['precipitation_probability', 'snowfall']
/** Best first. If the service ever refuses a name, the next shorter list still gives a forecast. */
const ASK = [
  [...BASE, ...RAIN, 'sunshine_duration', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', ...LEVELS.map((l) => `cloud_cover_${l}hPa`)],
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
      const got = daylight(name, r.hourly, date)
      if (!got || !Number.isFinite(hi) || !Number.isFinite(lo) || hi == null || lo == null) return
      const whole = Math.round((r.daily.sunshine_duration?.[k] ?? 0) / 360) / 10
      const f: DayFx = { hi: Math.round(hi), lo: Math.round(lo), ...got.fx }
      // no hourly sunshine: the sun only shines in daylight anyway, so the day's total will do
      if (!Number.isFinite(f.sun)) { f.sun = whole; f.day!.lit = Math.round(Math.min(1, whole / 7.5) * 100) / 100 }
      fx[name][date] = f
      hours[name][date] = got.hours
    })
  })
  return { fx, hours }
}

export async function loadForecast(force = false): Promise<Board> {
  if (loading || !can.net || getState().settings.saver) return board
  // a download made before daylight scores existed is due for a new one straight away
  if (!force && board.source !== 'bundled' && isDaylight(board) && Date.now() - board.at < TTL) return board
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
    if (!Object.keys(got.fx.Bern ?? {}).length) throw new Error('empty')
    board = { source: 'live', at: Date.now(), ...got }
    local.set(KEY, JSON.stringify(board))
    local.del('alpen:fx2')
    remember(board)
  } catch (e) {
    // the free service counts requests per connection: a shared Wi-Fi can use up its share for the day
    board = { ...board, error: (e as Error)?.message === 'limit' ? 'เน็ตนี้ขอพยากรณ์ครบโควตาแล้ว ลองสลับ Wi-Fi กับเน็ตมือถือ' : 'โหลดพยากรณ์ใหม่ไม่สำเร็จ' }
  } finally {
    clearTimeout(timer)
    loading = false
    emit()
  }
  return board
}

/* ------------------------------------------------------------------ better or worse than last time */
export interface Snap { at: number; n: Record<string, Record<string, number>> }
const GAP = 3 * 60 * 60 * 1000
let log: Snap[] = (() => {
  try {
    const x = JSON.parse(local.get(LOG) ?? '[]') as Snap[]
    return Array.isArray(x) ? x.filter((s) => Number.isFinite(s?.at) && s.n) : []
  } catch {
    return []
  }
})()
const scores = (b: Board): Snap => ({ at: b.at, n: Object.fromEntries(Object.entries(b.fx).map(([p, days]) => [p, Object.fromEntries(Object.entries(days).map(([d, f]) => [d, rate(p, f).n]))])) })
/** The models run every few hours: keep one snapshot per three hours, two days' worth. */
export const addSnap = (list: Snap[], s: Snap): Snap[] => (list.length && s.at - list[list.length - 1].at < GAP ? list : [...list, s].slice(-16))
function remember(b: Board) {
  log = addSnap(log, scores(b))
  local.set(LOG, JSON.stringify(log))
}

export interface Trend { by: number; since: number; /** highest minus lowest over the snapshots */ swing: number }
/** Change against the last forecast that is at least three hours older. Null until there is one. */
export function trend(b: Board, place: string, date: string, list: Snap[] = log): Trend | null {
  const f = b.fx[place]?.[date]
  if (!f?.day) return null
  const old = list.filter((s) => b.at - s.at >= GAP && s.n[place]?.[date] != null)
  if (!old.length) return null
  const now = rate(place, f).n
  const all = [...old.map((s) => s.n[place][date]), now]
  const last = old[old.length - 1]
  return { by: now - last.n[place][date], since: last.at, swing: Math.max(...all) - Math.min(...all) }
}
/** Smaller moves than this are noise. */
export const MOVE = 6

/** What the cloud layers mean for this viewpoint, in words. Null for towns and for whole-day numbers. */
export function layerWord(b: Board, place: string, date: string) {
  const v = LAYERS[place]?.valley
  const w = skyWord(place, b.fx[place]?.[date], v ? b.fx[v]?.[date] : undefined)
  return w && { id: w, ...SKY_TH[w] }
}

export function useForecast() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => snap)
}

export const currentBoard = () => board
export const fxFor = (b: Board, place: string, date: string): DayFx | undefined => b.fx[place]?.[date] ?? FX_SAVED[place]?.[date]
export const dayScore = (b: Board, d: Day): number | null => {
  const fx = fxFor(b, VIEW_PLACE[d.cid ?? d.n], d.date)
  return fx ? rate(VIEW_PLACE[d.cid ?? d.n], fx).n : null
}

/** Compare the Zermatt day on both possible dates. Positive gain = the other date looks better. */
export function swapAdvice(b: Board, swapped: boolean) {
  const at = (date: string) => { const f = fxFor(b, 'Gornergrat', date); return f ? viewScore(f) : null }
  const [d27, d28] = [at('2026-12-27'), at('2026-12-28')]
  if (d27 == null || d28 == null) return null
  const now = swapped ? d28 : d27
  const other = swapped ? d27 : d28
  return { d27, d28, gain: other - now, better: other - now >= 15, sure: Math.abs(d28 - d27) >= 35 }
}
