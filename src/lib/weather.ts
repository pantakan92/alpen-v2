import { lowTown, MIST_TH, mistLevel, mistOf, type Mist, type MistLevel } from './fog'
import { useSyncExternalStore } from 'react'
import type { Day } from '../data'
import { FX_DATES, FX_PLACES, FX_SAVED, FX_SAVED_AT, type DayFx } from '../data/forecast'
import { LADDER, RUNGS } from '../data/heights'
import type { ModelId } from '../data/skill'
import { blend, canShine, condense, hourNo, hoursOf, LAYERS, LEVELS, LIGHT_HOURS, really, SKY_TH, skyWord, type Hour, type Raw, type Raws } from './daylight'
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
  /** which way of scoring made these numbers */
  v?: number
  /** places and dates the last download did not bring; older numbers stand in */
  missing?: number; /** when the numbers that filled the gaps were made */ oldAt?: number
  /** weather services that did not answer in the download these numbers come from */
  lost?: ModelId[]
  error?: string
}
/** 'stay' = the hours we are there, 'day' = all daylight 08–16 */
export type Basis = 'stay' | 'day'
export const basisNow = (): Basis => getState().settings.skyBy ?? 'stay'
export type Sky = 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'

const KEY = 'alpen:fx6'
/** downloads of the versions before this one: scored differently, but newer than what came with the app */
const OLD = ['alpen:fx5', 'alpen:fx4', 'alpen:fx3', 'alpen:fx2']
/** scores of earlier downloads, to tell whether a day is getting better or worse. Scores made the old way are not comparable. */
const LOG = 'alpen:fxlog6'
/** all models weighed by last winter's record, cloud at the true height of each stop, no steps in the score, and how far one can see */
export const VERSION = 6
const TTL = 60 * 60 * 1000
/** After this the numbers are shown in grey and give no advice: two model runs have come out since. */
const STALE = 12 * 60 * 60 * 1000
/** Too old, or worked out another way than now: not to be read as today's forecast. */
export const isOld = (b: Board, now = Date.now()) => b.source === 'bundled' || b.v !== VERSION || now - b.at > STALE
export const isLoading = () => loading
/** "2 วัน" / "14 ชม." since these numbers were fetched */
export const ageTh = (b: Board, now = Date.now()) => { const h = Math.max(0, Math.round((now - b.at) / 3600_000)); return h < 1 ? 'ไม่ถึงชั่วโมง' : h < 48 ? `${h} ชม.` : `${Math.round(h / 24)} วัน` }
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
 * How open a mountain view should be, 0–100.
 * With all models at hand: the share of our time there that the sun should shine, which last winter's measurements bear out,
 * plus something back when the cloud lies above the summits, plus a lid when it wraps them or us.
 * With one model and daylight hours: cloud at our height and at the peaks decides, sunshine helps, thin high cloud hardly matters.
 * With whole-day numbers only: sunshine proves the cloud was thin or came at night, so it softens the cloud.
 */
export function viewScore(d: DayFx): number {
  const gust = Math.max(0, d.wind - 35) * 0.8
  if (d.day?.open != null) {
    // Every limit below is a slope, not a step: a point more or less in the forecast must not move the score by a whole colour.
    const { open, veil = 0, at = 0, up = 0, see = 100 } = d.day
    // high cloud gives points back, but only the sun itself lifts a day to green: that is the part last winter's measurements vouch for
    const green = open <= 64 ? 64 : 64 + (open - 64) * 2.2
    // nobody sees anything from inside a cloud, sun on the terrace is no view when the summits are wrapped, nor when falling snow hides them
    const inside = 110 - really(at)
    const peaks = up <= 55 ? 100 : up <= 80 ? 100 - (up - 55) * 1.44 : 64 - (up - 80) * 0.45
    return Math.round(Math.max(0, Math.min(100, inside, peaks, 25 + see * 0.75, Math.min(open + veil, green) - gust)))
  }
  const lit = d.day ? d.day.lit ?? 1 - d.day.shut / 100 : Math.min(1, (d.sun || 0) / 7.5)
  const s = d.day
    ? 100 - d.day.shut * 0.65 - (1 - lit) * 25 - (d.day.high ?? 0) * 0.1 - gust
    : 100 - d.cloud * (1 - lit * 0.45) * 0.5 - (1 - lit) * 40 - Math.min(18, d.snow * 2) - gust
  return Math.round(Math.max(0, Math.min(100, s)))
}
export const scoreTone = (n: number): 'go' | 'wait' | 'stop' => (n >= 65 ? 'go' : n >= 40 ? 'wait' : 'stop')
export const SCORE_TH = { go: 'น่าจะเห็นวิว', wait: 'ลุ้น', stop: 'วิวน่าจะปิด' } as const

