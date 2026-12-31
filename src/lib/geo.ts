import { useSyncExternalStore } from 'react'
import { STATIONS, STAYS } from '../data/places'
import { DAYS, type LatLng } from '../data'
import { getState, subscribe as subscribeStore } from './store'
import { can } from './env'

/**
 * One shared location watcher for the whole app.
 * It runs only while the GPS setting is on, the page is visible and at least one screen asks for it.
 * In battery-saver mode it takes a coarse fix once a minute instead of watching continuously.
 */

export interface Fix {
  lat: number
  lng: number
  /** accuracy radius in metres */
  acc: number
  ts: number
  /** metres above the sea, when the phone knows */
  alt?: number
  /** the way we are moving, degrees from north; only while walking */
  course?: number
}

export type GeoError = 'denied' | 'unavailable' | 'unsupported' | null

let fix: Fix | null = null
let error: GeoError = null
let users = 0
/** screens that need every step (the follow map); they win over battery saving */
let keen = 0
let watchedKeen = false
let watchId: number | null = null
let timer: number | undefined
const listeners = new Set<() => void>()
let snapshot: { fix: Fix | null; error: GeoError } = { fix, error }

function emit() {
  snapshot = { fix, error }
  listeners.forEach((l) => l())
}

function onPos(p: GeolocationPosition) {
  fix = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: Date.now(), ...(p.coords.altitude != null ? { alt: p.coords.altitude } : {}), ...(p.coords.heading != null && Number.isFinite(p.coords.heading) && (p.coords.speed ?? 0) > 0.6 ? { course: p.coords.heading } : {}) }
  error = null
  emit()
}
function onErr(e: GeolocationPositionError) {
  error = e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable'
  emit()
}

function stop() {
  if (watchId != null) navigator.geolocation.clearWatch(watchId)
  watchId = null
  window.clearInterval(timer)
  timer = undefined
}

function sync() {
  const { gps, saver } = getState().settings
  const want = gps && users > 0 && document.visibilityState === 'visible'
  if (!can.geo) {
    if (want && error !== 'unsupported') {
      error = 'unsupported'
      emit()
    }
    return
  }
  if (!want) return stop()
  if (saver && !keen) {
    if (watchId != null) stop()
    if (timer == null) {
      const once = () => navigator.geolocation.getCurrentPosition(onPos, onErr, { enableHighAccuracy: false, maximumAge: 60_000, timeout: 20_000 })
      once()
      timer = window.setInterval(once, 60_000)
    }
  } else {
    if (timer != null || (watchId != null && watchedKeen !== keen > 0)) stop()
    if (watchId == null) { watchedKeen = keen > 0; watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: keen ? 1_000 : 10_000, timeout: 30_000 }) }
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', sync)
  subscribeStore(sync)
}

function subscribe(l: () => void) {
  listeners.add(l)
  users++
  sync()
  return () => {
    listeners.delete(l)
    users--
    sync()
  }
}

/** Ask for every step until the returned function is called. */
export function keenGps(): () => void {
  keen++
  sync()
  return () => { keen--; sync() }
}

/** The latest position (null until the first fix) while the GPS setting is on. */
export function useGeo() {
  return useSyncExternalStore(subscribe, () => snapshot)
}

const EMPTY: typeof snapshot = { fix: null, error: null }
const noop = () => () => {}
/** Like useGeo, but only watches while `on` is true (hooks cannot be called conditionally). */
export function useGeoWhen(on: boolean) {
  return useSyncExternalStore(on ? subscribe : noop, () => (on ? snapshot : EMPTY))
}

/** Ask for permission from a user gesture, then turn the setting on. Resolves true when a fix came back. */
export function enableGps(set: (v: boolean) => void): Promise<boolean> {
  return new Promise((res) => {
    if (!can.geo) return res(false)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        onPos(p)
        set(true)
        res(true)
      },
      (e) => {
        onErr(e)
        res(false)
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    )
  })
}

/** A fix is useful for walking maths when it is recent and reasonably precise. */
export const freshFix = (f: Fix | null, now = Date.now()): f is Fix => !!f && now - f.ts < 3 * 60_000 && f.acc <= 250

