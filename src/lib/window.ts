import type { RideLeg } from '../data/timetable'
import { SIGHTS, TURNS, type Side, type Sight } from '../data/sights'
import type { Fix } from './geo'
import { sunPos } from './sun'
import { zEpoch } from './time'

/** Where the trains stop. Swiss timetable (transport.opendata.ch), read 22 Dec 2026. */
export const NODES: Record<string, [number, number]> = {
  'Zürich Flughafen': [47.45039, 8.5624], 'Zürich Oerlikon': [47.41153, 8.54414], 'Zürich HB': [47.37818, 8.54021], Bern: [46.94883, 7.43913],
  Düdingen: [46.85105, 7.18976], Fribourg: [46.80315, 7.15105], Romont: [46.69351, 6.91181], Bulle: [46.61923, 7.05301], 'La Tour-de-Trême': [46.60562, 7.06144], 'Le Pâquier-Montbarry': [46.59468, 7.05969], 'Gruyères (gare)': [46.58261, 7.07325],
  Visp: [46.29403, 7.88147], 'Stalden-Saas': [46.23198, 7.87075], Kalpetran: [46.21407, 7.83697], 'St. Niklaus': [46.17734, 7.80208], Herbriggen: [46.13215, 7.79164], Randa: [46.09993, 7.78146], Täsch: [46.06746, 7.77451], Zermatt: [46.024, 7.74784],
  'Zermatt GGB': [46.0238, 7.7487], Riffelberg: [45.9895, 7.7518], Gornergrat: [45.98324, 7.78219],
  'Basel SBB': [47.5476, 7.5896], 'Saint-Louis': [47.5905, 7.5555], Mulhouse: [47.7418, 7.3429], Colmar: [48.0735, 7.347],
  Thun: [46.75485, 7.62961], Spiez: [46.68639, 7.6801], Mülenen: [46.63803, 7.69131], Reichenbach: [46.62512, 7.69006], Frutigen: [46.58891, 7.65142], Kandersteg: [46.49539, 7.67142],
  'Interlaken Ost': [46.69112, 7.87027], Matten: [46.67414, 7.87286], Wilderswil: [46.6657, 7.86947], Zweilütschinen: [46.6327, 7.8997], Lauterbrunnen: [46.59843, 7.90809], Grindelwald: [46.6243, 8.0335], 'Kleine Scheidegg': [46.58479, 7.96012], Wengen: [46.6049, 7.921], Wengwald: [46.60919, 7.91363],
  'Lauterbrunnen BLM': [46.59876, 7.90718], Grütschalp: [46.59652, 7.89087], Winteregg: [46.5818, 7.89605], 'Mürren BLM': [46.56411, 7.89724],
  Brienz: [46.75485, 8.03894], Meiringen: [46.72733, 8.18425], 'Brünig-Hasliberg': [46.75776, 8.13866], Lungern: [46.78635, 8.16357], Giswil: [46.83653, 8.18632], Sachseln: [46.87096, 8.23831], Sarnen: [46.89461, 8.2475], Luzern: [47.05018, 8.31018],
  'Küssnacht am Rigi': [47.0836, 8.4397], 'Arth-Goldau': [47.04904, 8.54945], 'Arth-Goldau RB': [47.04889, 8.54778], Kräbel: [47.04021, 8.53079], Fruttli: [47.0384, 8.50497], 'Rigi Klösterli': [47.04254, 8.48713], 'Rigi First': [47.04725, 8.47651], 'Rigi Staffel': [47.05368, 8.47424], 'Rigi Kulm': [47.05518, 8.48524], Zug: [47.17371, 8.51505],
}

const R = Math.PI / 180
export const bearing = (a: [number, number], b: [number, number]) => {
  const y = Math.sin((b[1] - a[1]) * R) * Math.cos(b[0] * R)
  const x = Math.cos(a[0] * R) * Math.sin(b[0] * R) - Math.sin(a[0] * R) * Math.cos(b[0] * R) * Math.cos((b[1] - a[1]) * R)
  return (Math.atan2(y, x) / R + 360) % 360
}
/** Which window, worked out from the map. Null when the thing is straight ahead or behind. */
export function sideOf(s: Sight): Side | null {
  if (!s.geo) return null
  const turn = ((bearing(s.geo[0], s.geo[2]) - bearing(s.geo[0], s.geo[1]) + 540) % 360) - 180
  return Math.abs(turn) < 18 || Math.abs(turn) > 150 ? null : turn > 0 ? 'ขวา' : 'ซ้าย'
}

export interface Cue extends Sight { t: number; until: number }
const at = (legs: RideLeg[], name: string, last = false) => { for (const l of legs) { const s = l.stops.find(([n], i) => n === name && (last ? i > 0 : i < l.stops.length - 1)) ; if (s) return s[1] } return undefined }

/** Everything to see on this ride, with planned times. Things that would be in the dark are left out. */
export function cuesFor(ride: string, legs: RideLeg[] | undefined, date: string): Cue[] {
  if (!legs) return []
  return SIGHTS.filter((s) => s.ride === ride).flatMap((s) => {
    const [a, b] = [at(legs, s.a), at(legs, s.b, true)]
    if (!a || !b) return []
    const [ta, tb] = [zEpoch(date, a), zEpoch(date, b)]
    const t = Math.round(ta + (tb - ta) * s.f)
    const p = s.geo?.[0] ?? NODES[s.a] ?? NODES[s.b]
    if (p && sunPos(t, p[0], p[1]).alt < -4) return []
    return [{ ...s, t, until: t + s.stay * 60000 }]
  }).sort((x, y) => x.t - y.t)
}
export const turnsFor = (ride: string) => TURNS.filter((t) => t.ride === ride)

const flat = (p: [number, number], o: [number, number]): [number, number] => [(p[1] - o[1]) * 111320 * Math.cos(o[0] * R), (p[0] - o[0]) * 110540]
/**
 * How late the train is running, in ms, from where the phone is: the fix is laid onto the line between two stops
 * and compared with the time the timetable gives for that spot. Null when we are clearly not on this line.
 */
export function drift(legs: RideLeg[] | undefined, date: string, fix: Pick<Fix, 'lat' | 'lng' | 'acc' | 'ts'> | null, now: number): number | null {
  if (!legs || !fix || fix.acc > 800 || now - fix.ts > 120_000) return null
  let best: { d: number; late: number } | null = null
  for (const l of legs) {
    const pts = l.stops.flatMap(([n, hm]) => (NODES[n] ? [{ p: NODES[n], t: zEpoch(date, hm) }] : []))
    for (let i = 1; i < pts.length; i++) {
      const o = pts[i - 1].p
      const [bx, by] = flat(pts[i].p, o)
      const [x, y] = flat([fix.lat, fix.lng], o)
      const len = bx * bx + by * by
      if (!len) continue
      const k = Math.max(0, Math.min(1, (x * bx + y * by) / len))
      const d = Math.hypot(x - k * bx, y - k * by)
      const late = fix.ts - (pts[i - 1].t + k * (pts[i].t - pts[i - 1].t))
      if (d < Math.max(2500, Math.sqrt(len) * 0.16) && Math.abs(late) < 45 * 60000 && (!best || d + Math.abs(late) / 400 < best.d + Math.abs(best.late) / 400)) best = { d, late }
    }
  }
  return best && Math.abs(best.late) > 60_000 ? best.late : best ? 0 : null
}
export const flip = (s: Side): Side => (s === 'ซ้าย' ? 'ขวา' : s === 'ขวา' ? 'ซ้าย' : s)