/** Forecast points where we walk in a town: cloud hardly matters there, rain does. */
const TOWN = new Set(['Colmar', 'Bern', 'Luzern', 'Interlaken', 'Thun', 'Spiez', 'Iseltwald', 'Brienz', 'Zürich Airport', 'Lauterbrunnen'])
export function townScore(d: DayFx): number {
  const s = 100 - d.rain * 0.75 - Math.min(15, d.snow * 2) - Math.max(0, d.wind - 35) * 0.8 - (d.hi < -3 ? 10 : 0)
  return Math.round(Math.max(0, Math.min(100, s)))
}
const TOWN_TH = { go: 'เดินเมืองสบาย', wait: 'อาจเปียก', stop: 'น่าจะเปียก' } as const
export interface Rating { n: number; tone: 'go' | 'wait' | 'stop'; th: string; town: boolean; mist?: MistLevel }
/** One number for any place, judged by what we go there for. */
export function rate(place: string, d: DayFx): Rating {
  const town = TOWN.has(place)
  const n = town ? townScore(d) : viewScore(d)
  const tone = scoreTone(n)
  if (town && d.mist) return { n, tone, th: tone === 'go' ? MIST_TH[d.mist] : `${TOWN_TH[tone]} · ${MIST_TH[d.mist]}`, town, mist: d.mist }
  return { n, tone, th: town ? TOWN_TH[tone] : SCORE_TH[tone], town }
}

/** The place whose sky decides whether each plan is worth it (null = a town day, weather matters less). */
export const VIEW_PLACE: Record<number, string> = { 1: 'Mürren', 2: 'Gornergrat', 3: 'Colmar', 4: 'Oeschinensee', 5: 'Kleine Scheidegg', 6: 'Sulwald', 7: 'Iseltwald' }

let board: Board = (() => {
  try {
    const b = JSON.parse([KEY, ...OLD].map((k) => local.get(k)).find(Boolean) ?? 'null') as Board | null
    // a download scored by daylight is worth more than the plain numbers in the app, unless it is a day older; places it does not know come from the app
    return b?.fx?.Bern && b.at > bundled.at - (Object.values(b.fx.Bern).some((f) => f.day) ? 86_400_000 : 0) ? { ...b, source: 'saved', fx: { ...bundled.fx, ...b.fx } } : bundled
  } catch {
    return bundled
  }
})()
let loading = false
/** last failed try: do not ask a service that just refused on every screen we open */
let failed = 0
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
const detailed = (b: Board) => b.v === VERSION && isDaylight(b) && Object.keys(FX_PLACES).every((p) => Object.values(b.fx[p] ?? {}).some((f) => f.day)) && !!b.hours?.Bern && Object.values(b.hours.Bern).some((h) => h.some((x) => x.sun != null))

