import type { Stay } from './types'

export const STAYS: Stay[] = [
  {
    id: 'bern',
    city: 'Bern',
    name: 'Large Sunny Room, Old Town @Station',
    address: 'Aarbergergasse 26, 3011 Bern',
    phone: '+41764162311',
    phoneNote: 'โฮสต์ Kai',
    nights: '26–29 ธ.ค. · 3 คืน',
    checkIn: 'ส. 26 ธ.ค. หลัง 16:00 (smart lock)',
    checkOut: 'อ. 29 ธ.ค. ก่อน 11:00',
    booking: 'Airbnb',
    payment: 'จ่ายครบแล้ว',
    paid: true,
    fromStation: 'จากสถานี Bern เดินราว 5 นาที (~400 ม.) ออกฝั่งเมืองเก่าด้านเหนือ',
    station: 'Bern',
    notes: 'เช็กอินเองด้วย smart lock (ดู Check-in guide ในแอป Airbnb) · ห้องส่วนตัว 2 เตียง · ห้ามสูบบุหรี่',
    lat: 46.94961,
    lng: 7.44304,
  },
  {
    id: 'interlaken',
    city: 'Interlaken',
    name: 'Happy Inn Lodge',
    address: 'Rosenstrasse 17, 3800 Interlaken',
    phone: '+41338223225',
    nights: '29–31 ธ.ค. · 2 คืน',
    checkIn: 'อ. 29 ธ.ค. 15:00–23:00',
    checkOut: 'พฤ. 31 ธ.ค. ภายใน 10:00',
    booking: 'Booking.com',
    payment: 'ค้างจ่าย CHF 358 ทั้งห้อง · ไม่รับ Amex',
    paid: false,
    fromStation:
      'ลง Interlaken West ข้ามถนนเข้าซอย Aarmühlestrasse สุดซอยเลี้ยวขวา 50 ม. อยู่ซ้ายมือ (~5 นาที)',
    station: 'Interlaken West',
    notes: 'โฮสเทล ห้อง 4 เตียง ห้องน้ำรวม · อาหารเช้า CHF 8/คน · ฝากกระเป๋าฟรี · Wi-Fi ฟรี',
    lat: 46.68371,
    lng: 7.85545,
  },
  {
    id: 'luzern',
    city: 'Luzern',
    name: 'ibis budget Hotel Luzern City',
    address: 'Kellerstrasse 6, 6005 Luzern',
    phone: '+41413678000',
    nights: '31 ธ.ค.–1 ม.ค. · 1 คืน',
    checkIn: 'พฤ. 31 ธ.ค. ตั้งแต่ 15:00 (ต้อนรับ 24 ชม.)',
    checkOut: 'ศ. 1 ม.ค. ภายใน 12:00',
    booking: 'Booking.com',
    payment: 'จ่ายที่โรงแรม CHF 172.90 (รวมภาษีเมือง)',
    paid: false,
    fromStation: 'ทางใต้ของสถานี Luzern ~1 กม. เดิน 10–12 นาที (ลากกระเป๋า 15–20 นาที)',
    station: 'Luzern',
    notes: 'ห้อง 3 คน ห้องน้ำในตัว · ต้อนรับ 24 ชม. · อาหารเช้า CHF 15/คน · แขกได้ตั๋วรถในเมืองฟรี',
    lat: 47.04362,
    lng: 8.31145,
  },
]

export const stayById = (id: string) => STAYS.find((s) => s.id === id) ?? STAYS[0]

