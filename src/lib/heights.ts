import { DAYS } from '../data'
import { LADDER, type Rung } from '../data/heights'
import { cloudChance, hourNo, type Hour } from './daylight'
import { stayFor, stayHours } from './stay'
import { toMin } from './time'
import type { Board } from './weather'

/** One stop of the day at its own height: when we are there, and how likely it is to be inside the cloud then. */
export interface Step { g: Rung; /** our time there, null on a date that is not in the plan */ time: string | null; /** chance of standing in cloud, % */ p: number; n: number }
export interface Climb { top: { name: string; m: number }; /** cloud between the viewpoint and the summit, % */ up: number; stand: number; steps: Step[]; hours: Hour[]; /** snow or rain for at least half of our time */ wet: boolean; /** share of our time the sun should shine, % */ sun: number | null }

const visit = (g: Rung) => { const d = DAYS.find((x) => x.events.some((e) => e.id === g.ev)); const e = d?.events.find((x) => x.id === g.ev); return d && e ? { date: d.date, from: e.start, to: e.leaveBy ?? e.end ?? e.start } : null }
/** Whole hours a visit touches; a short stop still counts as the hour it falls in. */
export const hoursIn = (from: string, to: string) => { const [a, b] = [toMin(from), toMin(to)]; const out = []; for (let h = Math.floor(a / 60); h * 60 < Math.max(b, a + 1); h++) if (Math.min(b, h * 60 + 60) - Math.max(a, h * 60) >= 15 || b - a < 30) out.push(h); return out.length ? out : [Math.floor(a / 60)] }
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length

/** Cloud against every height of a place on one date. Null until a download with all the models has come in. */
export function climbOf(b: Board, place: string, date: string, today: string): Climb | null {
  const lad = LADDER[place]
  const hours = b.hours?.[place]?.[date]
  if (!lad?.rungs.length || !hours?.some((x) => x.r && x.z)) return null
  const st = stayFor(place, date)
  const ahead = Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000))
  const pick = (want: number[]) => hours.filter((x) => want.includes(hourNo(x)))
  const steps = lad.rungs.flatMap((g, i) => {
    const v = visit(g)
    const ours = v && st?.plan ? v : null
    const vals = pick(ours ? hoursIn(ours.from, ours.to) : st ? stayHours(st) : [9, 10, 11, 12, 13, 14, 15]).flatMap((x) => x.r?.[i] ?? [])
    return vals.length ? [{ g, time: ours ? `${ours.from}–${ours.to}` : null, n: Math.round(mean(vals)), p: cloudChance(mean(vals), ahead) }] : []
  })
  const there = pick(st ? stayHours(st) : [9, 10, 11, 12, 13, 14, 15])
  const seen = there.flatMap((x) => x.up ?? [])
  return steps.length && seen.length ? { top: lad.top, stand: lad.stand, up: Math.round(mean(seen)), steps, hours: hours.filter((x) => x.z && hourNo(x) >= 8 && hourNo(x) <= 17), wet: there.filter((x) => x.wet).length >= there.length / 2, sun: there.length && there.every((x) => x.open != null) ? Math.round(mean(there.map((x) => Math.max(0, Math.min(100, x.open!))))) : null } : null
}
export const chanceTh = (p: number) => (p < 20 ? 'น่าจะพ้นเมฆ' : p < 35 ? 'มีลุ้นพ้นเมฆ' : p < 60 ? 'ก้ำกึ่ง' : 'น่าจะอยู่ในเมฆ')
export const chanceTone = (p: number): 'go' | 'wait' | 'stop' => (p < 20 ? 'go' : p < 60 ? 'wait' : 'stop')

/** The one line worth reading first: which heights are clear and which are not. */
export function climbLine(c: Climb): string {
  if (c.wet) return 'หิมะหรือฝนตกเกือบทั้งช่วง มองได้ไม่ไกลไม่ว่าสูงแค่ไหน'
  const [clear, shut] = [c.steps.filter((s) => s.p < 25), c.steps.filter((s) => s.p >= 60)]
  const names = (l: Step[]) => l.map((s) => s.g.name).join(' กับ ')
  if (shut.length && clear.length) {
    const above = Math.min(...clear.map((s) => s.g.m)) > Math.max(...shut.map((s) => s.g.m))
    return above ? `ข้างล่างหมอก ข้างบนโปร่ง ${names(clear)} น่าจะพ้นเมฆ` : `ข้างบนปิด ข้างล่างโปร่ง ${names(clear)} น่าจะยังเห็นวิว`
  }
  if (shut.length) return `${names(shut)} น่าจะอยู่ในเมฆ`
  if (c.up >= 60) return `จุดที่ยืนน่าจะพ้นเมฆ แต่เมฆบังทางไปยอด ${c.top.name}`
  if (clear.length === c.steps.length && c.up < 40 && (c.sun ?? 100) < 65) return `เมฆอยู่สูงกว่ายอด ${c.top.name} ฟ้าอาจขาวแต่น่าจะเห็นเขา`
  if (clear.length === c.steps.length) return c.up < 30 ? 'น่าจะพ้นเมฆทุกความสูง ถึงยอดเขา' : `จุดที่ยืนน่าจะพ้นเมฆทุกจุด ยอด ${c.top.name} มีเมฆบังบ้าง`
  return `ยังก้ำกึ่งที่ ${names(c.steps.filter((s) => s.p >= 25))}`
}
