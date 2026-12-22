/**
 * The places we could spend a day at, and how far each one is from where we sleep.
 * Minutes are typical one-way journeys from the public timetable (transport.opendata.ch, looked up 22 Dec 2026 for our dates).
 */
export interface Region {
  id: string
  name: string
  /** forecast point whose sky decides */
  fx: string
  /** 'view' = worth it only when the sky is open, 'town' = fine under cloud, rain is what hurts */
  kind: 'view' | 'town'
  /** station to ask the timetable for */
  stop: string
  /** plan day (content id) this place belongs to */
  cid?: number
  walk: string
  cam?: string
  /** what is still ahead after the station */
  then?: string
}
export const REGIONS: Region[] = [
  { id: 'gornergrat', name: 'Zermatt · Gornergrat', fx: 'Gornergrat', kind: 'view', stop: 'Zermatt', cid: 2, walk: 'gornergrat', cam: 'gornergrat' },
  { id: 'oeschinen', name: 'Oeschinensee · Blausee', fx: 'Oeschinensee', kind: 'view', stop: 'Kandersteg', cid: 4, walk: 'oeschinensee', cam: 'oeschinensee', then: 'ถึง Kandersteg แล้วยังต้องต่อกระเช้าและเดินไปทะเลสาบ' },
  { id: 'jungfrau', name: 'Grindelwald · Kleine Scheidegg', fx: 'Kleine Scheidegg', kind: 'view', stop: 'Kleine Scheidegg', cid: 5, walk: 'kleine-scheidegg', cam: 'kleine-scheidegg' },
  { id: 'murren', name: 'Lauterbrunnen · Mürren', fx: 'Mürren', kind: 'view', stop: 'Mürren BLM', cid: 6, walk: 'murren', cam: 'murren' },
  { id: 'rigi', name: 'Rigi', fx: 'Rigi Kulm', kind: 'view', stop: 'Rigi Kulm', cid: 7, walk: 'rigi', cam: 'rigi' },
  { id: 'gruyeres', name: 'Gruyères', fx: 'Gruyères', kind: 'view', stop: 'Gruyères, ville', cid: 1, walk: 'gruyeres' },
  { id: 'colmar', name: 'Colmar · Eguisheim', fx: 'Colmar', kind: 'town', stop: 'Colmar', cid: 3, walk: 'colmar', then: 'พาสสวิสใช้ช่วง Basel ถึง Colmar ไม่ได้ ต้องซื้อตั๋ว TER' },
  { id: 'bern', name: 'เมืองเก่า Bern', fx: 'Bern', kind: 'town', stop: 'Bern', walk: 'bern-night', cam: 'bern' },
  { id: 'interlaken', name: 'Interlaken', fx: 'Interlaken', kind: 'town', stop: 'Interlaken Ost', walk: 'interlaken' },
  { id: 'luzern', name: 'Luzern', fx: 'Luzern', kind: 'town', stop: 'Luzern', walk: 'luzern-nye' },
]

type Base = 'Bern' | 'Interlaken' | 'Luzern' | 'สนามบิน Zürich'
/** One-way minutes between a base and a place. A missing pair is well over three hours. */
export const MINUTES: Record<Base, Record<string, number>> = {
  Bern: { gornergrat: 175, oeschinen: 62, jungfrau: 124, murren: 110, rigi: 152, gruyeres: 90, colmar: 120, bern: 0, interlaken: 55, luzern: 61 },
  Interlaken: { gornergrat: 175, oeschinen: 67, jungfrau: 71, murren: 57, rigi: 210, gruyeres: 153, colmar: 180, bern: 52, interlaken: 0, luzern: 120 },
  Luzern: { gornergrat: 270, oeschinen: 160, jungfrau: 185, murren: 170, rigi: 80, gruyeres: 170, colmar: 127, bern: 60, interlaken: 120, luzern: 0 },
  'สนามบิน Zürich': { oeschinen: 150, jungfrau: 210, rigi: 115, bern: 70, interlaken: 135, luzern: 68 },
}
/** Where each date starts and ends, the travel time it can hold, and what else ties it down. */
export const FRAME: Record<string, { from: Base; to: Base; stop: string; max: number; note?: string }> = {
  '2026-12-26': { from: 'Bern', to: 'Bern', stop: 'Bern', max: 200, note: 'ถึง Bern ราว 11:00 มีเวลาแค่ครึ่งวัน' },
  '2026-12-27': { from: 'Bern', to: 'Bern', stop: 'Bern', max: 360 },
  '2026-12-28': { from: 'Bern', to: 'Bern', stop: 'Bern', max: 360 },
  '2026-12-29': { from: 'Bern', to: 'Interlaken', stop: 'Bern', max: 350, note: 'วันย้ายที่พัก ฝากกระเป๋าก่อนเที่ยว คืนนี้นอน Interlaken' },
  '2026-12-30': { from: 'Interlaken', to: 'Interlaken', stop: 'Interlaken West', max: 360 },
  '2026-12-31': { from: 'Interlaken', to: 'Luzern', stop: 'Interlaken West', max: 330, note: 'วันย้ายที่พัก ฝากกระเป๋าก่อนเที่ยว คืนนี้นอน Luzern' },
  '2027-01-01': { from: 'Luzern', to: 'สนามบิน Zürich', stop: 'Luzern', max: 250, note: 'คืนนี้บิน 20:30 เผื่อเวลาไปสนามบิน' },
}
