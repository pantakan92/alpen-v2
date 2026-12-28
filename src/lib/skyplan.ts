import { FRAME, MINUTES, REGIONS, type Region } from '../data/regions'
import type { DayFx } from '../data/forecast'
import { nowMs } from './clock'
import { daysFor } from './days'
import { hourNo, timing } from './daylight'
import { stayHours, stayOf, type Stay } from './stay'
import { zParts } from './time'
import { clash } from './visibility'
import { basisNow, fxFor, hourBad, layerWord, modelViews, MOVE, rate, swapAdvice, swapOpen, trend, voters, type Board, type Rating, type Trend, type Views } from './weather'

/**
 * "Where is the sky good on the 28th?": every place we could go, rated for one date, with what it takes to go there.
 */
export type Fit = 'plan' | 'swap' | 'easy' | 'day' | 'long' | 'far'
export const FIT_TH: Record<Fit, string> = { plan: 'แผนของวันนี้', swap: 'สลับวันได้ในแอป', easy: 'ไปกลับสบาย', day: 'ใช้ทั้งวัน', long: 'วันยาว นั่งรถเยอะ', far: 'ไกลเกินไปสำหรับวันนี้' }
export interface Option { r: Region; date: string; f: DayFx; s: Rating; fit: Fit; out: number; /** its own plan day comes before this date */ been: boolean; ride: string; effect: string[]; /** where the cloud lies, in words */ sky: ReturnType<typeof layerWord>; trend: Trend | null; /** when we would be there */ stay: Stay | null; /** is that the good part of the day */ timing: string | null; views: Views | null }