export const FLIGHTS = {
  out: {
    airline: 'Singapore Airlines',
    ref: '',
    legs: [
      { no: 'SQ713', date: 'ศ. 25 ธ.ค.', dep: '20:00', from: 'BKK', arr: '23:30', to: 'SIN' },
      { no: 'SQ346', date: 'ส. 26 ธ.ค.', dep: '01:30', from: 'SIN', arr: '08:00', to: 'ZRH' },
    ],
    bags: 'โหลดได้ 25 กก./คน · ต่อเครื่องที่ Changi 2 ชม.',
  },
  back: {
    airline: 'Oman Air',
    ref: '',
    legs: [
      { no: 'WY154', date: 'ศ. 1 ม.ค.', dep: '20:35', from: 'ZRH', arr: '05:50', to: 'MCT' },
      { no: 'WY817', date: 'ส. 2 ม.ค. (ถึง อา. 3 ม.ค.)', dep: '22:00', from: 'MCT', arr: '06:45', to: 'BKK' },
    ],
    bags: 'โหลดได้ 20 กก./คน · ถือขึ้น 7 กก. · พักที่ Muscat 16 ชม. 10 นาที · กระเป๋าโหลดทะลุถึงกรุงเทพ',
  },
}

export interface Station {
  id: string
  name: string
  lat: number
  lng: number
  dates: string
  title: string
  steps: string[]
  signs: string[]
  note: string
}

