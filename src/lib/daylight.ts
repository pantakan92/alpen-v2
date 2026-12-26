import type { DayFx } from '../data/forecast'
import { LADDER } from '../data/heights'
import { CHANCE, MIX, type ModelId } from '../data/skill'
import { LOOK, reach, shows } from './visibility'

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
  /** share of this hour the sun should shine on us, %, from all models weighed by how well they did last winter; can run a little past 0 and 100 */
  open?: number
  /** points given back when the cloud that takes the sun lies above the summits */
  veil?: number
  /** likelihood figure for standing in cloud, 0–100, at each of our stops of that day (same order as LADDER[place].rungs) */
  r?: (number | null)[]
  /** how far one can see outside the clouds, km; how well the summit shows at that distance, 0–100; what the American model says itself, km */
  vis?: number; see?: number; us?: number
  /** cloud at the heights of GRID, % */
  z?: number[]
}
/** Heights of the cloud cross-section, m. */
export const GRID = [600, 1000, 1400, 1800, 2200, 2600, 3000, 3400, 3800, 4200]

/**
 * Which pressure level is where we stand, and which are the peaks we look at.
 * 900 hPa is about 1,000 m, 850 about 1,500 m, 800 about 1,900 m, 700 about 3,000 m, 600 about 4,200 m.
 * `valley` is the forecast point below: fog there with a clear sky here is a sea of fog.
 */
export const LAYERS: Record<string, { at: number; up: number[]; valley?: string }> = {
  'Zermatt': { at: 800, up: [700, 600] },
  'Gornergrat': { at: 700, up: [600], valley: 'Zermatt' },
  'Oeschinensee': { at: 800, up: [700], valley: 'Interlaken' },
  'Kleine Scheidegg': { at: 800, up: [700, 600], valley: 'Grindelwald' },
  'Grindelwald': { at: 850, up: [800, 700] },
  'Mürren': { at: 800, up: [700, 600], valley: 'Interlaken' },
  'Niederhorn': { at: 800, up: [700, 600], valley: 'Interlaken' },
  'Sulwald': { at: 850, up: [700, 600], valley: 'Interlaken' },
  'Männlichen': { at: 800, up: [700, 600], valley: 'Grindelwald' },
  'First': { at: 800, up: [700, 600], valley: 'Grindelwald' },
  'Schilthorn': { at: 700, up: [600], valley: 'Interlaken' },
}
export const LEVELS = [925, 900, 850, 800, 700, 600]
/** How high each level lies on an ordinary day, m; the forecast sends the real height with it. */
const USUAL: Record<number, number> = { 925: 760, 900: 990, 850: 1460, 800: 1950, 700: 3010, 600: 4200 }

const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN)
const isFog = (code: number) => code === 45 || code === 48
const isWet = (code: number) => code >= 51

const clamp = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x))
/**
 * Cloud at a true height. Pressure levels move up and down with the weather and sit up to 350 m away from our viewpoints,
 * so the value is read between the two levels around the place. Null when fewer than two levels are known.
 */
export function cloudAt(m: number, cloud: (level: number) => number | undefined, height: (level: number) => number | undefined): number | null {
  const pts = LEVELS.flatMap((l) => { const c = cloud(l); return c == null ? [] : [[height(l) ?? USUAL[l], c]] }).sort((a, b) => a[0] - b[0])
  if (pts.length < 2) return null
  if (m <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]]
    if (m <= b[0]) return a[1] + ((b[1] - a[1]) * (m - a[0])) / (b[0] - a[0])
  }
  return pts[pts.length - 1][1]
}
/** Heights between us and the summit: a view is only as open as what lies on the way. */
export const sight = (stand: number, top: number) => { const out: number[] = []; for (let z = stand + 250; z <= top; z += 400) out.push(z); return out.length ? out : [top] }
/** Humidity as a sign of cloud: air at 75% is well clear, saturated air is the cloud itself. */
export const damp = (rh: number) => clamp((rh - 75) * 4)
/** The figure for "standing in cloud" as days out of 100, read off last winter's record; far dates are pulled towards an ordinary winter day. */
export function really(n: number): number {
  const i = Math.max(1, CHANCE.findIndex(([x]) => x >= clamp(n)))
  const [[a, p], [b, q]] = [CHANCE[i - 1], CHANCE[i]]
  return p + ((q - p) * (clamp(n) - a)) / (b - a)
}
export function cloudChance(n: number, ahead = 0): number {
  const pull = ahead >= 4 ? 0.35 : ahead >= 2 ? 0.15 : 0
  return Math.round((really(n) * (1 - pull) + 20 * pull) / 5) * 5
}

