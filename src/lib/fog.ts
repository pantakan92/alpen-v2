import { FX_PLACES } from '../data/forecast'
import { hourNo, reader, type Hour, type Raw } from './daylight'

/**
 * Fog over the lowland towns. It is kept apart from the score on purpose: the score of a town says how dry it stays, and on
 * 26 December Bern was dry and scored high while nobody could see across the river. Weather models are weak at this kind of
 * fog, so one hint is enough to speak up: a wrong warning costs a look at the camera, a missing one costs the day.
 */
export type MistLevel = 'fog' | 'risk'
export const MIST_TH: Record<MistLevel, string> = { fog: 'หมอกลง มองไม่ไกล', risk: 'เสี่ยงหมอก เช็กกล้องสด' }
/** the lake of cold air over the lowlands seldom reaches higher than this */
export const LOW = 750
export const lowTown = (place: string) => (FX_PLACES[place]?.[2] ?? 9999) <= LOW

/** One model's word on one date: hours with fog, and dry calm hours under a lid of low cloud. */
export interface Mist { f: number[]; g: number[] }
export function mistOf(raw: Raw, date: string): Mist {
  const get = reader(raw, date)
  const out: Mist = { f: [], g: [] }
  for (let h = 7; h <= 20; h++) {
    const [code, low, wind, shine, mm, vis] = [get('weather_code', h), get('cloud_cover_low', h), get('wind_speed_10m', h), get('sunshine_duration', h + 1), get('precipitation', h + 1), get('visibility', h)]
    const sunny = (shine ?? 0) >= 1800
    if (!sunny && (code === 45 || code === 48 || (vis != null && vis < 1000))) out.f.push(h)
    else if (!sunny && (low ?? 0) >= 80 && (wind ?? 99) <= 10 && (mm ?? 0) < 0.1) out.g.push(h)
  }
  return out
}

/**
 * `want` the hours we are in town. `each` what every model said, `here` the blended hours of the town, `above` those of a village
 * at 1,600 m: when it is as warm up there as in town and the air is still, the cold air is trapped below and fog forms under it.
 */
export function mistLevel(want: number[], each: (Mist | undefined)[], here?: Hour[], above?: Hour[]): MistLevel | null {
  if (!want.length) return null
  const share = (h?: number[]) => (h ? want.filter((x) => h.includes(x)).length / want.length : 0)
  const own = (here ?? []).filter((x) => want.includes(hourNo(x)))
  // one model is enough to warn, two to say it as it is
  const say = each.filter((m) => share(m?.f) >= 0.34).length
  if (say >= 2 || (own.length > 0 && own.filter((x) => x.fog).length / own.length >= 0.34)) return 'fog'
  if (say || each.some((m) => m && share([...m.f, ...m.g]) >= 0.5)) return 'risk'
  const day = (l?: Hour[]) => (l ?? []).filter((x) => hourNo(x) >= 9 && hourNo(x) <= 16)
  const [a, b] = [day(here), day(above)]
  if (a.length < 4 || b.length < 4) return null
  const mean = (l: Hour[], k: 'temp' | 'wind') => l.reduce((s, x) => s + x[k], 0) / l.length
  return mean(b, 'temp') >= mean(a, 'temp') && mean(a, 'wind') <= 10 && !own.some((x) => x.wet) ? 'risk' : null
}
