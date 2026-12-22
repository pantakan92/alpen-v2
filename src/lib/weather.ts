import { useSyncExternalStore } from 'react'
import type { Day } from '../data'
import { FX_DATES, FX_PLACES, FX_SAVED, FX_SAVED_AT, type DayFx } from '../data/forecast'
import { can } from './env'
import { local } from './safe'
import { getState } from './store'

/**
 * One forecast for the whole trip: every place on every date in a single request, so days can be compared.
 * Newest first: live → last download on this phone → the forecast saved with the app.
 */
export interface Hour { t: string; temp: number; code: number; cloud: number; wind: number }
export interface Board {
  source: 'live' | 'saved' | 'bundled'
  at: number
  fx: Record<string, Record<string, DayFx>>
  hours?: Record<string, Record<string, Hour[]>>
  error?: string
}
export type Sky = 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'

const KEY = 'alpen:fx2'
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

/** How likely a mountain view is, 0–100: cloud and sunshine decide, snow and strong wind take away. */
export function viewScore(d: DayFx): number {
  const s = 100 - d.cloud * 0.5 - (1 - Math.min(1, d.sun / 7.5)) * 40 - Math.min(18, d.snow * 2) - Math.max(0, d.wind - 35) * 0.8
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
    const b = JSON.parse(local.get(KEY) ?? 'null') as Board | null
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
  daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; weather_code: number[]; precipitation_probability_max: (number | null)[]; wind_speed_10m_max: number[]; snowfall_sum: number[]; sunshine_duration: number[]; cloud_cover_mean: number[] }
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[]; cloud_cover: number[]; wind_speed_10m: number[] }
}

export async function loadForecast(force = false): Promise<Board> {
  if (loading || !can.net || getState().settings.saver) return board
  if (!force && board.source !== 'bundled' && Date.now() - board.at < TTL) return board
  if (navigator.onLine === false) {
    board = { ...board, error: 'ออฟไลน์' }
    emit()
    return board
  }
  loading = true
  emit()
  const names = Object.keys(FX_PLACES)
  const col = (i: 0 | 1 | 2) => names.map((n) => FX_PLACES[n][i]).join(',')
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${col(0)}&longitude=${col(1)}&elevation=${col(2)}`
    + '&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,wind_speed_10m_max,snowfall_sum,sunshine_duration,cloud_cover_mean'
    + '&hourly=temperature_2m,weather_code,cloud_cover,wind_speed_10m'
    + `&timezone=Europe%2FZurich&start_date=${FX_DATES[0]}&end_date=${FX_DATES[FX_DATES.length - 1]}`
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12_000)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(res.status === 429 ? 'limit' : `HTTP ${res.status}`)
    const rows = (await res.json()) as OM[]
    if (!Array.isArray(rows) || rows.length !== names.length) throw new Error('format')
    const fx: Board['fx'] = {}
    const hours: NonNullable<Board['hours']> = {}
    rows.forEach((r, i) => {
      const name = names[i]
      fx[name] = {}
      hours[name] = {}
      r.daily.time.forEach((date, k) => {
        const d = r.daily
        const row = { hi: Math.round(d.temperature_2m_max[k]), lo: Math.round(d.temperature_2m_min[k]), code: d.weather_code[k], rain: d.precipitation_probability_max[k] ?? 0, wind: Math.round(d.wind_speed_10m_max[k]), snow: Math.round(d.snowfall_sum[k] ?? 0), sun: Math.round((d.sunshine_duration[k] ?? 0) / 360) / 10, cloud: d.cloud_cover_mean[k] ?? 50 }
        if (Number.isFinite(row.hi) && Number.isFinite(row.lo)) fx[name][date] = row
      })
      r.hourly.time.forEach((t, k) => {
        const [date, hm] = [t.slice(0, 10), t.slice(11, 16)]
        if (hm < '07:00' || hm > '20:00') return
        ;(hours[name][date] ??= []).push({ t: hm, temp: Math.round(r.hourly.temperature_2m[k]), code: r.hourly.weather_code[k], cloud: r.hourly.cloud_cover[k], wind: Math.round(r.hourly.wind_speed_10m[k]) })
      })
    })
    if (!Object.keys(fx.Bern ?? {}).length) throw new Error('empty')
    board = { source: 'live', at: Date.now(), fx, hours }
    local.set(KEY, JSON.stringify(board))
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
