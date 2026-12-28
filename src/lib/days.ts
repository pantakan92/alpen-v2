import { useMemo } from 'react'
import { DAYS as PLAN, type Day, type TripEvent } from '../data'
import { NIGHT_CHECK } from '../data/reference'
import { RIDES, RIDES_SWAPPED, SERVICES, SERVICES_SWAPPED, type RideLeg, type Service } from '../data/timetable'
import { getState, useStore } from './store'

/**
 * The seven days in the order they will really happen.
 *
 * As it turned out: Colmar on 27 December, Oeschinensee and Blausee on the 28th, Zermatt on the 29th. The night of the 28th is
 * still in Bern, so the lakes are a trip there and back without bags, and the bags travel along to Zermatt and on to Interlaken.
 * Event ids stay with the plan they belong to, except those of leaving and going to bed, which stay with the bed.
 */
const patch = (d: Day, evs: Record<string, Partial<TripEvent>>): TripEvent[] => d.events.map((e) => ({ ...e, ...(evs[e.id] ?? {}) }))

const plain: Day[] = PLAN.map((d) => ({ ...d, cid: d.n }))

function buildSwapped(): Day[] {
  const [z, c, o] = [plain[1], plain[2], plain[3]]
  const colmar: Day = {
    ...c,
    n: 2, date: z.date, dow: z.dow, dowShort: z.dowShort, dateTh: z.dateTh,
    nightLabel: 'Airbnb · Bern · คืนที่ 2/3', wake: '06:45', leave: '07:45', firstTrain: '08:04 Bern → Basel',
    checkFirst: 'SNCF Connect: TER 09:21 / 18:23 · ยืนยันแท็กซี่',
    notice: { title: 'วันอาทิตย์: ร้านทั่วไปปิด ตลาดคริสต์มาสเปิด', text: 'พาสสวิสใช้ช่วง Basel ↔ Colmar ไม่ได้ ต้องมีตั๋ว TER · วันนี้ไม่มี TER 08:51 ให้ใช้ 09:21 · โทรถามร้านอาหารก่อนเดินไป' },
    events: patch(c, {
      'd3-prep': { start: '07:45', end: '08:00' },
      'd3-t1': { start: '08:04', end: '09:00', detail: 'ชานชาลา 5 · ถึง Basel แล้วมีเวลา 21 นาที เดินไปโซนฝรั่งเศสเลย · ใช้พาส', missed: 'รถถัดไป 08:33 ถึง Basel 09:29 ไม่ทัน TER 09:21 · ต่อรถราง 3 รอบ 09:49 แล้ว TER ถึง Colmar 11:04 · โทรเลื่อนแท็กซี่ และถามเจ้าหน้าที่ SNCF เรื่องตั๋ว' },
      'd3-t2': { start: '09:21', end: '10:04', missed: 'ถัดไป 09:49 รถราง 3 แล้วต่อ TER ถึง Colmar 11:04 · โทรเลื่อนแท็กซี่ทันที' },
      'd3-wait': { start: '10:04', end: '10:15', title: 'พบแท็กซี่หน้าสถานี Colmar', detail: 'มีเวลา 11 นาที เข้าห้องน้ำบนรถไฟมาก่อน' },
      'd3-sleep': { title: 'กลับที่พัก · พักผ่อน', detail: 'พรุ่งนี้ Oeschinensee กับ Blausee ออก 08:20 · ชาร์จแบตกล้อง · เตรียมรองเท้ากันลื่น' },
    }),
  }
  const on = (d: Day, at: Day, n: number): Day => ({ ...d, n, date: at.date, dow: at.dow, dowShort: at.dowShort, dateTh: at.dateTh })
  return plain.map((d) => (d.n === 2 ? colmar : d.n === 3 ? on(o, c, 3) : d.n === 4 ? on(z, o, 4) : d))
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

/** Reference texts already name the final dates. */
export const datesNow = (text: string) => text

/** Checklist for the evening of a date. Keys follow the date, so ticking it anywhere ticks it everywhere. */
export function nightList(date: string, swap = getState().swap23): string[] {
  if (swap && date === '2026-12-26') return ['ยืนยันแท็กซี่ Eguisheim (ไป 10:15 กลับ 13:00)', 'เตรียมพาสปอร์ต + ยูโร', 'เปิด QR ตั๋ว TER ออฟไลน์ (09:21 และ 18:23)', 'ตั้งปลุก 06:45']
  if (swap && date === '2026-12-27') return ['เตรียมรองเท้ากันลื่นและแผ่นกันลื่น', 'เช็กสถานะกระเช้า Oeschinensee', 'ตั้งปลุก 07:00']
  if (swap && date === '2026-12-28') return ['แพ็กกระเป๋าให้เสร็จ พรุ่งนี้ออก 06:45', 'แยกถุงมือ หมวก แว่น แผ่นกันลื่น แบตสำรองไว้ใบเล็ก', 'ดูกล้องและพยากรณ์ Gornergrat', 'ตั้งปลุก 05:30']
  return NIGHT_CHECK[date] ?? []
}
export const nightKey = (date: string, i: number) => `night:${date}:${i}`
