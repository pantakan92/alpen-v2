import { eventById } from '../data'
import { PLAN_B } from '../data/planb'
import { getState, setState, swapNow, type Adjust, type CustomItem, type Expense, type LuggageItem, type State } from './store'

/**
 * Hand the group's plan to another phone without a server: the data travels inside the link (after '#', so it is
 * never sent to the website) or a QR code. Photos, chat, journal, locker codes, phone numbers and API keys stay behind.
 */
export interface Packet {
  v: 1
  at: number
  from: string
  /** plan: the receiver takes these as they are */
  plan: Pick<State, 'done' | 'board' | 'planB' | 'adjust' | 'swap23'> & { order?: number }
  /** shared lists: added to what the receiver already has */
  more?: { stops: State['stops']; checks: State['checks']; expenses: Expense[]; luggage: LuggageItem[]; custom: CustomItem[]; rates: State['rates'] }
}

const MAX = 400_000
const b64 = (u: Uint8Array) => {
  let s = ''
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192))
  // '.' instead of '-': the router splits on '--'
  return btoa(s).replace(/\+/g, '.').replace(/\//g, '_').replace(/=+$/, '')
}
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/\./g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

async function pump(u: Uint8Array, t: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const reader = new Blob([u as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array>).getReader()
  const parts: Uint8Array[] = []
  let n = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    n += value.length
    if (n > MAX) { void reader.cancel(); throw new Error('too big') }
    parts.push(value)
  }
  const out = new Uint8Array(n)
  let i = 0
  for (const p of parts) { out.set(p, i); i += p.length }
  return out
}

export function buildPacket(from: string, full: boolean, now = Date.now()): Packet {
  const s = getState()
  const on = <T,>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).filter(([, v]) => v)) as Record<string, T>
  return {
    v: 1, at: now, from,
    plan: { done: s.done, board: s.board, planB: on(s.planB), adjust: s.adjust, swap23: s.swap23, order: s.order },
    ...(full ? { more: { stops: on(s.stops), checks: on(s.checks), expenses: s.expenses, luggage: s.luggage.map(({ photo: _p, code: _c, ...l }) => ({ ...l, code: '' })), custom: s.custom, rates: s.rates } } : {}),
  }
}

export async function encode(p: Packet): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(p))
  if (typeof CompressionStream === 'undefined') return '0' + b64(raw)
  return '1' + b64(await pump(raw, new CompressionStream('deflate-raw')))
}

type Rec = Record<string, unknown>
const isRec = (x: unknown): x is Rec => !!x && typeof x === 'object' && !Array.isArray(x)
const str = (x: unknown, n = 400) => (typeof x === 'string' ? x.slice(0, n) : '')
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
const pick = <T,>(r: unknown, ok: (k: string, v: unknown) => v is T): Record<string, T> => (isRec(r) ? Object.fromEntries(Object.entries(r).slice(0, 2000).filter(([k, v]) => k !== '__proto__' && k.length < 200 && ok(k, v))) as Record<string, T> : {})
const list = (x: unknown) => (Array.isArray(x) ? x.slice(0, 3000).filter(isRec) : [])

