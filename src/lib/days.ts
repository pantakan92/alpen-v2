import { useMemo } from 'react'
import { DAYS as PLAN, type Day, type TripEvent } from '../data'
import { NIGHT_CHECK } from '../data/reference'
import { RIDES, RIDES_SWAPPED, SERVICES, SERVICES_SWAPPED, type RideLeg, type Service } from '../data/timetable'
import { getState, useStore } from './store'

/**
 * The seven days in the order they will really happen.
 *
 * Days 2 (Zermatt, 27 Dec) and 3 (Colmar, 28 Dec) both start and end in Bern, so they can trade dates. The mountain
 * timetable is the same on both dates; the French trains are not (27 Dec is a Sunday), so Colmar gets its own times.
 * Event ids stay with the plan they belong to, so progress and notes follow the content.
 */
const patch = (d: Day, evs: Record<string, Partial<TripEvent>>): TripEvent[] => d.events.map((e) => ({ ...e, ...(evs[e.id] ?? {}) }))

const plain: Day[] = PLAN.map((d) => ({ ...d, cid: d.n }))

function buildSwapped(): Day[] {
  const [z, c] = [plain[1], plain[2]]
  const colmar: Day = {
    ...c,
    n: 2, date: z.date, dow: z.dow, dowShort: z.dowShort, dateTh: z.dateTh,
    nightLabel: z.nightLabel, wake: '06:45', leave: '07:45', firstTrain: '08:04 Bern → Basel',
    checkFirst: 'SNCF Connect: TER 09:21 / 18:23 · ยืนยันแท็กซี่',
    notice: { title: 'วันอาทิตย์: ร้านทั่วไปปิด ตลาดคริสต์มาสเปิด', text: 'พาสสวิสใช้ช่วง Basel ↔ Colmar ไม่ได้ ต้องมีตั๋ว TER · วันนี้ไม่มี TER 08:51 ให้ใช้ 09:21 · โทรถามร้านอาหารก่อนเดินไป' },
    events: patch(c, {
      'd3-prep': { start: '07:45', end: '08:00' },
      'd3-t1': { start: '08:04', end: '09:00', detail: 'ชานชาลา 5 · ถึง Basel แล้วมีเวลา 21 นาที เดินไปโซนฝรั่งเศสเลย · ใช้พาส', missed: 'รถถัดไป 08:33 ถึง Basel 09:29 ไม่ทัน TER 09:21 · ต่อรถราง 3 รอบ 09:49 แล้ว TER ถึง Colmar 11:04 · โทรเลื่อนแท็กซี่ และถามเจ้าหน้าที่ SNCF เรื่องตั๋ว' },
      'd3-t2': { start: '09:21', end: '10:04', missed: 'ถัดไป 09:49 รถราง 3 แล้วต่อ TER ถึง Colmar 11:04 · โทรเลื่อนแท็กซี่ทันที' },
      'd3-wait': { start: '10:04', end: '10:15', title: 'พบแท็กซี่หน้าสถานี Colmar', detail: 'มีเวลา 11 นาที เข้าห้องน้ำบนรถไฟมาก่อน' },
      'd3-sleep': { title: 'กลับที่พัก · เตรียมขึ้นเขา', detail: 'พรุ่งนี้ Zermatt ตื่น 05:30 · ชาร์จแบตกล้อง · เตรียมเสื้อกันลมและแว่นกันแดด' },
    }),
  }
  const zermatt: Day = {
    ...z,
    nightLabel: c.nightLabel, nightBefore: ['ดูกล้องและพยากรณ์ Gornergrat ตอน 18:00', 'ชาร์จแบตกล้องและพาวเวอร์แบงก์', 'ตั้งปลุก 05:30'],
    ifBroken: { ...z.ifBroken, weather: 'ยอดอยู่ในเมฆทั้งภาพ → อยู่หมู่บ้าน Zermatt หรือเที่ยว Bern แบบไม่เร่ง ยังไม่ซื้อตั๋วขึ้นเขา · เมฆบางส่วนขึ้นได้ ยอดมักโผล่เป็นช่วง' },
    backups: z.backups.filter((x) => !/สลับ/.test(x)),
    n: 3, date: c.date, dow: c.dow, dowShort: c.dowShort, dateTh: c.dateTh,
    notice: { title: 'สลับมาจากวันที่ 27 แล้ว', text: 'รถทุกขบวนของวันนี้เวลาเหมือนเดิม · ดูกล้อง Gornergrat ก่อนซื้อตั๋วขึ้นเขา' },
    events: patch(z, {
      'd2-sleep': { title: 'กลับที่พัก · แพ็กกระเป๋า', detail: 'เช็กเอาต์พรุ่งนี้ก่อน 11:00 · เช็กทางเดินหิมะ Oeschinensee ที่เปิดจริง · เตรียมบัตร/เหรียญตู้ Spiez' },
    }),
  }
  return plain.map((d) => (d.n === 2 ? colmar : d.n === 3 ? zermatt : d))
}
const swapped = buildSwapped()

export const daysFor = (swap: boolean): Day[] => (swap ? swapped : plain)
export const days = (): Day[] => daysFor(getState().swap23)
export const dayN = (n: number): Day => days()[Math.min(Math.max(n, 1), 7) - 1]
export function useDays(): Day[] {
  const swap = useStore((s) => s.swap23)
  return useMemo(() => daysFor(swap), [swap])
}

export const rideFor = (id: string, swap = getState().swap23): RideLeg[] | undefined => (swap && RIDES_SWAPPED[id]) || RIDES[id]
export const servicesFor = (id: string, swap = getState().swap23): Service[] => (swap && SERVICES_SWAPPED[id]) || SERVICES[id] || []

/** Reference texts name the original dates of the Zermatt and Colmar days: turn them round when the days are swapped. */
export const datesNow = (text: string, swap = getState().swap23) => (swap ? text.replace(/\b2([78]) ธ\.ค\./g, (_, d) => `2${d === '7' ? 8 : 7} ธ.ค.`).replace(/วันที่ ([23])(?=\D|$)/g, (_, d) => `วันที่ ${5 - Number(d)}`) : text)

/** Checklist for the evening of a date. Keys follow the date, so ticking it anywhere ticks it everywhere. */
export function nightList(date: string, swap = getState().swap23): string[] {
  if (swap && date === '2026-12-26') return ['ยืนยันแท็กซี่ Eguisheim (ไป 10:15 กลับ 13:00)', 'เตรียมพาสปอร์ต + ยูโร', 'เปิด QR ตั๋ว TER ออฟไลน์ (09:21 และ 18:23)', 'ตั้งปลุก 06:45']
  if (swap && date === '2026-12-27') return ['ดูกล้องและพยากรณ์ Gornergrat ตอน 18:00', 'เสื้อกันลม แว่นกันแดด แบตสำรอง', 'ตั้งปลุก 05:30']
  return NIGHT_CHECK[date] ?? []
}
export const nightKey = (date: string, i: number) => `night:${date}:${i}`