export const STATIONS: Station[] = [
  {
    id: 'zrh',
    name: 'Zürich Flughafen',
    lat: 47.4504,
    lng: 8.5624,
    dates: '26 ธ.ค. · 1 ม.ค.',
    title: 'จากรับกระเป๋าไปสถานีรถไฟใต้อาคาร',
    steps: [
      'ออก Arrivals แล้วตามป้ายรูปรถไฟ / Bahn',
      'ลงบันไดเลื่อนไปชั้นชานชาลาใต้ Airport Centre (ไม่ต้องออกนอกตึก)',
      'Coop ใน Airport Centre เปิดทุกวัน',
    ],
    signs: ['Bahn / Train', 'Gleis 1–4'],
    note: 'ขากลับค้นปลายทาง Zürich Flughafen ไม่ใช่ Zürich HB',
  },
  {
    id: 'bern',
    name: 'Bern',
    lat: 46.949,
    lng: 7.4392,
    dates: '26–29 ธ.ค.',
    title: 'ล็อกเกอร์ ห้องน้ำ ทางออกไปที่พัก',
    steps: [
      'ตามป้าย Schliessfächer ไปตู้ล็อกเกอร์ (ชั้น Galerie เปิด 24 ชม.)',
      'ห้องน้ำชั้น −1 (~CHF 1.50 จ่ายบัตร)',
      'ไปที่พัก: ออกทาง Bahnhofplatz แล้วเดินขึ้นเหนือ ~5 นาที',
    ],
    signs: ['Schliessfächer', 'Ausgang', 'Altstadt'],
    note: 'ถ่ายรูปเลขตู้และใบรับทุกครั้ง',
  },
  {
    id: 'visp',
    name: 'Visp',
    lat: 46.2937,
    lng: 7.8814,
    dates: '27 ธ.ค.',
    title: 'เปลี่ยนจาก IC ไปรถไฟแดง Zermatt',
    steps: [
      'ลงทางลอดใต้ชานชาลา',
      'ดูจอหาขบวน Matterhorn Gotthard Bahn ปลายทาง Zermatt',
      'ขาไปมีเวลาเปลี่ยน 5 นาที ไปชานชาลา 3 เลย ไม่ทัน 08:09 ก็รอ 08:36 ที่เดิม',
    ],
    signs: ['Zermatt', 'MGB'],
    note: 'ขากลับเปลี่ยนขบวนไป Bern ตามจอ',
  },
  {
    id: 'zermatt',
    name: 'Zermatt',
    lat: 46.02413,
    lng: 7.74807,
    dates: '27 ธ.ค.',
    title: 'ทางเดินไป Gornergrat Bahn',
    steps: [
      'ออกจากสถานี MGB ข้ามลานหน้าสถานีสั้น ๆ',
      'สถานี Gornergrat Bahn อยู่ฝั่งตรงข้าม มีจอกล้องสดให้ดูก่อนซื้อตั๋ว',
      'ขากลับเข้าสถานีหลัก MGB (ไม่ใช่ฝั่ง GGB)',
    ],
    signs: ['Gornergrat Bahn', 'Bahnhof'],
    note: 'นัด 17:45 หน้าสถานี MGB',
  },
  {
    id: 'basel',
    name: 'Basel SBB',
    lat: 47.5476,
    lng: 7.5897,
    dates: '28 ธ.ค.',
    title: 'ไปโซนรถไฟฝรั่งเศส',
    steps: [
      'ตามป้าย France / SNCF ไปปลายสถานีฝั่งตะวันตก',
      'ชานชาลา 30–35 ผ่านจุดตรวจ เผื่อเดิน 10 นาที',
      'จอฝรั่งเศสเขียน Bâle = Basel · ดูเลข TER และ Voie',
    ],
    signs: ['France', 'SNCF', 'Voie 30–35'],
    note: 'ขากลับเดินจากโซนฝรั่งเศสกลับโถงหลัก (มีเวลา 22 นาที)',
  },
  {
    id: 'spiez',
    name: 'Spiez',
    lat: 46.6863,
    lng: 7.68,
    dates: '29 ธ.ค.',
    title: 'ตำแหน่งล็อกเกอร์ · รถไป Kandersteg',
    steps: [
      'ลงรถ 08:34 ตามป้าย Schliessfächer หาตู้ใบใหญ่',
      'มีเวลา 38 นาทีก่อนรถ 09:12 ไป Kandersteg',
      'เย็น: กลับมารับ 18:44 · รถ 19:06 (สำรอง 19:35)',
    ],
    signs: ['Schliessfächer', 'Kandersteg', 'Interlaken'],
    note: 'เลือกขบวนที่จอด Kandersteg (บางขบวนลอดอุโมงค์ ไม่จอด)',
  },
  {
    id: 'ost',
    name: 'Interlaken Ost',
    lat: 46.69037,
    lng: 7.86902,
    dates: '30–31 ธ.ค.',
    title: 'ฝากกระเป๋า · ขึ้นตู้ให้ถูกส่วน',
    steps: [
      'ตามป้าย Schliessfächer (31 ธ.ค. ~07:45)',
      'รถไป Grindelwald / Lauterbrunnen เป็นขบวนเดียวที่แยกตู้ที่ Zweilütschinen',
      'อ่านป้ายข้างตู้ก่อนขึ้นทุกครั้ง',
    ],
    signs: ['Grindelwald', 'Lauterbrunnen', 'Schliessfächer'],
    note: 'รับกระเป๋าก่อน 15:50 วันที่ 31',
  },
  {
    id: 'lauterbrunnen',
    name: 'Lauterbrunnen',
    lat: 46.59836,
    lng: 7.90799,
    dates: '30–31 ธ.ค.',
    title: 'ทางไปกระเช้า Grütschalp',
    steps: [
      'ออกจากสถานีรถไฟ ข้ามถนนไปสถานีกระเช้า BLM',
      'กระเช้า 4 นาที แล้วเดินชานชาลาเดียวกันขึ้นรถไฟไป Mürren',
      '30 ธ.ค.: ข้ามชานชาลาเปลี่ยนรถไป Interlaken Ost (7 นาที)',
    ],
    signs: ['Grütschalp', 'Mürren', 'Interlaken Ost'],
    note: 'ประตูกระเช้าอยู่ห่างหมุดเล็กน้อย ดูป้าย BLM',
  },
  {
    id: 'goldau',
    name: 'Arth-Goldau',
    lat: 47.049,
    lng: 8.548,
    dates: '1 ม.ค.',
    title: 'ทางขึ้นชานชาลา Rigi',
    steps: [
      'ลงรถจาก Luzern แล้วตามป้าย Rigi Bahnen',
      'ชานชาลา Rigi อยู่ชั้นบน เหนือรางหลัก',
      'รถ 09:55 รวมในพาส',
    ],
    signs: ['Rigi Bahnen', 'Rigi Kulm'],
    note: 'ขาลงขบวนสีน้ำเงินมาที่นี่ แล้วต่อ 12:49 ไป Luzern',
  },
  {
    id: 'luzern',
    name: 'Luzern',
    lat: 47.05105,
    lng: 8.31022,
    dates: '31 ธ.ค. · 1 ม.ค.',
    title: 'ล็อกเกอร์ · ทางออกไปโรงแรม',
    steps: [
      'ไปโรงแรม: ออกฝั่งทิศใต้ของสถานี เดิน ~1 กม.',
      'ล็อกเกอร์และร้านค้าอยู่ชั้นล่างสถานี · ห้องน้ำชั้น −1',
      'จุดนัด: ซุ้มประตูหน้าสถานี (Torbogen)',
    ],
    signs: ['Schliessfächer', 'Ausgang', 'Europaplatz'],
    note: '1 ม.ค. ร้านในเมืองปิด ใช้ร้านในสถานี',
  },
]

