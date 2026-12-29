import type { Day } from '../data'
import { hourNo, type Hour } from './daylight'
import { stayHours } from './stay'
import { MIST_TH } from './fog'
import { townMist, type Board } from './weather'

/** What the weather allows, one line per thing we came to do. Judged only on the hours we are there; no numbers, no verdict. */
export type FitKind = 'pano' | 'village' | 'town' | 'sledge' | 'walk' | 'portrait'
export interface FitRow { t: string; place: string; time: string; tone: 'ok' | 'warn' | 'stop' | 'none'; word: string; why: string }
interface Ask { t: string; kind: FitKind; place: string; from: string; to: string }

const ASKS: Record<number, Ask[]> = {
  1: [
    { t: 'วิวสามยอด', kind: 'pano', place: 'Mürren', from: '12:24', to: '14:50' }, { t: 'หมู่บ้านหิมะ', kind: 'village', place: 'Mürren', from: '12:24', to: '14:50' },
    { t: 'เดินหุบ Lauterbrunnen', kind: 'walk', place: 'Lauterbrunnen', from: '15:17', to: '16:20' }, { t: 'เดินเมือง Bern ตอนค่ำ', kind: 'town', place: 'Bern', from: '18:45', to: '20:00' },
  ],
  2: [{ t: 'วิว Matterhorn', kind: 'pano', place: 'Gornergrat', from: '10:05', to: '12:05' }, { t: 'เดินหมู่บ้าน Zermatt', kind: 'town', place: 'Zermatt', from: '14:00', to: '17:30' }],
  3: [{ t: 'เดินเมืองและตลาด', kind: 'town', place: 'Colmar', from: '10:30', to: '17:35' }, { t: 'ถ่ายคน', kind: 'portrait', place: 'Colmar', from: '10:30', to: '16:00' }],
  4: [{ t: 'วิวทะเลสาบในอ้อมเขา', kind: 'pano', place: 'Oeschinensee', from: '12:00', to: '12:45' }, { t: 'เดินหิมะไปทะเลสาบ', kind: 'walk', place: 'Oeschinensee', from: '11:30', to: '13:25' }, { t: 'วิวเมืองจาก Rosengarten', kind: 'town', place: 'Bern', from: '15:22', to: '17:00' }],
  5: [{ t: 'วิวผา Eiger', kind: 'pano', place: 'Kleine Scheidegg', from: '11:17', to: '12:35' }, { t: 'เดินหมู่บ้าน', kind: 'village', place: 'Grindelwald', from: '09:40', to: '10:35' }, { t: 'ลานสเก็ตกลางแจ้งตอนเย็น', kind: 'town', place: 'Interlaken', from: '15:40', to: '18:00' }],
  6: [
    { t: 'วิวจาก Sulwald', kind: 'pano', place: 'Sulwald', from: '09:05', to: '12:00' }, { t: 'เลื่อนหิมะ', kind: 'sledge', place: 'Sulwald', from: '10:40', to: '12:00' },
    { t: 'เดินเมือง Thun', kind: 'town', place: 'Thun', from: '14:34', to: '16:40' },
  ],
  7: [
    { t: 'ท่าน้ำ Iseltwald', kind: 'walk', place: 'Iseltwald', from: '09:21', to: '10:42' }, { t: 'ถ่ายคนริมน้ำ', kind: 'portrait', place: 'Iseltwald', from: '09:21', to: '10:42' },
    { t: 'เดินเมือง Luzern', kind: 'town', place: 'Luzern', from: '14:08', to: '15:18' },
  ],
}
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)

export function judge(kind: FitKind, h: Hour[]): Pick<FitRow, 'tone' | 'word' | 'why'> {
  const wet = h.filter((x) => x.wet).length / h.length
  const fog = h.filter((x) => x.fog).length / h.length
  const gust = Math.max(0, ...h.map((x) => x.gust ?? 0))
  const feel = Math.min(...h.map((x) => x.feel ?? x.temp))
  const shut = mean(h.flatMap((x) => x.shut ?? []))
  const warm = Math.max(...h.map((x) => x.temp))
  const rain = wet > 0 && warm > 1.5
  const ok = (why: string) => ({ tone: 'ok' as const, word: 'เหมาะ', why }), mid = (why: string) => ({ tone: 'warn' as const, word: 'พอได้', why }), no = (why: string) => ({ tone: 'stop' as const, word: 'ไม่เหมาะ', why })
  if (kind === 'pano') return shut == null ? { tone: 'none', word: 'ไม่มีข้อมูล', why: 'พยากรณ์ชุดนี้ไม่บอกเมฆที่ยอด' } : shut < 35 ? ok('เมฆบังยอดน้อย') : shut < 65 ? mid('ยอดโผล่เป็นช่วง') : no('เมฆน่าจะบังยอด')
  if (gust >= 70) return no(`ลมกระโชก ${gust} กม./ชม.`)
  if (kind === 'sledge') return rain || gust >= 50 || fog >= 0.5 ? no(rain ? 'มีฝน ทางจะแฉะหรือแข็ง' : gust >= 50 ? `ลมกระโชก ${gust} กม./ชม.` : 'หมอกลง มองทางไม่ไกล') : { tone: 'warn', word: 'อากาศพอไป', why: 'ต้องถามว่าทางเปิดก่อนทุกครั้ง' }
  if (kind === 'village') return rain ? mid('ฝนปนหิมะ พื้นแฉะ') : wet > 0 ? ok('มีหิมะตก บรรยากาศดี') : fog >= 0.5 ? mid('หมอกลง เห็นใกล้ ๆ') : ok(feel <= -12 ? `หนาว รู้สึก ${Math.round(feel)}°` : 'เดินสบาย')
  if (kind === 'portrait') return rain ? no('ฝนตก') : wet > 0 ? mid('หิมะตก เปียกเลนส์') : (shut ?? 100) > 50 || fog ? ok('แสงนุ่ม หน้าไม่ดำ') : ok('มีแดด หันข้างให้แสง')
  return wet >= 0.6 && rain ? no('ฝนเกือบตลอด') : wet > 0 ? mid(rain ? 'มีฝนเป็นช่วง' : 'มีหิมะตก พื้นลื่น') : gust >= 50 ? mid(`ลมกระโชก ${gust} กม./ชม.`) : warm <= 0 && kind === 'walk' ? mid('พื้นอาจเป็นน้ำแข็ง ใส่แผ่นกันลื่น') : ok('แห้ง เดินสบาย')
}

export function fitRows(b: Board, day: Day): FitRow[] {
  return (ASKS[day.cid ?? day.n] ?? []).map((a) => {
    const want = stayHours({ from: a.from, to: a.to, plan: true })
    const h = (b.hours?.[a.place]?.[day.date] ?? []).filter((x) => want.includes(hourNo(x)))
    const mist = townMist(b, a.place, day.date, want)
    const got = h.length ? judge(a.kind, h) : null
    if (got && got.tone === 'ok' && mist) return { t: a.t, place: a.place, time: `${a.from}–${a.to}`, tone: 'warn', word: a.kind === 'portrait' ? 'ถ่ายใกล้ได้' : 'ไม่เปียก', why: MIST_TH[mist] }
    return { t: a.t, place: a.place, time: `${a.from}–${a.to}`, ...(got ?? { tone: 'none' as const, word: 'ไม่มีข้อมูล', why: 'โหลดพยากรณ์ใหม่ก่อน' }) }
  })
}
export const FIT_PLACES = [...new Set(Object.values(ASKS).flat().map((a) => a.place))]
