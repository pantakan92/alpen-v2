import { FRAME, MINUTES, REGIONS, type Region } from '../data/regions'
import type { DayFx } from '../data/forecast'
import { daysFor } from './days'
import { fxFor, rate, swapAdvice, type Board, type Hour, type Rating } from './weather'

/**
 * "Where is the sky good on the 28th?": every place we could go, rated for one date, with what it takes to go there.
 */
export type Fit = 'plan' | 'swap' | 'easy' | 'day' | 'long' | 'far'
export const FIT_TH: Record<Fit, string> = { plan: 'แผนของวันนี้', swap: 'สลับวันได้ในแอป', easy: 'ไปกลับสบาย', day: 'ใช้ทั้งวัน', long: 'วันยาว นั่งรถเยอะ', far: 'ไกลเกินไปสำหรับวันนี้' }
export interface Option { r: Region; f: DayFx; s: Rating; fit: Fit; out: number; /** its own plan day comes before this date */ been: boolean; ride: string; effect: string[] }

const PAIR: Record<string, string> = { '2026-12-27': '2026-12-28', '2026-12-28': '2026-12-27' }
/** 110 → "1:50 ชม.", short enough to stay on one line */
const span = (min: number) => { const m = Math.round(min / 5) * 5; return m < 60 ? `${m} นาที` : m % 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} ชม.` : `${m / 60} ชม.` }
const dm = (date: string) => String(Number(date.slice(8)))

export function fitOf(r: Region, date: string, swap: boolean): Fit {
  const own = daysFor(swap).find((d) => d.cid === r.cid && r.cid != null)
  if (own?.date === date) return 'plan'
  if (own && PAIR[date] === own.date && (r.cid === 2 || r.cid === 3)) return 'swap'
  const fr = FRAME[date]
  const [a, b] = [MINUTES[fr.from][r.id], MINUTES[fr.to][r.id]]
  if (a == null || b == null || a + b > fr.max) return 'far'
  return a + b <= 150 ? 'easy' : a + b <= 260 ? 'day' : 'long'
}

export function optionsFor(b: Board, date: string, swap: boolean): Option[] {
  const days = daysFor(swap)
  const today = days.find((d) => d.date === date)!
  const fr = FRAME[date]
  return REGIONS.flatMap((r) => {
    const f = fxFor(b, r.fx, date)
    if (!f) return []
    const own = days.find((d) => r.cid != null && d.cid === r.cid)
    const fit = fitOf(r, date, swap)
    const out = MINUTES[fr.from][r.id] ?? 999
    const effect: string[] = []
    if (fit === 'swap') effect.push(`สลับกับวันที่ ${dm(own!.date)} ได้ทั้งวัน เวลารถเปลี่ยนตามให้ แต่ต้องจัดตั๋ว TER และแท็กซี่ Colmar ใหม่เอง`)
    else if (fit !== 'plan') {
      if (own && own.date > date) effect.push(`อยู่ในแผนวันที่ ${dm(own.date)} แล้ว ถ้าไปวันนี้แทน วันที่ ${dm(own.date)} จะว่างให้เลือกที่อื่น`)
      else if (own) effect.push(`อยู่ในแผนวันที่ ${dm(own.date)} ซึ่งมาก่อนวันนี้`)
      if (today.cid === 3 && fit !== 'far') effect.push('วันนี้มีตั๋ว TER และแท็กซี่ของ Colmar ถ้าซื้อหรือนัดไว้แล้วต้องยกเลิกเอง')
      if (fr.note && fit !== 'far') effect.push(fr.note)
    }
    if (r.then && fit !== 'plan' && fit !== 'far') effect.push(r.then)
    return [{ r, f, s: rate(r.fx, f), fit, out, been: fit !== 'swap' && !!own && own.date < date, ride: out === 0 ? 'อยู่ที่เดิม ไม่ต้องนั่งรถ' : out < 240 ? `จาก ${fr.from} ราว ${span(out)}` : `จาก ${fr.from} เกิน 4 ชม.`, effect }]
  }).sort((x, y) => Number(x.fit === 'far') - Number(y.fit === 'far') || y.s.n - x.s.n || x.out - y.out)
}

/** One sentence for the top of the screen: keep the plan, or is somewhere else clearly better? */
export function verdict(list: Option[], sw?: ReturnType<typeof swapAdvice>): { tone: 'ok' | 'info' | 'warn'; title: string; text: string; best?: Option } {
  const plan = list.find((o) => o.fit === 'plan')
  // a suggestion has to be worth the ride: near enough, not a place we have already been, and a long journey costs points
  const value = (o: Option) => o.s.n - (o.fit === 'swap' ? 0 : o.out / 15)
  const worth = (k: 'view' | 'town') => list.filter((o) => o.r.kind === k && (o.fit === 'swap' || o.fit === 'easy' || o.fit === 'day') && !o.been)
    .sort((x, y) => value(y) - value(x))[0] as Option | undefined
  const [view, town] = [worth('view'), worth('town')]
  if (!plan) return { tone: 'info', title: 'ยังไม่มีพยากรณ์ของวันนี้', text: '' }
  // the Zermatt and Colmar days can trade places: say so first when the mountain is clearly better on the other date
  const pair = list.find((o) => o.fit === 'swap')
  if (pair && sw?.better) return { tone: 'warn', title: 'สลับวันที่ 27 กับ 28 น่าจะดีกว่า', text: `Gornergrat วันที่ 27 ได้ ${sw.d27} คะแนน วันที่ 28 ได้ ${sw.d28} คะแนน`, best: pair }
  const alt = view && view.s.tone !== 'stop' ? `ถ้าอยากเห็นวิวเขา ดีสุดคือ ${view.r.name} ${view.s.n} คะแนน` : 'ยอดเขาวันนี้ฟ้าปิดเกือบหมดอยู่แล้ว'
  if (plan.s.tone === 'go') return { tone: 'ok', title: `ไป ${plan.r.name} ตามแผนได้`, text: plan.r.kind === 'town' ? `${plan.s.th} เมฆไม่ค่อยมีผลเพราะเที่ยวในเมือง ${alt}` : `${plan.s.th} ${plan.s.n} คะแนน`, best: plan.r.kind === 'town' ? view : undefined }
  if (view && view.s.tone !== 'stop' && view.s.n - plan.s.n >= 15) return { tone: 'warn', title: `${view.r.name} ฟ้าดีกว่าแผนเดิม`, text: `${view.s.n} คะแนน เทียบกับ ${plan.r.name} ${plan.s.n} คะแนน · ${FIT_TH[view.fit]}`, best: view }
  if (plan.s.tone === 'stop' && town && town.s.tone !== 'stop') return { tone: 'warn', title: 'ฟ้าปิดเกือบทุกยอด', text: `เที่ยวเมืองคุ้มกว่า ดีสุดคือ ${town.r.name}${town.s.tone === 'wait' ? ' แต่อาจเปียก' : ''}`, best: town }
  return { tone: 'info', title: plan.s.tone === 'stop' ? 'วันนี้ฟ้าไม่ดีทุกที่' : 'ที่อื่นไม่ดีกว่าแผนเดิมชัดเจน', text: plan.s.tone === 'stop' ? 'ใช้แผนสำรองในร่มหรือริมทะเลสาบแทน' : `${plan.r.name} ${plan.s.n} คะแนน ยังลุ้นได้ ดูกล้องสดเช้าวันจริง` }
}

/** The clearest three hours between 8:00 and 17:00, when the download has hours. */
export function clearest(hours?: Hour[]): { from: string; to: string; cloud: number } | null {
  const h = (hours ?? []).filter((x) => x.t >= '08:00' && x.t <= '16:00' && Number.isFinite(x.cloud))
  let best: { from: string; to: string; cloud: number } | null = null
  for (let i = 0; i + 2 < h.length; i++) {
    const c = (h[i].cloud + h[i + 1].cloud + h[i + 2].cloud) / 3
    if (!best || c < best.cloud - 3) best = { from: h[i].t, to: `${String(Number(h[i + 2].t.slice(0, 2)) + 1).padStart(2, '0')}:00`, cloud: Math.round(c) }
  }
  return best
}

/** How much a forecast for this date is worth today. */
export function trust(date: string, today: string): string {
  const d = Math.round((Date.parse(date) - Date.parse(today)) / 86400000)
  if (d < 0) return 'วันนี้ผ่านไปแล้ว'
  if (d <= 1) return 'ใกล้พอจะใช้ตัดสินใจ แล้วดูกล้องสดอีกทีตอนเช้า'
  if (d <= 3) return `อีก ${d} วัน แนวโน้มพอใช้ได้ รายละเอียดยังเปลี่ยน`
  return `อีก ${d} วัน ดูเป็นแนวโน้มเท่านั้น ยังไม่ควรเปลี่ยนตั๋วเพราะตัวเลขนี้`
}
