import type { LatLng, Walk } from '../data'
import type { Leg, Pt } from './path'
import { decode } from './path'
import type { Mark } from './nav'
import { can } from './env'
import { local } from './safe'
import { getState } from './store'

/**
 * A walking route from where we stand, from the FOSSGIS router on OpenStreetMap data (the one the saved lines came from).
 * It is a volunteers' server: one question a second, and only when somebody walks or asks for it.
 */
const URL_ = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/'
export interface Way { pts: Pt[]; m: number; marks: Mark[] }
interface Osrm { code: string; routes?: { distance: number; geometry: string; legs: { steps: { name: string; maneuver: { location: [number, number]; type: string } }[] }[] }[]; waypoints?: { distance: number }[] }

let last = 0
const slot = async () => { const wait = Math.max(0, last + 1100 - Date.now()); last = Date.now() + wait; if (wait) await new Promise((r) => setTimeout(r, wait)) }
export const canRoute = () => can.net && navigator.onLine !== false && !getState().settings.saver

export async function askWay(a: LatLng, b: LatLng): Promise<Way | null> {
  if (!canRoute()) return null
  await slot()
  try {
    const at = (p: LatLng) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`
    const res = await fetch(`${URL_}${at(a)};${at(b)}?steps=true&overview=full&geometries=polyline`, { signal: AbortSignal.timeout(9000) })
    if (!res.ok) return null
    return readWay((await res.json()) as Osrm, a, b)
  } catch { return null }
}
export function readWay(j: Osrm, a: LatLng, b: LatLng): Way | null {
  const r = j.code === 'Ok' ? j.routes?.[0] : undefined
  // an answer that begins or ends far from us leads somewhere else
  if (!r || !r.geometry || (j.waypoints ?? []).some((w) => w.distance > 120)) return null
  const marks = r.legs.flatMap((l) => l.steps).filter((s) => s.maneuver.type !== 'arrive' && s.maneuver.type !== 'depart').map((s): Mark => [s.maneuver.location[1], s.maneuver.location[0], s.name ?? ''])
  return { pts: [[a.lat, a.lng], ...decode(r.geometry), [b.lat, b.lng]], m: Math.round(r.distance), marks }
}

/* ---- junctions and street names of the saved lines, kept for when there is no signal ---- */
const KEY = 'alpen:streets1'
let kept: Record<string, Mark[]> | null = null
const all = () => (kept ??= (() => { try { return JSON.parse(local.get(KEY) ?? '{}') as Record<string, Mark[]> } catch { return {} } })())
const id = (w: Walk, l: Leg) => { const [a, b] = [w.stops[l.from], w.stops[l.to]]; return [a.lat, a.lng, b.lat, b.lng].map((x) => x.toFixed(4)).join() }
export const marksOf = (w: Walk, l: Leg | undefined): Mark[] | undefined => (l && l.kind === 'path' ? all()[id(w, l)] : undefined)
export const wants = (w: Walk, legs: Leg[]) => legs.filter((l) => l.kind === 'path' && l.m > 40 && !all()[id(w, l)])
/** Fetch what is missing, one line a second. Stops when `go` says so or the server does not answer twice. */
export async function keepStreets(jobs: { w: Walk; l: Leg }[], go: () => boolean, tick?: (n: number) => void): Promise<number> {
  let n = 0, bad = 0
  for (const { w, l } of jobs) {
    if (!go() || bad > 1) break
    if (all()[id(w, l)]) { tick?.(++n); continue }
    const r = await askWay(w.stops[l.from], w.stops[l.to])
    if (!r) { bad++; continue }
    bad = 0
    all()[id(w, l)] = r.marks.map(([a, b, s]) => [Math.round(a * 1e5) / 1e5, Math.round(b * 1e5) / 1e5, s])
    local.set(KEY, JSON.stringify(all()))
    tick?.(++n)
  }
  return n
}