/** Towns on the overview map, in travel order per day */
export const ROUTE_NODES: Record<string, [number, number]> = {
  ZRH: [47.4504, 8.5624],
  Bern: [46.949, 7.4392],
  Bulle: [46.619, 7.057],
  Gruyères: [46.5844, 7.0822],
  Visp: [46.2937, 7.8814],
  Zermatt: [46.0241, 7.7481],
  Gornergrat: [45.9832, 7.7822],
  Basel: [47.5476, 7.5897],
  Colmar: [48.0727, 7.3465],
  Eguisheim: [48.0422, 7.309],
  Spiez: [46.6863, 7.68],
  Kandersteg: [46.4956, 7.6715],
  Oeschinensee: [46.4975, 7.714],
  Blausee: [46.5344, 7.6681],
  Interlaken: [46.6904, 7.869],
  Grindelwald: [46.6245, 8.0325],
  'Kleine Scheidegg': [46.5851, 7.9609],
  Wengen: [46.605, 7.9209],
  Lauterbrunnen: [46.5984, 7.908],
  Mürren: [46.5638, 7.8973],
  Luzern: [47.0511, 8.3102],
  'Arth-Goldau': [47.049, 8.548],
  'Rigi Kulm': [47.0552, 8.4846],
}

export const DAY_ROUTES: Record<number, string[]> = {
  1: ['ZRH', 'Bern', 'Bulle', 'Gruyères', 'Bulle', 'Bern'],
  2: ['Bern', 'Visp', 'Zermatt', 'Gornergrat', 'Zermatt', 'Visp', 'Bern'],
  3: ['Bern', 'Basel', 'Colmar', 'Eguisheim', 'Colmar', 'Basel', 'Bern'],
  4: ['Bern', 'Spiez', 'Kandersteg', 'Oeschinensee', 'Kandersteg', 'Blausee', 'Spiez', 'Interlaken'],
  5: ['Interlaken', 'Grindelwald', 'Kleine Scheidegg', 'Wengen', 'Lauterbrunnen', 'Interlaken'],
  6: ['Interlaken', 'Lauterbrunnen', 'Mürren', 'Lauterbrunnen', 'Interlaken', 'Luzern'],
  7: ['Luzern', 'Arth-Goldau', 'Rigi Kulm', 'Arth-Goldau', 'Luzern', 'ZRH'],
}

export interface Webcam {
  id: string
  name: string
  use: string
  url: string
  /** height of the camera, m: cloud can close one height and leave the next one clear */
  m?: number
  /** tag that finds the place on Instagram */
  tag?: string
}

/**
 * Every link was opened on 24 Dec 2026 around 06:45 Swiss time. All showed a picture taken within the hour, except the ones that rest
 * at night (Allmendhubel, Oeschinensee gondola: 16:40 the day before) and the hotel camera at the lake, offline since 21 Dec.
 */
