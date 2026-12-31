/** Toilets, warm rooms, food, shops and lockers along the route, kept on the phone so they work without a signal.
 *  Swiss street addresses were turned into points with the official address register (geo.admin.ch).
 *  `near` marks a point that is only as good as the square or street it stands for. */
export type NearKind = 'wc' | 'warm' | 'food' | 'shop' | 'locker'
export interface NearSpot {
  id: string
  town: string
  name: string
  lat: number
  lng: number
  kinds: NearKind[]
  note: string
  /** opening time on the day we are there; left out when it was not confirmed */
  open?: [string, string]
  /** dates it is closed */
  shut?: string[]
  /** what Google knows it as */
  q?: string
  near?: boolean
}
export interface Town { id: string; name: string; lat: number; lng: number; cid: number[] }

export const NEAR_CHECKED = '25 ธ.ค. 2026'
export const NEAR_TH: Record<NearKind, string> = { wc: 'ห้องน้ำ', warm: 'ที่อุ่น นั่งพัก', food: 'ของกิน', shop: 'ซูเปอร์', locker: 'ตู้ฝากกระเป๋า' }
/** what to type into Google Maps for the live list */
export const NEAR_Q: Record<NearKind, string> = { wc: 'public toilet', warm: 'cafe', food: 'restaurant', shop: 'supermarket', locker: 'luggage lockers' }

export const TOWNS: Town[] = [
  { id: 'zrh', name: 'สนามบิน Zürich', lat: 47.4504, lng: 8.5624, cid: [1, 7] },
  { id: 'bern', name: 'Bern', lat: 46.949, lng: 7.4392, cid: [1, 2, 3, 4] },
  { id: 'zermatt', name: 'Zermatt', lat: 46.02413, lng: 7.74807, cid: [2] },
  { id: 'gornergrat', name: 'Gornergrat', lat: 45.98324, lng: 7.78219, cid: [2] },
  { id: 'riffelberg', name: 'Riffelberg', lat: 45.99294, lng: 7.75508, cid: [2] },
  { id: 'basel', name: 'สถานี Basel SBB', lat: 47.5476, lng: 7.5897, cid: [3] },
  { id: 'eguisheim', name: 'Eguisheim', lat: 48.04285, lng: 7.306, cid: [3] },
  { id: 'colmar', name: 'Colmar', lat: 48.07591, lng: 7.35931, cid: [3] },
  { id: 'spiez', name: 'สถานี Spiez', lat: 46.6863, lng: 7.68, cid: [2, 4] },
  { id: 'kandersteg', name: 'Kandersteg', lat: 46.49556, lng: 7.67149, cid: [4] },
  { id: 'oeschinensee', name: 'Oeschinensee', lat: 46.49822, lng: 7.71279, cid: [4] },
  { id: 'blausee', name: 'Blausee', lat: 46.53365, lng: 7.66674, cid: [4] },
  { id: 'west', name: 'Interlaken West', lat: 46.6833, lng: 7.8513, cid: [4, 5, 6, 7] },
  { id: 'ost', name: 'Interlaken Ost', lat: 46.69037, lng: 7.86902, cid: [5, 6, 7] },
  { id: 'grindelwald', name: 'Grindelwald', lat: 46.62452, lng: 8.03254, cid: [5] },
  { id: 'scheidegg', name: 'Kleine Scheidegg', lat: 46.5851, lng: 7.96089, cid: [5] },
  { id: 'wengen', name: 'Wengen', lat: 46.60501, lng: 7.92086, cid: [5] },
  { id: 'lauterbrunnen', name: 'Lauterbrunnen', lat: 46.59836, lng: 7.90799, cid: [1, 5, 6] },
  { id: 'murren', name: 'Mürren', lat: 46.5605, lng: 7.89389, cid: [1] },
  { id: 'luzern', name: 'Luzern', lat: 47.05105, lng: 8.31022, cid: [7] },
  { id: 'zhb', name: 'Zürich', lat: 47.37743, lng: 8.54014, cid: [7] },
  { id: 'gimmelwald', name: 'Gimmelwald', lat: 46.54714, lng: 7.89349, cid: [1] },
  { id: 'isenfluh', name: 'Isenfluh', lat: 46.62036, lng: 7.89522, cid: [6] },
  { id: 'thun', name: 'Thun', lat: 46.75485, lng: 7.62961, cid: [] },
  { id: 'iseltwald', name: 'Iseltwald', lat: 46.71159, lng: 7.96386, cid: [6] },
]

