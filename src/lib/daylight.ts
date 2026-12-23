import type { DayFx } from '../data/forecast'

/**
 * From 24 hourly rows to the part of the day that matters: 08:00–16:00, when there is light to see by.
 * Snow at 2 a.m. or rain after dinner must not cost a view or a walk any points.
 */
export const LIGHT = { from: 8, to: 16 } as const

/** What the forecast service sends for one place (arrays share one index; anything may be missing or null). */
export type Raw = { time: string[] } & Record<string, (number | null)[] | string[] | undefined>

export interface Hour {
  t: string; temp: number; code: number; cloud: number; wind: number
  /** how much of the mountain view is blocked in this hour, 0–100 */
  shut?: number
  /** chance of rain or snow, % */
  pop?: number
  /** cloud at the height where we stand and at the peaks, and the low and high layers, % */
  at?: number; up?: number; low?: number; high?: number
  /** minutes of sunshine in this hour */
  sun?: number
  /** new snow, cm */
  snow?: number
  /** strongest gust, km/h, and what the air feels like, °C */
  gust?: number; feel?: number
  fog?: boolean; wet?: boolean
}

/**
 * Which pressure level is where we stand, and which are the peaks we look at.
 * 900 hPa is about 1,000 m, 850 about 1,500 m, 800 about 1,900 m, 700 about 3,000 m, 600 about 4,200 m.
 * `valley` is the forecast point below: fog there with a clear sky here is a sea of fog.
 */
export const LAYERS: Record<string, { at: number; up: number[]; valley?: string }> = {
  'Gruyères': { at: 900, up: [850, 800] },
  'Zermatt': { at: 800, up: [700, 600] },
  'Gornergrat': { at: 700, up: [600], valley: 'Zermatt' },
  'Oeschinensee': { at: 800, up: [700], valley: 'Interlaken' },
  'Kleine Scheidegg': { at: 800, up: [700, 600], valley: 'Grindelwald' },
  'Grindelwald': { at: 850, up: [800, 700] },
  'Mürren': { at: 800, up: [700, 600], valley: 'Interlaken' },
  'Rigi Kulm': { at: 800, up: [700], valley: 'Luzern' },
}
export const LEVELS = [900, 850, 800, 700, 600]

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN)
const isFog = (code: number) => code === 45 || code === 48
const isWet = (code: number) => code >= 51

export const hourNo = (x: Hour) => Number(x.t.slice(0, 2))
/** Share of each hour in which a clear late-December sun is strong enough to count as sunshine. */
const SHINE: Record<number, number> = { 8: 0.4, 9: 0.9, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 0.7, 16: 0.2 }
export const canShine = (h: number) => SHINE[h] ?? 0

/** The hours 07–20 of one place on one date. `flat` judges the view by low/mid/high cloud only, so different models can be compared alike. */
export function hoursOf(place: string, raw: Raw, date: string, flat = false): Hour[] {
  const idx = new Map(raw.time.map((t, i) => [t, i]))
  const get = (k: string, h: number): number | undefined => {
    const v = raw[k]?.[idx.get(`${date}T${String(h).padStart(2, '0')}:00`) ?? -1]
    return fin(v) ? v : undefined
  }
  const layer = LAYERS[place]
  const out: Hour[] = []
  for (let h = 7; h <= 20; h++) {
    const [lo, mi, hi] = [get('cloud_cover_low', h), get('cloud_cover_mid', h), get('cloud_cover_high', h)]
    const all = [lo, mi, hi].filter(fin)
    const [code, wind] = [get('weather_code', h), get('wind_speed_10m', h)]
    const temp = get('temperature_2m', h) ?? (flat ? 0 : undefined)
    const cloud = get('cloud_cover', h) ?? (flat && all.length ? Math.max(...all) : undefined)
    if (temp == null || code == null || cloud == null || wind == null) continue
    // sums and chances are stamped at the end of their hour, so the hour that starts at 8 is filed under 9
    const [fall, pop, shine, gust, mm] = [get('snowfall', h + 1), get('precipitation_probability', h + 1), get('sunshine_duration', h + 1), get('wind_gusts_10m', h + 1), get('precipitation', h + 1)]
    const feel = get('apparent_temperature', h)
    const here = flat || !layer ? undefined : get(`cloud_cover_${layer.at}hPa`, h)
    const peaks = flat || !layer ? [] : layer.up.map((l) => get(`cloud_cover_${l}hPa`, h)).filter(fin)
    const known = here != null && peaks.length > 0
    let s: number
    if (known) s = Math.max(here, mean(peaks))
    // without levels: low cloud lies below a 3,000 m viewpoint and around a 1,600 m one
    else if (lo != null && mi != null) s = place === 'Gornergrat' ? mi : Math.max(lo, mi * 0.8)
    else s = cloud
    // a fog code in an hour of sunshine is mist somewhere in the grid square, not a white-out
    const fog = isFog(code) && (shine ?? 0) < 1800
    const drawn = isWet(code) || (fall ?? 0) >= 0.1 || (mm ?? 0) >= 0.1
    // the code and the amount come from one run; the chance comes from dozens. A run that paints snow others do not see counts for less
    const wet = drawn && (pop == null || pop >= 30)
    if (fog) s = 100
    if (wet) s = Math.max(s, 85)
    else if (drawn) s = Math.max(s, 55)
    const r = Math.round
    out.push({
      t: `${String(h).padStart(2, '0')}:00`, temp: r(temp), code: drawn && !wet ? 3 : code, cloud: r(cloud), wind: r(wind), shut: r(s),
      ...(pop != null && { pop: r(pop) }), ...(known && { at: fog ? 100 : r(here), up: r(mean(peaks)) }), ...(lo != null && { low: r(lo) }), ...(hi != null && { high: r(hi) }),
      ...(shine != null && { sun: r(shine / 60) }), ...(fall ? { snow: r(fall * 10) / 10 } : {}), ...(gust != null && { gust: r(gust) }), ...(feel != null && { feel: r(feel) }),
      ...(fog && { fog }), ...(wet && { wet }),
    })
  }
  return out
}

