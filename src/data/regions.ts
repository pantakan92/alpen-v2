/**
 * The places we could spend a day at, and how far each one is from where we sleep.
 * Minutes are typical one-way journeys from the public timetable (transport.opendata.ch, looked up 22 and 24 Dec 2026 for our dates).
 */
import { PLACE_PASS, type PassKind } from './pass'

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
  /** the walk there; towns kept in reserve have none */
  walk?: string
  /** a town of a backup plan, by plan id */
  spare?: string
  /** what the Swiss Travel Pass does on the way and at the gate */
  pass: PassKind
  passNote: string
  /** cameras to look at, by webcam id */
  cams?: string[]
  /** what is still ahead after the station */
  then?: string
}
export const REGIONS: Region[] = [
  { id: 'gornergrat', name: 'Zermatt · Gornergrat', fx: 'Gornergrat', kind: 'view', stop: 'Zermatt', cams: ['gornergrat', 'riffelberg'], cid: 2, walk: 'gornergrat', pass: PLACE_PASS['gornergrat'].k, passNote: PLACE_PASS['gornergrat'].t },
  { id: 'oeschinen', name: 'Oeschinensee · Blausee', fx: 'Oeschinensee', kind: 'view', stop: 'Kandersteg', cams: ['oeschinensee', 'oeschinensee-lake'], cid: 4, walk: 'oeschinensee', then: 'ถึง Kandersteg แล้วยังต้องต่อกระเช้าและเดินไปทะเลสาบ', pass: PLACE_PASS['oeschinensee'].k, passNote: PLACE_PASS['oeschinensee'].t },
  { id: 'jungfrau', name: 'Grindelwald · Kleine Scheidegg', fx: 'Kleine Scheidegg', kind: 'view', stop: 'Kleine Scheidegg', cams: ['jungfraujoch', 'kleine-scheidegg', 'wengen', 'grindelwald', 'lauterbrunnen'], cid: 5, walk: 'kleine-scheidegg', pass: PLACE_PASS['kleine-scheidegg'].k, passNote: PLACE_PASS['kleine-scheidegg'].t },
  { id: 'murren', name: 'Lauterbrunnen · Mürren', fx: 'Mürren', kind: 'view', stop: 'Mürren BLM', cams: ['jungfraujoch', 'allmendhubel', 'murren', 'lauterbrunnen'], cid: 6, walk: 'murren', pass: PLACE_PASS['murren'].k, passNote: PLACE_PASS['murren'].t },
  { id: 'rigi', name: 'Rigi', fx: 'Rigi Kulm', kind: 'view', stop: 'Rigi Kulm', cams: ['rigi', 'luzern'], cid: 7, walk: 'rigi', pass: PLACE_PASS['rigi'].k, passNote: PLACE_PASS['rigi'].t },
  { id: 'gruyeres', name: 'Gruyères', fx: 'Gruyères', kind: 'view', stop: 'Gruyères, ville', cams: ['gruyeres'], cid: 1, walk: 'gruyeres', pass: PLACE_PASS['gruyeres'].k, passNote: PLACE_PASS['gruyeres'].t },
  { id: 'colmar', name: 'Colmar · Eguisheim', fx: 'Colmar', kind: 'town', stop: 'Colmar', cams: ['colmar'], cid: 3, walk: 'colmar', then: 'พาสสวิสใช้ช่วง Basel ถึง Colmar ไม่ได้ ต้องซื้อตั๋ว TER', pass: PLACE_PASS['colmar'].k, passNote: PLACE_PASS['colmar'].t },
  { id: 'bern', name: 'เมืองเก่า Bern', fx: 'Bern', kind: 'town', stop: 'Bern', cams: ['bern'], walk: 'bern-night', pass: PLACE_PASS['bern-night'].k, passNote: PLACE_PASS['bern-night'].t },
  { id: 'interlaken', name: 'Interlaken', fx: 'Interlaken', kind: 'town', stop: 'Interlaken Ost', cams: ['interlaken'], walk: 'interlaken', pass: PLACE_PASS['interlaken'].k, passNote: PLACE_PASS['interlaken'].t },
  { id: 'luzern', name: 'Luzern', fx: 'Luzern', kind: 'town', stop: 'Luzern', cams: ['luzern'], walk: 'luzern-nye', pass: PLACE_PASS['luzern-nye'].k, passNote: PLACE_PASS['luzern-nye'].t },
  { id: 'thun', name: 'Thun', fx: 'Thun', kind: 'town', stop: 'Thun', cams: ['lakes'], spare: 'B1', pass: 'free', passNote: 'รถไฟ และปราสาท Schloss Thun' },
  { id: 'spiez', name: 'Spiez', fx: 'Spiez', kind: 'town', stop: 'Spiez', cams: ['lakes'], spare: 'B1', pass: 'free', passNote: 'รถไฟ เดินริมทะเลสาบไม่ต้องใช้ตั๋ว' },
  { id: 'iseltwald', name: 'Iseltwald', fx: 'Iseltwald', kind: 'town', stop: 'Iseltwald, Dorfplatz', cams: ['lakes'], spare: 'B2', pass: 'free', passNote: 'บัส 103 จาก Interlaken Ost · ท่าเรือจ่ายเองราว CHF 5', then: 'ต่อบัส 103 จาก Interlaken Ost' },
  { id: 'brienz', name: 'Brienz', fx: 'Brienz', kind: 'town', stop: 'Brienz', cams: ['lakes'], spare: 'B2', pass: 'free', passNote: 'รถไฟเลียบทะเลสาบ' },
]

type Base = 'Bern' | 'Interlaken' | 'Luzern' | 'สนามบิน Zürich'
/** One-way minutes between a base and a place. A missing pair is well over three hours. */
export const MINUTES: Record<Base, Record<string, number>> = {
  Bern: { gornergrat: 175, oeschinen: 62, jungfrau: 124, murren: 110, rigi: 152, gruyeres: 90, colmar: 120, bern: 0, interlaken: 55, luzern: 61, thun: 19, spiez: 30, iseltwald: 77, brienz: 79 },
  Interlaken: { gornergrat: 175, oeschinen: 67, jungfrau: 71, murren: 57, rigi: 210, gruyeres: 153, colmar: 180, bern: 52, interlaken: 0, luzern: 120, thun: 30, spiez: 19, iseltwald: 26, brienz: 30 },
  Luzern: { gornergrat: 270, oeschinen: 160, jungfrau: 185, murren: 170, rigi: 80, gruyeres: 170, colmar: 127, bern: 60, interlaken: 120, luzern: 0, thun: 90, spiez: 98, iseltwald: 146, brienz: 90 },
  'สนามบิน Zürich': { oeschinen: 150, jungfrau: 210, rigi: 115, bern: 70, interlaken: 135, luzern: 68, thun: 100, spiez: 110, brienz: 160 },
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
