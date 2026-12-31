import type { RideLeg } from './timetable'

/**
 * What the Swiss Travel Pass does for every ride, place and ticket of the trip. Checked 24 Dec 2026 with the operators
 * (Oeschinensee, Gruyères castle), SBB Community (Kleine Scheidegg 25 %) and the coverage list of MySwissAlps.
 */
export type PassKind = 'free' | 'half' | 'quarter' | 'none' | 'part' | 'open' | 'ask'
export const PASS_TH: Record<PassKind, { t: string; short: string }> = {
  free: { t: 'พาสฟรี', short: 'ฟรี' },
  half: { t: 'พาสลด 50%', short: 'ลด 50%' },
  quarter: { t: 'พาสลด 25%', short: 'ลด 25%' },
  none: { t: 'พาสใช้ไม่ได้', short: 'จ่ายเอง' },
  part: { t: 'พาสฟรีบางช่วง', short: 'บางช่วง' },
  open: { t: 'ไม่เสียเงิน', short: 'ไม่เสียเงิน' },
  ask: { t: 'ถามสิทธิ์พาสก่อน', short: 'ถามก่อน' },
}
export const PASS_CHECKED = '24 ธ.ค. 2026'

/** One vehicle of a journey. Everything on rails and roads in Switzerland is free, except the climbs named here. */
export function legPass(l: Pick<RideLeg, 'line' | 'stops'>): PassKind {
  if (/^TER/.test(l.line)) return 'none'
  if (/^GGB/.test(l.line)) return 'half'
  if (l.stops.some(([n]) => n === 'Kleine Scheidegg')) return 'quarter'
  return 'free'
}

/** What to pay and where, by step of the plan. */
export const RIDE_NOTE: Record<string, string> = {
  'd2-t3': 'ไปกลับ CHF 102 มีพาสเหลือ 51 ซื้อก่อนขึ้น และขอแวะ Riffelberg ขาลง',
  'd2-t4': 'ใช้ตั๋วไปกลับ Gornergrat ใบเดิม',
  'd2-t5': 'ใช้ตั๋วไปกลับ Gornergrat ใบเดิม',
  'd3-t2': 'ฝรั่งเศสใช้พาสไม่ได้ ซื้อตั๋ว TER Basel–Colmar เอง',
  'd3-t3': 'TER ช่วง Colmar–Basel ซื้อตั๋วเอง จาก Basel กลับ Bern ใช้พาสได้',
  'd3-taxi1': 'จ่ายคนขับเอง ตกลงราคาก่อนขึ้น',
  'd3-taxi2': 'จ่ายคนขับเอง ตกลงราคาก่อนขึ้น',
  'd4-lift': 'ไปกลับ CHF 33 มีพาสเหลือ 16.50 ซื้อที่สถานีล่าง',
  'd4-down': 'ใช้ตั๋วไปกลับใบเดิม',
  'd5-t2': 'ซื้อตั๋ว Grindelwald–Kleine Scheidegg–Wengen ใบเดียว ลดแล้วราว CHF 52',
  'd5-t3': 'ใช้ตั๋วใบเดียวกับขาขึ้นจาก Grindelwald',
  'd6-cable': 'ขาเดียว CHF 10 ไปกลับ CHF 16 จ่ายเอง ป้ายราคาไม่ได้บอกว่าลดให้ Swiss Travel Pass',
  'd1-allmendhubel': 'ไปกลับราว CHF 16 มีพาสเหลือ 8 ซื้อที่สถานีล่าง',
}
export const FREE_NOTE = 'ขึ้นได้เลย ยื่นพาสกับพาสปอร์ตเมื่อมีคนตรวจ'
/** Steps of the plan that are a lift rather than a train. */
export const LIFT_PASS: Record<string, PassKind> = { 'd4-lift': 'half', 'd4-down': 'half', 'd1-allmendhubel': 'half', 'd6-cable': 'none' }