export const WEBCAMS: Webcam[] = [
  { id: 'gruyeres', name: 'Gruyères', m: 830, use: 'วันที่ 1 · เมืองเก่าและ Moléson', url: 'https://lagruyere.roundshot.com/', tag: 'gruyeres' },
  { id: 'bern', name: 'Bern (Gurten)', m: 858, use: 'วันที่ 1–3 · ภาพรวมเมือง', url: 'https://bern.roundshot.com/', tag: 'bern' },
  { id: 'gornergrat', name: 'Gornergrat', m: 3089, use: 'วันที่ 2 · เห็นยอด Matterhorn ไหม', url: 'https://gornergrat.roundshot.com/', tag: 'gornergrat' },
  { id: 'riffelberg', name: 'Riffelberg', m: 2582, use: 'วันที่ 2 · ลานหิมะกลางเขา', url: 'https://zbag.roundshot.com/riffelberg/', tag: 'riffelberg' },
  { id: 'colmar', name: 'ฟ้าเหนือ Colmar', m: 194, use: 'วันที่ 3 · กล้องสนามบิน ดูได้แค่ฟ้ากับหมอก', url: 'https://webcams.windy.com/webcams/public/embed/player/1793899116/day', tag: 'colmar' },
  { id: 'oeschinensee', name: 'Oeschinensee สถานีกระเช้าบน', m: 1678, use: 'วันที่ 4 · จุดเริ่มเดินลงทะเลสาบ ถ่ายเฉพาะกลางวัน', url: 'https://oeschinensee.roundshot.com/rodelbahn-sommer/', tag: 'oeschinensee' },
  { id: 'oeschinensee-lake', name: 'Oeschinensee ริมทะเลสาบ', m: 1598, use: 'วันที่ 4 · ดับตั้งแต่ 21 ธ.ค. ดูวันที่บนภาพก่อนเชื่อ', url: 'https://oeschinensee.roundshot.com/berghotel/' },
  { id: 'jungfraujoch', name: 'Jungfraujoch', m: 3454, use: 'วันที่ 5–6 · ระดับยอดเขาพ้นเมฆไหม', url: 'https://jungfrau.roundshot.com/top-of-europe-jungfraujoch/', tag: 'jungfraujoch' },
  { id: 'kleine-scheidegg', name: 'Kleine Scheidegg', m: 2061, use: 'วันที่ 5 · สามยอดเขา', url: 'https://webcams.jungfrau.ch/lauberhorn/', tag: 'kleinescheidegg' },
  { id: 'wengen', name: 'Wengen', m: 1274, use: 'วันที่ 5 · หมู่บ้านกลางเขา', url: 'https://wengen-tourismus.roundshot.com/talstation/', tag: 'wengen' },
  { id: 'grindelwald', name: 'Grindelwald', m: 943, use: 'วันที่ 5 · เห็นผา Eiger ไหม', url: 'https://jungfrau.roundshot.com/grindelwald-terminal/', tag: 'grindelwald' },
  { id: 'allmendhubel', name: 'Allmendhubel', m: 1907, use: 'วันที่ 6 · คุ้มขึ้นรถรางไหม ถ่ายเฉพาะกลางวัน', url: 'https://schilthorn.roundshot.com/allmendhubel/', tag: 'allmendhubel' },
  { id: 'murren', name: 'Mürren', m: 1638, use: 'วันที่ 6 · วิวจากหมู่บ้าน', url: 'https://schilthorn.roundshot.com/muerren/', tag: 'murren' },
  { id: 'lauterbrunnen', name: 'Lauterbrunnen', m: 796, use: 'วันที่ 5–6 · หุบเขาและน้ำตก Staubbach', url: 'https://avisec.com/feed/lauterbrunnen', tag: 'lauterbrunnen' },
  { id: 'interlaken', name: 'Interlaken (Harder Kulm)', m: 1322, use: 'วันที่ 4–6 · เมืองและทะเลสาบสองฝั่ง', url: 'https://jungfrau.roundshot.com/interlaken-harderkulm/', tag: 'interlaken' },
  { id: 'rigi', name: 'Rigi', m: 1797, use: 'วันที่ 7 · อยู่เหนือทะเลหมอกไหม', url: 'https://rigi.roundshot.com/', tag: 'rigi' },
  { id: 'luzern', name: 'Luzern', m: 436, use: 'วันที่ 6–7 · สะพานไม้และทะเลสาบ', url: 'https://luzerntourismus.roundshot.com/', tag: 'luzern' },
  { id: 'lakes', name: 'รวมกล้องทะเลสาบ Thun และ Brienz', use: 'เมืองสำรอง Thun Spiez Iseltwald Brienz', url: 'https://www.interlaken.swiss/en/webcam' },
  { id: 'meteoswiss', name: 'MeteoSwiss', use: 'พยากรณ์ทางการของสวิส', url: 'https://www.meteoswiss.admin.ch/' },
]

