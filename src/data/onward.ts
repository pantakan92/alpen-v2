import type { LatLng } from './types'

/** The short walks between a station and tonight's bed. Paths from OpenStreetMap (FOSSGIS foot router), 24 Dec 2026. */
export interface Way { stay: string; from: string; a: LatLng; b: LatLng; m: number; enc: string; sheet: string; hint: string; back?: string }
export const WAYS: Record<string, Way> = {
  bern: {
    stay: 'bern', from: 'สถานี Bern', a: { lat: 46.94886, lng: 7.43978 }, b: { lat: 46.94961, lng: 7.44304 }, m: 339, sheet: 'bern',
    enc: 'kup}Gsall@@ABP?CAIG@KBEMCQAEAECMAMSoBAICU?KAMAM?M?IqBcAMGBML{@Hk@BSDg@L_BICA?@EBS',
    hint: 'ออกฝั่งเมืองเก่า ไม่ใช่ฝั่ง Länggasse แล้วเข้าถนน Aarbergergasse บ้านเลขที่ 26', back: 'ออกจากบ้านแล้วเดินไปทางตะวันตกจนถึงสถานี',
  },
  happy: {
    stay: 'interlaken', from: 'Interlaken West', a: { lat: 46.68263, lng: 7.85146 }, b: { lat: 46.68371, lng: 7.85545 }, m: 434, sheet: 'interlaken-west',
    enc: 'ou|{Gqn|n@k@IUE?????E@K@U@M?E@KGA@Q?C?EAG?CEKK[M]w@aCAAAEWu@M[EKSm@s@oBCIYw@?AUo@CI`@QTIVKh@UAECO',
    hint: 'ข้ามถนนหน้าสถานี เข้า Aarmühlestrasse จนสุดซอย เลี้ยวขวาเข้า Rosenstrasse เลขที่ 17 อยู่ซ้ายมือ', back: 'ออกจากประตูเลี้ยวขวา แล้วเลี้ยวซ้ายเข้า Aarmühlestrasse ตรงไปจนเจอสถานี',
  },
  ibis: {
    stay: 'luzern', from: 'สถานี Luzern', a: { lat: 47.0506, lng: 8.31024 }, b: { lat: 47.04362, lng: 8.31145 }, m: 1023, sheet: 'luzern-ibis',
    enc: 'gqd~G_bvq@@?B?JAD?JAD?B`A@P?R@H@f@@PVGT^NNDNBLDLDK@GBIBGBGBCDAt@IPCHAFE@ADBPCh@E\\CZCp@ENCNAf@Gb@C?GAK???C?I?Ch@G?GZAh@GnBQjBQH?D@BB@DHNl@xAHNFNHHNDF?F?JC?BBJ?@?@@H@@?@@DBD@BHGD?H@@?BKDKFIP]l@mAjBqD?A@?Vc@@A??@?DB@OBQBK@AAA?IBSJUPWd@I@AHCNA',
    hint: 'เดินลงใต้ตาม Zentralstrasse ข้ามสะพานรถไฟ Langensandbrücke แล้วเข้า Kellerstrasse เลขที่ 6', back: 'ข้ามสะพาน Langensandbrücke แล้วเดินขึ้นเหนือตาม Zentralstrasse จนถึงสถานี',
  },
  nye: {
    stay: 'luzern', from: 'Europaplatz', a: { lat: 47.05109, lng: 8.31117 }, b: { lat: 47.04362, lng: 8.31145 }, m: 1172, sheet: 'luzern-ibis',
    enc: 'gtd~Gygvq@AJ?T?b@Fe@DUDKBCBCFCPCRCLENCZG?D?B@F?LFFJHDK`AKHUPADIFBD?B@D?B?vCYB?t@ID?DKBEFIbA_Bz@oArAoBLKBC@AFKPV\\k@@AJQFMzA}B`A}APY@B@@B@B?F?V@?D@F@FBDr@tA^t@Rj@NVBDBDGL?@?@?D@D@HRt@`AvD?HzBlAHa@B@FDFDB@B@BBD@AD@DCBCRABFAF?NC@L@AHCNA',
    hint: 'เดินเลียบข้าง KKL ลงใต้ ผ่านย่านมหาวิทยาลัย คืนนี้คนเยอะ เดินเกาะกลุ่ม',
  },
}
/** Which step of the plan needs which walk: home with the bags, or out to the station in the morning. */
export const WAY_OF: Record<string, { way: string; out?: boolean; first?: string }> = {
  'd1-bern': { way: 'bern', first: 'รับกระเป๋าจากตู้ที่สถานี Bern ก่อน' }, 'd2-sleep': { way: 'bern' }, 'd3-sleep': { way: 'bern' }, 'd4-checkin': { way: 'happy' }, 'd6-nye': { way: 'ibis' }, 'd6-sleep': { way: 'nye' },
  'd2-prep': { way: 'bern', out: true }, 'd3-prep': { way: 'bern', out: true }, 'd4-checkout': { way: 'bern', out: true }, 'd5-out': { way: 'happy', out: true }, 'd6-checkout': { way: 'happy', out: true }, 'd7-checkout': { way: 'ibis', out: true },
}

