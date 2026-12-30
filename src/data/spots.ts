/**
 * What to know at the stops that matter, checked on 22 Dec 2026 against the pages in `src`.
 * Key: walk id : stop index. `q` is the name Google Maps knows, so navigation shows the real place.
 */
export interface Spot {
  q?: string
  photo?: string
  /** how to tell you are there */
  see?: string
  stand?: string
  hours?: string
  fee?: string
  wc?: string
  step?: string
  src?: [string, string][]
}
const OE: [string, string] = ['oeschinensee.ch', 'https://www.oeschinensee.ch/en/live/']
const BLAU: [string, string] = ['blausee.ch', 'https://www.blausee.ch/en/events/']
const GG: [string, string] = ['myswissalps.com', 'https://www.myswissalps.com/activity/gornergrat/']
const NOEL: [string, string] = ['explore-grandest.com', 'https://www.explore-grandest.com/visitez-colmar-et-son-marche-de-noel/']

export const SPOTS: Record<string, Spot> = {
  'bern-east:0': { q: 'Bern railway station' },
  'bern-east:1': { q: 'Münsterplattform, Bern', see: 'ลานกว้างข้างมหาวิหาร มีกำแพงเตี้ยกันตก', stand: 'ริมกำแพงด้านใต้ มองลงไปเห็นแม่น้ำกับหลังคาย่าน Matte', fee: 'ฟรี', step: 'ทางราบใต้ซุ้มโค้งเกือบตลอด' },
  'bern-east:2': { q: 'BärenPark Bern', see: 'สวนลาดริมแม่น้ำ อยู่สุดสะพาน Nydeggbrücke', stand: 'จากทางเดินเหนือสวน', fee: 'ดูฟรี', hours: 'หน้าหนาวหมีอาจนอนอยู่ข้างใน' },
  'bern-east:3': { q: 'Rosengarten, Bern', photo: 'bern-rosengarten', see: 'สวนบนเนินเหนือสวนหมี มีรั้วเตี้ยริมเนิน', stand: 'ริมรั้วฝั่งตะวันตก ให้หอ Münster อยู่กลางภาพ', hours: 'ตะวันตก 16:46 ไฟเมืองเริ่มเปิดราว 10 นาทีหลังจากนั้น', fee: 'ฟรี', step: 'ทางขึ้นชันราว 9 นาที อาจลื่นถ้ามีหิมะ เดินช้า ๆ' },
  'bern-east:4': { q: 'Bern, Rosengarten bus stop', see: 'ป้ายบัสริมถนนใหญ่ด้านบนของสวน' },
  'bern-night:1': { q: 'Käfigturm, Bern' },
  'bern-night:2': { q: 'Bärenplatz, Bern' },
  'bern-night:3': { q: 'Bundesplatz, Bern', photo: 'bern-bundeshaus', see: 'อาคารรัฐสภาโดมเขียวเต็มด้านหนึ่งของลาน', stand: 'กลางลาน ถอยไปฝั่งธนาคารให้ได้โดมกับปีกอาคารครบ', hours: 'ลานเปิดตลอด', fee: 'ฟรี', step: 'พื้นเรียบ เปียกแล้วลื่น' },
  'bern-night:4': { q: 'Zytglogge, Bern', photo: 'bern-zytglogge', see: 'หอนาฬิกาหน้าปัดสีดำทอง ขวางอยู่หัวถนน Kramgasse', stand: 'ฝั่ง Kramgasse (ด้านตะวันออก) ถอยออกมาเล็กน้อย จะเห็นทั้งตุ๊กตากลและคนตีระฆังบนยอด', hours: 'ตุ๊กตาเริ่มขยับ 4 นาทีก่อนครบชั่วโมง ไปยืนรอก่อนสัก 10 นาที', fee: 'ดูจากถนนฟรี', step: 'ยืนบนทางเท้า ถนนนี้มีรถเมล์ผ่าน', src: [['myswitzerland.com', 'https://www.myswitzerland.com/en-ch/experiences/clock-tower/']] },
  'bern-night:5': { q: 'Einsteinhaus, Bern', see: 'ป้ายชื่อหน้าประตูเลขที่ 49 ใต้ซุ้มทางเดิน', hours: 'ช่วงค่ำปิดแล้ว ดูจากด้านนอก' },
  'bern-night:6': { q: 'Kornhausplatz, Bern' },
  'gornergrat:1': { q: '3100 Kulmhotel Gornergrat', photo: 'gornergrat-train', see: 'โรงแรมหินมีโดมหอดูดาวสองข้าง อยู่เหนือสถานี', stand: 'ลานหน้าโรงแรมหันไปทางตะวันตก เห็น Matterhorn เดี่ยว ๆ', fee: 'ขึ้นลานฟรี · รถไฟไป-กลับ CHF 102 มีพาสจ่าย CHF 51', wc: 'ในอาคารโรงแรม', step: 'ทางลาดราว 100 เมตร อากาศบางที่ 3,089 ม. เดินช้ากว่าปกติครึ่งหนึ่ง เวียนหัวให้นั่งพักและลงรถรอบถัดไป', src: [GG] },
  'gornergrat:2': { photo: 'gorner-glacier', see: 'ชานชมวิวเหนือโรงแรม มีป้ายชื่อยอดเขา', stand: 'หันไปทางใต้: ธารน้ำแข็งอยู่ด้านล่าง Monte Rosa อยู่ซ้าย Breithorn อยู่ขวา', fee: 'ฟรี', wc: 'กลับไปที่โรงแรม', step: 'ลมแรงและพื้นเป็นน้ำแข็ง ใส่แผ่นกันลื่น คุณแม่อยู่ลานล่างได้วิวเกือบเท่ากัน' },
  'riffelberg:0': { q: 'Riffelberg station' },
  'riffelberg:1': { photo: 'gornergrat-train', see: 'ลานหิมะโล่งข้างสถานี', stand: 'ฝั่งทางคนเดิน ให้รางโค้งเข้าหา Matterhorn แล้วรอรถเข้าฉาก', fee: 'แวะได้ด้วยตั๋วใบเดิม ถามเจ้าหน้าที่ก่อนลง', step: 'มีคนเล่นสกีผ่าน อยู่หลังเสาเขต ห้ามข้ามราง' },
  'zermatt-transfer:0': { q: 'Zermatt railway station' },
  'zermatt-transfer:1': { q: 'Gornergrat Bahn, Zermatt' },
  'zermatt-village-pm:0': { q: 'Gornergrat Bahn, Zermatt' },
  'zermatt-village-pm:1': { q: 'Bahnhofstrasse, Zermatt' },
  'zermatt-village-pm:2': { q: 'Hinterdorfstrasse, Zermatt', see: 'บ้านไม้สีเข้มยกพื้นบนแผ่นหินกลมกันหนู', stand: 'กลางตรอก ก้มกล้องต่ำให้เห็นแผ่นหินใต้เสา', fee: 'ฟรี', step: 'ตรอกแคบ มีน้ำแข็งในเงา' },
  'zermatt-village-pm:3': { q: 'Kirchplatz, Zermatt' },
  'zermatt-village-pm:4': { q: 'Kirchbrücke, Zermatt', photo: 'zermatt-village', see: 'สะพานข้ามแม่น้ำ Matter Vispa ใกล้โบสถ์ มองขึ้นไปเจอ Matterhorn ตรงแนวลำน้ำ', stand: 'กลางสะพาน หันตามลำน้ำไปทางใต้', hours: 'เปิดตลอด · บ่ายแก่แสงอยู่หลังยอด รอฟ้าสีชมพูหลังอาทิตย์ลับ', fee: 'ฟรี', step: 'มีราวจับ คนเยอะช่วงเย็น' },
  'riedweg:0': { q: 'Kirchbrücke, Zermatt' },
  'riedweg:3': { q: 'Zermatt railway station' },
  'eguisheim:1': { q: 'Le Pigeonnier, 2 Rue du Rempart Sud, Eguisheim', photo: 'eguisheim-rempart', see: 'บ้านไม้หน้าแคบเหมือนหัวเรือ ผ่าตรอกออกเป็นสองทาง', stand: 'หน้าทางแยก ห่างบ้านสัก 5 เมตร ถ่ายแนวตั้งให้เห็นตรอกทั้งสองข้าง', fee: 'ฟรี', wc: 'ในร้านอาหาร', step: 'พื้นหินเก่า ตรอกแคบ หลีกให้คนในหมู่บ้านผ่าน' },
  'eguisheim:2': { q: 'Rue du Rempart Sud, Eguisheim' },
  'eguisheim:3': { q: 'Rue du Rempart Nord, Eguisheim' },
  'eguisheim:4': { q: 'Place du Château Saint-Léon, Eguisheim', photo: 'eguisheim-chateau', see: 'ลานกลางหมู่บ้าน น้ำพุมีรูปปั้นพระสันตะปาปา โบสถ์สีชมพูอยู่ด้านหลัง', stand: 'ฝั่งตรงข้ามน้ำพุ ให้โบสถ์กับยอดหอหลังคากระเบื้องสีอยู่ในภาพเดียว', hours: 'ตลาดคริสต์มาส 27–30 ธ.ค. 10:00–19:00 (ปิด 24–26)', fee: 'ฟรี', wc: 'ในร้านอาหารรอบลาน', step: 'ลานหินค่อนข้างเรียบ มีที่นั่งรอบน้ำพุ', src: [['decouvrir-alsace.fr', 'https://decouvrir-alsace.fr/marches-de-noel-alsace/eguisheim/']] },
  'colmar:0': { q: 'Pont Saint-Pierre, Colmar', photo: 'colmar-petite-venise', see: 'สะพานเล็กปลายคลอง มีท่าเรือท้องแบนอยู่ใกล้', stand: 'กลางสะพาน มองกลับเข้าเมือง' },
  'colmar:1': { photo: 'colmar-petite-venise', see: 'สะพานที่ทุกคนหยุดถ่าย บ้านสีเรียงสองฝั่งคลอง', stand: 'ริมราวฝั่งซ้าย ให้คลองนำสายตาเข้าไปกลางภาพ', fee: 'ฟรี', step: 'ทางเท้าแคบ รถผ่านได้ ยืนชิดราว' },
  'colmar:2': { q: 'Quai de la Poissonnerie, Colmar' },
  'colmar:3': { q: 'Marché Couvert, Colmar', see: 'ตลาดอิฐแดงริมน้ำ', hours: 'จันทร์ปิด · อังคาร–พฤหัส 8:00–18:00 · อาทิตย์ 10:00–14:00', fee: 'เข้าฟรี', wc: 'วันจันทร์ปิด ใช้ห้องน้ำร้านริมคลองหรือพิพิธภัณฑ์ Unterlinden', src: [['marche-couvert-colmar.fr', 'https://www.marche-couvert-colmar.fr/']] },
  'colmar:4': { q: 'Koïfhus, Colmar', photo: 'colmar-market', see: 'อาคารหลังคากระเบื้องสีลายข้าวหลามตัด มีน้ำพุหน้าลาน', stand: 'ฝั่งน้ำพุ ให้เห็นลายหลังคา', fee: 'ดูด้านนอกฟรี', step: 'จุดนัดของกลุ่ม มีที่นั่งและคาเฟ่รอบลาน' },
  'colmar:5': { q: 'Maison Pfister, Colmar', photo: 'colmar-pfister', see: 'บ้านหัวมุมปี 1537 มีภาพเขียนใต้ระเบียงไม้', stand: 'ฝั่งตรงข้ามหัวมุมถนน เงยกล้องให้เห็นภาพเขียนกับระเบียง', fee: 'ดูด้านนอกฟรี' },
  'colmar:6': { q: 'Collégiale Saint-Martin, Colmar' },
  'colmar:7': { q: 'Place des Dominicains, Colmar', photo: 'colmar-market', see: 'ซุ้มไม้ล้อมโบสถ์หลังใหญ่', stand: 'มุมลานฝั่งตรงข้ามประตูโบสถ์ รอไฟเปิด', hours: 'ตลาดคริสต์มาสถึง 29 ธ.ค. · จันทร์–พฤหัส 11:00–19:00 · ศุกร์–อาทิตย์ 10:00–20:00', fee: 'เข้าฟรี อาหารราว EUR 8–15', wc: 'พิพิธภัณฑ์ Unterlinden เดิน 3 นาที (ปิดวันอังคาร)', step: 'คนแน่นหลัง 16:00 นัดจุดเจอก่อนเข้า', src: [NOEL, ['musee-unterlinden.com', 'https://www.musee-unterlinden.com/?p=8483']] },
  'colmar:8': { photo: 'colmar-petite-venise', see: 'สะพานเดิมจากตอนบ่าย ไฟสะท้อนน้ำ', stand: 'จองริมราวก่อน 16:45 วางกล้องบนราวหรือขาตั้งเล็ก', hours: 'ฟ้าสีน้ำเงินสวยสุดราว 16:50–17:20', fee: 'ฟรี', step: 'ยืนนานและหนาว คุณแม่รอในร้านใกล้สะพานได้' },
  'colmar:9': { q: 'Schwendi Bier und Wistub, Colmar' },
  'colmar:10': { q: 'Champ de Mars, Colmar' },
  'colmar:11': { q: 'Gare de Colmar' },
  'kandersteg:0': { q: 'Kandersteg railway station', photo: 'kandersteg' },
  'kandersteg:2': { q: 'Gondelbahn Kandersteg-Oeschinensee', see: 'อาคารกระเช้าสุดถนนฝั่งตะวันออกของหมู่บ้าน', hours: '5 ธ.ค.–7 มี.ค. ทุกวัน 9:00–17:00', fee: 'ฤดูหนาวก่อนหน้า CHF 32 ไป-กลับ มีพาสลดครึ่ง · ราคาปีนี้ดูที่เคาน์เตอร์', wc: 'ที่สถานีล่าง', step: 'กระเช้าไม่หยุดสนิท ขอเจ้าหน้าที่ชะลอให้คุณแม่ได้', src: [OE] },
  'oeschinensee:0': { q: 'Gondelbahn Kandersteg-Oeschinensee', hours: 'ทุกวัน 9:00–17:00', src: [OE] },
  'oeschinensee:1': { q: 'Bergstübli Oeschinensee', see: 'สถานีบน มีร้านเล็กและป้ายเส้นทางหน้าหนาว', hours: 'ร้าน Bergstübli 9:00–16:30 · ทาง C ตรงไปทะเลสาบเปิดอยู่ (21 ธ.ค.) ราว 35 นาที', wc: 'ที่สถานีบน เข้าก่อนเดิน ระหว่างทางไม่มี', step: 'หิมะอัดแน่น ขาไปลงเนิน ขากลับขึ้นราว 100 ม. ใส่แผ่นกันลื่น', src: [OE] },
  'oeschinensee:2': { see: 'เรือนไม้ริมทะเลสาบ มีลานนั่ง', hours: 'ครัวบริการตัวเอง 9:30–16:00', wc: 'ในร้าน', step: 'จุดพักอุ่นหลักของวัน', src: [OE] },
  'oeschinensee:3': { photo: 'oeschinensee', see: 'ผาสูงล้อมน้ำสามด้าน', stand: 'ริมฝั่งตะวันตก ใช้คนตัวเล็ก ๆ เทียบกับผา', hours: 'ทางเดินบนน้ำแข็งยังปิด ทะเลสาบยังไม่แข็ง (21 ธ.ค.)', fee: 'ฟรี', step: 'ห้ามลงบนน้ำแข็งแม้เห็นคนอื่นลง', src: [OE] },
  'oeschinensee:6': { q: 'Kandersteg railway station' },
  'blausee:0': { see: 'ป้ายรถริมถนนใหญ่' },
  'blausee:1': { q: 'Blausee Naturpark', see: 'ซุ้มขายบัตรข้างลานจอดรถ', hours: 'ทางไฟ 1,000 ดวง 25 ธ.ค.–3 ม.ค. ทุกวัน 16:00–20:00', fee: 'ราว CHF 10–11 พาสไม่ลด · ราคาปีนี้ดูที่ซุ้ม', wc: 'ใกล้ทางเข้าและร้านอาหาร', step: 'ทางป่ามีรากไม้และหิน รถเข็นไปไม่ได้', src: [BLAU, ['themanduls.com', 'https://themanduls.com/blausee/']] },
  'blausee:2': { photo: 'blausee', see: 'ทะเลสาบเล็กสีฟ้าใส เห็นขอนไม้ใต้น้ำ', stand: 'ริมน้ำฝั่งที่ต้นสนสะท้อนลงพอดี กดกล้องต่ำเกือบแตะน้ำ', hours: 'เก็บสีน้ำก่อน 16:15 หลังจากนั้นมืดเร็ว', step: 'ริมน้ำลื่น จับมือกันเดิน' },
  'blausee:4': { q: 'Blausee Shop', photo: 'blausee', see: 'ร้านของอุทยาน จุดเริ่มทางไฟ', stand: 'ช่วงโค้งแรกของทาง ให้ไฟนำสายตาเข้าไปในป่า', hours: '16:00–20:00 · ปิดไฟเมื่อลมกระโชกแรง', fee: 'รวมในบัตรเข้า ถามยืนยันที่ซุ้ม', wc: 'ร้านอาหาร', step: 'ลื่นได้แม้โรยกรวดแล้ว ใช้รองเท้าดอกยางลึกและไฟฉาย', src: [BLAU] },
  'grindelwald:0': { q: 'Grindelwald railway station' },
  'grindelwald:1': { q: 'Sportzentrum Grindelwald', photo: 'eiger-grindelwald', see: 'อาคารกีฬาริมถนนหลัก Eiger ตั้งเต็มฉากหลัง', stand: 'ฝั่งตรงข้ามถนน ใช้เลนส์ซูมบีบให้ผาเหนือหลังคาบ้านไม้', fee: 'ฟรี', wc: 'สถานี Grindelwald', step: 'ถนนโรยเกลือแล้ว ทางเท้าเป็นช่วง ๆ' },
  'grindelwald:2': { q: 'Firstbahn AG, Dorfstrasse 187, Grindelwald' },
  'grindelwald:4': { q: 'Grindelwald railway station' },
  'kleine-scheidegg:0': { q: 'Kleine Scheidegg railway station' },
  'kleine-scheidegg:1': { photo: 'kleine-scheidegg', see: 'สันเขาโล่ง สามยอดเรียงกัน Eiger ซ้าย Mönch กลาง Jungfrau ขวา', stand: 'หลังอาคารสถานี ห่างรางออกมา ให้ขบวนสีเขียวเหลืองอยู่ขอบภาพ', fee: 'วิวฟรี · รถไฟช่วง Grindelwald–Kleine Scheidegg–Wengen มีพาสลด 25%', wc: 'ในสถานี', step: 'คนเล่นสกีตัดผ่าน เดินเฉพาะทางป้ายชมพู หิมะอัดแน่นลื่น', src: [['myswissalps.com', 'https://www.myswissalps.com/details/swiss-travel-pass-validity/']] },
  'kleine-scheidegg:3': { q: 'Kleine Scheidegg railway station' },
  'wengen:0': { q: 'Wengen railway station' },
  'wengen:2': { q: 'Reformierte Kirche Wengen', photo: 'jungfrau', see: 'โบสถ์เล็กปลายเนินใต้สถานี', stand: 'ลานข้างโบสถ์ หันลงหุบ เห็นหน้าผาสองฝั่งและน้ำตกเป็นเส้น', fee: 'ฟรี', wc: 'สถานี Wengen', step: 'ลงเนินขาไป ขึ้นเนินขากลับ คุณแม่ดูวิวจากระเบียงใกล้สถานีได้' },
  'interlaken:0': { q: 'Interlaken Ost' },
  'interlaken:1': { q: 'Congress Kursaal Interlaken', see: 'ลานน้ำแข็งรอบน้ำพุในสวนหน้าอาคาร Kursaal', stand: 'ทางเข้าหลักอยู่ที่ Höheweg 73', fee: 'เล่นสเก็ต CHF 11 · รองเท้า CHF 9' },
  'interlaken:2': { q: 'Höhematte Park, Interlaken', photo: 'jungfrau', see: 'ทุ่งโล่งกลางเมือง Jungfrau โผล่ตรงช่องเขา', stand: 'ริมถนน Höheweg หันไปทางใต้', fee: 'ฟรี', step: 'ทางเรียบ มีม้านั่ง' },
  'interlaken:3': { q: 'Congress Kursaal Interlaken', see: 'ลานน้ำแข็งกับไฟในสวนหลังฟ้ามืด', stand: 'ริมลานฝั่งน้ำพุ', fee: 'เล่นสเก็ต CHF 11 · รองเท้า CHF 9' },
  'interlaken:4': { q: 'Happy Inn Lodge, Interlaken' },
  'lauterbrunnen:0': { q: 'Luftseilbahn Lauterbrunnen-Grütschalp' },
  'lauterbrunnen:3': { q: 'Staubbachfall, Lauterbrunnen', see: 'ปลายสายน้ำเหนือหัว น้ำแตกเป็นละออง', stand: 'ทางเดินใต้ผา อยู่นอกแนวน้ำแข็งหล่น', fee: 'ฟรี', step: 'ทางลาดลื่นเมื่อเป็นน้ำแข็ง' },
  'lauterbrunnen:4': { q: 'Lauterbrunnen railway station', wc: 'ในสถานี' },
  'lauterbrunnen:2': { q: 'Reformierte Kirche Lauterbrunnen', photo: 'lauterbrunnen', see: 'โบสถ์ขาวหลังเล็ก น้ำตก Staubbach ทิ้งตัวเกือบ 300 เมตรอยู่หลังหน้าผา', stand: 'บนถนนก่อนถึงโบสถ์ หันไปทางใต้ ให้หอระฆังอยู่ข้างน้ำตก', hours: 'เช้าหุบยังอยู่ในเงา หน้าหนาวน้ำน้อยหรือเป็นน้ำแข็ง', fee: 'ฟรี', wc: 'สถานี Lauterbrunnen ใช้ก่อนเดิน', step: 'ทางเรียบตลอด ทางขึ้นหลังม่านน้ำตกปิดหน้าหนาว' },
  // no q: Google opens the summit instead of the village station
  'murren:3': { photo: 'murren', see: 'สถานีรถรางกลางหมู่บ้าน ทางเข้าอยู่ริมถนนบน', hours: 'เปิด 12 ธ.ค.–4 เม.ย. 9:00–17:00 ทุก 15–20 นาที', fee: 'ราคาก่อนฤดูนี้ CHF 16 ไป-กลับ มีพาส CHF 8', wc: 'ที่สถานี', step: 'หมู่บ้านไม่มีรถ แต่ถนนเป็นหิมะอัด ใส่แผ่นกันลื่นทุกคน', src: [['schilthorn.ch', 'https://schilthorn.ch/8/en/Allmendhubel']] },
  'allmendhubel:1': { photo: 'murren', see: 'ลานหน้าร้าน Panorama สูง 1,907 ม.', stand: 'ขอบลานฝั่งตะวันออก Eiger Mönch Jungfrau เรียงข้ามหุบ', hours: 'ร้านเปิดตามเวลารถราง 9:00–17:00', wc: 'ในร้านอาหาร', step: 'ลานกวาดหิมะแล้ว ไม่ต้องเดินไกล เหมาะกับคุณแม่', src: [['muerren.swiss', 'https://muerren.swiss/en/map/detail/allmendhubel-4afbeaa1-005f-4e3e-9df4-fae6d8b05bb9.html']] },
  'allmendhubel:3': { q: 'Allmendhubel, Mürren', see: 'ชานชาลารถรางขาลง', hours: 'ลงทุก 15 นาที 13:45 · 14:00 · 14:15 · 14:30', wc: 'ในร้านอาหารข้างสถานี' },
  'allmendhubel:4': { q: 'Allmendhubelbahn, Mürren', see: 'สถานีรถรางกลางหมู่บ้าน', wc: 'ที่สถานี' },
  'allmendhubel:7': { q: 'Mürren BLM', see: 'สถานีรถไฟเลียบผา ต้นทางกลับ', wc: 'ในสถานี' },
  'gimmelwald:0': { q: 'Gimmelwald Schilthornbahn', photo: 'gimmelwald', see: 'สถานีกระเช้าเล็กขอบหน้าผา', stand: 'ลานหน้า Mountain Hostel ข้างสถานี เห็นหุบทั้งหุบ', fee: 'กระเช้ารวมในพาส', step: 'ถนนลาดเป็นหิมะอัด ใส่แผ่นกันลื่น' },
  'gimmelwald:1': { q: 'Honesty Shop Gimmelwald', see: 'บ้านไม้สองฝั่งทางเดินแคบ', stand: 'มองกลับทางที่เดินขึ้นมา ให้ผาอีกฝั่งอยู่ปลายถนน', fee: 'เดินฟรี ของในร้านจ่ายลงกล่องเอง เตรียมเหรียญ', step: 'เนินลาดยาวราว 8 นาที', src: [['jungfrauregion.swiss', 'https://jungfrauregion.swiss/en/map/detail/gimmelwald-946f42ef-d995-4bc0-b4cd-54cb52953551.html']] },
  'gimmelwald:3': { q: 'Gimmelwald Schilthornbahn' },
  'sulwald:0': { q: 'Luftseilbahn Isenfluh-Sulwald', photo: 'jungfrau', see: 'ลานหิมะหน้าสถานีเล็ก สามยอดอยู่ข้ามหุบ', stand: 'หน้าสถานี หันไปทางตะวันออกเฉียงใต้', hours: 'กระเช้า 07:00–18:15 ทุก 15 นาที', fee: 'ขึ้น CHF 10 · ไปกลับ CHF 16', src: [['Switzerland Tourism', 'https://www.myswitzerland.com/en/experiences/sulwald/']] },
  'sulwald:1': { q: 'Sulwald Stübli', see: 'ร้านไม้ข้างสถานีบน', stand: 'โต๊ะริมหน้าต่าง หรือระเบียงถ้าไม่มีลม', hours: 'จันทร์–ศุกร์ 9–17', wc: 'ในร้าน' },
  'sulwald:2': { q: 'Sulwald, Isenfluh', see: 'ทางหิมะใกล้สถานี กับป่าสนข้างบน', stand: 'บนทางที่มีคนเดินแล้ว', step: 'ใส่แผ่นกันลื่น ไม่เดินบนทางเลื่อน' },
  'sulwald:3': { q: 'Luftseilbahn Isenfluh-Sulwald' },
  'sulwald:4': { q: 'Isenfluh, Dorf' },
  'thun:0': { q: 'Thun railway station', wc: 'ในสถานี' },
  'thun:1': { q: 'Untere Schleuse, Thun', photo: 'thun', see: 'สะพานไม้หลังคากระเบื้องแดงคร่อมประตูน้ำ หอปราสาทอยู่ข้างบน', stand: 'ริมฝั่งตะวันตกของแม่น้ำก่อนขึ้นสะพาน ให้สะพานพาดกลางภาพ', hours: 'เปิดตลอด', src: [['Swiss National Museum', 'https://blog.nationalmuseum.ch/en/2025/08/the-kander-river-deviation-and-its-aftermath/']] },
  'thun:4': { q: 'Schloss Thun', see: 'หอสี่เหลี่ยมใหญ่มีหอเล็กสี่มุม', stand: 'ลานปราสาทมองลงหลังคาเมือง หรือหอมุมถ้าขึ้นไหว', hours: '25 ธ.ค.–10 ม.ค. ทุกวัน 13:00–16:00', fee: 'ฟรีด้วย Swiss Travel Pass', step: 'ในหอมีแต่บันได ไม่มีลิฟต์', src: [['Schloss Thun', 'https://schlossthun.ch/en/']] },
  'thun:5': { q: 'Obere Hauptgasse, Thun', photo: 'thun', see: 'ทางเท้าอยู่บนหลังคาร้านชั้นล่าง สองฝั่งถนน', stand: 'บนทางเดินชั้นบน มองไปตามแนวถนน' },
  'thun:6': { q: 'Thun railway station', wc: 'ในสถานี' },
  'iseltwald:0': { q: 'Iseltwald, Dorfplatz' },
  'iseltwald:1': { q: 'Iseltwald Steg', photo: 'iseltwald', see: 'ท่าน้ำไม้ยื่นออกไปในทะเลสาบ มีประตูหมุนเก็บเงินหน้าท่า', stand: 'ริมฝั่งข้างท่า ให้คนยืนปลายท่า เขาฝั่งตรงข้ามอยู่ข้างหลัง', fee: 'ขึ้นท่าราว CHF 5 ยืนดูจากฝั่งฟรี', hours: 'เช้าคนน้อยสุด', step: 'พื้นไม้เปียกลื่นตอนฝน' },
  'iseltwald:2': { q: 'Schloss Seeburg, Iseltwald', photo: 'iseltwald', see: 'ปราสาทขาวหลังคาชันบนปลายแหลม', stand: 'ทางเดินสาธารณะริมน้ำ ใช้เลนส์ยาวเก็บปราสาท', fee: 'ดูจากข้างนอก ปราสาทเป็นที่ส่วนตัว', step: 'ทางราบริมน้ำ' },
  'iseltwald:3': { q: 'Iseltwald, Dorfplatz' },
  'unterseen:0': { q: 'Interlaken West railway station' },
  'unterseen:1': { q: 'Stadthausplatz, Unterseen', photo: 'unterseen', see: 'ลานสี่เหลี่ยมล้อมด้วยบ้านเก่า ศาลาว่าการอยู่กลางลาน', stand: 'มุมลานฝั่งแม่น้ำ', fee: 'ฟรี', step: 'ทางราบ ข้ามสะพานสองช่วง' },
  'unterseen:2': { q: 'Höhematte Park, Interlaken', photo: 'jungfrau', see: 'ทุ่งโล่งกลางเมือง มีเวทีและซุ้มอาหารริมถนน Höheweg', stand: 'ริมถนน Höheweg หันไปทางใต้', hours: 'Touch the Mountains เริ่ม 13:00 ฟรี · Lo & Leduc 14:00 เราต้องไปก่อน', fee: 'ฟรี', wc: 'WC Postplatz ใกล้ไปรษณีย์', step: 'ทางราบ' },
  'unterseen:3': { q: 'Happy Inn Lodge, Interlaken' },
  'luzern-town:0': { q: 'Bahnhofplatz, Luzern' },
  'luzern-town:2': { q: 'Rathausquai, Luzern', photo: 'luzern-kapellbrucke', see: 'สะพานไม้กับหอน้ำแปดเหลี่ยมเต็มตัว', stand: 'ริมแม่น้ำหน้าศาลาว่าการ หันไปทางตะวันออกเฉียงใต้' },
  'luzern-town:3': { q: 'Weinmarkt, Luzern', see: 'บ้านรอบลานมีภาพเขียนบนผนัง', stand: 'กลางลาน' },
  'luzern-town:4': { q: 'Rathaus Brauerei, Luzern', see: 'โรงเบียร์ใต้ซุ้มศาลาว่าการริมแม่น้ำ', hours: 'เวลาวันหยุดปกติ 10:00–23:00 · 1 ม.ค. โทรยืนยันก่อน', fee: 'มื้อละ CHF 25–45', wc: 'ในร้าน', src: [['myswitzerland.com', 'https://www.myswitzerland.com/de-de/erlebnisse/essen-trinken/restaurant/restaurant-rathaus-brauerei/']] },
  'luzern-town:5': { q: 'Löwendenkmal, Luzern', see: 'สิงโตบาดเจ็บสลักอยู่ในหน้าผาหิน มีบ่อน้ำอยู่ข้างหน้า', stand: 'ริมรั้วหน้าบ่อ', hours: 'ดูได้ตลอด', fee: 'ฟรี', src: [['visitlucerne.org', 'https://visitlucerne.org/de/sehenswuerdigkeiten/']] },
  'luzern-town:6': { q: 'Gletschergarten Luzern', see: 'หลุมกลมในหินที่ธารน้ำแข็งเจาะไว้ พิพิธภัณฑ์เล็ก และเขาวงกตกระจก', stand: 'เริ่มที่หลุมใต้หลังคาก่อน แล้วค่อยเข้าอาคาร', hours: '10:00–17:00 เปิดวันปีใหม่', fee: 'CHF 24 · ยื่นพาสเข้าฟรี', wc: 'ในสวนธารน้ำแข็ง', src: [['gletschergarten.ch', 'https://gletschergarten.ch/en/visit/visitor-categories/tourists']] },
  'luzern-town:8': { q: 'Europaplatz, Luzern', see: 'ลานน้ำแข็งข้างอาคาร KKL ริมทะเลสาบ', hours: 'ลานน้ำแข็ง 11:30–22:00 · เปิดถึง 1 ม.ค.', fee: 'ดูฟรี', wc: 'สถานี Luzern ใกล้สุด', step: 'ลานราบ เดินต่อถึงสถานี 3 นาที', src: [['eiszauber-luzern.ch', 'https://www.eiszauber-luzern.ch/']] },
  'luzern-town:1': { q: 'Kapellbrücke, Luzern', photo: 'luzern-kapellbrucke', see: 'สะพานไม้มีหลังคาทอดเฉียงข้ามแม่น้ำ หอน้ำแปดเหลี่ยมอยู่กลางน้ำ', stand: 'บนสะพาน Seebrücke หรือริมฝั่ง Rathausquai ให้หอน้ำอยู่กลางภาพ', hours: 'เดินข้ามได้ตลอด ฟรี', step: 'มีขั้นบันไดหัวท้าย พื้นไม้ชื้นลื่น' },
}
export const SPOTS_CHECKED = '25 ธ.ค. 2026'
export const spotRich = (k: string) => { const s = SPOTS[k]; return s && (s.stand || s.hours || s.fee) ? s : undefined }
