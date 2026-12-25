import { useEffect, useSyncExternalStore } from 'react'
import { walkById, type Stop } from '../data'
import { useNow } from '../lib/clock'
import { tripStatus, todayView } from '../lib/engine'
import { distance, useGeo, type Fix } from '../lib/geo'
import { progress } from '../lib/walkPlan'
import { getState, setState, useStore } from '../lib/store'
import { tellStop } from '../lib/guideMode'
import { screen } from '../lib/follow'
import { toast } from '../lib/bus'

/* The walk tour on screen (WalkView) takes priority over the one in today's plan. */
let focusWalk: string | null = null
/** the stops of the walk as it is being done now, in order, and whether its map is open full screen */
let focusKeys: string[] | null = null
let following = false
/** stops before this one were left out on purpose */
let from = -1
export const setFocusFrom = (i: number) => { from = i }
const fl = new Set<() => void>()
export function setFocusWalk(id: string | null, keys: string[] | null = null, follow = false) {
  focusWalk = id
  focusKeys = keys
  following = follow
  fl.forEach((l) => l())
}
const useFocus = <T,>(get: () => T) =>
  useSyncExternalStore(
    (l) => {
      fl.add(l)
      return () => fl.delete(l)
    },
    get,
  )

/** Mounted once in the app. Decides which walk tour is active and only then turns on the location watcher. */
export default function ArrivalAgent() {
  const gps = useStore((s) => s.settings.gps)
  const focus = useFocus(() => focusWalk)
  const open = useFocus(() => following)
  const now = useNow(30)
  if (!gps) return null
  const trip=tripStatus(now)
  // a walk belongs to a plan (cid), not to a calendar position: they differ when days 2 and 3 are swapped
  // with its map open full screen we are plainly doing that walk, whatever the calendar says
  if (focus && !open && walkById(focus)?.day.n !== (trip.day?.cid ?? trip.day?.n)) return null
  let walkId = focus
  if (!walkId) {
    const st = tripStatus(now)
    if (st.day) walkId = todayView(st.day, now, getState()).current?.walkId ?? null
  }
  return walkId ? <Watch key={walkId} walkId={walkId} /> : null
}

/** Shared detector state: survives re-renders and screen changes within the session. */
const det = {
  lastMarked: null as { lat: number; lng: number } | null,
  armed: true,
  cand: null as { key: string; since: number } | null,
  auto: new Set<string>(),
}

/** Radius that counts as "here", widened by the fix's accuracy, but never so wide that it reaches the next sight. */
export const radius = (f: { acc: number }, gap = Infinity) => Math.min(80, Math.max(35, f.acc + 25), Math.max(15, gap * 0.6))

/**
 * The stop we are at, or null. With `keys` (the walk as it is being done) only the next stop counts, and the one after it when we are right on it:
 * walking past the stop behind that, or one that is not in this version of the walk, ticks nothing.
 */
export function pickArrival(stops: { key: string; s: Stop }[], f: Fix, visited: Record<string, boolean>, keys?: string[] | null, skipTo = -1) {
  const list = keys ? keys.flatMap((k) => stops.find((x) => x.key === k) ?? []) : stops
  const at = keys ? progress(list, visited).next : -1
  const next = at < 0 ? -1 : Math.max(at, skipTo)
  const gap = (x: { s: Stop }) => Math.min(...list.map((y) => distance(x.s, y.s)).filter((m) => m > 5))
  if (det.lastMarked && distance(f, det.lastMarked) > Math.min(60, radius(f) * 1.6)) det.armed = true
  const can = list.flatMap((x, i) => {
    if (visited[x.key] || det.auto.has(x.key)) return []
    if (keys && (next < 0 || i < next || i > next + 1)) return []
    // the bottom of a lift is passed on the way up as well: it only counts once the walk at the top has begun
    if (i > 1 && x.s.liftUrl && !list.slice(0, i).some((y) => visited[y.key])) return []
    const m = distance(f, x.s)
    if (m > radius(f, gap(x)) || (keys && i > next && (m > 20 || f.acc > 20))) return []
    // an out-and-back tour passes the same point twice: wait until we have left it before counting it again
    if (!det.armed && det.lastMarked && distance(x.s, det.lastMarked) <= 25) return []
    return [{ x, m }]
  })
  return can.sort((a, b) => a.m - b.m)[0]?.x ?? null
}

function Watch({ walkId }: { walkId: string }) {
  const { fix } = useGeo()
  const tick = useNow(10)
  const voice = useStore((s) => s.settings.voice)
  const visited = useStore((s) => s.stops)

  useEffect(() => {
    const found = walkById(walkId)
    if (!found || !fix) return
    if (fix.acc > 100 || Date.now() - fix.ts > 90_000) return
    const stops = found.walk.stops.map((s, i) => ({ key: `${walkId}:${i}`, s }))
    const hit = pickArrival(stops, fix, visited, focusWalk === walkId ? focusKeys : null, from)
    if (!hit) {
      det.cand = null
      return
    }
    const t = Date.now()
    const close = distance(fix, hit.s) <= 20 && fix.acc <= 20
    if (!det.cand || det.cand.key !== hit.key) det.cand = { key: hit.key, since: t }
    // linger ~20 s (or be right on the spot) so walking past does not count
    if (!close && t - det.cand.since < 20_000) return
    det.cand = null
    det.auto.add(hit.key)
    det.lastMarked = { lat: hit.s.lat, lng: hit.s.lng }
    det.armed = false
    setState((s) => ({ ...s, stops: { ...s.stops, [hit.key]: true } }))
    if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) navigator.vibrate?.(120)
    // with the guide on, the bar at the bottom already says where we are
    if ((!voice || !tellStop(hit.key)) && !screen.open) toast(`ถึง ${hit.s.name} แล้ว · เช็กอินให้อัตโนมัติ`)
  }, [fix, tick, walkId, visited, voice])

  return null
}