/** Lifts that run all day without a timetable of their own. Hours and fares from the operators, 21–22 Dec 2026. */
export interface Lift {
  name: string
  dir: 'up' | 'down'
  /** the station to walk to, and the name Google knows it by */
  at: LatLng
  q: string
  station: string
  ride: string
  every: string
  hours: string
  last: string
  fare?: string
  url: string
  do: string[]
  /** minutes from joining the queue at the top to standing at the next stop of the plan */
  lead?: number
}
const OE = 'https://www.oeschinensee.ch/en/live/'
export const LIFTS: Record<string, Lift> = {
  'd4-lift': {
    name: 'กระเช้า Oeschinensee', dir: 'up', at: { lat: 46.49758, lng: 7.68276 }, q: 'Gondelbahn Kandersteg-Oeschinensee', station: 'สถานีล่าง Kandersteg', ride: '8–10 นาที', every: 'วิ่งต่อเนื่อง ไม่มีรอบตายตัว', hours: '9:00–17:00', last: '17:00',
    fare: 'ราว CHF 32 ไปกลับ ยื่นพาสจ่ายราว CHF 16', url: OE,
    do: ['ดูสถานะก่อนเดินไป ลมแรงกระเช้าหยุดได้', 'ซื้อตั๋วไปกลับ ยื่นพาสทุกคน', 'กระเช้าไม่หยุดนิ่ง ให้คุณแม่เข้าก่อน บอกเจ้าหน้าที่ให้ชะลอได้'],
  },
  'd4-down': {
    name: 'กระเช้าลง Kandersteg', dir: 'down', at: { lat: 46.50206, lng: 7.69701 }, q: 'Bergstübli Oeschinensee', station: 'สถานีบน', ride: '8–10 นาที', every: 'วิ่งต่อเนื่อง ไม่มีรอบตายตัว', hours: '9:00–17:00', last: '17:00', url: OE, lead: 45,
    do: ['ใช้ตั๋วไปกลับใบเดิม', 'ถึงข้างล่างแล้วเดินย้อนทางเช้าไปป้ายบัสหน้าสถานี ราว 22 นาที'],
  },
  'd6-allmendhubel': {
    name: 'รถราง Allmendhubel', dir: 'up', at: { lat: 46.56116, lng: 7.89223 }, q: 'Allmendhubelbahn, Mürren', station: 'สถานีล่าง Mürren', ride: 'ราว 4 นาที', every: 'ทุก 15–20 นาที', hours: '9:00–17:00', last: '17:00',
    fare: 'ราว CHF 16 ไปกลับ ยื่นพาสจ่ายราว CHF 8', url: 'https://schilthorn.ch/en/Infos/Timetable__and__Tariff', lead: 35,
    do: ['ซื้อตั๋วไปกลับ ยื่นพาสทุกคน', 'ขาลงถึงสถานีล่างแล้วเดินไปสถานี BLM ราว 12 นาที'],
  },
}
/** The lift that belongs to a walk, for the map that follows us. */
export const LIFT_OF: Record<string, string> = { oeschinensee: 'd4-lift', allmendhubel: 'd6-allmendhubel' }

/** The ride to Eguisheim. The numbers are on the site of the Colmar tourist office; the bus on that of the regional network (24 Dec 2026). */
export interface TaxiStop { name: string; q: string; at: LatLng; to: string; toFr: string; here: string; look: string }
export const TAXI: Record<string, TaxiStop> = {
  'd3-taxi1': { name: 'หน้าสถานี Colmar', q: 'Place de la Gare, 68000 Colmar', at: { lat: 48.07266, lng: 7.3465 }, to: 'Grand-Rue ใน Eguisheim', toFr: 'Eguisheim, Grand-Rue', here: 'devant la gare de Colmar', look: 'ออกประตูใหญ่ รอฝั่งลานจอดแท็กซี่' },
  'd3-taxi2': { name: 'Grand-Rue ฝั่งตะวันออก', q: '48.04219,7.309', at: { lat: 48.04219, lng: 7.309 }, to: 'Pont Saint-Pierre ใน Colmar', toFr: 'Colmar, pont Saint-Pierre (Petite Venise)', here: 'à Eguisheim, Grand-Rue, près de la mairie', look: 'จุดเดียวกับที่ลงตอนเช้า ใกล้ศาลาว่าการหมู่บ้าน' },
}
export const TAXI_CALL: { name: string; tel: string; note: string }[] = [
  { name: 'Taxi Norbert', tel: '+33 6 80 62 15 38', note: 'แจ้งไว้ว่ารับจองตลอด 24 ชม.' },
  { name: 'Taxi La Ligne Verte', tel: '+33 3 68 61 30 53', note: 'มีรถหลายคัน เปิดทุกวัน' },
]
export const TAXI_LIST = 'https://tourisme-colmar.com/en/practical/travel-and-mobility/taxis-in-colmar'
export const BUS_830 = 'https://services.fluo.grandest.fr/fr/schedules/line/30647'
/** Weekday departures of bus 830 from Place de Gaulle in Eguisheim to Colmar station; none on Sundays. */
export const BUS_830_BACK = ['13:13', '14:13', '17:13', '18:13', '19:13']
