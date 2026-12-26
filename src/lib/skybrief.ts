import type { Day } from '../data'
import { FRAME, REGIONS } from '../data/regions'
import { hourNo } from './daylight'
import { optionsFor, SURE_TH, sureOf, trust, verdict } from './skyplan'
import { MIST_TH } from './fog'
import { fxFor, ageTh, agreeTh, isOld, sides, swapAdvice, temps, type Board } from './weather'

/**
 * The day in half a minute: go as planned or not, what the sky will do while we are there, what to wear, what to photograph.
 * Every sentence is picked by rules from the forecast numbers; nothing is written by an AI.
 */
export interface Brief { tone: 'ok' | 'info' | 'warn'; title: string; sky: string; wear: string; photo: string; note: string; say: string; cams?: string[] }

export function wearFor(feel: number, wet: boolean, gust: number): string {
  const layers = feel <= -18 ? 'หนาวจัด ใส่ 4 ชั้น หมวก ถุงมือหนา และปิดหน้า' : feel <= -10 ? 'ใส่ 3–4 ชั้น หมวก ถุงมือหนา ผ้าบัฟ' : feel <= -3 ? 'ใส่ 3 ชั้น หมวก ถุงมือ' : feel <= 5 ? 'ใส่ 2–3 ชั้น ชั้นนอกกันลม' : 'ชั้นในกับแจ็กเก็ตกันลมก็พอ'
  return `${layers}${wet ? ' รองเท้ากันน้ำกันลื่น' : ''}${gust >= 50 ? ` ลมกระโชกถึง ${gust} กม./ชม. เช็กก่อนว่ากระเช้าหรือรถไฟเขาเปิด` : ''}${feel <= -10 ? ' คุณแม่ควรแวะพักในร่มเป็นระยะ' : ''}`
}

export function photoFor(sky: string | undefined, town: boolean, wet: boolean, lit: number, pink: boolean, mist = false): string {
  if (town && mist && !wet) return 'ถ้าหมอกลง วิวไกลจะหาย ให้ถ่ายคนใกล้ ๆ กับโคมไฟและตึกเก่า ใช้ 50mm f/1.4'
  if (town) return wet ? 'พื้นเปียกสะท้อนไฟสวยตอนค่ำ ใช้ 50mm f/1.4' : lit < 0.4 ? 'แสงนุ่ม เหมาะถ่ายคนกับบ้านไม้ ใช้ 50mm f/1.4' : 'แดดแรงช่วงเที่ยง ถ่ายคนในเงาตึก แล้วเก็บไฟตลาดตอนค่ำ'
  const end = pink ? ' ช่วงเย็นลุ้นยอดเขาสีชมพูที่ Riedweg' : ''
  switch (sky) {
    case 'clear': return `ยอดเขาชัด ใช้ 70–200mm เก็บยอด และ 16–35mm เก็บมุมกว้าง${end}`
    case 'high': return `ฟ้าขาว ใช้ 70–200mm ถ่ายยอดเขาแน่น ๆ ให้เห็นฟ้าน้อย${end}`
    case 'below': return `ลุ้นทะเลหมอก ใช้ 16–35mm จากบนยอด${end}`
    case 'snow': return 'ถ่ายคนกลางหิมะกับหมู่บ้าน ใช้ 50mm เลือกฉากหลังสีเข้มให้เห็นเกล็ดหิมะ'
    case 'in': case 'low': return 'วิวอาจขาวโพลน เน้นถ่ายคน แสงนุ่ม ใช้ 50mm แล้วรอจังหวะเมฆเปิด'
    case 'peaks': return `ยอดอาจมีเมฆ เน้นหมู่บ้าน รถไฟ และคน เก็บยอดตอนเมฆเปิด${end}`
    default: return `เมฆเป็นช่วง เตรียม 70–200mm ไว้ จังหวะเปิดอาจสั้น${end}`
  }
}

export function skyBrief(b: Board, day: Day, swap: boolean, today: string): Brief | null {
  const list = optionsFor(b, day.date, swap)
  const plan = list.find((o) => o.fit === 'plan')
  const region = REGIONS.find((r) => r.cid === (day.cid ?? day.n))
  if (!plan || !region || !FRAME[day.date]) return null
  // an old forecast gives no advice
  const v = isOld(b) ? { tone: 'info' as const, title: `พยากรณ์ชุดนี้เก่า ${ageTh(b)} ยังไม่ควรใช้ตัดสินใจ` } : verdict(list, swapAdvice(b, swap))
  const town = region.kind === 'town'
  const f = plan.f
  // everything outdoors that day: the main place and the other forecast points in the plan, 08–18
  const places = [region.fx, ...day.weather.map((w) => w.place)].filter((p, i, a) => a.indexOf(p) === i)
  const out = places.flatMap((p) => (b.hours?.[p]?.[day.date] ?? []).filter((x) => hourNo(x) >= 8 && hourNo(x) <= 18).map((x) => ({ p, x })))
  const felt = out.filter((o) => o.x.feel != null)
  const cold = felt.length ? felt.reduce((a, c) => (c.x.feel! < a.x.feel! ? c : a)) : null
  const feel = cold ? cold.x.feel! : temps(f).lo
  const gust = Math.max(0, ...out.map((o) => o.x.gust ?? 0))
  const wet = f.rain >= 50 || out.some((o) => o.x.wet)
  const late = (b.hours?.[region.fx]?.[day.date] ?? []).filter((x) => [15, 16].includes(hourNo(x)))
  const pink = region.id === 'gornergrat' && late.length === 2 && late.every((x) => (x.shut ?? 100) < 40)
  const sure = sureOf(plan, today)
  // the number belongs to the main place; the town below can still sit in fog
  const misty = places.filter((p) => p !== region.fx).flatMap((p) => { const m = fxFor(b, p, day.date)?.mist; return m ? [`${p} ${MIST_TH[m]}`] : [] })
  const time = plan.stay?.plan ? `${plan.stay.from}–${plan.stay.to} ` : ''
  const sky = `${time}${plan.r.name} ${plan.sky?.th ?? plan.s.th} ${plan.s.n} คะแนน${plan.timing ? ` ${plan.timing}` : ''}${misty.length ? ` · ${misty.join(' · ')}` : ''}`
  const trusty = plan.views ? `${f.mist ? 'เรื่องฝน ' : ''}${plan.views.agree === 'split' ? sides(plan.views, town) : agreeTh(plan.views)}${sure ? ` ${SURE_TH[sure]}` : ''}` : ''
  const wear = `${cold ? `หนาวสุดรู้สึกเหมือน ${feel}° ที่ ${cold.p} ` : `ต่ำสุด ${feel}° `}${wearFor(feel, wet, gust)}`
  const photo = photoFor(plan.sky?.id, town, wet, f.day?.lit ?? Math.min(1, f.sun / 7.5), pink, !!f.mist)
  const note = [trusty, trust(day.date, today)].filter(Boolean).join(' · ')
  return { tone: v.tone, title: v.title, sky, wear, photo, note, cams: region.cams, say: [v.title, sky, trusty, `การแต่งตัว ${wear}`, `ถ่ายรูป ${photo}`].filter(Boolean).join('. ').replace(/–/g, ' ถึง ').replace(/°/g, ' องศา').replace(/mm/g, ' มิล') }
}