/** A link can come from anyone: keep only values this app could have written itself. */
export function check(x: unknown): Packet {
  if (!isRec(x) || x.v !== 1 || !num(x.at) || !isRec(x.plan)) throw new Error('not ALPEN')
  const p = x.plan
  const day = (k: string) => /^[1-7]$/.test(k)
  const adjust: State['adjust'] = {}
  if (isRec(p.adjust)) for (const [k, v] of Object.entries(p.adjust)) {
    if (!day(k)) continue
    const ok = list(v).filter((a) => !!eventById(str(a.from)) && num(a.at) && (a.mode === 'dep' ? num(a.depAt) && (a.arrAt == null || (num(a.arrAt) && a.arrAt > a.depAt)) : (a.mode === 'late' || a.mode === 'extend') && num(a.delay) && Math.abs(a.delay) < 1440))
    if (ok.length) adjust[k] = ok as unknown as Adjust[]
  }
  // a phone that still has the old order may send its plan: it arrives in the new order
  const out: Packet = {
    v: 1, at: x.at, from: str(x.from, 30),
    plan: swapNow({
      done: pick(p.done, (k, v): v is number => !!eventById(k) && num(v)),
      board: pick(p.board, (k, v): v is 'boarded' | 'missed' => !!eventById(k) && (v === 'boarded' || v === 'missed')),
      planB: pick(p.planB, (k, v): v is string => day(k) && PLAN_B.some((b) => b.id === v)),
      adjust, swap23: p.swap23 === true, ...(num(p.order) && { order: p.order }),
    }),
  }
  if (isRec(x.more)) {
    const m = x.more
    const yes = (_: string, v: unknown): v is boolean => v === true
    const r = m.rates
    out.more = {
      stops: pick(m.stops, yes), checks: pick(m.checks, yes),
      expenses: list(m.expenses).filter((e) => str(e.id) && num(e.ts) && num(e.day) && num(e.amount) && ['CHF', 'EUR', 'THB'].includes(e.cur as string)).map((e) => ({ id: str(e.id, 60), ts: e.ts as number, day: e.day as number, amount: e.amount as number, cur: e.cur as Expense['cur'], cat: str(e.cat, 60), note: str(e.note), who: str(e.who, 60) })),
      luggage: list(m.luggage).filter((l) => str(l.id) && num(l.ts)).map((l) => ({ id: str(l.id, 60), ts: l.ts as number, place: str(l.place), locker: str(l.locker, 60), code: '', until: str(l.until, 60), note: str(l.note), collected: l.collected === true })),
      custom: list(m.custom).filter((c) => str(c.id) && str(c.list) && str(c.text)).map((c) => ({ id: str(c.id, 60), list: str(c.list, 60), text: str(c.text) })),
      rates: isRec(r) && num(r.chf) && num(r.eur) && r.chf > 0 && r.eur > 0 ? { chf: r.chf, eur: r.eur } : null,
    }
  }
  return out
}

/** Accepts the bare code, a whole link, or a chat message with the link in it. */
export async function decode(text: string): Promise<Packet> {
  const code = text.match(/sync--([01][A-Za-z0-9._]+)/)?.[1] ?? text.trim().match(/^[01][A-Za-z0-9._]+$/)?.[0]
  if (!code || code.length > MAX) throw new Error('no code')
  const u = unb64(code.slice(1))
  const raw = code[0] === '1' ? await pump(u, new DecompressionStream('deflate-raw')) : u
  return check(JSON.parse(new TextDecoder().decode(raw)))
}

export function merge(s: State, p: Packet): State {
  const byId = <T extends { id: string }>(a: T[], b: T[], keep?: (old: T, fresh: T) => T) => {
    const m = new Map(a.map((x) => [x.id, x]))
    for (const x of b) { const old = m.get(x.id); m.set(x.id, old && keep ? keep(old, x) : x) }
    return [...m.values()]
  }
  const next: State = { ...s, ...p.plan }
  if (p.more) {
    next.stops = { ...s.stops, ...p.more.stops }
    next.checks = { ...s.checks, ...p.more.checks }
    next.expenses = byId(s.expenses, p.more.expenses).sort((a, b) => b.ts - a.ts)
    // the locker code and photo never travel: keep our own
    next.luggage = byId(s.luggage, p.more.luggage, (o, n) => ({ ...n, code: o.code, ...(o.photo ? { photo: o.photo } : {}) }))
    next.custom = byId(s.custom, p.more.custom)
    if (p.more.rates) next.rates = p.more.rates
  }
  return next
}
export const applyPacket = (p: Packet) => setState((s) => ({ ...merge(s, p), settings: { ...s.settings, onboarded: true } }))
export const samePlan = (s: State, p: Packet) => JSON.stringify([s.done, s.board, s.adjust, s.swap23, s.planB]) === JSON.stringify([p.plan.done, p.plan.board, p.plan.adjust, p.plan.swap23, p.plan.planB])
