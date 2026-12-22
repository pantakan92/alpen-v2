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
const CASTLE: [string, string] = ['chateau-gruyeres.ch', 'https://www.chateau-gruyeres.ch/en/information/']
const OE: [string, string] = ['oeschinensee.ch', 'https://www.oeschinensee.ch/en/live/']
const BLAU: [string, string] = ['blausee.ch', 'https://www.blausee.ch/en/events/']
const GG: [string, string] = ['myswissalps.com', 'https://www.myswissalps.com/activity/gornergrat/']
const NOEL: [string, string] = ['explore-grandest.com', 'https://www.explore-grandest.com/visitez-colmar-et-son-marche-de-noel/']

export const SPOTS: Record<string, Spot> = {
  'gruyeres:0': { see: 'ป้ายรถหน้าประตูเมือง' },
  'gruyeres:1': { q: 'Rue du Bourg, Gruyères', photo: 'gruyeres-street', see: 'ถนนหินกว้างสายเดียวกลางหมู่บ้าน บ้านสองฝั่งต่อกันเป็นแนว มีน้ำพุอยู่กลางถนน', stand: 'ยืนฝั่งสูงของถนน หันลงมาให้เห็นแนวบ้านกับภูเขา Moléson ด้านหลัง', fee: 'เดินฟรี', wc: 'ในร้านอาหารที่นั่งกิน', step: 'พื้นหินขรุขระและลาดเล็กน้อย เดินริมบ้านจะเรียบกว่า' },
  'gruyeres:3': { q: 'HR Giger Museum, Gruyères', see: 'บ้านหินเก่าที่มีรูปปั้นโลหะแนวเอเลี่ยนตั้งอยู่ด้านหน้า', stand: 'ถ่ายรูปปั้นหน้าอาคารได้โดยไม่ต้องเข้าชม', hours: 'เสาร์–อาทิตย์ 10:00–18:00 · จันทร์–ศุกร์ 12:00–17:00', fee: 'แหล่งข้อมูลไม่ตรงกันว่าพาสเข้าฟรีไหม ยื่นพาสถามก่อนจ่าย', step: 'งานศิลปะค่อนข้างหลอน คุณแม่อาจรอที่คาเฟ่ด้านนอก', src: [['hrgigermuseum.com', 'https://www.hrgigermuseum.com/visiting']] },
  'gruyeres:4': { q: 'Château de Gruyères', photo: 'gruyeres-castle', see: 'ปราสาทมีหอคอยกลม อยู่สุดทางเดินเหนือหมู่บ้าน', stand: 'จากระเบียงและกำแพงด้านนอก เห็นหุบเขากับสวนด้านล่าง', hours: 'เปิดทุกวัน พ.ย.–มี.ค. 10:00–17:00 รวมคริสต์มาสและปีใหม่ · สวนปิดหน้าหนาว ดูจากระเบียงได้', fee: 'CHF 13 · แจ้งว่ามี Swiss Travel Pass ก่อนจ่าย มักเข้าฟรี', wc: 'ในปราสาท', step: 'ทางลาดชันช่วงสุดท้าย พื้นหินลื่นถ้าเปียก เดินช้า ๆ จับราวได้', src: [CASTLE] },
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
  'interlaken:1': { q: 'Schloss Interlaken' },
  'interlaken:2': { q: 'Höhematte Park, Interlaken', photo: 'jungfrau', see: 'ทุ่งโล่งกลางเมือง Jungfrau โผล่ตรงช่องเขา', stand: 'ริมถนน Höheweg หันไปทางใต้', fee: 'ฟรี', step: 'ทางเรียบ มีม้านั่ง' },
  'interlaken:3': { q: 'Höheweg, Interlaken' },
  'interlaken:4': { q: 'Happy Inn Lodge, Interlaken' },
  'lauterbrunnen:0': { q: 'Lauterbrunnen railway station' },
  'lauterbrunnen:2': { q: 'Reformierte Kirche Lauterbrunnen', photo: 'lauterbrunnen', see: 'โบสถ์ขาวหลังเล็ก น้ำตก Staubbach ทิ้งตัวเกือบ 300 เมตรอยู่หลังหน้าผา', stand: 'บนถนนก่อนถึงโบสถ์ หันไปทางใต้ ให้หอระฆังอยู่ข้างน้ำตก', hours: 'เช้าหุบยังอยู่ในเงา หน้าหนาวน้ำน้อยหรือเป็นน้ำแข็ง', fee: 'ฟรี', wc: 'สถานี Lauterbrunnen ใช้ก่อนเดิน', step: 'ทางเรียบตลอด ทางขึ้นหลังม่านน้ำตกปิดหน้าหนาว' },
  // no q: Google opens the summit instead of the village station
  'murren:3': { photo: 'murren', see: 'สถานีรถรางกลางหมู่บ้าน ทางเข้าอยู่ริมถนนบน', hours: 'เปิด 12 ธ.ค.–4 เม.ย. 9:00–17:00 ทุก 15–20 นาที', fee: 'ราคาก่อนฤดูนี้ CHF 16 ไป-กลับ มีพาส CHF 8', wc: 'ที่สถานี', step: 'หมู่บ้านไม่มีรถ แต่ถนนเป็นหิมะอัด ใส่แผ่นกันลื่นทุกคน', src: [['schilthorn.ch', 'https://schilthorn.ch/8/en/Allmendhubel']] },
  'allmendhubel:1': { photo: 'murren', see: 'ลานหน้าร้าน Panorama สูง 1,907 ม.', stand: 'ขอบลานฝั่งตะวันออก Eiger Mönch Jungfrau เรียงข้ามหุบ', hours: 'ร้านเปิดตามเวลารถราง 9:00–17:00', wc: 'ในร้านอาหาร', step: 'ลานกวาดหิมะแล้ว ไม่ต้องเดินไกล เหมาะกับคุณแม่', src: [['muerren.swiss', 'https://muerren.swiss/en/map/detail/allmendhubel-4afbeaa1-005f-4e3e-9df4-fae6d8b05bb9.html']] },
  'luzern-nye:0': { q: 'Bahnhofplatz, Luzern' },
  'luzern-nye:1': { q: 'Kapellbrücke, Luzern', photo: 'luzern-kapellbrucke', see: 'สะพานไม้มีหลังคาทอดเฉียงข้ามแม่น้ำ หอน้ำแปดเหลี่ยมอยู่กลางน้ำ', stand: 'บนสะพาน Seebrücke หรือริมฝั่ง Rathausquai ให้หอน้ำสะท้อนไฟ', hours: 'เดินข้ามได้ตลอด ฟรี', step: 'มีขั้นบันไดหัวท้าย พื้นไม้ชื้นลื่น' },
  'luzern-nye:2': { q: 'Reussbrücke, Luzern' },
  'luzern-nye:3': { q: 'Restaurant Des Alpes, Furrengasse 3, Luzern' },
  'luzern-nye:5': { q: 'Europaplatz, Luzern', see: 'ลานน้ำแข็งข้างอาคาร KKL ริมทะเลสาบ', hours: 'ลานน้ำแข็ง 11:30–22:00 · บาร์ถึง 23:00 · เปิดถึง 1 ม.ค.', fee: 'ดูฟรี', wc: 'สถานี Luzern ใกล้สุด', step: 'พลุทางการอยู่คืน 1 ม.ค. 20:15 ไม่ใช่คืนนี้', src: [['eiszauber-luzern.ch', 'https://www.eiszauber-luzern.ch/']] },
  'rigi:0': { q: 'Rigi Kulm station', photo: 'rigi-train' },
  'rigi:2': { photo: 'rigi-sea-of-fog', see: 'ยอด 1,797 ม. มีเสาส่งสัญญาณแดงขาวและรั้วชมวิว', stand: 'รั้วฝั่งใต้สำหรับแนวแอลป์ ฝั่งเหนือสำหรับทะเลหมอก', fee: 'รถไฟขึ้น Rigi รวมในพาส ไม่ต้องซื้อตั๋วเพิ่ม', wc: 'โรงแรม Rigi Kulm ก่อนขึ้นยอด', step: 'ขึ้นเนินราว 45 ม. ทางกวาดหิมะแล้วแต่ลื่น คุณแม่ดูวิวจากลานโรงแรมได้', src: [['rigi.ch', 'https://www.rigi.ch/_Resources/Persistent/52a9683bd6f83d328b4d92a6382bb4024054c09c/2027_Sales%20Manual%20Rigi.pdf']] },
  'rigi:3': { q: 'Rigi Kulm station' },
}
export const SPOTS_CHECKED = '22 ธ.ค. 2026'
export const spotRich = (k: string) => { const s = SPOTS[k]; return s && (s.stand || s.hours || s.fee) ? s : undefined }
