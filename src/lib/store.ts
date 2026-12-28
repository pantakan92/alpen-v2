import { useSyncExternalStore } from 'react'
import { local } from './safe'
import { toast } from './bus'

export type Energy = 'relax' | 'standard' | 'explorer'
export type Theme = 'auto' | 'light' | 'dark'

export interface Expense {
  id: string
  ts: number
  day: number
  amount: number
  cur: 'CHF' | 'EUR' | 'THB'
  cat: string
  note: string
  who: string
}
export interface JournalEntry {
  id: string
  ts: number
  day: number
  text: string
  mood: number
  photo?: string // idb key
}
export interface LuggageItem {
  id: string
  ts: number
  place: string
  locker: string
  code: string
  until: string
  note: string
  photo?: string
  collected: boolean
}
export interface ChatMsg {
  role: 'user' | 'assistant'
  text: string
  ts: number
  src?: 'offline' | 'claude' | 'openrouter' | 'preview'
  /** the answer used live web search */
  web?: boolean
  sources?: { url: string; title: string }[]
  /** the trip clock this answer was worked out for (Zurich), and whether that clock was a rehearsal */
  at?: number
  sim?: boolean
  /** the trip day it is about */
  about?: number
  /** a sheet that carries on from the answer */
  act?: ChatAct
  /** buttons under the answer, and what it was worked out from */
  acts?: import('./reply').Do[]
  used?: string[]
  /** a small copy of the photo that was asked about */
  img?: string
}
export type ChatAct = 'wc' | 'warm' | 'food' | 'shop' | 'locker' | 'home'

/** One line of a checklist the group added themselves. */
export interface CustomItem { id: string; list: string; text: string }

export type AiProvider = 'claude' | 'openrouter'

/** A correction to today's plan, applied on top of the original timetable (see lib/replan). */
export type Adjust =
  | { from: string; at: number; mode: 'dep'; depAt: number; arrAt?: number }
  | { from: string; at: number; mode: 'late' | 'extend'; delay: number }

export interface State {
  v: 1
  settings: {
    guidance?: 'guided' | 'normal' | 'independent'
    energy: Energy
    theme: Theme
    large: boolean
    saver: boolean
    notify: boolean
    apiKey: string
    sonPhone: string
    leader: string
    onboarded: boolean
    /** use the phone's location for walk times and stop check-in */
    gps: boolean
    /** read the stop story aloud on automatic arrival */
    voice: boolean
    /** say the turns on the walking map; follows the spoken guide until chosen */
    sayTurns?: boolean
    aiProvider: AiProvider
    orKey: string
    orModel: string
    webSearch: boolean
    /** send the current position to the AI provider with each question */
    aiLocation: boolean
    aiLocationConsent?: boolean
    /** simplified screen for the mother's phone */
    mom?: boolean
    /** judge a place by the hours we are there ('stay') or by all daylight ('day') */
    skyBy?: 'stay' | 'day'
    /** show the maps as aerial photographs */
    sat?: boolean
    /** gentle chime with in-app alerts */
    chime?: boolean
  }
  bookingRefs: Record<string, string>
  sim: { on: boolean; base: number; real: number }
  done: Record<string, number>
  board: Record<string, 'boarded' | 'missed'>
  planB: Record<string, string>
  stops: Record<string, boolean>
  checks: Record<string, boolean>
  expenses: Expense[]
  journal: JournalEntry[]
  luggage: LuggageItem[]
  chat: ChatMsg[]
  dismissed: Record<string, boolean>
  /** per trip day: corrections when the group runs late or takes another train */
  adjust: Record<string, Adjust[]>
  /** days 2 and 3 have traded dates */
  swap23: boolean
  /** which edition of the order of the days this phone's own corrections were made for */
  order: number
  /** what the group typed for the exchange rates (null = plan rates) */
  rates: { chf: number; eur: number } | null
  custom: CustomItem[]
  /** planned photos already taken */
  shots: Record<string, boolean>
  /** the taxi driver we booked for Eguisheim; stays on this phone */
  taxi: { name: string; phone: string; price: string }
}

const KEY = 'alpen:v1'