const S = (town: string, id: string, name: string, at: [number, number], kinds: NearKind[], note: string, more: Partial<NearSpot> = {}): NearSpot => ({ id: `${town}-${id}`, town, name, lat: at[0], lng: at[1], kinds, note, ...more })
export const NEAR: NearSpot[] = [
  S('zrh', 'hall', 'สนามบิน Zürich', [47.4504, 8.5624], ['wc', 'warm', 'food', 'shop'], 'ห้องน้ำฟรีทุกชั้น · Coop ใน Airport Centre เปิดทุกวัน', { q: 'Coop Zürich Flughafen' }),

  S('bern', 'station-wc', 'สถานี Bern ชั้น −1', [46.949, 7.4392], ['wc'], 'ราว CHF 1.50 จ่ายบัตรได้', { q: 'Bern railway station' }),
  S('bern', 'station', 'สถานี Bern', [46.949, 7.4392], ['warm', 'food', 'shop', 'locker'], 'Coop และ Migros ในสถานีเปิดทุกวันรวมวันหยุด · ตู้ล็อกเกอร์ชั้น Galerie เปิด 24 ชม.', { q: 'Coop Bern Bahnhof' }),
  S('bern', 'waisenhaus', 'WC Waisenhausplatz', [46.94865, 7.44349], ['wc'], 'ห้องน้ำของเมือง ฟรี', { near: true, q: 'Waisenhausplatz Bern' }),
  S('bern', 'bundesplatz', 'WC Bundesplatz', [46.94708, 7.44484], ['wc'], 'ห้องน้ำของเมือง ฟรี ใกล้ตึกรัฐสภา', { near: true, q: 'Bundesplatz Bern' }),
  S('bern', 'schmieden', 'WC Schmiedenplatz', [46.94855, 7.44677], ['wc'], 'ห้องน้ำของเมือง ฟรี หลัง Kornhaus', { near: true, q: 'Schmiedenplatz Bern' }),
  S('bern', 'zytglogge', 'WC Zytgloggelaube', [46.94805, 7.44749], ['wc'], 'ห้องน้ำของเมือง ฟรี ข้างหอนาฬิกา', { near: true, q: 'Zytglogge Bern' }),
  S('bern', 'kramgasse', 'WC Kramgasse 30', [46.94809, 7.4507], ['wc'], 'ห้องน้ำของเมือง ฟรี ใต้ทางเดินมีหลังคา', { q: 'Kramgasse 30 Bern' }),
  S('bern', 'propeller', 'Propeller Bar · Aarbergergasse 30', [46.94969, 7.44272], ['wc'], 'ร่วมโครงการ Nette Toilette เข้าฟรีเวลาร้านเปิด · ถนนเดียวกับที่พัก', { q: 'Propeller Bar Bern' }),
  S('bern', 'kornhaus', 'Kornhauskeller', [46.94855, 7.44756], ['food', 'warm'], '26 ธ.ค. เปิด 11:30–15:00 และ 17:30–23:00 · CHF 40–75 ควรจอง', { q: 'Kornhauskeller Bern' }),
  S('bern', 'tibits', 'tibits Bahnhofplatz', [46.949, 7.4392], ['food', 'warm'], 'ตักเองคิดตามน้ำหนัก CHF 15–28', { open: ['08:00', '21:00'], near: true, q: 'tibits Bern Bahnhofplatz' }),


  S('zermatt', 'station', 'สถานี Zermatt', [46.02413, 7.74807], ['wc', 'warm'], 'ห้องน้ำและที่นั่งในโถงสถานีหลัก MGB', { q: 'Zermatt railway station' }),
  S('zermatt', 'coop', 'Coop · Bahnhofplatz 6', [46.02337, 7.74894], ['shop', 'food'], 'ตรงข้ามสถานี เปิดวันอาทิตย์ด้วย', { open: ['08:00', '20:00'], q: 'Coop Zermatt' }),
  S('zermatt', 'fuchs', 'ร้านบน Bahnhofstrasse', [46.02162, 7.74739], ['food', 'warm', 'wc'], 'Fuchs เบเกอรี 7:00–19:00 · Walliserkanne 11:30–23:00 (ปิดจันทร์ อังคาร) · Whymper Stube 12:00–21:30 · ห้องน้ำสำหรับลูกค้า', { near: true, q: 'Fuchs Bakery Zermatt' }),
  S('gornergrat', 'kulm', '3100 Kulmhotel', [45.98339, 7.78358], ['wc', 'warm', 'food'], 'ห้องน้ำ ร้านอาหาร และที่อุ่นในอาคาร · CHF 8–25', { q: '3100 Kulmhotel Gornergrat' }),
  S('riffelberg', 'buffet', 'Buffet & Bar Riffelberg', [45.99294, 7.75508], ['wc', 'warm', 'food'], 'ร้านตักเองต่ำกว่าสถานีไม่กี่เมตร · ห้องน้ำสำหรับลูกค้า ถามพนักงาน', { near: true, q: 'Buffet & Bar Riffelberg' }),

  S('basel', 'station', 'สถานี Basel SBB', [47.5476, 7.5897], ['wc', 'warm', 'food', 'shop', 'locker'], 'ห้องน้ำชั้น −1 เสียเงิน จ่ายบัตรได้ · ร้านในสถานีเปิดทุกวัน', { q: 'Basel SBB' }),
  S('eguisheim', 'mairie', 'ลานจอดรถ Mairie · Grand-Rue', [48.04219, 7.309], ['wc'], 'ห้องน้ำฟรี อยู่ฝั่งตะวันออก ใกล้จุดนัดแท็กซี่', { near: true, q: 'Parking de la Mairie Eguisheim' }),
  S('eguisheim', 'caveau', "Caveau d'Eguisheim", [48.04285, 7.306], ['wc', 'warm', 'food'], 'ร้านริมลานปราสาท · ห้องน้ำสำหรับลูกค้า', { open: ['11:30', '14:30'], near: true, q: "Caveau d'Eguisheim" }),
  S('colmar', 'station', 'สถานี Colmar', [48.07266, 7.3465], ['wc', 'warm'], 'ห้องน้ำและโถงนั่งรอในสถานี', { q: 'Gare de Colmar' }),
  S('colmar', 'unterlinden', 'พิพิธภัณฑ์ Unterlinden', [48.0797, 7.3556], ['wc', 'warm'], 'อยู่ในอาคาร ปิดวันอังคาร', { q: 'Musée Unterlinden Colmar' }),
  S('colmar', 'marche', 'Marché Couvert', [48.07439, 7.35956], ['wc', 'food', 'warm'], 'ตลาดในร่มริมคลอง ปิดวันจันทร์', { shut: ['2026-12-28'], q: 'Marché Couvert Colmar' }),
  S('colmar', 'schwendi', 'Schwendi Bier und Wistub', [48.07624, 7.35955], ['food', 'warm', 'wc'], 'EUR 15–30 · ห้องน้ำสำหรับลูกค้า', { open: ['11:30', '21:30'], q: 'Schwendi Bier und Wistub Colmar' }),
  S('colmar', 'monoprix', 'Monoprix · 66 Rue des Clefs', [48.079, 7.3578], ['shop', 'food'], 'ซูเปอร์กลางเมืองใกล้ Unterlinden วันอาทิตย์อาจปิด', { near: true, q: 'Monoprix 66 Rue des Clefs Colmar' }),
  S('colmar', 'market', 'ซุ้มอาหารตลาดคริสต์มาส · Koïfhus', [48.07591, 7.35931], ['food'], 'EUR 8–15 ถึง 29 ธ.ค.', { near: true, q: 'Marché de Noël Colmar' }),
  S('colmar', 'bateliers', 'Les Bateliers', [48.07398, 7.35729], ['food', 'warm', 'wc'], 'ย่าน Petite Venise · EUR 20–38 · ห้องน้ำสำหรับลูกค้า', { near: true, q: 'Les Bateliers Colmar' }),

  S('spiez', 'station', 'สถานี Spiez', [46.6863, 7.68], ['wc', 'warm', 'locker'], 'ห้องน้ำและตู้ล็อกเกอร์ในสถานี', { q: 'Spiez railway station' }),
  S('kandersteg', 'station', 'สถานี Kandersteg', [46.49556, 7.67149], ['wc', 'warm', 'locker'], 'ห้องน้ำในสถานี · ตู้ใหญ่ 15 ใบ CHF 8', { q: 'Kandersteg Bahnhof' }),
  S('kandersteg', 'marmotte', 'Tea Room Marmotte', [46.49532, 7.67523], ['food', 'warm', 'wc'], 'เบเกอรีและกาแฟ CHF 7–16', { open: ['07:30', '18:00'], near: true, q: 'Tea Room Marmotte Kandersteg' }),
  S('kandersteg', 'tal', 'สถานีกระเช้าล่าง', [46.49758, 7.68276], ['wc'], 'ห้องน้ำที่สถานี', { q: 'Gondelbahn Kandersteg-Oeschinensee' }),
  S('oeschinensee', 'top', 'สถานีกระเช้าบน · Bergstübli', [46.50206, 7.69701], ['wc', 'warm', 'food'], 'เข้าห้องน้ำก่อนเดิน ระหว่างทางไม่มี · CHF 8–20', { open: ['09:00', '16:30'], q: 'Bergstübli Oeschinen' }),
  S('oeschinensee', 'lake', 'Bergrestaurant Oeschinensee', [46.49822, 7.71279], ['wc', 'warm', 'food'], 'ร้านตักเองริมทะเลสาบ CHF 15–28 · ห้องน้ำสำหรับลูกค้า', { open: ['09:30', '16:00'], q: 'Bergrestaurant Oeschinensee' }),
  S('blausee', 'gate', 'ทางเข้าและร้าน Blausee', [46.53365, 7.66674], ['wc', 'warm', 'food'], 'ห้องน้ำใกล้ทางเข้า · ร้านอาหาร CHF 40–50 ควรจอง', { open: ['09:00', '22:00'], q: 'Restaurant Blausee' }),

  S('west', 'postplatz', 'WC Postplatz', [46.68507, 7.85387], ['wc'], 'ห้องน้ำของเมือง ฟรี ข้างไปรษณีย์', { near: true, q: 'Marktgasse 1 Interlaken' }),
  S('west', 'coop', 'Coop · Marktgasse 1', [46.68507, 7.85387], ['shop', 'food'], 'ปกติเปิดทุกวันถึง 22:00 วันส่งท้ายปีอาจปิดเร็ว', { q: 'Coop Marktgasse 1 Interlaken' }),
  S('west', 'migrolino', 'migrolino สถานี West', [46.68313, 7.85208], ['shop', 'food', 'warm'], 'ร้านในสถานี ปกติเปิด 6:00–22:00', { q: 'migrolino Interlaken West' }),
  S('west', 'migros', 'Migros · Rugenparkstrasse 1', [46.68155, 7.85179], ['shop', 'food', 'wc', 'warm'], 'มีร้านตักเอง · ปิดวันอาทิตย์', { q: 'Migros Interlaken' }),
  S('ost', 'station', 'สถานี Interlaken Ost', [46.69037, 7.86902], ['wc', 'warm', 'locker'], 'ห้องน้ำและตู้ล็อกเกอร์ในสถานี', { q: 'Interlaken Ost railway station' }),
  S('ost', 'coop', 'Coop Restaurant Ost', [46.6899, 7.86933], ['food', 'warm', 'wc', 'shop'], 'ตรงข้ามสถานี CHF 12–23 · วันส่งท้ายปีอาจปิดเร็ว · ห้องน้ำสำหรับลูกค้า', { open: ['08:00', '18:30'], q: 'Coop Restaurant Interlaken Ost' }),
  S('grindelwald', 'station', 'สถานี Grindelwald', [46.62452, 8.03254], ['wc', 'warm'], 'ห้องน้ำในสถานี', { q: 'Grindelwald Bahnhof' }),
  S('grindelwald', 'coop', 'Coop · Dorfstrasse 101', [46.62425, 8.03519], ['shop', 'food'], 'ตึกกลมบนถนนหลัก ฤดูท่องเที่ยวเปิดทุกวัน', { q: 'Coop Grindelwald' }),
  S('grindelwald', 'eigerbean', 'EigerBean', [46.62397, 8.03745], ['food', 'warm', 'wc'], 'กาแฟและขนม CHF 5–12 · ห้องน้ำสำหรับลูกค้า', { open: ['09:00', '17:00'], near: true, q: 'EigerBean Grindelwald' }),
  S('scheidegg', 'station', 'ร้านอาหารสถานี Kleine Scheidegg', [46.58545, 7.96065], ['wc', 'warm', 'food'], 'ห้องน้ำในสถานี · อาหาร CHF 20–40', { open: ['08:00', '17:00'], q: 'Restaurant Bahnhof Kleine Scheidegg' }),
  S('wengen', 'station', 'สถานี Wengen', [46.60501, 7.92086], ['wc', 'warm'], 'ห้องน้ำในสถานี', { q: 'Wengen Bahnhof' }),
  S('wengen', 'coop', 'Coop Wengen', [46.60514, 7.92205], ['shop', 'food'], 'ข้างสถานี', { near: true, q: 'Coop Wengen' }),
  S('wengen', 'vincenz', 'Bäckerei Vincenz', [46.60617, 7.92148], ['food', 'warm'], 'เบเกอรีและกาแฟ CHF 6–15', { open: ['07:00', '18:30'], near: true, q: 'Bäckerei Vincenz Wengen' }),
  S('lauterbrunnen', 'station', 'สถานี Lauterbrunnen', [46.59836, 7.90799], ['wc', 'warm'], 'ห้องน้ำในสถานี ใช้ก่อนเดินไปน้ำตก', { q: 'Lauterbrunnen Bahnhof' }),
  S('lauterbrunnen', 'coop', 'Coop Lauterbrunnen', [46.59864, 7.90749], ['shop', 'food'], 'ข้างสถานี เปิด 8:00 · 31 ธ.ค. อาจปิดเร็วราว 17:00', { q: 'Coop Lauterbrunnen' }),
  S('murren', 'blm', 'สถานี BLM Mürren', [46.56381, 7.89727], ['wc', 'warm'], 'ห้องน้ำที่สถานี', { q: 'Mürren BLM' }),
  S('murren', 'liv', 'Café LIV', [46.5605, 7.89389], ['food', 'warm', 'wc'], 'CHF 10–24 · ห้องน้ำสำหรับลูกค้า', { open: ['09:30', '17:30'], near: true, q: 'Café LIV Mürren' }),
  S('murren', 'allmend', 'Panorama Restaurant Allmendhubel', [46.56387, 7.88922], ['wc', 'warm', 'food'], 'ข้างสถานีบน CHF 20–40', { open: ['09:00', '16:00'], q: 'Panorama Restaurant Allmendhubel' }),
  S('isenfluh', 'stuebli', 'Sulwald Stübli', [46.62333, 7.88805], ['food', 'warm', 'wc'], 'ข้างสถานีบนของกระเช้า จันทร์–ศุกร์ 9–17 · ห้องน้ำสำหรับลูกค้า', { open: ['09:00', '17:00'], q: 'Sulwald Stübli Isenfluh' }),
  S('thun', 'station', 'สถานี Thun', [46.75485, 7.62961], ['wc', 'warm', 'food', 'shop', 'locker'], 'ห้องน้ำและร้านในสถานี ใช้ก่อนเดินเข้าเมืองเก่า', { q: 'Bahnhof Thun' }),
  S('gimmelwald', 'hostel', 'Mountain Hostel', [46.54671, 7.89297], ['food', 'warm', 'wc'], 'บาร์กับพิซซ่า ข้างสถานีกระเช้า ห้องน้ำสำหรับลูกค้า · เช็กเวลาหน้าหนาวก่อน', { near: true, q: 'Mountain Hostel Gimmelwald' }),

  S('zhb', 'station', 'สถานี Zürich HB', [47.37743, 8.54014], ['warm', 'food', 'shop', 'locker', 'wc'], 'ร้านในสถานีเปิดวันหยุด 10:00–20:00 เป็นอย่างน้อย · ตู้ฝากตามป้าย Schliessfächer', { q: 'Zürich HB' }),
  S('zhb', 'museum', 'พิพิธภัณฑ์แห่งชาติ', [47.37903, 8.54042], ['warm', 'wc'], 'ติดสถานี 1 ม.ค. เปิด 10:00–17:00 · มีพาสเข้าฟรี', { open: ['10:00', '17:00'], q: 'Landesmuseum Zürich' }),
  S('luzern', 'station-wc', 'สถานี Luzern ชั้น −1', [47.05105, 8.31022], ['wc'], 'เสียเงิน จ่ายบัตรได้', { q: 'Luzern railway station' }),
  S('luzern', 'station', 'สถานี Luzern', [47.05105, 8.31022], ['warm', 'food', 'shop', 'locker'], 'ร้านในสถานีเปิดวันปีใหม่ · ตู้ล็อกเกอร์ระดับชานชาลา ใกล้ 14/15', { q: 'Bahnhof Luzern' }),
  S('luzern', 'schwanen', 'WC Schwanenplatz', [47.05318, 8.30845], ['wc'], 'ห้องน้ำของเมือง อีกฝั่งสะพาน', { near: true, q: 'Schwanenplatz Luzern' }),
  S('luzern', 'egg', 'WC Unter der Egg', [47.05182, 8.30545], ['wc'], 'ห้องน้ำของเมือง ริมแม่น้ำใกล้ Rathaus', { near: true, q: 'Unter der Egg Luzern' }),
  S('luzern', 'rathaus', 'Rathaus Brauerei', [47.05241, 8.30663], ['food', 'warm', 'wc'], 'CHF 25–45 วันหยุดโทรถามก่อน · ห้องน้ำสำหรับลูกค้า', { open: ['08:00', '23:59'], near: true, q: 'Rathaus Brauerei Luzern' }),
]
