/**
 * The places we could spend a day at, and how far each one is from where we sleep.
 * Minutes are typical one-way journeys from the public timetable (transport.opendata.ch, looked up 22, 24 and 25 Dec 2026 for our dates).
 * From Bern and the airport the four mountains added on 25 Dec are the Interlaken figure plus the usual ride to Interlaken.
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
  /** a place of a backup plan, by plan id */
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
  { id: 'colmar', name: 'Colmar · Eguisheim', fx: 'Colmar', kind: 'town', stop: 'Colmar', cams: ['colmar'], cid: 3, walk: 'colmar', then: 'พาสสวิสใช้ช่วง Basel ถึง Colmar ไม่ได้ ต้องซื้อตั๋ว TER', pass: PLACE_PASS['colmar'].k, passNote: PLACE_PASS['colmar'].t },
  { id: 'bern', name: 'เมืองเก่า Bern', fx: 'Bern', kind: 'town', stop: 'Bern', cams: ['bern'], walk: 'bern-night', pass: PLACE_PASS['bern-night'].k, passNote: PLACE_PASS['bern-night'].t },
  { id: 'interlaken', name: 'Interlaken', fx: 'Interlaken', kind: 'town', stop: 'Interlaken Ost', cams: ['interlaken'], walk: 'interlaken', pass: PLACE_PASS['interlaken'].k, passNote: PLACE_PASS['interlaken'].t },
  { id: 'luzern', name: 'Luzern', fx: 'Luzern', kind: 'town', stop: 'Luzern', cams: ['luzern'], cid: 1, walk: 'luzern-town', pass: PLACE_PASS['luzern-town'].k, passNote: PLACE_PASS['luzern-town'].t },
  { id: 'thun', name: 'Thun', fx: 'Thun', kind: 'town', stop: 'Thun', cams: ['lakes'], spare: 'B1', pass: 'free', passNote: 'รถไฟ และปราสาท Schloss Thun' },
  { id: 'spiez', name: 'Spiez', fx: 'Spiez', kind: 'town', stop: 'Spiez', cams: ['lakes'], spare: 'B1', pass: 'free', passNote: 'รถไฟ เดินริมทะเลสาบไม่ต้องใช้ตั๋ว' },
  { id: 'iseltwald', name: 'Iseltwald', fx: 'Iseltwald', kind: 'town', stop: 'Iseltwald, Dorfplatz', cams: ['lakes', 'interlaken'], cid: 7, walk: 'iseltwald', pass: PLACE_PASS['iseltwald'].k, passNote: PLACE_PASS['iseltwald'].t, then: 'ต่อบัส 103 จาก Interlaken' },
  { id: 'niederhorn', name: 'Niederhorn', fx: 'Niederhorn', kind: 'view', stop: 'Beatenberg, Station', cams: ['jungfraujoch', 'lakes'], spare: 'B6', pass: 'half', passNote: 'บัส 101 ฟรี · กระเช้าขึ้นลงลดเหลือราว CHF 15.10', then: 'ต่อกระเช้าจาก Beatenberg ขึ้นยอด' },
  { id: 'isenfluh', name: 'Isenfluh · Sulwald', fx: 'Sulwald', kind: 'view', stop: 'Isenfluh, Dorf', cams: ['sulwald', 'jungfraujoch', 'lauterbrunnen'], spare: 'B7', pass: 'part', passNote: 'รถไฟและบัส 142 ฟรี · กระเช้าไปกลับ CHF 16 จ่ายเอง ป้ายราคาไม่ได้บอกว่าลดให้ Swiss Travel Pass', then: 'บัส 142 มีวันละไม่กี่รอบ เดินจากป้าย 4 นาทีแล้วต่อกระเช้า 5 นาที' },
  { id: 'maennlichen', name: 'Männlichen', fx: 'Männlichen', kind: 'view', stop: 'Männlichen (Gondelbahn)', cams: ['maennlichen', 'kleine-scheidegg', 'wengen'], spare: 'B8', pass: 'half', passNote: 'ขึ้นจาก Grindelwald ลงทาง Wengen มีพาสราว CHF 33.50 · รถไฟฟรี', then: 'กอนโดลาขึ้นจาก Grindelwald Terminal เที่ยวลงสุดท้าย 16:30' },
  { id: 'first', name: 'Grindelwald First', fx: 'First', kind: 'view', stop: 'First (Grindelwald)', cams: ['first', 'grindelwald'], spare: 'B9', pass: 'half', passNote: 'กอนโดลาไปกลับ CHF 76 มีพาสเหลือ 38 รวม Cliff Walk · รถไฟฟรี', then: 'กอนโดลาจากหมู่บ้าน Grindelwald 25 นาที เที่ยวลงสุดท้ายราว 16:15' },
  { id: 'schilthorn', name: 'Schilthorn · Birg', fx: 'Schilthorn', kind: 'view', stop: 'Schilthorn', cams: ['schilthorn', 'murren', 'jungfraujoch'], spare: 'B10', pass: 'half', passNote: 'ถึง Mürren ฟรี · Mürren ถึงยอดไปกลับ CHF 91.40 มีพาสเหลือ 45.70', then: 'สูง 2,970 ม. บางวันอยู่เหนือเมฆตอนที่ Mürren ขาว ดูกล้องบนยอดก่อนซื้อตั๋ว' },
  { id: 'brienz', name: 'Brienz', fx: 'Brienz', kind: 'town', stop: 'Brienz', cams: ['lakes'], spare: 'B2', pass: 'free', passNote: 'รถไฟเลียบทะเลสาบ' },
]