/** Boil some hours down to one set of numbers. Null when any of the wanted hours is missing. */
export function condense(hours: Hour[], want: number[]): Omit<DayFx, 'hi' | 'lo'> | null {
  const h = hours.filter((x) => want.includes(hourNo(x)))
  if (!h.length || h.length < want.length) return null
  const n = h.length
  const every = (k: 'at' | 'up' | 'low' | 'high' | 'sun') => (h.every((x) => x[k] != null) ? h.map((x) => x[k]!) : null)
  const avg = (k: 'at' | 'up' | 'low' | 'high') => { const v = every(k); return v ? Math.round(mean(v)) : undefined }
  const cloud = Math.round(mean(h.map((x) => x.cloud)))
  const sun = every('sun')?.reduce((a, b) => a + b, 0)
  const could = want.reduce((a, x) => a + canShine(x), 0) * 60
  const lit = sun != null && could >= 20 ? Math.min(1, sun / could) : undefined
  const wet = h.filter((x) => x.wet)
  const fog = h.filter((x) => x.fog).length
  const codes = wet.map((x) => (isWet(x.code) ? x.code : 73))
  const often = [...codes].sort((a, b) => codes.filter((x) => x === b).length - codes.filter((x) => x === a).length || b - a)[0]
  const code = wet.length >= Math.max(1, Math.round(n / 4)) ? often : fog >= n / 2 ? 45 : cloud < 25 && (lit ?? 1) > 0.7 ? 0 : cloud < 70 || (lit ?? 0) >= 0.4 ? 2 : 3
  const [at, up, low, high] = [avg('at'), avg('up'), avg('low'), avg('high')]
  return {
    code, cloud, snow: Math.round(h.reduce((a, x) => a + (x.snow ?? 0), 0)), wind: Math.max(...h.map((x) => x.wind)),
    rain: Math.max(0, ...h.map((x) => x.pop ?? 0)), sun: sun == null ? 0 : Math.round(sun / 6) / 10,
    day: { n, shut: Math.round(mean(h.map((x) => x.shut ?? x.cloud))), wet: wet.length, fog, ...(lit != null && { lit: Math.round(lit * 100) / 100 }), ...(at != null && up != null && { at, up }), ...(low != null && { low }), ...(high != null && { high }) },
  }
}
export const LIGHT_HOURS = Array.from({ length: LIGHT.to - LIGHT.from }, (_, i) => LIGHT.from + i)

/** One place, one date, 08–16. Returns null when the hours of daylight are not all there. */
export function daylight(place: string, raw: Raw, date: string): { fx: Omit<DayFx, 'hi' | 'lo'>; hours: Hour[] } | null {
  const hours = hoursOf(place, raw, date)
  const fx = condense(hours, LIGHT_HOURS)
  return fx && { fx, hours }
}

export type SkyWord = 'snow' | 'in' | 'peaks' | 'below' | 'high' | 'clear' | 'low' | 'mixed'
export const SKY_TH: Record<SkyWord, { th: string; more: string }> = {
  snow: { th: 'หิมะหรือฝนบังวิว', more: 'มีหิมะหรือฝนตกอย่างน้อยครึ่งหนึ่งของช่วงนี้ มองได้ไม่ไกล' },
  in: { th: 'เสี่ยงอยู่ในเมฆ', more: 'เมฆอยู่ระดับเดียวกับจุดชมวิว อาจขาวโพลนรอบตัว' },
  peaks: { th: 'เมฆอาจบังยอด', more: 'จุดที่ยืนน่าจะโปร่ง แต่เมฆอยู่ระดับเดียวกับยอดเขาที่จะดู' },
  below: { th: 'หมอกข้างล่าง ข้างบนอาจใส', more: 'ในหุบเขามีเมฆต่ำหรือหมอก แต่ระดับยอดเขาโปร่ง อาจได้เห็นทะเลหมอก อย่าเพิ่งยกเลิกเพราะข้างล่างขาว' },
  high: { th: 'เมฆสูง ยังเห็นยอด', more: 'ฟ้าขาวจากเมฆบางชั้นบน แต่ไม่บังยอดเขา' },
  clear: { th: 'ฟ้าน่าจะเปิด', more: 'ทั้งจุดชมวิวและยอดเขามีเมฆน้อย' },
  low: { th: 'เมฆต่ำ อาจบังวิว', more: 'มีเมฆชั้นล่างมาก บอกไม่ได้ว่าอยู่ใต้หรือคลุมจุดชมวิว ให้ดูกล้องสด' },
  mixed: { th: 'เมฆเป็นช่วง', more: 'เปิดบ้างปิดบ้าง เผื่อเวลารอบนยอด' },
}

