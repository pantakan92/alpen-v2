import { STATIONS, type Station } from '../data/heights'
import { can } from './env'
import { fmtClock } from './time'

/**
 * What the mountain stations of MeteoSwiss measured in the last ten minutes (open data, data.geo.admin.ch).
 * A forecast says what should happen; this says what is happening, at a known height.
 */
export interface Reading { st: Station; at: number; /** minutes of sun in the last ten, null when the sensor is silent */ sun: number | null; /** minutes of sun in the last hour */ sunHour: number; rh: number | null; temp: number | null; gust: number | null }

/** "24.12.2026 05:20" in UTC → epoch */
export const stamp = (s: string) => { const m = s.match(/^(\d\d)\.(\d\d)\.(\d{4}) (\d\d):(\d\d)$/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]) : NaN }

export function parseNow(st: Station, csv: string): Reading | null {
  const [head, ...rows] = csv.trim().split(/\r?\n/).map((l) => l.split(';'))
  const col = (k: string) => head.indexOf(k)
  const [T, SUN, RH, TEMP, GUST] = ['reference_timestamp', 'sre000z0', 'ure200s0', 'tre200s0', 'fu3010z1'].map(col)
  if (T < 0) return null
  const num = (r: string[], i: number) => (i < 0 || r[i] == null || r[i] === '' || !Number.isFinite(Number(r[i])) ? null : Number(r[i]))
  // the newest row can still be empty while the station reports
  const full = rows.filter((r) => Number.isFinite(stamp(r[T])) && (num(r, RH) != null || num(r, SUN) != null))
  const last = full.at(-1)
  if (!last) return null
  return { st, at: stamp(last[T]), sun: num(last, SUN), sunHour: full.slice(-6).reduce((a, r) => a + (num(r, SUN) ?? 0), 0), rh: num(last, RH), temp: num(last, TEMP), gust: num(last, GUST) }
}

/** Cloud below freezing is saturated over ice, where a humidity sensor reads less than 100%: 95 at -5°, 91 at -10°, 82 at -20°. */
export const saturation = (t: number | null) => (t == null || t >= 0 ? 100 : (100 * Math.exp((22.46 * t) / (272.62 + t))) / Math.exp((17.62 * t) / (243.12 + t)))

export type Now = 'sun' | 'cloud' | 'maybe' | 'clear'
/** Is the station inside the cloud, in the sun, or neither? */
export function nowOf(r: Reading): Now {
  if ((r.sun ?? 0) >= 3) return 'sun'
  const room = r.rh == null ? 99 : saturation(r.temp) - r.rh
  return room <= 4 ? (r.st.m < 1000 ? 'maybe' : 'cloud') : room <= 8 ? 'maybe' : 'clear'
}
export const NOW_TH: Record<Now, string> = { sun: 'แดดออกอยู่', cloud: 'น่าจะอยู่ในเมฆ', maybe: 'ชื้นมาก อาจมีหมอก', clear: 'ไม่ได้อยู่ในเมฆ' }

const cache = new Map<string, { at: number; r: Reading | null }>()
/** Readings of some stations, highest first; those that do not answer are left out. */
export async function readStations(ids: string[]): Promise<Reading[]> {
  if (!can.net || navigator.onLine === false) return []
  const one = async (id: string) => {
    const old = cache.get(id)
    if (old && Date.now() - old.at < 5 * 60_000) return old.r
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 12_000)
    try {
      const res = await fetch(`https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/${id}/ogd-smn_${id}_t_now.csv`, { signal: ctrl.signal, cache: 'no-cache' })
      if (!res.ok) return null
      const r = parseNow(STATIONS[id], await res.text())
      cache.set(id, { at: Date.now(), r })
      return r
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }
  return (await Promise.all(ids.map(one))).filter((r): r is Reading => !!r).sort((a, b) => b.st.m - a.st.m)
}
export const atTh = (r: Reading) => `${fmtClock(r.at)} น.`