/** Each town and mountain of the plan: is getting there and going in covered? By walk id. */
export const PLACE_PASS: Record<string, { k: PassKind; t: string }> = {
  'bern-night': { k: 'free', t: 'รถรางและบัสในเมือง เดินเมืองเก่าไม่ต้องใช้ตั๋ว' },
  'zermatt-transfer': { k: 'free', t: 'รถไฟ Bern–Visp–Zermatt' },
  gornergrat: { k: 'half', t: 'รถไฟขึ้นเขาไปกลับ CHF 102 เหลือ 51 · ถึง Zermatt ฟรี' },
  riffelberg: { k: 'half', t: 'ใช้ตั๋วไปกลับ Gornergrat ใบเดิม ไม่จ่ายเพิ่ม' },
  'zermatt-village-pm': { k: 'free', t: 'เดินหมู่บ้านไม่ต้องใช้ตั๋ว Matterhorn Museum เข้าฟรี' },
  riedweg: { k: 'open', t: 'เดินขึ้นเอง ไม่ต้องใช้ตั๋ว' },
  eguisheim: { k: 'none', t: 'อยู่ฝรั่งเศส แท็กซี่จ่ายเอง' },
  colmar: { k: 'none', t: 'อยู่ฝรั่งเศส ช่วง Basel–Colmar ซื้อตั๋ว TER เอง · Bern–Basel ฟรี' },
  kandersteg: { k: 'free', t: 'รถไฟ Spiez–Kandersteg และบัส 230' },
  oeschinensee: { k: 'half', t: 'กระเช้าไปกลับ CHF 33 เหลือ 16.50 · รถไฟถึง Kandersteg ฟรี' },
  blausee: { k: 'none', t: 'ค่าเข้าราว CHF 10–11 จ่ายเอง · บัส 230 ฟรี' },
  grindelwald: { k: 'free', t: 'รถไฟ Interlaken–Grindelwald · ถ้าขึ้น First ลด 50%' },
  'kleine-scheidegg': { k: 'quarter', t: 'รถไฟ Grindelwald–Kleine Scheidegg–Wengen ลดแล้วราว CHF 52' },
  wengen: { k: 'free', t: 'รถไฟ Wengen–Lauterbrunnen · ช่วงจาก Kleine Scheidegg ลด 25%' },
  interlaken: { k: 'none', t: 'Höhematte และ Höheweg ฟรี ลานสเก็ต Magic Park จ่ายเอง CHF 11 มี Gästekarte CHF 7' },
  lauterbrunnen: { k: 'free', t: 'รถไฟ Interlaken–Lauterbrunnen' },
  murren: { k: 'free', t: 'กระเช้าและรถไฟขึ้นถึง Mürren · Schilthorn ลด 50%' },
  allmendhubel: { k: 'half', t: 'รถรางไปกลับราว CHF 16 เหลือ 8' },
  'luzern-town': { k: 'free', t: 'รถไฟ Interlaken–Luzern–Zürich และบัสในเมือง' },
  'zurich-old': { k: 'free', t: 'รถรางและรถไฟในเมือง รวมถึงรถไปสนามบิน' },
  'bern-east': { k: 'free', t: 'บัส 15 และรถรางในเมือง สวนหมีกับ Rosengarten เข้าฟรี' },
  gimmelwald: { k: 'free', t: 'กระเช้า Mürren–Gimmelwald–Stechelberg และบัส 141' },
  iseltwald: { k: 'free', t: 'บัส 103 จาก Interlaken · ท่าน้ำจ่ายเองราว CHF 5' },
  sulwald: { k: 'part', t: 'รถไฟและบัส 142 ฟรี · กระเช้าไปกลับ CHF 16 และค่าเลื่อนจ่ายเอง' },
  thun: { k: 'free', t: 'รถไฟ และปราสาท Schloss Thun' },
  unterseen: { k: 'open', t: 'เดินในเมือง ไม่ต้องใช้ตั๋ว' },
}

