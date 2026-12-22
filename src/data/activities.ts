/**
 * Things to do in each town besides the planned walk: where, how much, how to book and whether it fits our day.
 * Checked on 22 Dec 2026 against `url`. Prices are per adult; "มีพาส" is with the Swiss Travel Pass.
 */
export type Fit = 'plan' | 'swap' | 'closed'
export interface Activity {
  name: string
  /** what Google Maps knows it as */
  q: string
  min: number
  price: string
  /** does it need booking */
  ahead: boolean
  book: string
  fit: Fit
  /** how it fits, or why not */
  note: string
  hours?: string
  url: string
  tel?: string
}
export const FIT_TH: Record<Fit, string> = { plan: 'ทำได้ในแผน', swap: 'ต้องตัดอย่างอื่น', closed: 'ไม่ทันช่วงเรา' }
export const ACTIVITIES_CHECKED = '22 ธ.ค. 2026'
const GG = 'https://gornergrat.ch/en/stories/luge'
const JF = 'https://www.jungfrau.ch/en-gb/'

export const ACTIVITIES: Record<string, Activity[]> = {
  gruyeres: [
    { name: 'ปราสาท Gruyères', q: 'Château de Gruyères', min: 60, price: 'CHF 13 · ถามสิทธิ์พาสก่อนจ่าย', ahead: false, book: 'ซื้อที่เคาน์เตอร์ทางเข้า ยื่นพาสให้ดูก่อน', fit: 'swap', note: 'เข้าข้างในกินเวลาเกือบทั้งช่วงที่เรามีในหมู่บ้าน ถ้าไม่อินประวัติศาสตร์ ดูจากกำแพงด้านนอกก็สวยพอ', url: 'https://www.chateau-gruyeres.ch/en/information/' },
    { name: 'โรงทำชีส La Maison du Gruyère', q: 'La Maison du Gruyère, Pringy', min: 40, price: 'CHF 7 · มีพาสเข้าฟรี', ahead: false, book: 'ไม่ต้องจอง (จองเฉพาะกลุ่ม 10 คนขึ้นไป) ยื่นพาสที่เคาน์เตอร์ รับหูฟังบรรยาย', hours: 'เสาร์–อาทิตย์ 9:00–18:00 เข้าได้ถึง 30 นาทีก่อนปิด · ทำชีสให้ดูช่วง 9:00–12:30', fit: 'swap', note: 'อยู่ตรงข้ามสถานีรถไฟ ไม่ใช่ในหมู่บ้าน ถ้าแวะต้องขึ้นบัสเที่ยวถัดไป และบ่ายอาจไม่มีรอบทำชีสแล้ว', url: 'https://fribourg.ch/en/Z10266/la-maison-du-gruyere-cheese-dairy/', tel: '+41 26 921 84 00' },
    { name: 'HR Giger Museum', q: 'HR Giger Museum, Gruyères', min: 45, price: '~CHF 12.50 · ยื่นพาสถามก่อน', ahead: false, book: 'ซื้อหน้างาน', hours: 'เสาร์–อาทิตย์ 10:00–18:00', fit: 'swap', note: 'งานแนวเอเลี่ยน ภาพค่อนข้างหลอนและมีภาพผู้ใหญ่ คุณแม่อาจไม่ชอบ', url: 'https://www.hrgigermuseum.com/visiting' },
  ],
  'bern-night': [
    { name: 'ตุ๊กตากลหน้าหอนาฬิกา Zytglogge', q: 'Zytglogge, Bern', min: 10, price: 'ดูฟรี', ahead: false, book: 'ยืนรอฝั่งถนน Kramgasse ก่อนถึงชั่วโมงเต็มสักครู่', fit: 'plan', note: 'ไก่ขันก่อน แล้วขบวนหมีหมุน เริ่มก่อนระฆังบอกชั่วโมง', url: 'https://www.myswitzerland.com/en-us/experiences/clock-tower/' },
    { name: 'ทัวร์ขึ้นหอนาฬิกา', q: 'Zytglogge, Bern', min: 60, price: 'CHF 20 · 65+ CHF 15', ahead: true, book: 'จองล่วงหน้าที่เว็บ Bern Welcome รอบละไม่เกิน 19 คน เลือกภาษาอังกฤษ', hours: 'รอบที่เปิดขายคือ 15:15', fit: 'closed', note: 'บ่ายวันที่ 26 เราอยู่ Gruyères จึงไม่ทันรอบ และต้องขึ้นบันได 130 ขั้น', url: 'https://bern.com/en/zytglogge' },
    { name: 'ลานสเก็ตหน้ารัฐสภา', q: 'Bundesplatz, Bern', min: 20, price: 'ยืนดูฟรี · ค่าเช่ารองเท้าถามหน้างาน', ahead: false, book: 'เดินเข้าไปได้เลย', fit: 'plan', note: 'อยู่บนเส้นทางเดินคืนนี้อยู่แล้ว เวลาปิดช่วงวันหยุดดูป้ายหน้าลาน', url: 'https://www.newlyswissed.com/bern-between-christmas-and-new-year/' },
    { name: 'หอโบสถ์ Berner Münster', q: 'Berner Münster', min: 45, price: '~CHF 5', ahead: false, book: 'ซื้อในโบสถ์', hours: 'เสาร์ขึ้นได้ถึง 16:30', fit: 'closed', note: 'กลับถึง Bern ก็ปิดแล้ว ส่วนบ้าน Einstein ปิดฤดูหนาวตั้งแต่ 19 ธ.ค.', url: 'https://www.bernermuenster.ch/de/berner-muenster/infos-kontakt/oeffnungszeiten.php' },
  ],
  'zermatt-transfer': [
    { name: 'รถไฟขึ้น Gornergrat', q: 'Gornergrat Bahn, Zermatt', min: 35, price: 'CHF 102 ไป-กลับ · มีพาสราว CHF 51', ahead: false, book: 'ซื้อที่ตู้หรือเคาน์เตอร์ บอกว่ามี Swiss Travel Pass และขอแวะ Riffelberg ขาลง ดูกล้องสดก่อนจ่าย', fit: 'plan', note: 'เป็นไฮไลต์ของวัน ถ้ายอดปิดหมดอย่าเพิ่งซื้อ', url: 'https://www.gornergrat.ch/en/pages/prices-gornergrat-bahn' },
  ],
  gornergrat: [
    { name: 'ZOOOM the Matterhorn', q: 'ZOOOM the Matterhorn, Gornergrat', min: 20, price: 'รวมในตั๋วรถไฟไป-กลับ', ahead: false, book: 'แสดงตั๋วรถไฟที่ทางเข้า', hours: '10:30–16:15', fit: 'plan', note: 'ในร่ม อุ่น เหมาะเป็นที่พักคุณแม่หรือตอนเมฆบัง', url: 'https://www.gornergrat.ch/en/products/zooom-the-matterhorn' },
  ],
  riffelberg: [
    { name: 'เลื่อนหิมะ Rotenboden → Riffelberg', q: 'Rotenboden, Zermatt', min: 60, price: 'ตั๋วเลื่อนเริ่ม CHF 61', ahead: false, book: 'ยังไม่ต้องจอง', fit: 'closed', note: 'เว็บทางการบอกว่าคาดเปิดต้นมกราคม 2027 ตามปริมาณหิมะ อย่าเผื่อเวลาให้ และอย่าซื้อตั๋วเลื่อน', url: GG },
  ],
  'zermatt-village-pm': [
    { name: 'Matterhorn Museum', q: 'Matterhorn Museum - Zermatlantis', min: 60, price: 'CHF 12 · มีพาสเข้าฟรี', ahead: false, book: 'ยื่นพาสที่ทางเข้า ไม่ต้องจอง', hours: '27 ธ.ค. 15:00–18:00', fit: 'swap', note: 'แทนช่วงขึ้นเนิน Riedweg ได้พอดี เหมาะเมื่อหนาวหรือฟ้าปิด', url: 'https://zermatt.swiss/en/p/product-01tVj000005DjZ9IAK' },
  ],
  riedweg: [
    { name: 'ยอดเขาสีชมพูจากสะพาน', q: 'Kirchbrücke, Zermatt', min: 15, price: 'ฟรี', ahead: false, book: 'ไม่ต้องจอง', fit: 'plan', note: 'มุมสำรองถ้าทางขึ้น Riedweg ลื่นหรือคุณแม่เหนื่อย', url: 'https://zermatt.swiss/en/p/viewpoint-kirchbruecke-bridge-01tVj000005Dpl7IAC' },
  ],
  eguisheim: [
    { name: 'โรงไวน์ Wolfberger', q: 'Wolfberger, 6 Grand Rue, Eguisheim', min: 30, price: 'เดินดูเองฟรี · รีวิวบอกว่าชิมได้ราว 3 แก้วฟรี ถามก่อนริน', ahead: false, book: 'เดินเข้าได้ มีมุมให้ดมกลิ่นไวน์เอง', hours: 'จันทร์ 28 ธ.ค. 9:00–18:00 ตาม Google Maps', fit: 'plan', note: 'อยู่ต้นหมู่บ้าน โรงใหญ่สุดของ Alsace ก่อตั้งปี 1902', url: 'https://www.tourisme-eguisheim-rouffach.com/EN/Cave-Vinicole-WOLFBERGER-f253001003.html', tel: '+33 3 89 22 20 46' },
    { name: 'ชิมไวน์ Domaine Emile Beyer', q: 'Domaine Emile Beyer, Eguisheim', min: 45, price: 'ราว €10 ต่อคนตามรีวิว · ชุดจองออนไลน์แพงกว่า', ahead: true, book: 'จองที่ Winalist หรือโทร จ่ายตอนไปถึง รับ 2–8 คน', hours: 'วันจันทร์ปกติเปิดบ่าย แต่ 28 ธ.ค. เปิดพิเศษ 10:00–12:00 ตาม Google Maps โทรยืนยันก่อน', fit: 'swap', note: 'อยู่ลานกลางหมู่บ้าน เวลาในหมู่บ้านจะเหลือน้อย เลือกที่นี่หรือ Wolfberger อย่างเดียว', url: 'https://www.winalist.fr/hosts/2751/domaine-emile-beyer', tel: '+33 3 89 41 40 45' },
  ],
  colmar: [
    { name: 'ล่องเรือ Petite Venise', q: 'Sweet Narcisse, 10 Rue de la Herse, Colmar', min: 25, price: '€8', ahead: false, book: 'ซื้อที่ท่าเรือใต้ Pont Saint-Pierre ออกราวทุก 15 นาที หรือจองออนไลน์ที่ sweet-narcisse.fr หน้าหนาวหยุดได้ตามอากาศ โทรเช็กเช้าวันไป', hours: 'ช่วงนี้ Google Maps ขึ้นว่าปิด 17:00 พักเที่ยง 12:00–13:30', fit: 'plan', note: 'อยู่ตรงจุดเริ่มเดินช่วง A พอดี นั่งเรือเปิด หนาวมาก เตรียมผ้าคลุมขาคุณแม่', url: 'https://www.sweet-narcisse.fr/', tel: '+33 3 89 41 01 94' },
    { name: 'Musée Unterlinden', q: 'Musée Unterlinden, Colmar', min: 75, price: '€14 · ลดเหลือ €12 สำหรับผู้สูงอายุ ถามที่เคาน์เตอร์', ahead: false, book: 'ซื้อหน้างานหรือในเว็บ พาสสวิสใช้ไม่ได้ในฝรั่งเศส', hours: 'จันทร์เปิด 9:00–18:00 เข้าได้ถึง 17:30', fit: 'swap', note: 'แทนช่วง B ตอนบ่ายได้ มีฉากแท่นบูชา Isenheim ที่คนมาดูทั่วโลก อุ่นและมีห้องน้ำ', url: 'https://www.musee-unterlinden.com/en/' },
    { name: 'ตลาดคริสต์มาส 5 ลาน', q: 'Place des Dominicains, Colmar', min: 40, price: 'เข้าฟรี', ahead: false, book: 'ไม่ต้องจอง', hours: 'จันทร์ 11:00–19:00 วันสุดท้ายคือ 29 ธ.ค.', fit: 'plan', note: 'เส้นทางเดินของเราผ่านแล้ว 3 ลาน', url: 'https://www.evous.fr/alsace/colmar/marches-de-noel/' },
  ],
  kandersteg: [
    { name: 'กระเช้าขึ้น Oeschinensee', q: 'Gondelbahn Kandersteg-Oeschinensee', min: 25, price: 'มีพาสราว CHF 16 ไป-กลับ', ahead: false, book: 'เช็กหน้าจองของเว็บก่อนไป ถ้าวันนั้นมีให้เลือกเวลา ให้จองช่วงเวลาแยกจากตั๋ว', hours: '9:00–17:00', fit: 'plan', note: 'เที่ยวลงสุดท้าย 17:00', url: 'https://www.oeschinensee.ch/en/reservation/' },
  ],
  oeschinensee: [
    { name: 'เลื่อนหิมะลงไปทะเลสาบ', q: 'Restaurant Bergstübli, Oeschinensee', min: 45, price: 'เช่าเลื่อนไม้ CHF 20 ทั้งวัน', ahead: false, book: 'เช่าที่สถานีบน คืนก่อน 16:30 จ่ายบัตรได้', hours: '9:00–16:30 เช็กป้ายว่าทางเลื่อนเปิด', fit: 'plan', note: 'เลื่อนขาไปแทนเดินได้ ลงแค่ 80 ม. แต่ขากลับต้องลากขึ้น ห้ามเลื่อนลงหุบเขา ทางนั้นปิดถาวร', url: 'https://www.oeschinensee.ch/en/schlitteln/' },
    { name: 'ตกปลาบนน้ำแข็ง และเดินบนทะเลสาบ', q: 'Oeschinensee', min: 60, price: 'ตั๋วตกปลา CHF 32', ahead: false, book: 'ดูหน้าสถานะก่อนไป', fit: 'closed', note: 'ปกติเริ่มราว 1 ม.ค. ถ้ายังไม่ประกาศเปิด ห้ามลงไปบนน้ำแข็งเด็ดขาด', url: 'https://www.oeschinensee.ch/en/live/' },
  ],
  blausee: [
    { name: 'Path of 1000 Lights', q: 'Blausee, Kandergrund', min: 60, price: 'รวมในค่าเข้า ราว CHF 10–11', ahead: false, book: 'ซื้อค่าเข้าที่ทางเข้าหรือในเว็บ', hours: '25 ธ.ค.–3 ม.ค. 16:00–20:00', fit: 'plan', note: 'อยู่ต่อหลังไฟเปิดราว 16:00 แล้วกลับให้ทันบัส', url: 'https://www.blausee.ch/en/events/' },
  ],
  grindelwald: [
    { name: 'First Cliff Walk', q: 'Firstbahn AG, Dorfstrasse 187, Grindelwald', min: 150, price: 'กระเช้าไป-กลับราว CHF 72 · มีพาสลดครึ่ง · ทางเดินฟรี', ahead: false, book: 'ซื้อที่สถานีกระเช้าหรือเว็บ Jungfrau ดูหน้าสถานะว่าทางเดินเปิดก่อนจ่าย', fit: 'swap', note: 'ต้องตัด Wengen หรือ Kleine Scheidegg ออกหนึ่งที่ ทางเดินเป็นตะแกรงริมผา ใครกลัวความสูงควรข้าม', url: JF + 'grindelwaldfirst/first-cliff-walk-by-tissot/' },
  ],
  'kleine-scheidegg': [
    { name: 'เลื่อนหิมะ Eiger Run', q: 'Kleine Scheidegg', min: 90, price: 'ตั๋วรวมรถไฟจาก Grindelwald เริ่ม CHF 37.60 · ค่าเลื่อนแยก', ahead: false, book: 'ซื้อที่สถานี Grindelwald และดูสถานะทางเลื่อนก่อน', fit: 'swap', note: 'ทางเลื่อนลงฝั่ง Grindelwald จึงต้องตัด Wengen ใครไม่เคยเลื่อนยาวๆ ไม่แนะนำ', url: JF + 'jungfrau-ski-region/jungfrau-region-hiking-sledging-pass/?category=hiking' },
  ],
  wengen: [
    { name: 'กระเช้าขึ้น Männlichen', q: 'Luftseilbahn Wengen-Männlichen', min: 75, price: 'ราว CHF 62 ไป-กลับ · มีพาสราว CHF 31', ahead: false, book: 'ซื้อที่สถานีกระเช้ากลางหมู่บ้าน ถามเที่ยวลงสุดท้ายก่อนจ่าย', hours: '8:15–16:15', fit: 'swap', note: 'ขึ้นแค่ 5 นาทีก็เห็น Eiger Mönch Jungfrau แต่ต้องนั่งรถลงช้ากว่าแผน ที่นั่งบนหลังคากระเช้ามีเฉพาะหน้าร้อน', url: 'https://www.myswitzerland.com/en-ch/experiences/maennlichen/' },
  ],
  interlaken: [
    { name: 'ทำช็อกโกแลต Funky Chocolate Club', q: 'Funky Chocolate Club, Postgasse 10, Interlaken', min: 75, price: 'เริ่ม CHF 65 · เว็บขายต่อแพงกว่า', ahead: true, book: 'จองในเว็บร้านก่อนไป รอบทั่วไป 12:00 14:00 16:00 18:00 ได้ช็อกโกแลตกลับราว 400 กรัม', fit: 'swap', note: 'เรากลับถึง Interlaken ราว 16:30 วันที่ 30 จึงมีแค่รอบ 18:00 แต่ Google Maps ขึ้นว่าร้านปิด 19:00 ถามก่อนว่ามีรอบนี้จริง', url: 'https://www.funkychocolateclub.com/', tel: '+41 78 606 35 48' },
    { name: 'ลานสเก็ต Magic Park', q: 'Höhematte Park, Interlaken', min: 60, price: 'CHF 11 · เช่ารองเท้า CHF 9', ahead: false, book: 'ซื้อหน้างาน', hours: '15:00–22:00', fit: 'plan', note: 'ยืนดูไฟและคนเล่นเฉยๆ ก็สนุก', url: 'https://www.interlaken.ch/en' },
  ],
  lauterbrunnen: [
    { name: 'น้ำตก Staubbach', q: 'Staubbachfall, Lauterbrunnen', min: 25, price: 'ฟรี', ahead: false, book: 'ไม่ต้องจอง ดูจากถนนในหมู่บ้าน', fit: 'plan', note: 'ทางขึ้นหลังน้ำตกมักปิดเพราะน้ำแข็ง', url: 'https://lauterbrunnen.swiss/en/' },
  ],
  murren: [
    { name: 'Schilthorn · Piz Gloria', q: 'Piz Gloria, Schilthorn', min: 150, price: 'CHF 91.40 ไป-กลับ · มีพาส CHF 45.70', ahead: false, book: 'ขึ้นที่สถานี Schilthornbahn สุดหมู่บ้านด้านใต้ คนละที่กับสถานี BLM ที่เรามาถึง ซื้อตั๋วที่นั่น ดูกล้องสดก่อนจ่าย', fit: 'swap', note: 'แทน Allmendhubel เฉพาะวันฟ้าเปิด ขึ้นราว 20 นาที สูง 2,970 ม. ต้องเผื่อคิวและเวลาไป Luzern', url: 'https://www.myswissalps.com/activity/schilthorn/' },
  ],
  allmendhubel: [
    { name: 'รถราง Allmendhubel', q: 'Allmendhubel, Mürren', min: 30, price: 'CHF 16 ไป-กลับ · มีพาส CHF 8 (ราคาก่อนฤดูนี้)', ahead: false, book: 'ซื้อที่สถานี ยื่นพาส', hours: '9:00–17:00', fit: 'plan', note: 'ออกจากรถรางแล้ววิวอยู่ตรงหน้า ง่ายที่สุดสำหรับคุณแม่', url: 'https://schilthorn.ch/en/Infos/Timetable__and__Tariff' },
  ],
  'luzern-nye': [
    { name: 'ลานน้ำแข็งริมทะเลสาบ', q: 'Europaplatz, Luzern', min: 40, price: 'ยืนดูฟรี', ahead: false, book: 'ไม่ต้องจอง', hours: '11:30–22:00', fit: 'plan', note: 'มีซุ้มเครื่องดื่มอุ่น รอเวลาเที่ยงคืนได้', url: 'https://www.eiszauber-luzern.ch/' },
    { name: 'เรือปีใหม่บนทะเลสาบ', q: 'Schiffstation Luzern Bahnhofquai', min: 230, price: 'ดูราคาในเว็บ', ahead: true, book: 'เว็บแจ้งว่าตอนนี้จองไม่ได้ เช็กที่นั่งหลุดได้', hours: 'เรือออก 20:30 กลับ 00:20', fit: 'closed', note: 'ถ้ามีที่ว่างต้องยกเลิกมื้อเย็นที่วางไว้', url: 'https://www.lakelucerne.ch/en/culinary/new-years-eve/silvester-fajita-cruise' },
    { name: 'พลุปีใหม่ทางการ', q: 'Seebrücke, Luzern', min: 30, price: 'ฟรี', ahead: false, book: 'ไม่ต้องจอง', hours: '1 ม.ค. 20:15', fit: 'closed', note: 'จัดคืนวันที่ 1 ไม่ใช่คืนข้ามปี ตอนนั้นเราอยู่สนามบินหรือบนเครื่องแล้ว', url: 'https://www.luzern.com/en/highlights/christmas-in-lucerne/lucerne-new-year-firework-display/' },
  ],
  rigi: [
    { name: 'เลื่อนหิมะบน Rigi', q: 'Rigi Kulm', min: 45, price: 'เช่าเลื่อน CHF 15 + มัดจำ 20 · รถไฟรวมในพาส', ahead: false, book: 'จองไม่ได้ ใครมาก่อนได้ก่อน เช่าข้างสถานี Rigi Kulm', fit: 'swap', note: 'เช่าได้เฉพาะวันที่ทางเลื่อนเปิด วันนี้มีเครื่องบินรออยู่ เล่นสั้นๆ และห้ามพลาดรถลง', url: 'https://www.rigi.ch/en/experience/activities/sledding' },
  ],
}