const BASE = ['temperature_2m', 'weather_code', 'cloud_cover', 'wind_speed_10m']
const RAIN = ['precipitation_probability', 'snowfall']
/** Best first. If the service ever refuses a name, the next shorter list still gives a forecast. */
const ASK = [
  [...BASE, ...RAIN, 'sunshine_duration', 'relative_humidity_2m', 'wind_gusts_10m', 'apparent_temperature', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', ...LEVELS.flatMap((l) => [`cloud_cover_${l}hPa`, `geopotential_height_${l}hPa`])],
  [...BASE, ...RAIN, 'sunshine_duration', 'wind_gusts_10m', 'apparent_temperature', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', ...LEVELS.map((l) => `cloud_cover_${l}hPa`)],
  [...BASE, ...RAIN, 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high'],
  [...BASE, 'precipitation_probability'],
]

/** The points asked of every single model: all forecast places, and the stops that lie at another height. */
const EXTRA = RUNGS.filter((g) => !Object.values(FX_PLACES).some(([a, b]) => Math.abs(a - g.lat) < 0.003 && Math.abs(b - g.lng) < 0.003))
const SPOTS: [id: string, lat: number, lng: number, m: number][] = [...Object.entries(FX_PLACES).map(([n, [a, b, m]]) => [n, a, b, m] as [string, number, number, number]), ...EXTRA.map((g) => [g.id, g.lat, g.lng, g.m] as [string, number, number, number])]
/** a stop that is itself a forecast place goes by that name */
const spotKey = (id: string) => { const g = RUNGS.find((x) => x.id === id)!; return Object.entries(FX_PLACES).find(([, [a, b]]) => Math.abs(a - g.lat) < 0.003 && Math.abs(b - g.lng) < 0.003)?.[0] ?? id }
/** model → point → its hours */
export type Others = Partial<Record<ModelId, Record<string, Raw>>>
const daysAhead = (date: string, today: string) => Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000))

/** Turn the answer of the service into days and hours of light. */
export function readForecast(rows: OM[], names: string[], others: Others = {}, today = zParts(nowMs()).date): Pick<Board, 'fx' | 'hours'> {
  const fx: Board['fx'] = {}
  const hours: NonNullable<Board['hours']> = {}
  rows.forEach((r, i) => {
    const name = names[i]
    fx[name] = {}
    hours[name] = {}
    r.daily.time.forEach((date, k) => {
      const [hi, lo] = [r.daily.temperature_2m_max[k], r.daily.temperature_2m_min[k]]
      if (!Number.isFinite(hi) || !Number.isFinite(lo) || hi == null || lo == null) return
      let list = hoursOf(name, r.hourly, date)
      // no hourly sunshine: spread the day's total over the hours that can have sun
      if (list.length && list.every((x) => x.sun == null)) {
        const share = Math.min(1, (r.daily.sunshine_duration?.[k] ?? 0) / 27000)
        list.forEach((x) => { x.sun = Math.round(canShine(hourNo(x)) * share * 60) })
      }
      if (Object.keys(others).length) {
        const of = (id: string): Raws => Object.fromEntries(MODELS.flatMap((m) => (others[m.id]?.[id] ? [[m.id, others[m.id]![id]]] : [])))
        const spots = Object.fromEntries((LADDER[name]?.rungs ?? []).map((g) => [g.id, of(spotKey(g.id))]))
        list = blend(name, list, date, { main: r.hourly, ...of(name) }, daysAhead(date, today), spots)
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
  if (!force && board.source !== 'bundled' && detailed(board) && Date.now() - board.at < (board.lost?.length ? 10 * 60_000 : TTL)) return board
  if (!force && Date.now() - failed < 60_000) return board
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
  // every model on its own, at the same time: the score is made of all of them
  const models = askModels()
  try {
    let res!: Response
    for (const vars of ASK) {
      res = await fetch(url(vars), { signal: ctrl.signal })
      if (res.status !== 400) break
    }
    if (!res.ok) throw new Error(res.status === 429 ? 'limit' : `HTTP ${res.status}`)
    const rows = (await res.json()) as OM[]
    if (!Array.isArray(rows) || rows.length !== names.length) throw new Error('format')
    let others = await models
    let lost = NEED.filter((m) => !others[m])
    if (MODELS.some((m) => !others[m.id])) {
      others = { ...others, ...(await askModels(MODELS.filter((m) => !others[m.id]))) }
      lost = NEED.filter((m) => !others[m])
    }
    // numbers made without one of the main services are not comparable with the ones on screen: keep a good recent set instead
    if (keepsOld(board, lost, Date.now())) {
      board = { ...board, error: `รอบนี้ข้อมูลจาก${lost.map(nameOf).join('และ')}โหลดไม่มา ใช้คะแนนชุดเดิมที่ครบไว้ก่อน` }
      return board
    }
    const got = readForecast(rows, names, others)
    const total = names.length * FX_DATES.length
    const missing = total - names.reduce((n, p) => n + Object.keys(got.fx[p] ?? {}).length, 0)
    if (missing > total / 2) throw new Error('empty')
    const oldAt = missing ? board.at : 0
    if (missing) keepOld(got, board)
    const by = Object.fromEntries(MODELS.flatMap((m) => (others[m.id] ? [[m.id, readModel(SCORED.flatMap((p) => (others[m.id]![p] ? [{ hourly: others[m.id]![p] }] : [])), SCORED, m.id, undefined, (p) => ({ main: rows[names.indexOf(p)].hourly, ...Object.fromEntries(MODELS.flatMap((q) => (others[q.id]?.[p] ? [[q.id, others[q.id]![p]]] : []))) }))]] : [])))
    board = { source: 'live', v: VERSION, at: Date.now(), ...got, ...(missing && { missing, oldAt }), ...(lost.length && { lost }), ...(Object.keys(by).length ? { models: { at: Date.now(), by } } : board.models && { models: board.models }) }
    save()
    if (!lost.length) remember(board)
  } catch (e) {
    failed = Date.now()
    // the free service counts requests per connection: a shared Wi-Fi can use up its share for the day
    board = { ...board, error: (e as Error)?.message === 'limit' ? 'เน็ตนี้ขอพยากรณ์ครบโควตาแล้ว ลองสลับ Wi-Fi กับเน็ตมือถือ' : 'โหลดพยากรณ์ใหม่ไม่สำเร็จ' }
  } finally {
    clearTimeout(timer)
    loading = false
    emit()
  }
  return board
}
const save = () => { local.set(KEY, JSON.stringify(board)); [...OLD, 'alpen:fxlog', 'alpen:fxlog5'].forEach((k) => local.del(k)) }

/** The score is made of these three; the American model is only shown beside them. */
const NEED: ModelId[] = ['ch', 'de', 'eu']
export const nameOf = (id: ModelId) => MODELS.find((m) => m.id === id)!.name
/** Is the set on screen complete, made the same way and not too old to stand in for a download that lacks a main service? */
export const keepsOld = (b: Board, lost: ModelId[], now: number) => lost.length > 0 && b.source !== 'bundled' && b.v === VERSION && !b.lost?.length && now - b.at < 18 * 3600_000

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
export type { ModelId }
export interface Models { at: number; /** model → forecast point → date → score by the hours we are there and by all daylight */ by: Partial<Record<ModelId, Record<string, Record<string, { stay?: number; day?: number; mist?: Mist }>>>> }
export const MODELS: { id: ModelId; name: string; org: string; ask: string[] }[] = [
  { id: 'ch', name: 'สวิส', org: 'MeteoSwiss ICON-CH', ask: ['meteoswiss_icon_seamless'] },
  { id: 'de', name: 'เยอรมนี', org: 'DWD ICON', ask: ['icon_seamless'] },
  { id: 'eu', name: 'ยุโรป', org: 'ECMWF IFS', ask: ['ecmwf_ifs025', 'ecmwf_ifs'] },
  { id: 'us', name: 'สหรัฐฯ', org: 'NOAA GFS', ask: ['gfs_seamless'] },
]
const MODEL_VARS = ['weather_code', 'cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'relative_humidity_2m', 'wind_speed_10m', 'precipitation', 'snowfall', 'sunshine_duration']
/** the Swiss model does not publish cloud by level */
const LEVEL_VARS = LEVELS.map((l) => `cloud_cover_${l}hPa`)

/** One model's score for some hours. All models are judged by the same three cloud layers, and towns by how many hours are wet. */
export function modelScore(place: string, hours: Hour[], want: number[]): number | undefined {
  const c = condense(hours, want)
  if (!c?.day) return undefined
  const wet = c.day.wet / (c.day.n ?? want.length)
  return rate(place, { hi: 5, lo: 0, ...c, rain: wet ? Math.round(40 + 55 * wet) : 5 }).n
}
export function readModel(rows: { hourly: Raw }[], names: string[], id?: ModelId, today = zParts(nowMs()).date, all?: (place: string) => Raws) {
  const out: Record<string, Record<string, { stay?: number; day?: number; mist?: Mist }>> = {}
  rows.forEach((r, i) => {
    const p = names[i]
    out[p] = {}
    for (const date of FX_DATES) {
      const flat = hoursOf(p, r.hourly, date, true)
      const h = id ? blend(p, flat, date, all?.(p) ?? { [id]: r.hourly }, daysAhead(date, today), {}, id) : flat
      const st = stayFor(p, date)
      const day = modelScore(p, h, LIGHT_HOURS)
      const stay = st ? modelScore(p, h, stayHours(st)) : day
      const mist = lowTown(p) ? mistOf(r.hourly, date) : null
      if (day != null || stay != null) out[p][date] = { ...(stay != null && { stay }), ...(day != null && { day }), ...(mist && (mist.f.length || mist.g.length) && { mist }) }
    }
  })
  return out
}
const SCORED = Object.keys(FX_PLACES).filter((p) => p !== 'Zermatt' && p !== 'Grindelwald')
/** Every model on its own for all our points. A model that does not answer in time is left out. */
async function askModels(list = MODELS): Promise<Others> {
  const col = (i: 1 | 2 | 3) => SPOTS.map((x) => x[i]).join(',')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 14_000)
  const one = async (m: (typeof MODELS)[number]) => {
    // only the American model still publishes visibility over the Alps; if it ever stops, ask again without
    const vars = m.id === 'ch' ? MODEL_VARS : [...MODEL_VARS, ...LEVEL_VARS]
    for (const [name, vars_] of m.ask.flatMap((n) => (m.id === 'us' ? [[n, [...vars, 'visibility']], [n, vars]] : [[n, vars]]) as [string, string[]][])) {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${col(1)}&longitude=${col(2)}&elevation=${col(3)}&hourly=${vars_.join(',')}&models=${name}&timezone=Europe%2FZurich&start_date=${FX_DATES[0]}&end_date=${FX_DATES[FX_DATES.length - 1]}`, { signal: ctrl.signal })
      if (res.status === 400) continue
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const rows = (await res.json()) as { hourly: Raw }[]
      if (!Array.isArray(rows) || rows.length !== SPOTS.length) throw new Error('format')
      return [m.id, Object.fromEntries(rows.map((r, i) => [SPOTS[i][0], r.hourly]))] as const
    }
    throw new Error('name')
  }
  const got = (await Promise.allSettled(list.map(one))).flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []))
  clearTimeout(timer)
  return Object.fromEntries(got)
}

/** A single hour on the same 0–100 scale as the day. */
export function hourScore(place: string, x: Hour): number {
  const c = condense([x], [hourNo(x)])!
  return rate(place, { hi: x.temp, lo: x.temp, ...c }).n
}

/** How bad one hour is at a viewpoint, by the same rules as the score: cloud around us, on the summits, falling snow and wind. Towns go by rain. */
export const hourBad = (place: string) => (TOWN.has(place) ? undefined : (x: Hour) => 100 - hourScore(place, x))

export type Agree = 'same' | 'near' | 'split' | 'one'
export interface Views { list: { id: ModelId; n: number | null; /** counts when we say they agree or not */ vote: boolean }[]; agree: Agree; spread: number; range: [number, number] }
/** Do the models tell the same story for this place and date? Null until at least two of them reach that far. */
export function modelViews(b: Board, place: string, date: string, basis: Basis = basisNow()): Views | null {
  if (!b.models) return null
  // over the Alps the American model was right about sun little more often than a coin: shown, not counted. Rain is another matter
  const list = MODELS.map((m) => ({ id: m.id, n: b.models!.by[m.id]?.[place]?.[date]?.[basis] ?? null, vote: m.id !== 'us' || TOWN.has(place) }))
  const n = list.flatMap((x) => (x.n == null || !x.vote ? [] : [x.n]))
  if (!n.length || list.filter((x) => x.n != null).length < 2) return null
  const spread = Math.max(...n) - Math.min(...n)
  const tones = new Set(n.map(scoreTone))
  return { list, spread, range: [Math.min(...n), Math.max(...n)], agree: n.length < 2 ? 'one' : tones.has('go') && tones.has('stop') ? 'split' : tones.size === 1 || spread <= 15 ? 'same' : 'near' }
}
/** "สวิสและยุโรปว่าเปิด · เยอรมนีว่าปิด": who is on which side when they disagree. */
export function sides(v: Views, town = false): string {
  const who = (f: (n: number) => boolean) => v.list.flatMap((x) => (x.n != null && x.vote && f(x.n) ? [MODELS.find((m) => m.id === x.id)!.name] : [])).join(' ')
  const [up, mid, down] = [who((n) => scoreTone(n) === 'go'), who((n) => scoreTone(n) === 'wait'), who((n) => scoreTone(n) === 'stop')]
  return [up && `${up} ว่า${town ? 'แห้ง' : 'เปิด'}`, mid && `${mid} ว่าก้ำกึ่ง`, down && `${down} ว่า${town ? 'เปียก' : 'ปิด'}`].filter(Boolean).join(' · ')
}
export const AGREE_TH: Record<Agree, string> = { same: 'ทุกโมเดลเห็นตรงกัน', near: 'โมเดลเห็นต่างกันบ้าง', split: 'โมเดลขัดกัน', one: 'มีโมเดลเดียวที่ทำนายไปถึงวันนั้น' }
/** how many of the services that count reach this date */
export const voters = (v: Views) => ({ have: v.list.filter((x) => x.vote && x.n != null).length, all: v.list.filter((x) => x.vote).length })
/** The same, but never "every model" when some have nothing for that date. */
export function agreeTh(v: Views): string {
  const { have, all } = voters(v)
  if (v.agree === 'one' || v.agree === 'split') return AGREE_TH[v.agree]
  if (v.agree === 'near') return have < all ? `${AGREE_TH.near} มีข้อมูล ${have} จาก ${all} เจ้า` : AGREE_TH.near
  return have < all ? `${have} เจ้าที่ทำนายถึงเห็นตรงกัน อีก ${all - have} ยังไม่ถึง` : `ทั้ง ${all} เจ้าเห็นตรงกัน`
}

/* ------------------------------------------------------------------ better or worse than last time */
/** `n` = score by all daylight, `s` = by the hours we are there */
export interface Snap { at: number; n: Record<string, Record<string, number>>; s?: Record<string, Record<string, number>>; /** the services it was made of */ m?: string }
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
const madeOf = (b: Board) => (b.models ? MODELS.filter((m) => b.models!.by[m.id]).map((m) => m.id).join() : undefined)
const scores = (b: Board): Snap => ({ at: b.at, m: madeOf(b), n: table(b, 'day'), s: table(b, 'stay') })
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
  const now = madeOf(b)
  // a round made of other services moves the number without any change in the weather; and until 25 Dec Gornergrat was judged with the hour at Riffelberg
  const fair = (s: Snap) => (s.m ? !now || s.m === now : !(place === 'Gornergrat' && basis === 'stay' && now))
  const old = list.filter(fair).flatMap((s) => { const n = (basis === 'stay' ? s.s : s.n)?.[place]?.[date]; return b.at - s.at >= GAP && n != null ? [{ at: s.at, n }] : [] })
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

/** An installed app stays open for days: look for a newer forecast whenever it comes back to the front or online. */
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  const wake = () => { if (document.visibilityState === 'visible' && subs.size) void loadForecast() }
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', () => { failed = 0; wake() })
}

/** Temperatures for the hours the score is about; whole-day ones when the hours are not known. */
export function temps(d: DayFx): { lo: number; hi: number; feel?: number; own: boolean } {
  const [t, f] = [d.day?.t, d.day?.feel]
  return t ? { lo: t[0], hi: t[1], ...(f && { feel: f[0] }), own: true } : { lo: d.lo, hi: d.hi, own: false }
}
export const tempTh = (d: DayFx) => { const { lo, hi } = temps(d); return lo === hi ? `${hi}°` : `${lo}° ถึง ${hi}°` }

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
  const f = (st ? within(b, place, date, stayHours(st)) : b.fx[place]?.[date]) ?? FX_SAVED[place]?.[date]
  const mist = f && townMist(b, place, date, st ? stayHours(st) : LIGHT_HOURS)
  return mist ? { ...f, mist } : f
}
/** Fog where we walk, for some hours of a date. Null for summits: their score already counts the cloud at every height. */
export function townMist(b: Board, place: string, date: string, want: number[]): MistLevel | null {
  if (!TOWN.has(place) || !lowTown(place)) return null
  const got = mistLevel(want, MODELS.map((m) => b.models?.by[m.id]?.[place]?.[date]?.mist), b.hours?.[place]?.[date], b.hours?.['Mürren']?.[date])
  if (got || b.hours?.[place]?.[date]?.length) return got
  // only whole-day numbers: a fog day without sun
  const f = b.fx[place]?.[date] ?? FX_SAVED[place]?.[date]
  return f && (f.code === 45 || f.code === 48) ? (f.sun < 2 ? 'fog' : 'risk') : null
}
export const dayRate = (b: Board, d: Day): Rating | null => {
  const p = VIEW_PLACE[d.cid ?? d.n]
  const fx = fxFor(b, p, d.date)
  return fx ? rate(p, fx) : null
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
  const safer = here?.agree === 'split' && !!there?.list.every((x) => x.n == null || !x.vote || x.n >= 65)
  const known = there?.list.filter((x) => x.n != null && x.vote).length ?? 0
  /** who says the other date is clear; a model that does not reach that far has no vote */
  const backers = known >= 3 ? `ทั้ง ${known} โมเดลที่ใช้คิดคะแนน` : `${known} โมเดลที่ทำนายไปถึงแล้ว`
  // Colmar has to hold up too: the date it would move to, and what the services say about rain there
  const wetDay = swapped ? B : A
  const cv = modelViews(b, 'Colmar', wetDay)
  const doubt = !!cv && (cv.agree === 'split' || cv.spread >= 35)
  const risk = doubt ? `Colmar วันที่ ${wetDay.slice(8)} แต่ละเจ้าให้ ${cv!.range.join('–')} ยังไม่ชัดว่าฝนตกไหม เตรียมร่ม` : (swapped ? c28 : c27) < 65 ? `Colmar วันที่ ${wetDay.slice(8)} อาจเปียก เตรียมร่ม` : null
  const split = !safer && (here?.agree === 'split' || there?.agree === 'split')
  return { d27, d28, c27, c28, views, safer, backers, split, risk, plain: Math.round(plain / 2), traded: Math.round(traded / 2), gain, better: swapOpen(today) && gain >= 15 && up >= 10, sure: Math.abs(gain) >= 35 && !split && !doubt }
}
