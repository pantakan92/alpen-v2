import { RATES } from '../data/reference'
import { getState, type Expense, type State } from './store'

export type Cur = Expense['cur']
export const CATS = ['อาหาร', 'เดินทาง', 'ที่พัก', 'ตั๋ว/กระเช้า', 'ของฝาก', 'อื่น ๆ'] as const
/** 'กองกลาง' = paid from a shared purse everyone put the same amount into, so it never creates a debt. */
export const POOL = 'กองกลาง'
export const WHO = [POOL, 'ผม', 'แฟน', 'แม่'] as const
export const PEOPLE = ['ผม', 'แฟน', 'แม่'] as const

export const ratesOf = (s: Pick<State, 'rates'>) => s.rates ?? { chf: RATES.thbPerChf, eur: RATES.thbPerEur }
export function toTHB(n: number, cur: Cur, r = ratesOf(getState())) {
  return cur === 'THB' ? n : n * (cur === 'CHF' ? r.chf : r.eur)
}
export const convert = (n: number, from: Cur, to: Cur, r = ratesOf(getState())) => toTHB(n, from, r) / (to === 'THB' ? 1 : to === 'CHF' ? r.chf : r.eur)
export const money = (n: number, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d })
export const parseAmount = (s: string) => {
  const t = s.trim().replace(/\s/g, '')
  // "1,250.50" and "12,50" are both how people type
  const n = Number(/,\d{1,2}$/.test(t) && !t.includes('.') ? t.replace(/,(\d{1,2})$/, '.$1').replace(/,/g, '') : t.replace(/,/g, ''))
  return Number.isFinite(n) ? n : NaN
}

/** Who owes whom, in baht, so that everyone ends up having paid the same. */
export function settle(list: Expense[], r = ratesOf(getState())): { from: string; to: string; thb: number }[] {
  const paid = new Map<string, number>(PEOPLE.map((p) => [p, 0]))
  let shared = 0
  for (const e of list) {
    if (!paid.has(e.who)) continue
    const v = toTHB(e.amount, e.cur, r)
    paid.set(e.who, paid.get(e.who)! + v)
    shared += v
  }
  const each = shared / PEOPLE.length
  const bal = PEOPLE.map((p) => ({ p, v: paid.get(p)! - each }))
  const out: { from: string; to: string; thb: number }[] = []
  for (let guard = 0; guard < 6; guard++) {
    bal.sort((a, b) => a.v - b.v)
    const [low, high] = [bal[0], bal[bal.length - 1]]
    const v = Math.min(-low.v, high.v)
    if (v < 1) break
    out.push({ from: low.p, to: high.p, thb: Math.round(v) })
    low.v += v
    high.v -= v
  }
  return out
}