const ORDER = 2812
const initial: State = {
  v: 1,
  settings: {
    energy: 'standard',
    theme: 'auto',
    large: false,
    saver: false,
    notify: false,
    apiKey: '',
    sonPhone: '',
    leader: '',
    onboarded: false,
    gps: false,
    voice: false,
    aiProvider: 'openrouter',
    orKey: '',
    orModel: 'deepseek/deepseek-v4.1-flash-1214',
    webSearch: false,
    aiLocation: false,
  },
  bookingRefs: {},
  sim: { on: false, base: 0, real: 0 },
  done: {},
  board: {},
  planB: {},
  stops: {},
  checks: {},
  expenses: [],
  journal: [],
  luggage: [],
  chat: [],
  dismissed: {},
  adjust: {},
  // decided on the way: Colmar on the 27th, the lakes on the 28th, Zermatt on the 29th
  swap23: true,
  order: ORDER,
  rates: null,
  custom: [],
  shots: {},
  taxi: { name: '', phone: '', price: '' },
}

/** Keep a saved field only when it has the shape we expect, so one damaged value can never stop the app from opening. */
function clean(p: Partial<State>): Partial<State> {
  const out: Record<string, unknown> = {}
  for (const [k, def] of Object.entries(initial)) {
    const v = (p as Record<string, unknown>)[k]
    if (v === undefined) continue
    if (k === 'taxi') { const t = v as Partial<State['taxi']> | null; if (t && typeof t === 'object') out[k] = { name: String(t.name ?? '').slice(0, 40), phone: String(t.phone ?? '').replace(/[^\d+ ]/g, '').slice(0, 24), price: String(t.price ?? '').slice(0, 20) }; continue }
    if (k === 'rates') { if (v === null || (typeof v === 'object' && Number.isFinite((v as { chf: number }).chf) && Number.isFinite((v as { eur: number }).eur))) out[k] = v; continue }
    if (Array.isArray(def) ? Array.isArray(v) : typeof def === 'object' ? v && typeof v === 'object' && !Array.isArray(v) : typeof v === typeof def) out[k] = v
  }
  return out as Partial<State>
}

/** Every device that still has an older order of the days gets the new one, once. Corrections and ticks made on the days that moved go. */
export function swapNow<T extends { swap23?: boolean; order?: number } & Partial<Pick<State, 'adjust' | 'planB' | 'done' | 'board'>>>(p: T): T {
  if (p.swap23 === true && p.order === ORDER) return p
  const drop = p.swap23 === true ? [3, 4] : [2, 3, 4]
  const keep = <V,>(r: Record<string, V> | undefined, gone: (k: string) => boolean) => Object.fromEntries(Object.entries(r ?? {}).filter(([k]) => !gone(k)))
  const moved = (id: string) => /^d[24]-/.test(id)
  return { ...p, swap23: true, order: ORDER, adjust: keep(p.adjust, (k) => drop.includes(Number(k))), planB: keep(p.planB, (k) => drop.includes(Number(k))), done: keep(p.done, moved), board: keep(p.board, moved) }
}

function load(): State {
  try {
    const raw = local.get(KEY)
    if (!raw) return initial
    const parsed = clean(JSON.parse(raw) as Partial<State>)
    // moved off the Meta models: devices that saved one pick up the new default
    if (parsed.settings?.orModel?.startsWith('meta/')) parsed.settings.orModel = initial.settings.orModel
    return { ...initial, ...swapNow(parsed), settings: { ...initial.settings, ...(parsed.settings ?? {}), aiLocation: parsed.settings?.aiLocationConsent === true && parsed.settings.aiLocation === true }, sim: { ...initial.sim } }
  } catch {
    return initial
  }
}

let state: State = load()
let realState: State | null = null
const listeners = new Set<() => void>()
let saveTimer: number | undefined
let warned = false

function flush() {
  if (saveTimer === undefined) return
  window.clearTimeout(saveTimer)
  saveTimer = undefined
  if (!local.set(KEY, JSON.stringify(realState ?? state)) && !warned) {
    warned = true
    toast('เครื่องนี้บันทึกข้อมูลไม่ได้ · สำรองข้อมูลไว้ก่อนปิดแอป')
  }
}
function persist() {
  if (typeof window === 'undefined') return
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(flush, 120)
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush()
  })
}

export function getState() {
  return state
}

export function setState(fn: (s: State) => State) {
  const next = fn(state)
  if (!state.sim.on && next.sim.on) {
    realState = state
    // All mutations during simulation affect an isolated in-memory copy.
    state = { ...structuredClone(next), settings: { ...next.settings, gps: false, notify: false, aiLocation: false, apiKey: '', orKey: '' } }
  } else if (state.sim.on && !next.sim.on && realState) {
    state = realState
    realState = null
  } else {
    // choices made in settings while simulating are real choices; only the trip data is a rehearsal
    if (state.sim.on && realState && next.settings !== state.settings) {
      const { gps, notify, aiLocation, apiKey, orKey } = realState.settings
      realState = { ...realState, settings: { ...next.settings, gps, notify, aiLocation, apiKey: next.settings.apiKey || apiKey, orKey: next.settings.orKey || orKey } }
    }
    state = next
  }
  persist()
  listeners.forEach((l) => l())
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

// another tab of the app saved something
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    if (realState) realState = load()
    else state = load()
    listeners.forEach((l) => l())
  }
})

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state))
}