const PAIR: Record<string, string> = { '2026-12-27': '2026-12-28', '2026-12-28': '2026-12-27' }
/** 110 → "1:50 ชม.", short enough to stay on one line */
const span = (min: number) => { const m = Math.round(min / 5) * 5; return m < 60 ? `${m} นาที` : m % 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} ชม.` : `${m / 60} ชม.` }
const dm = (date: string) => String(Number(date.slice(8)))

export function fitOf(r: Region, date: string, swap: boolean, today = zParts(nowMs()).date): Fit {
  const own = daysFor(swap).find((d) => d.cid === r.cid && r.cid != null)
  if (own?.date === date) return 'plan'
  if (own && !swap && swapOpen(today) && PAIR[date] === own.date && (r.cid === 2 || r.cid === 3)) return 'swap'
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
    const stay = stayOf(r.id, date)
    return [{ r, date, f, stay, views: modelViews(b, r.fx, date), timing: stay && basisNow() === 'stay' ? timing(b.hours?.[r.fx]?.[date], stay, stayHours(stay), r.kind === 'town', hourBad(r.fx)) : null, s: rate(r.fx, f), sky: layerWord(b, r.fx, date), trend: trend(b, r.fx, date), fit, out, been: fit !== 'swap' && !!own && own.date < date, ride: out === 0 ? 'อยู่ที่เดิม ไม่ต้องนั่งรถ' : out < 240 ? `จาก ${fr.from} ราว ${span(out)}` : `จาก ${fr.from} เกิน 4 ชม.`, effect }]
  }).sort((x, y) => Number(x.fit === 'far') - Number(y.fit === 'far') || y.s.n - x.s.n || x.out - y.out)
}

/** The date the mountain is planned for now, and the one it could move to. */
function swapDates(list: Option[]): [number, number] {
  const z = list.find((o) => o.r.id === 'gornergrat')
  const on27 = (z?.fit === 'plan') === (list[0]?.date === '2026-12-27')
  return on27 ? [27, 28] : [28, 27]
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
  if (pair && sw?.better) {
    const [now, other] = swapDates(list)
    const nums = `Gornergrat 27 ได้ ${sw.d27} · 28 ได้ ${sw.d28} · Colmar 27 ได้ ${sw.c27} · 28 ได้ ${sw.c28}`
    if (sw.safer) return { tone: 'warn', title: `วันที่ ${other} ปลอดภัยกว่าสำหรับ Gornergrat`, text: `${sw.backers}ว่าวันที่ ${other} เปิด แต่วันที่ ${now} ยังขัดกัน · ${nums}${sw.risk ? ` · ${sw.risk}` : ''}`, best: pair }
    if (sw.split) return { tone: 'info', title: 'สลับวันที่ 27 กับ 28 อาจดีกว่า แต่โมเดลยังขัดกัน', text: `${nums} · รอดูคืนวันที่ 26 ก่อนเปลี่ยนตั๋ว${sw.risk ? ` · ${sw.risk}` : ''}`, best: pair }
    return { tone: 'warn', title: 'สลับวันที่ 27 กับ 28 น่าจะดีกว่า', text: `${nums}${sw.risk ? ` · ${sw.risk}` : ''}`, best: pair }
  }
  const alt = view && view.s.tone !== 'stop' ? `ถ้าอยากเห็นวิวเขา ดีสุดคือ ${view.r.name} ${view.s.n} คะแนน` : view ? 'ยอดเขาที่ไปถึงได้วันนี้ฟ้าปิดเกือบหมดอยู่แล้ว' : ''
  if (plan.s.tone === 'go' && plan.s.mist) return { tone: plan.s.mist === 'fog' ? 'warn' : 'info', title: `ไป ${plan.r.name} ได้ แต่${plan.s.mist === 'fog' ? 'หมอกลง' : 'เสี่ยงหมอก'}`, text: `น่าจะไม่เปียก แต่อาจมองไม่ไกล เช็กกล้องสดก่อนออก ${alt}`.trim(), best: view }
  if (plan.s.tone === 'go') return { tone: 'ok', title: `ไป ${plan.r.name} ตามแผนได้`, text: plan.r.kind === 'town' ? `${plan.s.th} เมฆไม่ค่อยมีผลเพราะเที่ยวในเมือง ${alt}`.trim() : `${plan.s.th} ${plan.s.n} คะแนน`, best: plan.r.kind === 'town' ? view : undefined }
  if (view && view.s.tone !== 'stop' && view.s.n - plan.s.n >= 15) return { tone: 'warn', title: `${view.r.name} ฟ้าดีกว่าแผนเดิม`, text: `${view.s.n} คะแนน เทียบกับ ${plan.r.name} ${plan.s.n} คะแนน · ${FIT_TH[view.fit]}`, best: view }
  if (plan.s.tone === 'stop' && town && town.s.tone !== 'stop') return { tone: 'warn', title: !view ? `${plan.r.name} ไม่น่าไปวันนี้` : view.s.tone === 'stop' ? 'ฟ้าปิดเกือบทุกยอด' : 'ยอดเขาวันนี้ยังไม่น่าเสี่ยง', text: `เที่ยวเมืองคุ้มกว่า ดีสุดคือ ${town.r.name}${town.s.tone === 'wait' ? ' แต่อาจเปียก' : ''}`, best: town }
  return { tone: 'info', title: plan.s.tone === 'stop' ? 'วันนี้ฟ้าไม่ดีทุกที่' : 'ที่อื่นไม่ดีกว่าแผนเดิมชัดเจน', text: plan.s.tone === 'stop' ? 'ใช้แผนสำรองในร่มหรือริมทะเลสาบแทน' : `${plan.r.name} ${plan.s.n} คะแนน ยังลุ้นได้ ดูกล้องสดเช้าวันจริง` }
}

/** Days ahead, by calendar date. */
export const ahead = (date: string, today: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000)
/** The fine Swiss model stops after five days. Past that, coarse world-wide models fill in: a trend, not a basis for tickets. */
export const FINE_DAYS = 5
/** Up to here a forecast may pick between two dates; further out it only helps to prepare. */
export const PICK_DAYS = 2
export const isTrend = (date: string, today: string) => ahead(date, today) > FINE_DAYS

/** How much a forecast for this date is worth today. */
export function trust(date: string, today: string): string {
  const d = ahead(date, today)
  if (d < 0) return 'วันนี้ผ่านไปแล้ว'
  if (d <= 1) return 'ใกล้พอจะใช้ตัดสินใจ แล้วดูกล้องสดอีกทีตอนเช้า'
  if (d <= PICK_DAYS) return `อีก ${d} วัน ใช้เลือกวันได้ แต่เช็กซ้ำคืนก่อนไป`
  if (d <= FINE_DAYS) return `อีก ${d} วัน ใช้วางแผนคร่าว ๆ และเตรียมทางเลือก ยังไม่ใช่คำตัดสิน`
  return `อีก ${d} วัน เป็นแค่แนวโน้ม ยังไม่ควรเปลี่ยนตั๋วเพราะตัวเลขนี้`
}

/** How sure we can be: do the models agree, how far off is the date, and how much has the number been jumping. */
export type Sure = 'high' | 'mid' | 'low'
export const SURE_TH: Record<Sure, string> = { high: 'ความมั่นใจสูง', mid: 'ความมั่นใจปานกลาง', low: 'ความมั่นใจต่ำ' }
/** `score` of a viewpoint: last winter a number between 40 and 64 was right about as often as a coin. */
export function sureness(views: Views | null, date: string, today: string, t: Trend | null, score?: number, /** two sources say opposite things about how far one can see */ foggy = false): Sure | null {
  if (!views) return null
  const d = ahead(date, today)
  let n = views.agree === 'same' ? 2 : views.agree === 'near' ? 1 : 0
  // two services saying the same is less than three saying it
  if (voters(views).have < 3) n = Math.min(n, 1)
  if (d > FINE_DAYS) n = 0
  else if (d > 2) n = Math.min(n, 1)
  if (t && t.swing >= 25) n--
  if (foggy) n--
  if (score != null && score >= 40 && score < 65) n = Math.min(n, 0)
  return n >= 2 ? 'high' : n === 1 ? 'mid' : 'low'
}
/** The same for an option on screen. */
export const sureOf = (o: Option, today: string) => sureness(o.views, o.date, today, o.trend, o.r.kind === 'view' ? o.s.n : undefined, clash(o.r.fx, o.f.day))

/** What a town's number leaves out: a dry day under a grey sky scores as high as a sunny one. */
export function townSky(f: DayFx): string | null {
  const open = f.day?.open ?? (f.day?.lit != null ? Math.round(f.day.lit * 100) : null)
  if (open == null) return null
  return `${open >= 60 ? 'ฟ้าเปิด' : open >= 25 ? 'เมฆเป็นช่วง' : 'ฟ้าครึ้ม'} แดดราว ${open}%`
}
/** The villages below a viewpoint: a summit in cloud does not spoil a walk between snowy houses, rain and storm do. */
const VILLAGE: Record<string, [name: string, fx: string]> = { gornergrat: ['Zermatt', 'Zermatt'], jungfrau: ['Grindelwald', 'Grindelwald'], murren: ['Mürren และ Lauterbrunnen', 'Mürren'], schilthorn: ['Mürren', 'Mürren'], first: ['Grindelwald', 'Grindelwald'] }
export function villageTh(b: Board, id: string, date: string): string | null {
  const v = VILLAGE[id], f = v && fxFor(b, v[1], date)
  if (!f?.day) return null
  const gust = Math.max(0, ...(b.hours?.[v[1]]?.[date] ?? []).filter((x) => hourNo(x) >= 9 && hourNo(x) < 16).map((x) => x.gust ?? 0))
  const snow = (f.code >= 71 && f.code <= 77) || f.code === 85 || f.code === 86
  const what = gust >= 60 ? `ลมกระโชก ${gust} กม./ชม. ไม่น่าเดิน` : snow ? 'หิมะตก เดินถ่ายหมู่บ้านหิมะได้ แต่งกันหิมะ' : f.code >= 51 ? 'ฝนตก น่าจะเปียก' : f.rain >= 50 ? 'อาจมีฝนหรือหิมะเป็นช่วง' : 'เดินเล่นได้สบาย'
  return `${v[0]}: ${what}`
}
/** "ดีขึ้นต่อเนื่อง 3 รอบ" when the last rounds all moved the same way. */
export function streak(h: { n: number }[]): string {
  let k = 0, dir = 0
  for (let i = h.length - 1; i > 0; i--) {
    const by = Math.sign(h[i].n - h[i - 1].n)
    if (!by || (dir && by !== dir)) break
    dir = by
    k++
  }
  return k >= 2 ? `${dir > 0 ? 'ดีขึ้น' : 'แย่ลง'}ต่อเนื่อง ${k} รอบ` : ''
}

/** How far each source looks ahead (open-meteo.com/en/docs and meteoswiss.admin.ch, read 22 Dec 2026). */
export const RANGE: { who: string; days: number; what: string }[] = [
  { who: 'MeteoSwiss สวิส', days: 5, what: 'ละเอียดสุดสำหรับภูเขา' },
  { who: 'DWD เยอรมนี', days: 7.5, what: 'ละเอียดรองลงมา' },
  { who: 'ECMWF ยุโรป', days: 15, what: 'ทั้งโลก หยาบกว่า' },
  { who: 'GFS สหรัฐฯ', days: 16, what: 'ทั้งโลก หยาบกว่า' },
]

export const when = (at: number) => { const z = new Date(at + 7 * 3600000).toISOString(); return `${Number(z.slice(8, 10))} ${['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][Number(z.slice(5, 7)) - 1]} ${z.slice(11, 16)}` }
/** "ดีขึ้น 7 จากพยากรณ์ 22 ธ.ค. 22:58", Thai time like every other forecast stamp. */
export function trendTh(t: Trend | null): string {
  if (!t) return ''
  const move = Math.abs(t.by) < MOVE ? 'ใกล้เคียงกับ' : t.by > 0 ? `ดีขึ้น ${t.by} จาก` : `แย่ลง ${-t.by} จาก`
  return `${move}พยากรณ์ ${when(t.since)}${t.swing >= 25 ? ' ตัวเลขยังแกว่งมาก รอดูอีกรอบก่อนตัดสินใจ' : ''}`
}