type Base = 'Bern' | 'Interlaken' | 'สนามบิน Zürich'
/** One-way minutes between a base and a place. A missing pair is well over three hours. */
export const MINUTES: Record<Base, Record<string, number>> = {
  Bern: { gornergrat: 175, oeschinen: 62, jungfrau: 124, murren: 110, colmar: 120, bern: 0, interlaken: 55, luzern: 61, thun: 19, spiez: 30, iseltwald: 77, brienz: 79, niederhorn: 110, isenfluh: 118, maennlichen: 117, first: 134, schilthorn: 131 },
  Interlaken: { gornergrat: 175, oeschinen: 67, jungfrau: 71, murren: 57, colmar: 180, bern: 52, interlaken: 0, luzern: 120, thun: 30, spiez: 19, iseltwald: 26, brienz: 30, niederhorn: 55, isenfluh: 65, maennlichen: 64, first: 81, schilthorn: 78 },
  'สนามบิน Zürich': { oeschinen: 150, jungfrau: 210, murren: 195, bern: 70, interlaken: 130, luzern: 72, thun: 100, spiez: 110, iseltwald: 165, brienz: 160, niederhorn: 185, isenfluh: 195, maennlichen: 195, first: 212, schilthorn: 210 },
}
/** Where each date starts and ends, the travel time it can hold, and what else ties it down. */
export const FRAME: Record<string, { from: Base; to: Base; stop: string; max: number; note?: string }> = {
  '2026-12-26': { from: 'สนามบิน Zürich', to: 'Bern', stop: 'Zürich Flughafen', max: 200, note: 'ออกจากสนามบินราว 09:40 พร้อมกระเป๋าใหญ่ ต้องฝากก่อนเที่ยว' },
  '2026-12-27': { from: 'Bern', to: 'Bern', stop: 'Bern', max: 360 },
  '2026-12-28': { from: 'Bern', to: 'Bern', stop: 'Bern', max: 360 },
  '2026-12-29': { from: 'Bern', to: 'Interlaken', stop: 'Bern', max: 350, note: 'วันย้ายที่พัก ฝากกระเป๋าก่อนเที่ยว คืนนี้นอน Interlaken' },
  '2026-12-30': { from: 'Interlaken', to: 'Interlaken', stop: 'Interlaken West', max: 360 },
  '2026-12-31': { from: 'Interlaken', to: 'Interlaken', stop: 'Interlaken West', max: 360 },
  '2027-01-01': { from: 'Interlaken', to: 'สนามบิน Zürich', stop: 'Interlaken West', max: 300, note: 'กระเป๋าฝากที่ Happy Inn ต้องกลับมาขึ้นรถไปสนามบิน 14:04 คืนนี้บิน 20:35' },
}