export const PHOTO_CREDITS: { file: string; title: string; by: string; lic: string }[] = [
  { file: 'gruyeres-castle', title: 'Château de Gruyères', by: 'Giles Laurent', lic: 'CC BY-SA 4.0' },
  { file: 'gruyeres-street', title: 'Rue du Bourg in Gruyères & Moléson', by: 'JoachimKohler-HB', lic: 'CC BY-SA 4.0' },
  { file: 'bern-bundeshaus', title: 'Bundeshaus, Bern', by: 'Jan Remund', lic: 'CC BY 2.0' },
  { file: 'zermatt-village', title: 'Matterhorn in winter with Zermatt village', by: 'Deralpinbergsteiger', lic: 'CC BY-SA 4.0' },
  { file: 'gornergrat-train', title: 'Gornergratbahn and Matterhorn', by: 'Jo in Riederalp', lic: 'CC BY-SA 3.0' },
  { file: 'gorner-glacier', title: 'Gornergrat, Wallis 2012', by: 'Ximonic (Simo Räsänen)', lic: 'CC BY-SA 4.0' },
  { file: 'colmar-petite-venise', title: 'Pont de la rue Turenne – petite Venise', by: 'Gzen92', lic: 'CC BY-SA 4.0' },
  { file: 'eguisheim-rempart', title: 'Rue du Rempart-Sud, Eguisheim', by: 'Benreis', lic: 'CC BY-SA 4.0' },
  { file: 'bern-zytglogge', title: 'Kramgasse mit Zytglogge (ครอป)', by: 'JoachimKohler-HB', lic: 'CC BY-SA 4.0' },
  { file: 'eguisheim-chateau', title: 'Château, chapelle et fontaine Saint-Léon (ครอป)', by: 'Patrick', lic: 'CC BY-SA 2.0' },
  { file: 'colmar-pfister', title: 'Maison Pfister (ครอป)', by: 'Ji-Elle', lic: 'CC BY-SA 3.0' },
  { file: 'colmar-market', title: 'Colmar Christmas market', by: 'Office de Tourisme de Colmar', lic: 'CC BY 2.0' },
  { file: 'oeschinensee', title: 'OeschinenseeGefroren', by: 'Hadi', lic: 'CC BY-SA 4.0' },
  { file: 'blausee', title: 'Blausee im Winter', by: 'Dini78', lic: 'CC BY-SA 4.0' },
  { file: 'kandersteg', title: 'View from Kandersteg to Blüemlisalp', by: 'Paradise Chronicle', lic: 'CC BY-SA 4.0' },
  { file: 'kleine-scheidegg', title: 'Kleine Scheidegg im Winter', by: 'Albinfo', lic: 'CC BY-SA 3.0' },
  { file: 'eiger-grindelwald', title: 'Eiger North face from Grindelwald', by: 'Marie-Lan Nguyen', lic: 'CC BY 4.0' },
  { file: 'jungfrau', title: 'Jungfrau at winter time', by: 'Cws.csw', lic: 'CC BY-SA 4.0' },
  { file: 'lauterbrunnen', title: 'Lauterbrunnen valley', by: 'chensiyuan', lic: 'CC BY-SA 4.0' },
  { file: 'murren', title: 'Mürren', by: 'pjluk', lic: 'CC BY 2.0' },
  { file: 'luzern-kapellbrucke', title: 'Lucerne Light Festival', by: 'Roy Egloff', lic: 'CC BY-SA 4.0' },
  { file: 'rigi-sea-of-fog', title: 'Rigi Kulm Nebelmeer', by: 'Gestumblindi', lic: 'CC BY 3.0' },
  { file: 'rigi-train', title: 'Rigibahn VRB Rigi Kulm', by: 'Gestumblindi', lic: 'CC BY 3.0' },
  { file: 'rigi-lake', title: 'Rigi Kulm – Vierwaldstättersee', by: 'Andrew Bossi', lic: 'CC BY-SA 2.5' },
]
