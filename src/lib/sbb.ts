/**
 * Live Swiss timetable via the public transport.opendata.ch API (no key).
 * Everything here is best-effort: any network error, timeout or unexpected
 * payload resolves to an error state and the UI falls back to the planned
 * timetable from the guide. Planned times are never overwritten.
 */
import { fmtClock, zEpoch, zParts } from './time'
import { can } from './env'

const API = 'https://transport.opendata.ch/v1/connections'
/**
 * Names that the timetable service resolves to the wrong stop. 'Riffelberg' alone matches the Furi cable car, so the
 * Gornergrat railway is asked from its top station and the known 15 minutes down to Riffelberg are added.
 */
const QUERY: Record<string, { from: string; to: string; add?: number }> = {
  'Zermatt|Gornergrat': { from: '8501690', to: '8501694' },
  'Gornergrat|Riffelberg': { from: '8501694', to: '8501692' },
  'Riffelberg|Zermatt': { from: '8501694', to: '8501690', add: 15 },
  'Kandersteg|Blausee': { from: 'Kandersteg, Bahnhof', to: 'Blausee BE' },
  'Blausee|Spiez': { from: 'Blausee BE', to: 'Spiez' },
  'Mürren|Lauterbrunnen': { from: 'Mürren BLM', to: 'Lauterbrunnen' },
  'Lauterbrunnen|Mürren': { from: 'Lauterbrunnen', to: 'Mürren BLM' },
  'Mürren|Interlaken Ost': { from: 'Mürren BLM', to: 'Interlaken Ost' },
}
const TTL = 60_000
const TIMEOUT = 9_000

export interface LiveConn {
  /** planned departure, epoch ms */
  dep: number
  /** planned departure HH:MM, Zurich */
  depHM: string
  /** delay in minutes when the operator reports one (null = no report) */
  delay: number | null
  /** expected departure HH:MM (planned + delay, or prognosis) */
  expHM: string
  platform: string | null
  /** platform differs from the planned one */
  platformChanged: boolean
  arr: number | null
  arrHM: string | null
  /** e.g. "IC 8", "R", "B 230" */
  line: string
  changes: number | null
}

export type LiveResult =
  | { ok: true; list: LiveConn[]; at: number }
  | { ok: false; reason: 'offline' | 'timeout' | 'http' | 'format' | 'network' | 'preview'; at: number }

/** "2026-12-27T08:36:00+0100" → epoch ms (Safari can't parse "+0100"). */
export function parseTime(s: unknown, ts?: unknown): number | null {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) return ts * 1000
  if (typeof s !== 'string' || !s) return null
  const iso = s.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')
  const t = Date.parse(iso)
  return Number.isFinite(t) ? t : null
}

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null)

/** Defensive parse of one element of `connections`. Returns null if it is unusable. */
export function parseConn(raw: unknown): LiveConn | null {
  const c = obj(raw)
  const from = obj(c?.from)
  if (!c || !from) return null
  // the connection may start with a walk (Arth-Goldau → the Rigi platform): the time that matters is the vehicle's
  const rides = (Array.isArray(c.sections) ? c.sections : []).map(obj).filter((s): s is Obj => !!s && !!obj(s.journey))
  const ride = rides.length ? obj(rides[0].departure) : null
  const start = ride && parseTime(ride.departure, ride.departureTimestamp) != null ? ride : from
  const dep = parseTime(start.departure, start.departureTimestamp)
  if (dep == null) return null
  const prog = obj(start.prognosis)
  const progDep = parseTime(prog?.departure)
  let delay = num(start.delay)
  if (delay == null && progDep != null) delay = Math.round((progDep - dep) / 60000)
  const exp = progDep ?? (delay != null ? dep + delay * 60000 : dep)
  const plannedPlatform = str(start.platform)
  const progPlatform = str(prog?.platform)
  const platform = progPlatform ?? plannedPlatform
  const last = rides.length ? obj(rides[rides.length - 1].arrival) : null
  const to = last && parseTime(last.arrival, last.arrivalTimestamp) != null ? last : obj(c.to)
  const arrival = obj(to?.prognosis)
  const arr = parseTime(arrival?.arrival) ?? parseTime(to?.arrival, to?.arrivalTimestamp)
  // first vehicle section gives the line name
  let line = ''
  const sections = Array.isArray(c.sections) ? c.sections : []
  for (const s of sections) {
    const j = obj(obj(s)?.journey)
    if (j) {
      const cat = str(j.category) ?? ''
      const no = str(j.number) ?? ''
      line = `${cat} ${/^\d+$/.test(no) && no.length > 3 ? '' : no}`.trim() || str(j.name) || ''
      break
    }
  }
  if (!line && Array.isArray(c.products)) line = c.products.filter((p) => typeof p === 'string').slice(0, 2).join(' · ')
  return {
    dep,
    depHM: fmtClock(dep),
    delay,
    expHM: fmtClock(exp),
    platform,
    platformChanged: !!(progPlatform && plannedPlatform && progPlatform !== plannedPlatform),
    arr,
    arrHM: arr != null ? fmtClock(arr) : null,
    line,
    changes: num(c.transfers),
  }
}