/** Where the cloud lies compared with us and the peaks. `valley` is the same date at the point below. */
export function skyWord(place: string, d?: DayFx, valley?: DayFx): SkyWord | null {
  const x = d?.day
  if (!x || !LAYERS[place]) return null
  const half = (x.n ?? 8) / 2
  if (x.wet >= half) return 'snow'
  if (x.fog >= half || (x.at != null && x.at >= 60)) return 'in'
  if (x.up != null && x.up >= 60) return 'peaks'
  const open = x.at != null && x.up != null ? x.at < 40 && x.up < 40 : false
  const v = valley?.day
  if (open && v && (v.fog >= (v.n ?? 8) * 0.35 || (v.low ?? 0) >= 60) && (x.lit ?? 0) >= 0.4) return 'below'
  if (x.at == null && place !== 'Gornergrat' && (x.low ?? 0) >= 60) return 'low'
  if (x.shut < 45 && (x.high ?? 0) >= 60) return 'high'
  if (x.shut < 30) return 'clear'
  return 'mixed'
}

/** The best three hours in the light, for a view (least blocked) or a town (least chance of rain). */
export function bestPart(hours: Hour[] | undefined, town: boolean): { from: string; to: string; v: number; flat: boolean; th: string } | null {
  const val = (x: Hour) => (town ? x.pop : x.shut ?? x.cloud)
  const h = (hours ?? []).filter((x) => { const n = Number(x.t.slice(0, 2)); return n >= LIGHT.from && n < LIGHT.to && fin(val(x)) })
  const runs = h.slice(0, -2).map((x, i) => ({ from: x.t, end: Number(h[i + 2].t.slice(0, 2)) + 1, v: mean([h[i], h[i + 1], h[i + 2]].map((y) => val(y)!)) }))
  if (!runs.length) return null
  const best = runs.reduce((a, b) => (b.v < a.v - 3 ? b : a))
  const [from, to, v] = [best.from, `${String(best.end).padStart(2, '0')}:00`, Math.round(best.v)]
  const flat = Math.max(...runs.map((x) => x.v)) - best.v < 12
  const start = Number(from.slice(0, 2))
  const part = start <= 9 ? 'เช้าดีกว่า' : start >= 12 ? 'บ่ายดีกว่า' : 'ใกล้เที่ยงดีสุด'
  const th = flat
    ? v >= 70 ? (town ? 'เสี่ยงเปียกทั้งวัน' : 'ปิดทั้งวัน ไม่มีช่วงที่เปิดชัด') : v <= 25 ? (town ? 'แห้งทั้งวัน' : 'เปิดทั้งวัน') : 'พอ ๆ กันทั้งวัน'
    : v >= 70 ? (town ? `เสี่ยงเปียกทั้งวัน น้อยสุดช่วง ${from}–${to}` : `ปิดเกือบทั้งวัน เปิดสุดช่วง ${from}–${to}`) : `${part} ช่วง ${from}–${to}`
  return { from, to, v, flat, th }
}

/** Is our time slot the good one, or does the best window fall before or after it? Null when there is nothing to choose. */
export function timing(hours: Hour[] | undefined, stay: { from: string; to: string } | null, want: number[], town: boolean): string | null {
  const best = bestPart(hours, town)
  // a day that is the same throughout has no good part to praise
  if (!best || !stay || best.flat) return null
  const val = (x: Hour) => (town ? x.pop : x.shut ?? x.cloud)
  const ours = (hours ?? []).filter((x) => want.includes(hourNo(x))).map(val).filter(fin)
  if (!ours.length || best.v >= 70) return null
  if (mean(ours) <= best.v + 12) return 'เวลาที่เราอยู่เป็นช่วงที่ดีแล้ว'
  const w = `ช่วงดีสุด ${best.from}–${best.to}`
  const m = mean([Number(best.from.slice(0, 2)), Number(best.to.slice(0, 2))]), o = mean([want[0], want[want.length - 1] + 1])
  return best.to <= stay.from ? `${w} อยู่ก่อนเวลาที่เราไปถึง` : best.from >= stay.to ? `${w} อยู่หลังเวลาที่เราออก` : m > o ? `${w} ถ้าอยู่ต่อได้อีกหน่อยจะดีกว่า` : `${w} ถ้าไปเร็วกว่านี้ได้จะดีกว่า`
}