// ---------- helpers ----------
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function setSetting<K extends keyof State['settings']>(k: K, v: State['settings'][K]) {
  setState((s) => ({ ...s, settings: { ...s.settings, [k]: v, ...(k === 'aiLocation' ? { aiLocationConsent: v === true } : {}) } }))
}

export function toggleCheck(key: string, v?: boolean) {
  setState((s) => ({ ...s, checks: { ...s.checks, [key]: v ?? !s.checks[key] } }))
}

export function toggleStop(key: string) {
  setState((s) => ({ ...s, stops: { ...s.stops, [key]: !s.stops[key] } }))
}

export function markDone(id: string, done = true) {
  setState((s) => {
    const d = { ...s.done }
    if (done) d[id] = Date.now()
    else delete d[id]
    return { ...s, done: d }
  })
}

export function markBoard(id: string, v: 'boarded' | 'missed' | null) {
  setState((s) => {
    const b = { ...s.board }
    if (v) b[id] = v
    else delete b[id]
    const dismissed = { ...s.dismissed }
    if (v === 'missed') delete dismissed[`miss:${id}`]
    return { ...s, board: b, dismissed }
  })
}

export function setPlanB(day: number, id: string | null) {
  setState((s) => {
    const p = { ...s.planB }
    if (id) p[day] = id
    else delete p[day]
    return { ...s, planB: p }
  })
}

export function dismiss(key: string) {
  setState((s) => ({ ...s, dismissed: { ...s.dismissed, [key]: true } }))
}

export function resetTripProgress() {
  setState((s) => ({
    ...s, done: {}, board: {}, stops: {}, dismissed: {}, adjust: {}, planB: {},
    checks: Object.fromEntries(Object.entries(s.checks).filter(([k]) => !k.startsWith('guide2:'))),
  }))
}

/** Trade the dates of the Zermatt and Colmar days. Corrections made on those two days no longer apply. */
export function setSwap(on: boolean) {
  setState((s) => {
    const adjust = { ...s.adjust }
    const planB = { ...s.planB }
    for (const n of [2, 3]) { delete adjust[n]; delete planB[n] }
    return { ...s, swap23: on, adjust, planB }
  })
}

/** Add a correction for a day. A newer one on the same event replaces the older. */
export function addAdjust(day: number, a: Adjust) {
  setState((s) => {
    const list = (s.adjust[day] ?? []).filter((x) => x.from !== a.from)
    return { ...s, adjust: { ...s.adjust, [day]: [...list, a] } }
  })
}

export function clearAdjust(day: number) {
  setState((s) => {
    const a = { ...s.adjust }
    delete a[day]
    return { ...s, adjust: a }
  })
}

export function exportData(): string {
  const saved = realState ?? state
  return JSON.stringify({ ...saved, bookingRefs: {}, settings: { ...saved.settings, apiKey: '', orKey: '' } }, null, 2)
}

export function importData(json: string) {
  const parsed = JSON.parse(json) as State
  const invalidField = Object.keys(initial).some(k => {
    if (['v', 'swap23', 'order', 'rates'].includes(k)) return false
    const value = parsed?.[k as keyof State]
    if (value === undefined) return false
    return !value || typeof value !== 'object' || Array.isArray(value) !== Array.isArray(initial[k as keyof State])
  })
  if (parsed?.v !== 1 || invalidField || !parsed.settings || !parsed.stops ||
    Object.values(parsed.adjust ?? {}).some(a => !Array.isArray(a) || a.some(x =>
      !x || typeof x.from !== 'string' || !Number.isFinite(x.at) ||
      (x.mode === 'dep' ? !Number.isFinite(x.depAt) || (x.arrAt != null && !(Number.isFinite(x.arrAt) && x.arrAt > x.depAt))
        : !['late', 'extend'].includes(x.mode) || !Number.isFinite(x.delay))))) throw new Error('ไฟล์ไม่ใช่ข้อมูล ALPEN')
  setState((s) => ({ ...initial, ...swapNow(clean(parsed)), sim: s.sim, bookingRefs: s.bookingRefs, settings: { ...initial.settings, ...parsed.settings, apiKey: s.settings.apiKey, orKey: s.settings.orKey } }))
}