const cache = new Map<string, LiveResult>()
const inflight = new Map<string, Promise<LiveResult>>()

/** Connections from → to around a Zurich wall time (date YYYY-MM-DD, time HH:MM). */
export function fetchConnections(from: string, to: string, date: string, time: string, force = false): Promise<LiveResult> {
  const key = `${from}|${to}|${date}|${time}`
  const hit = cache.get(key)
  if (!force && hit && Date.now() - hit.at < TTL) return Promise.resolve(hit)
  const running = inflight.get(key)
  if (running) return running
  const p = (async (): Promise<LiveResult> => {
    if (!can.net) return { ok: false, reason: 'preview', at: Date.now() }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, reason: 'offline', at: Date.now() }
    const alias = QUERY[`${from}|${to}`]
    const add = (alias?.add ?? 0) * 60000
    const ask = add ? fmtClock(zEpoch(date, time) - add) : time
    const q = new URLSearchParams({ from: alias?.from ?? from, to: alias?.to ?? to, date, time: ask, limit: '5' })
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT)
    try {
      const res = await fetch(`${API}?${q}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
      if (!res.ok) return { ok: false, reason: 'http', at: Date.now() }
      const data = obj(await res.json())
      const raw = data && Array.isArray(data.connections) ? data.connections : null
      if (!raw) return { ok: false, reason: 'format', at: Date.now() }
      const list = raw.map(parseConn).filter((x): x is LiveConn => !!x)
        .map((x) => (add ? { ...x, dep: x.dep + add, depHM: fmtClock(x.dep + add), expHM: fmtClock(x.dep + add + (x.delay ?? 0) * 60000), platform: null } : x))
        .sort((a, b) => a.dep - b.dep)
      return { ok: true, list, at: Date.now() }
    } catch (e) {
      return { ok: false, reason: (e as Error)?.name === 'AbortError' ? 'timeout' : 'network', at: Date.now() }
    } finally {
      clearTimeout(timer)
    }
  })().then((r) => {
    inflight.delete(key)
    // keep failures only briefly so a retry is possible soon
    cache.set(key, r.ok ? r : { ...r, at: Date.now() - TTL + 10_000 })
    return r
  })
  inflight.set(key, p)
  return p
}

/** The connection that is the planned train (same planned minute, ±2 min tolerance). */
export function findPlanned(list: LiveConn[], plannedMs: number): LiveConn | undefined {
  let best: LiveConn | undefined
  for (const c of list) {
    const d = Math.abs(c.dep - plannedMs)
    if (d <= 2 * 60000 && (!best || d < Math.abs(best.dep - plannedMs))) best = c
  }
  return best
}

export function zDateTime(ms: number) {
  const p = zParts(ms)
  return { date: p.date, time: fmtClock(ms) }
}

export const REASON_TH: Record<Exclude<LiveResult, { ok: true }>['reason'], string> = {
  offline: 'ออฟไลน์อยู่ · ใช้เวลาตามแผน',
  timeout: 'SBB ตอบช้า · ลองใหม่อีกครั้ง',
  http: 'ระบบตารางรถไม่ตอบ · ใช้เวลาตามแผน',
  format: 'อ่านข้อมูลตารางรถไม่ได้ · ใช้เวลาตามแผน',
  network: 'เชื่อมต่อตารางรถสดไม่ได้ · ใช้เวลาตามแผน',
  preview: 'ตัวอย่างนี้ต่อเน็ตไม่ได้ · ใช้ตารางที่บันทึกไว้',
}

/** The most recent successful live lookup for a route, if any (for the assistant's context). */
export function latestFor(from: string, to: string): Extract<LiveResult, { ok: true }> | null {
  let best: Extract<LiveResult, { ok: true }> | null = null
  for (const [k, r] of cache) {
    if (!r.ok || !k.startsWith(`${from}|${to}|`)) continue
    if (!best || r.at > best.at) best = r
  }
  return best && Date.now() - best.at < 30 * 60000 ? best : null
}

/** Turn a saved service into the same shape as a live one, so choosing it re-plans the day in the same way. */
export function savedConn(date: string, s: [string, string, string, string]): LiveConn {
  const dep = zEpoch(date, s[0])
  return { dep, depHM: s[0], delay: null, expHM: s[0], platform: s[3] || null, platformChanged: false, arr: zEpoch(date, s[1]), arrHM: s[1], line: s[2], changes: null }
}

/* ---------- free search: any stop, any time ---------- */
export interface BoardRow { dep: number; depHM: string; delay: number | null; platform: string | null; changed: boolean; line: string; kind: 'train' | 'bus' | 'boat' | 'lift'; to: string; via: string }
export type Reply<T> = { ok: true; data: T } | { ok: false; reason: Exclude<LiveResult, { ok: true }>['reason'] }
const ROOT = API.replace('/connections', '')
async function ask(path: string, q: Record<string, string>): Promise<Reply<Obj>> {
  if (!can.net) return { ok: false, reason: 'preview' }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, reason: 'offline' }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT)
  try {
    const res = await fetch(`${ROOT}/${path}?${new URLSearchParams(q)}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
    if (!res.ok) return { ok: false, reason: 'http' }
    const data = obj(await res.json())
    return data ? { ok: true, data } : { ok: false, reason: 'format' }
  } catch (e) {
    return { ok: false, reason: (e as Error)?.name === 'AbortError' ? 'timeout' : 'network' }
  } finally { clearTimeout(timer) }
}
const kindOf = (cat: string): BoardRow['kind'] => (/^(B|BUS|NFB|T|NB|EXB)$/i.test(cat) ? 'bus' : /^(BAT|FAE)$/i.test(cat) ? 'boat' : /^(GB|PB|LB|FUN|CC|SL|ASC)$/i.test(cat) ? 'lift' : 'train')
export function parseBoard(raw: unknown): BoardRow | null {
  const r = obj(raw)
  const stop = obj(r?.stop)
  const dep = parseTime(stop?.departure, stop?.departureTimestamp)
  if (!r || !stop || dep == null) return null
  const prog = obj(stop.prognosis)
  const cat = str(r.category) ?? ''
  const no = str(r.number) ?? ''
  const planned = str(stop.platform)
  const real = str(prog?.platform)
  const pass = (Array.isArray(r.passList) ? r.passList : []).map((x) => str(obj(obj(x)?.station)?.name)).filter((x): x is string => !!x)
  return { dep, depHM: fmtClock(dep), delay: num(stop.delay), platform: real ?? planned, changed: !!(real && planned && real !== planned), line: `${cat} ${no.length > 4 ? '' : no}`.trim() || str(r.name) || '', kind: kindOf(cat), to: str(r.to) ?? '', via: pass.slice(1, 5).join(' · ') }
}
export async function fetchBoard(station: string, date: string, time: string): Promise<Reply<{ name: string; rows: BoardRow[] }>> {
  const r = await ask('stationboard', { station, limit: '16', datetime: `${date} ${time}` })
  if (!r.ok) return r
  if (!Array.isArray(r.data.stationboard)) return { ok: false, reason: 'format' }
  return { ok: true, data: { name: str(obj(r.data.station)?.name) ?? station, rows: r.data.stationboard.map(parseBoard).filter((x): x is BoardRow => !!x).sort((a, b) => a.dep - b.dep) } }
}
const names = (d: Obj) => (Array.isArray(d.stations) ? d.stations : []).map((x) => ({ id: str(obj(x)?.id), name: str(obj(x)?.name) })).filter((x): x is { id: string; name: string } => !!x.id && !!x.name)
/** Stops matching what was typed; stops only, not addresses. */
export async function findStops(q: string): Promise<string[]> { const r = await ask('locations', { query: q, type: 'station' }); return r.ok ? names(r.data).map((x) => x.name).slice(0, 6) : [] }
export async function stopsNear(lat: number, lng: number): Promise<string[]> { const r = await ask('locations', { x: String(lat), y: String(lng), type: 'station' }); return r.ok ? names(r.data).map((x) => x.name).slice(0, 5) : [] }

export interface Trip extends LiveConn { legs: { line: string; from: string; to: string; dep: string; arr: string; pl: string | null; walk?: number }[] }
/** Full journeys between any two stops, with every change spelled out. */
export async function fetchTrips(from: string, to: string, date: string, time: string, arrive = false): Promise<Reply<Trip[]>> {
  const r = await ask('connections', { from, to, date, time, limit: '5', ...(arrive ? { isArrivalTime: '1' } : {}) })
  if (!r.ok) return r
  if (!Array.isArray(r.data.connections)) return { ok: false, reason: 'format' }
  return { ok: true, data: r.data.connections.flatMap((c) => {
    const base = parseConn(c)
    if (!base) return []
    const legs = (Array.isArray(obj(c)?.sections) ? (obj(c)!.sections as unknown[]) : []).flatMap((x) => {
      const s = obj(x), a = obj(s?.departure), b = obj(s?.arrival), j = obj(s?.journey)
      const d = parseTime(a?.departure, a?.departureTimestamp), e = parseTime(b?.arrival, b?.arrivalTimestamp)
      if (!s || !a || !b || d == null || e == null) return []
      const no = str(j?.number) ?? ''
      return [{ line: j ? `${str(j.category) ?? ''} ${no.length > 4 ? '' : no}`.trim() : 'เดิน', from: str(obj(a.station)?.name) ?? '', to: str(obj(b.station)?.name) ?? '', dep: fmtClock(d), arr: fmtClock(e), pl: str(obj(a.prognosis)?.platform) ?? str(a.platform), ...(j ? {} : { walk: Math.max(1, Math.round((e - d) / 60000)) }) }]
    })
    return [{ ...base, legs }]
  }) }
}