export const hourNo = (x: Hour) => Number(x.t.slice(0, 2))
/** Share of each hour in which a clear late-December sun is strong enough to count as sunshine. */
const SHINE: Record<number, number> = { 8: 0.4, 9: 0.9, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 0.7, 16: 0.2 }
export const canShine = (h: number) => SHINE[h] ?? 0

/** The hours 07–20 of one place on one date. `flat` judges the view by low/mid/high cloud only, so different models can be compared alike. */
export function hoursOf(place: string, raw: Raw, date: string, flat = false): Hour[] {
  const get = reader(raw, date)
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
    const lad = LADDER[place]
    // with the heights of the levels cloud is read at our true height, otherwise at the nearest level
    const real = !flat && lad && raw.geopotential_height_850hPa ? (m: number) => cloudAt(m, (l) => get(`cloud_cover_${l}hPa`, h), (l) => get(`geopotential_height_${l}hPa`, h)) ?? undefined : null
    const here = flat || !layer ? undefined : real ? real(lad.stand) : get(`cloud_cover_${layer.at}hPa`, h)
    const peaks = flat || !layer ? [] : (real ? sight(lad.stand, lad.top.m).map(real) : layer.up.map((l) => get(`cloud_cover_${l}hPa`, h))).filter(fin)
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

/** What several weather services send for the same place; `main` is the mix Open-Meteo picks itself. */
export type Raws = Partial<Record<ModelId, Raw>> & { main?: Raw }
/** One value of one service. Sunshine and rain are stamped at the end of their hour. */
const places = new WeakMap<string[], Map<string, number>>()
const indexOf = (time: string[]) => { let m = places.get(time); if (!m) places.set(time, (m = new Map(time.map((t, i) => [t, i])))); return m }
export const reader = (raw: Raw, date: string) => {
  const idx = indexOf(raw.time)
  return (k: string, h: number): number | undefined => { const v = raw[k]?.[idx.get(`${date}T${String(h).padStart(2, '0')}:00`) ?? -1]; return fin(v) ? v : undefined }
}
/** c, s and h of data/skill.ts for one hour, or undefined when the service does not reach that far */
function signs(raw: Raw | undefined, date: string) {
  if (!raw) return () => undefined
  const get = reader(raw, date)
  return (k: string, h: number): number | undefined => {
    if (k === 's') { const v = get('sunshine_duration', h + 1); return v == null ? undefined : clamp(v / 3600, 0, 1) }
    const [a, b] = [get(k === 'c' ? 'cloud_cover' : 'relative_humidity_2m', h), get(k === 'c' ? 'cloud_cover' : 'relative_humidity_2m', h + 1)]
    const v = a != null && b != null ? (a + b) / 2 : a
    return v == null ? undefined : k === 'c' ? 1 - v / 100 : clamp((100 - v) / 30, 0, 1)
  }
}
/** Sunshine to expect in one hour, %, from the services that reach that far. `ahead` = days from today. Null when none does. */
export function openShare(raws: Raws, date: string, h: number, ahead: number, only?: ModelId): number | null {
  const of = (m: ModelId) => signs(raws[m], date)
  for (const set of MIX) {
    if (only ? set.need.length > 1 || set.need[0] !== only : set.need.length === 1 && set.need[0] === 'us') continue
    const mix = [...set.by].reverse().find(([from]) => ahead >= from)?.[1] ?? set.by[0][1]
    let sum = mix.b
    let ok = true
    for (const [key, w] of Object.entries(mix.w)) {
      const [m, k] = key.split('.')
      const v = of(m as ModelId)(k, h)
      if (v == null) { ok = false; break }
      sum += w * v
    }
    if (ok) return Math.round(sum * 100)
  }
  return null
}
/**
 * Put the services together for a viewpoint: sunshine weighed by last winter's record, and cloud at the true height of every stop.
 * `spots` holds the same services for our other stops of the day, by rung id.
 */
export function blend(place: string, hours: Hour[], date: string, raws: Raws, ahead: number, spots: Record<string, Raws> = {}, only?: ModelId): Hour[] {
  const lad = LADDER[place]
  // one service on its own keeps to its own numbers
  const pick = (ids: ModelId[]) => (only && ids.includes(only) ? [only] : ids).flatMap((m) => (raws[m] ? [reader(raws[m]!, date)] : []))
  const levels = pick(['de', 'eu', 'us'])
  const main = raws.main && reader(raws.main, date)
  const wet = pick(['ch', 'de', 'eu', 'us'])
  const rh = (r: Raws, h: number) => { if (only) return r[only] && reader(r[only]!, date)('relative_humidity_2m', h); const v = (['ch', 'de', 'eu'] as const).map((m) => r[m] && reader(r[m]!, date)('relative_humidity_2m', h)); return v[0] ?? (v[1] != null && v[2] != null ? (v[1] + v[2]) / 2 : v[1] ?? v[2]) }
  return hours.map((x) => {
    const h = hourNo(x)
    const open = openShare(raws, date, h, ahead, only)
    const votes = wet.map((g) => g('precipitation', h + 1)).filter(fin)
    // most services must see snow or rain in this hour, unless too few of them reach that far
    const falls = votes.length >= (only ? 1 : 2) ? votes.filter((v) => v >= 0.1).length / votes.length >= 0.5 : !!x.wet
    const air = rh(raws, h)
    const seen = votes.filter((v) => v >= 0.1)
    // a single service is not asked for its temperature: take that of the main forecast, or rain would be taken for snow
    const temp = only ? main?.('temperature_2m', h) ?? x.temp : x.temp
    const far = air == null ? null : reach({ rh: air, mm: falls ? (seen.length ? mean(seen) : 0.5) : 0, snow: temp <= 1, m: lad?.stand ?? 500 })
    const vis = far == null ? null : x.fog && !lad ? Math.min(far, 0.5) : far
    const look = LOOK[place]
    const usa = raws.us && reader(raws.us, date)('visibility', h)
    const out: Hour = { ...x, ...(open != null && { open }), ...(vis != null && { vis }), ...(vis != null && look && { see: shows(vis, look.km) }), ...(usa != null && { us: Math.round(usa / 100) / 10 }) }
    if (!lad) return out
    // high cloud takes the sun, not the view. The further ahead, the less we know about its height
    const veilOf = (at: number, up: number) => (open == null || falls ? 0 : Math.round((100 - clamp(open)) * 0.35 * Math.max(0, (60 - Math.max(at, up)) / 60) * (ahead <= 3 ? 1 : ahead === 4 ? 0.6 : 0.3)))
    if (only === 'ch') {
      // no cloud by level here. Borrowing it from the others would make them agree with themselves: use its own cloud layers and humidity
      const own = lad.stand < 2000 ? x.low : raws.ch && reader(raws.ch, date)('cloud_cover_mid', h)
      const mid = raws.ch && reader(raws.ch, date)('cloud_cover_mid', h)
      if (own == null || mid == null) return out
      const at = Math.round(air == null ? own : (own + damp(air)) / 2)
      const veil = veilOf(at, mid)
      return { ...out, at, up: Math.round(mid), shut: Math.max(at, Math.round(mid), falls ? 85 : 0), ...(veil && { veil }) }
    }
    const lev = (m: number) => { const v = levels.map((g) => cloudAt(m, (l) => g(`cloud_cover_${l}hPa`, h), (l) => main?.(`geopotential_height_${l}hPa`, h))).filter(fin); return v.length ? mean(v) : null }
    /** in cloud at this height? levels alone miss shallow valley fog, humidity alone misses thin layers aloft */
    const inside = (m: number, r: Raws) => { const [a, d] = [lev(m), rh(r, h)]; const b = d == null ? null : damp(d); return a != null && b != null ? (m < 1100 ? a * 0.3 + b * 0.7 : (a + b) / 2) : m < 1100 ? b : a }
    const at = inside(lad.stand, raws)
    const peaks = sight(lad.stand, lad.top.m).map(lev).filter(fin)
    if (at == null || !peaks.length) return out
    const up = mean(peaks)
    const shut = Math.max(at, up, falls ? 85 : 0)
    const veil = veilOf(at, up)
    const rungs = lad.rungs.map((g) => { const v = g.m === lad.stand ? at : inside(g.m, spots[g.id] ?? {}); return v == null ? null : Math.round(v) })
    const fix = lad.rungs.flatMap((g, i) => { const a = lev(g.m); return a != null && rungs[i] != null ? [[g.m, rungs[i]! - a]] : [] }).sort((a, b) => a[0] - b[0])
    // the drawing must agree with the stops: carry the difference at each stop to the heights around it
    const near = (m: number) => { if (!fix.length) return 0; if (m <= fix[0][0]) return fix[0][1]; for (let i = 1; i < fix.length; i++) if (m <= fix[i][0]) return fix[i - 1][1] + ((fix[i][1] - fix[i - 1][1]) * (m - fix[i - 1][0])) / (fix[i][0] - fix[i - 1][0]); const [top, d] = fix[fix.length - 1]; return d * Math.max(0, 1 - (m - top) / 800) }
    const z = GRID.map((m) => Math.round(clamp((lev(m) ?? 0) + near(m))))
    const { wet: _w, fog: _f, ...rest } = out
    // the picture must tell the same story: no snow symbol when the others see none, no fog symbol in clear air
    const code = falls ? (isWet(x.code) ? x.code : x.temp <= 1 ? 73 : 61) : isWet(x.code) || (isFog(x.code) && at < 60) ? 3 : x.code
    return { ...rest, code, ...(x.fog && at >= 60 && { fog: true }), at: Math.round(at), up: Math.round(up), shut: Math.round(shut), z, ...(veil && { veil }), ...(rungs.length && { r: rungs }), ...(falls && { wet: true }) }
  })
}
/** How closed an hour is: for a view the sun we do not expect, for a town the chance of getting wet. */
export const closed = (x: Hour, town: boolean): number | undefined => (town ? x.pop : x.open != null ? clamp(100 - x.open) : x.shut ?? x.cloud)

/** Boil some hours down to one set of numbers. Null when any of the wanted hours is missing. */
export function condense(hours: Hour[], want: number[]): Omit<DayFx, 'hi' | 'lo'> | null {
  const h = hours.filter((x) => want.includes(hourNo(x)))
  if (!h.length || h.length < want.length) return null
  const n = h.length
  const every = (k: 'at' | 'up' | 'low' | 'high' | 'sun') => (h.every((x) => x[k] != null) ? h.map((x) => x[k]!) : null)
  const avg = (k: 'at' | 'up' | 'low' | 'high') => { const v = every(k); return v ? Math.round(mean(v)) : undefined }
  const cloud = Math.round(mean(h.map((x) => x.cloud)))
  const open = h.every((x) => x.open != null) ? Math.round(clamp(mean(h.map((x) => x.open!)))) : undefined
  const sun = every('sun')?.reduce((a, b) => a + b, 0)
  const could = want.reduce((a, x) => a + canShine(x), 0) * 60
  const lit = open != null ? open / 100 : sun != null && could >= 20 ? Math.min(1, sun / could) : undefined
  const wet = h.filter((x) => x.wet)
  const fog = h.filter((x) => x.fog).length
  const codes = wet.map((x) => (isWet(x.code) ? x.code : 73))
  const often = [...codes].sort((a, b) => codes.filter((x) => x === b).length - codes.filter((x) => x === a).length || b - a)[0]
  const code = wet.length >= Math.max(1, Math.round(n / 4)) ? often : fog >= n / 2 ? 45 : cloud < 25 && (lit ?? 1) > 0.7 ? 0 : cloud < 70 || (lit ?? 0) >= 0.4 ? 2 : 3
  const [at, up, low, high] = [avg('at'), avg('up'), avg('low'), avg('high')]
  const mid = (k: 'vis' | 'us') => { const v = h.flatMap((x) => (x[k] != null ? [x[k]!] : [])).sort((a, b) => a - b); return v.length === n ? v[Math.floor(n / 2)] : undefined }
  const [vis, us] = [mid('vis'), mid('us')]
  const see = h.every((x) => x.see != null) ? Math.round(mean(h.map((x) => x.see!))) : undefined
  const felt = h.flatMap((x) => (x.feel != null ? [x.feel] : []))
  return {
    code, cloud, snow: Math.round(h.reduce((a, x) => a + (x.snow ?? 0), 0)), wind: Math.max(...h.map((x) => x.wind)),
    rain: Math.max(0, ...h.map((x) => x.pop ?? 0)), sun: open != null ? Math.round((open * could) / 600) / 10 : sun == null ? 0 : Math.round(sun / 6) / 10,
    day: { n, t: [Math.min(...h.map((x) => x.temp)), Math.max(...h.map((x) => x.temp))], ...(felt.length === n && { feel: [Math.min(...felt), Math.max(...felt)] as [number, number] }), shut: Math.round(mean(h.map((x) => x.shut ?? x.cloud))), wet: wet.length, fog, ...(lit != null && { lit: Math.round(lit * 100) / 100 }), ...(at != null && up != null && { at, up }), ...(low != null && { low }), ...(high != null && { high }), ...(vis != null && { vis }), ...(see != null && { see }), ...(us != null && { us }), ...(open != null && { open, ...(h.some((x) => x.veil) && { veil: Math.round(mean(h.map((x) => x.veil ?? 0))) }) }) },
  }
}
export const LIGHT_HOURS = Array.from({ length: LIGHT.to - LIGHT.from }, (_, i) => LIGHT.from + i)

/** One place, one date, 08–16. Returns null when the hours of daylight are not all there. */
export function daylight(place: string, raw: Raw, date: string): { fx: Omit<DayFx, 'hi' | 'lo'>; hours: Hour[] } | null {
  const hours = hoursOf(place, raw, date)
  const fx = condense(hours, LIGHT_HOURS)
  return fx && { fx, hours }
}

export type SkyWord = 'snow' | 'in' | 'peaks' | 'below' | 'high' | 'clear' | 'low' | 'mixed' | 'dull'
export const SKY_TH: Record<SkyWord, { th: string; more: string }> = {
  snow: { th: 'หิมะหรือฝนบังวิว', more: 'มีหิมะหรือฝนตกอย่างน้อยครึ่งหนึ่งของช่วงนี้ มองได้ไม่ไกล' },
  in: { th: 'เสี่ยงอยู่ในเมฆ', more: 'เมฆอยู่ระดับเดียวกับจุดชมวิว อาจขาวโพลนรอบตัว' },
  peaks: { th: 'เมฆอาจบังยอด', more: 'จุดที่ยืนน่าจะโปร่ง แต่เมฆอยู่ระดับเดียวกับยอดเขาที่จะดู' },
  below: { th: 'หมอกข้างล่าง ข้างบนอาจใส', more: 'ในหุบเขามีเมฆต่ำหรือหมอก แต่ระดับยอดเขาโปร่ง อาจได้เห็นทะเลหมอก อย่าเพิ่งยกเลิกเพราะข้างล่างขาว' },
  high: { th: 'เมฆสูง ยังเห็นยอด', more: 'เมฆอยู่เหนือยอดเขา ฟ้าอาจขาวและแดดอ่อน แต่ไม่บังยอด' },
  clear: { th: 'ฟ้าน่าจะเปิด', more: 'ทั้งจุดชมวิวและยอดเขามีเมฆน้อย' },
  low: { th: 'เมฆต่ำ อาจบังวิว', more: 'มีเมฆชั้นล่างมาก บอกไม่ได้ว่าอยู่ใต้หรือคลุมจุดชมวิว ให้ดูกล้องสด' },
  dull: { th: 'ฟ้าครึ้ม แดดแทบไม่ออก', more: 'จุดที่ยืนน่าจะไม่ได้อยู่ในเมฆ แต่มีเมฆปิดอยู่เหนือหัว' },
  mixed: { th: 'เมฆเป็นช่วง', more: 'เปิดบ้างปิดบ้าง เผื่อเวลารอบนยอด' },
}

/** Where the cloud lies compared with us and the peaks. `valley` is the same date at the point below. */
export function skyWord(place: string, d?: DayFx, valley?: DayFx): SkyWord | null {
  const x = d?.day
  if (!x || !LAYERS[place]) return null
  const half = (x.n ?? 8) / 2
  if (x.wet >= half) return 'snow'
  if ((x.fog >= half && (x.open ?? 0) < 50) || (x.at != null && x.at >= 60)) return 'in'
  if (x.up != null && x.up >= 60) return 'peaks'
  const open = x.at != null && x.up != null ? x.at < 40 && x.up < 40 : false
  const v = valley?.day
  if (open && v && (v.fog >= (v.n ?? 8) * 0.35 || (v.low ?? 0) >= 60) && (x.lit ?? 0) >= 0.4) return 'below'
  if (x.at == null && place !== 'Gornergrat' && (x.low ?? 0) >= 60) return 'low'
  if (x.shut < 45 && (x.high ?? 0) >= 60 && (x.open ?? 50) < 70) return 'high'
  if (x.open != null) return x.open >= 70 ? 'clear' : x.open < 25 ? (Math.max(x.at ?? 100, x.up ?? 100) < 40 ? 'high' : 'dull') : 'mixed'
  if (x.shut < 30) return 'clear'
  return 'mixed'
}

/** The best three hours in the light. `val` says how bad an hour is, 0–100: by default cloud for a view and the chance of rain for a town. */
export function bestPart(hours: Hour[] | undefined, town: boolean, val: (x: Hour) => number | undefined = (x) => closed(x, town)): { from: string; to: string; v: number; flat: boolean; th: string } | null {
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
export function timing(hours: Hour[] | undefined, stay: { from: string; to: string } | null, want: number[], town: boolean, val: (x: Hour) => number | undefined = (x) => closed(x, town)): string | null {
  const best = bestPart(hours, town, val)
  // a day that is the same throughout has no good part to praise
  if (!best || !stay || best.flat) return null
  const ours = (hours ?? []).filter((x) => want.includes(hourNo(x))).map(val).filter(fin)
  if (!ours.length || best.v >= 70) return null
  if (mean(ours) <= best.v + 12) return 'เวลาที่เราอยู่เป็นช่วงที่ดีแล้ว'
  const w = `ช่วงดีสุด ${best.from}–${best.to}`
  const m = mean([Number(best.from.slice(0, 2)), Number(best.to.slice(0, 2))]), o = mean([want[0], want[want.length - 1] + 1])
  return best.to <= stay.from ? `${w} อยู่ก่อนเวลาที่เราไปถึง` : best.from >= stay.to ? `${w} อยู่หลังเวลาที่เราออก` : m > o ? `${w} ถ้าอยู่ต่อได้อีกหน่อยจะดีกว่า` : `${w} ถ้าไปเร็วกว่านี้ได้จะดีกว่า`
}