export function distance(a: LatLng, b: LatLng) {
  const R = 6371e3
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Walking minutes at the mother's pace: streets are ~30% longer than a straight line; ~55 m/min (45 in relaxed mode). */
export function walkMinutes(m: number, relaxed = false) {
  return Math.max(1, Math.round((m * 1.3) / (relaxed ? 45 : 55)))
}

export function fmtDist(m: number) {
  if (m < 1000) return `${Math.round(m / 10) * 10} ม.`
  return `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} กม.`
}

/** Where we board. Positions of the stops themselves, from the Swiss timetable (transport.opendata.ch), 24 Dec 2026. */
const EXTRA: Record<string, LatLng> = {
  'Zürich HB': { lat: 47.37818, lng: 8.54021 }, 'Zürich, Helmhaus': { lat: 47.36955, lng: 8.54348 }, 'Zürich, Central': { lat: 47.3771, lng: 8.544 },
  Rosengarten: { lat: 46.95212, lng: 7.46119 },
  'Zermatt GGB': { lat: 46.02394, lng: 7.74867 },
  Gornergrat: { lat: 45.98332, lng: 7.7822 },
  Riffelberg: { lat: 45.99295, lng: 7.75509 },
  Colmar: { lat: 48.07247, lng: 7.34655 },
  Kandersteg: { lat: 46.49539, lng: 7.67181 },
  Blausee: { lat: 46.53431, lng: 7.66825 },
  Grindelwald: { lat: 46.62436, lng: 8.03331 },
  'Kleine Scheidegg': { lat: 46.58479, lng: 7.96012 },
  Wengen: { lat: 46.6049, lng: 7.921 },
  Mürren: { lat: 46.56411, lng: 7.89724 },
  'Mürren (Schilthornbahn)': { lat: 46.55773, lng: 7.89128 },
  Gimmelwald: { lat: 46.54714, lng: 7.89349 },
  Isenfluh: { lat: 46.62036, lng: 7.89522 },
  'Isenfluh, Dorf': { lat: 46.62104, lng: 7.89552 },
  Sulwald: { lat: 46.62342, lng: 7.88807 },
  Thun: { lat: 46.75485, lng: 7.62961 },
  'Lauterbrunnen, Bahnhof': { lat: 46.59836, lng: 7.90799 },
  'Iseltwald, Dorfplatz': { lat: 46.71159, lng: 7.96386 },
  'Interlaken West': { lat: 46.68263, lng: 7.85146 },
}

export function placeCoord(name: string | undefined): LatLng | null {
  if (!name) return null
  const st = STATIONS.find((s) => s.name === name)
  if (st) return { lat: st.lat, lng: st.lng }
  return EXTRA[name] ?? null
}

/** Rides that leave from another door than the station they are named after. */
const BOARD: Record<string, LatLng> = { 'd2-t3': EXTRA['Zermatt GGB'], 'd1-blm': { lat: 46.59876, lng: 7.90718 } }
export const boardAt = (ev: { id: string; from?: string }): LatLng | null => BOARD[ev.id] ?? placeCoord(ev.from)

/** The nearest known place (station, stay) — for the assistant's context. */
export function nearestPlace(p: LatLng): { name: string; m: number } | null {
  const all = [
    ...STATIONS.map((s) => ({ name: `สถานี ${s.name}`, lat: s.lat, lng: s.lng })),
    ...Object.entries(EXTRA).map(([name, c]) => ({ name, ...c })),
    ...DAYS.flatMap((d) => d.walks.flatMap((w) => w.stops.map((x) => ({ name: x.name, lat: x.lat, lng: x.lng })))),
    ...STAYS.map((s) => ({ name: `ที่พัก ${s.name}`, lat: s.lat, lng: s.lng })),
  ]
  let best: { name: string; m: number } | null = null
  for (const x of all) {
    const m = distance(p, x)
    if (!best || m < best.m) best = { name: x.name, m }
  }
  return best
}

/** Current fix for code outside React (assistant context). */
export const currentFix = () => fix
