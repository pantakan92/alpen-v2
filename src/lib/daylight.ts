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

/** One place, one date. Returns null when the hours of daylight are not all there. */
export function daylight(place: string, raw: Raw, date: string): { fx: Omit<DayFx, 'hi' | 'lo'>; hours: Hour[] } | null {
  const idx = new Map(raw.time.map((t, i) => [t, i]))
  const get = (k: string, h: number): number | undefined => {
    const v = raw[k]?.[idx.get(`${date}T${String(h).padStart(2, '0')}:00`) ?? -1]
    return fin(v) ? v : undefined
  }
  const layer = LAYERS[place]
  const hours: Hour[] = []
  const at: number[] = [], up: number[] = [], low: number[] = [], high: number[] = [], shut: number[] = [], sun: number[] = []
  let snow = 0, fog = 0, known = false
  const wet: number[] = []
  for (let h = 7; h <= 20; h++) {
    const [temp, code, cloud, wind] = [get('temperature_2m', h), get('weather_code', h), get('cloud_cover', h), get('wind_speed_10m', h)]
    if (temp == null || code == null || cloud == null || wind == null) continue
    // sums and chances are stamped at the end of their hour, so the hour that starts at 8 is filed under 9
    const [fall, pop, shine] = [get('snowfall', h + 1), get('precipitation_probability', h + 1), get('sunshine_duration', h + 1)]
    const [lo, mi, hi] = [get('cloud_cover_low', h), get('cloud_cover_mid', h), get('cloud_cover_high', h)]
    const here = layer && get(`cloud_cover_${layer.at}hPa`, h)
    const peaks = layer?.up.map((l) => get(`cloud_cover_${l}hPa`, h)).filter(fin) ?? []
    let s: number
    if (here != null && peaks.length) s = Math.max(here, mean(peaks))
    // without levels: low cloud lies below a 3,000 m viewpoint and around a 1,600 m one
    else if (lo != null && mi != null) s = place === 'Gornergrat' ? mi : Math.max(lo, mi * 0.8)
    else s = cloud
    // a fog code in an hour of sunshine is mist somewhere in the grid square, not a white-out
    const foggy = isFog(code) && (shine ?? 0) < 1800
    if (foggy) s = 100
    if (isWet(code) || (fall ?? 0) >= 0.1) s = Math.max(s, 85)
    hours.push({ t: `${String(h).padStart(2, '0')}:00`, temp: Math.round(temp), code, cloud: Math.round(cloud), wind: Math.round(wind), shut: Math.round(s), ...(pop != null && { pop: Math.round(pop) }) })
    if (h < LIGHT.from || h >= LIGHT.to) continue
    shut.push(s)
    if (here != null && peaks.length) { known = true; at.push(foggy ? 100 : here); up.push(mean(peaks)) }
    if (lo != null) low.push(lo)
    if (hi != null) high.push(hi)
    if (shine != null) sun.push(shine)
    if (foggy) fog++
    if (isWet(code) || (fall ?? 0) >= 0.1) wet.push(isWet(code) ? code : 73)
    snow += fall ?? 0
  }
  const n = LIGHT.to - LIGHT.from
  if (shut.length < n) return null
  const light = hours.filter((x) => Number(x.t.slice(0, 2)) >= LIGHT.from && Number(x.t.slice(0, 2)) < LIGHT.to)
  const cloud = Math.round(mean(light.map((x) => x.cloud)))
  // under a clear winter sky the sun is strong enough for about seven of these eight hours
  const lit = sun.length === n ? Math.min(1, sun.reduce((a, b) => a + b, 0) / 25200) : undefined
  const often = (list: number[]) => [...list].sort((a, b) => list.filter((x) => x === b).length - list.filter((x) => x === a).length || b - a)[0]
  const code = wet.length >= 2 ? often(wet) : fog >= n / 2 ? 45 : cloud < 25 && (lit ?? 1) > 0.7 ? 0 : cloud < 70 || (lit ?? 0) >= 0.4 ? 2 : 3
  const r = (a: number[]) => (a.length ? Math.round(mean(a)) : undefined)
  return {
    hours,
    fx: {
      code, cloud, snow: Math.round(snow), wind: Math.max(...light.map((x) => x.wind)),
      rain: Math.max(0, ...light.map((x) => x.pop ?? 0)),
      sun: lit == null ? NaN : Math.round(sun.reduce((a, b) => a + b, 0) / 360) / 10,
      day: { shut: Math.round(mean(shut)), wet: wet.length, fog, ...(lit != null && { lit: Math.round(lit * 100) / 100 }), ...(known && { at: r(at), up: r(up) }), ...(low.length === n && { low: r(low) }), ...(high.length === n && { high: r(high) }) },
    },
  }
}

export type SkyWord = 'snow' | 'in' | 'peaks' | 'below' | 'high' | 'clear' | 'low' | 'mixed'
export const SKY_TH: Record<SkyWord, { th: string; more: string }> = {
  snow: { th: 'หิมะหรือฝนบังวิว', more: 'มีหิมะหรือฝนตกเกือบครึ่งวัน มองได้ไม่ไกล' },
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
  if (x.wet >= 4) return 'snow'
  if (x.fog >= 4 || (x.at != null && x.at >= 60)) return 'in'
  if (x.up != null && x.up >= 60) return 'peaks'
  const open = x.at != null && x.up != null ? x.at < 40 && x.up < 40 : false
  const v = valley?.day
  if (open && v && (v.fog >= 3 || (v.low ?? 0) >= 60) && (x.lit ?? 0) >= 0.4) return 'below'
  if (x.at == null && place !== 'Gornergrat' && (x.low ?? 0) >= 60) return 'low'
  if (x.shut < 45 && (x.high ?? 0) >= 60) return 'high'
  if (x.shut < 30) return 'clear'
  return 'mixed'
}

/** The best three hours in the light, for a view (least blocked) or a town (least chance of rain). */
export function bestPart(hours: Hour[] | undefined, town: boolean): { from: string; to: string; v: number; th: string } | null {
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
  return { from, to, v, th }
}