/** Stops where a ticket is asked for. */
export const STOP_PASS: Record<string, PassKind> = {
 'zermatt-transfer:1': 'half', 'gornergrat:0': 'half', 'kandersteg:2': 'half', 'oeschinensee:1': 'half', 'blausee:1': 'none',
  'grindelwald:0': 'quarter', 'grindelwald:2': 'half', 'interlaken:3': 'none', 'lauterbrunnen:3': 'free', 'murren:3': 'half', 'iseltwald:1': 'none', 'thun:4': 'free', 'sulwald:3': 'none',
}

/** Things to do in town, by their name in the list of activities. */
export const ACTIVITY_PASS: Record<string, PassKind> = {
  'ตุ๊กตากลหน้าหอนาฬิกา Zytglogge': 'open', 'ทัวร์ขึ้นหอนาฬิกา': 'none', 'ลานสเก็ตหน้ารัฐสภา': 'none', 'หอโบสถ์ Berner Münster': 'none',
  'รถไฟขึ้น Gornergrat': 'half', 'ZOOOM the Matterhorn': 'half', 'เลื่อนหิมะ Rotenboden → Riffelberg': 'ask', 'Matterhorn Museum': 'free', 'ยอดเขาสีชมพูจากสะพาน': 'open',
  'โรงไวน์ Wolfberger': 'open', 'ชิมไวน์ Domaine Emile Beyer': 'none', 'ล่องเรือ Petite Venise': 'none', 'Musée Unterlinden': 'none', 'ตลาดคริสต์มาส 5 ลาน': 'open',
  'กระเช้าขึ้น Oeschinensee': 'half', 'Oeschiland ลานหัดเล่นหิมะ': 'open', 'ตกปลาบนน้ำแข็ง และเดินบนทะเลสาบ': 'none', 'Path of 1000 Lights': 'none',
  'First Cliff Walk': 'half', 'เลื่อนหิมะ Eiger Run': 'ask', 'กระเช้าขึ้น Männlichen': 'half', 'ทำช็อกโกแลต Funky Chocolate Club': 'none', 'ลานสเก็ต Magic Park': 'none',
  'น้ำตก Staubbach': 'open', 'Schilthorn · Piz Gloria': 'half', 'รถราง Allmendhubel': 'half', 'ลานน้ำแข็งริมทะเลสาบ': 'open', 
  'ลานชมเมือง Lindenhof': 'open', 'พิพิธภัณฑ์แห่งชาติ Landesmuseum': 'free', 'สิงโตหิน Löwendenkmal': 'open', 'สวนธารน้ำแข็ง Gletschergarten': 'free', 'พิพิธภัณฑ์ Rosengart': 'ask', 'พระอาทิตย์ตกที่ Rosengarten': 'open', 'Honesty Shop': 'none', 'ท่าน้ำ Iseltwald': 'none', 'Touch the Mountains': 'open', 'เลื่อนหิมะ Niederhorn': 'half', 'เลื่อนหิมะ Bob Run': 'half', 'เลื่อนหิมะ Sulwald → Isenfluh': 'none', 'เดินหิมะรอบสถานี Sulwald': 'open', 'Schloss Thun': 'free', 'ดูคลื่นเซิร์ฟในแม่น้ำ Aare': 'open',
}

/** What still costs money each day of the plan, by content id. Days without a line are free from morning to night. */
export const DAY_PAY: Record<number, string> = {
  1: 'รถราง Allmendhubel ลด 50%', 2: 'รถไฟขึ้น Gornergrat ลด 50%', 3: 'TER Basel–Colmar และแท็กซี่ Eguisheim', 4: 'กระเช้า Oeschinensee ลด 50%', 5: 'รถไฟขึ้น Kleine Scheidegg ลด 25% และลานสเก็ต Magic Park', 6: 'กระเช้า Sulwald และท่าน้ำ Iseltwald จ่ายเอง',
}
