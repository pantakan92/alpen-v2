/**
 * What to look for from the train window.
 * `side` is for someone facing the way the train runs. tests/logic.mjs works the side out again from the coordinates.
 */
export type Side = 'ซ้าย' | 'ขวา' | 'สองฝั่ง'
export interface Sight {
  ride: string
  /** between these two stops of the ride, `f` of the way */
  a: string; b: string; f: number
  /** minutes it stays in view */
  stay: number
  side: Side
  name: string; text: string
  /** a point on the track, a point a little further on, and what we look at */
  geo?: [track: [number, number], ahead: [number, number], look: [number, number]]
}
/** The train turns round here, so everyone's left and right change. */
export const TURNS: { ride: string; at: string; text: string }[] = [
  { ride: 'd5-t2', at: 'Grindelwald Grund', text: 'รถกลับหัวที่นี่ คนที่นั่งหันหน้าจะกลายเป็นหันหลัง' },
  { ride: 'd6-t3', at: 'Meiringen', text: 'รถกลับหัวที่นี่ ซ้ายขวาสลับกัน' },
]
export const SIGHTS: Sight[] = [
  { ride: 'd1-t1', a: 'Zürich HB', b: 'Bern', f: 0.97, stay: 1, side: 'ซ้าย', name: 'เมืองเก่า Bern เหนือแม่น้ำ', text: 'รถข้ามแม่น้ำ Aare ก่อนเข้าสถานี มองลงไปเห็นน้ำสีเขียวกับหลังคาเมืองเก่า', geo: [[46.9535, 7.447], [46.9488, 7.4391], [46.9482, 7.4515]] },
  { ride: 'd1-t2', a: 'Düdingen', b: 'Fribourg', f: 0.7, stay: 1, side: 'สองฝั่ง', name: 'สะพาน Grandfey', text: 'สะพานโค้งสูงข้ามหุบแม่น้ำ Sarine มองลงได้ทั้งสองข้าง' },
  { ride: 'd1-t2', a: 'Bulle', b: 'La Tour-de-Trême', f: 0.6, stay: 5, side: 'ขวา', name: 'ยอด Moléson', text: 'ภูเขาเดี่ยวสูง 2,002 เมตรที่เฝ้าเมือง Gruyères', geo: [[46.606, 7.0614], [46.5947, 7.0597], [46.549, 7.017]] },
  { ride: 'd1-t2', a: 'Le Pâquier-Montbarry', b: 'Gruyères (gare)', f: 0.4, stay: 1, side: 'ซ้าย', name: 'ปราสาท Gruyères บนเนิน', text: 'เมืองที่เรากำลังไปอยู่บนเนินนี้ เก็บของเตรียมลงได้เลย', geo: [[46.5905, 7.064], [46.5826, 7.0733], [46.5843, 7.0838]] },

  { ride: 'd2-t2', a: 'Herbriggen', b: 'Randa', f: 0.75, stay: 2, side: 'ขวา', name: 'รอยเขาถล่ม Randa', text: 'กองหินใหญ่จากปี 1991 ที่ถล่มทับทางรถไฟและถนนเดิม รถวิ่งอ้อมทางใหม่', geo: [[46.108, 7.784], [46.0999, 7.7815], [46.11, 7.771]] },
  { ride: 'd2-t2', a: 'Randa', b: 'Täsch', f: 0.15, stay: 2, side: 'ซ้าย', name: 'เนินสะพานแขวน Charles Kuonen', text: 'สะพานแขวนคนเดินยาว 494 เมตรอยู่สูงบนเนิน มองหาเส้นบาง ๆ ระหว่างร่องเขา', geo: [[46.0965, 7.7805], [46.0675, 7.7745], [46.1, 7.805]] },
  { ride: 'd2-t3', a: 'Zermatt GGB', b: 'Gornergrat', f: 0.3, stay: 8, side: 'ขวา', name: 'Matterhorn โผล่ครั้งแรก', text: 'พอพ้นสะพาน Findelbach และแนวต้นสน ยอดจะขึ้นมาทั้งลูก เตรียมกล้องไว้', geo: [[46.012, 7.757], [46.0036, 7.756], [45.97639, 7.65861]] },
  { ride: 'd2-t3', a: 'Zermatt GGB', b: 'Gornergrat', f: 0.86, stay: 4, side: 'ขวา', name: 'Monte Rosa กับธารน้ำแข็ง', text: 'ช่วงสุดท้ายก่อนถึงยอด มองเฉียงไปข้างหน้า น้ำแข็งไหลลงมาข้างล่างเป็นแม่น้ำสีขาว', geo: [[45.987, 7.769], [45.9832, 7.7822], [45.955, 7.8]] },
  { ride: 'd2-t4', a: 'Gornergrat', b: 'Riffelberg', f: 0.1, stay: 5, side: 'ซ้าย', name: 'ธารน้ำแข็ง Gorner', text: 'มองลงไปอีกครั้งก่อนรถเลี้ยวลง', geo: [[45.984, 7.779], [45.987, 7.769], [45.965, 7.775]] },
  { ride: 'd2-t5', a: 'Riffelberg', b: 'Zermatt GGB', f: 0.35, stay: 8, side: 'ซ้าย', name: 'Matterhorn ขาลง', text: 'ยอดอยู่ฝั่งนี้ไปจนเข้าแนวป่า', geo: [[46.0036, 7.756], [46.012, 7.757], [45.97639, 7.65861]] },

  { ride: 'd3-t2', a: 'Mulhouse', b: 'Colmar', f: 0.25, stay: 5, side: 'ขวา', name: 'ที่ราบแม่น้ำไรน์', text: 'วันฟ้าใสเห็นแนวป่าดำของเยอรมนีอยู่ไกล ๆ', geo: [[47.83, 7.3], [47.95, 7.29], [47.87, 8.0]] },
  { ride: 'd3-t2', a: 'Mulhouse', b: 'Colmar', f: 0.82, stay: 2, side: 'ซ้าย', name: 'สามหอปราสาทเหนือ Eguisheim', text: 'ซากหอสามหอเรียงกันบนสันเขา หมู่บ้านที่เราจะไปอยู่ข้างล่าง', geo: [[48.02, 7.32], [48.0735, 7.347], [48.035, 7.281]] },

  { ride: 'd4-t1', a: 'Bern', b: 'Thun', f: 0.75, stay: 4, side: 'ซ้าย', name: 'แนวยอดหิมะ Bernese Alps', text: 'มองเฉียงไปข้างหน้า วันฟ้าใสเห็น Eiger Mönch Jungfrau เรียงกัน', geo: [[46.83, 7.585], [46.7549, 7.6296], [46.55833, 7.99722]] },
  { ride: 'd4-t1', a: 'Thun', b: 'Spiez', f: 0.3, stay: 6, side: 'ซ้าย', name: 'ทะเลสาบ Thun', text: 'น้ำกว้างกับแนวเขาฝั่งตรงข้าม แสงเช้ามาจากฝั่งนี้', geo: [[46.725, 7.65], [46.6864, 7.6801], [46.7, 7.71]] },
  { ride: 'd4-t2', a: 'Spiez', b: 'Mülenen', f: 0.45, stay: 4, side: 'ขวา', name: 'พีระมิด Niesen', text: 'เขาทรงสามเหลี่ยมเกือบสมบูรณ์ที่คนวาดกันบ่อย มีรถรางขึ้นถึงยอดแต่ปิดหน้าหนาว', geo: [[46.665, 7.686], [46.638, 7.6913], [46.645, 7.651]] },
  { ride: 'd4-t2', a: 'Frutigen', b: 'Kandersteg', f: 0.5, stay: 6, side: 'สองฝั่ง', name: 'รถวนขึ้นเขา', text: 'แถว Mitholz รางวนเป็นห่วงเพื่อไต่ระดับ บ้านหลังเดิมจะโผล่ซ้ำแต่อยู่ต่ำลงเรื่อย ๆ' },

  { ride: 'd5-t1', a: 'Wilderswil', b: 'Zweilütschinen', f: 0.85, stay: 1, side: 'สองฝั่ง', name: 'จุดที่ขบวนแยกตัว', text: 'แม่น้ำสองสายมาเจอกันที่ Zweilütschinen และรถแยกเป็นสองขบวน เราต้องอยู่ตู้ Grindelwald' },
  { ride: 'd5-t1', a: 'Schwendi', b: 'Grindelwald Terminal', f: 0.2, stay: 6, side: 'ขวา', name: 'Eiger ฝั่งผาเหนือ', text: 'กำแพงหินดำที่ตั้งขึ้นตรง ๆ คือผาที่เราจะไปยืนใต้มันวันนี้', geo: [[46.6235, 8.02], [46.6243, 8.0335], [46.57761, 8.00529]] },
  { ride: 'd5-t2', a: 'Alpiglen', b: 'Kleine Scheidegg', f: 0.2, stay: 9, side: 'ซ้าย', name: 'ใต้ผา Eiger', text: 'รถวิ่งเลียบใต้ผา ผาสูง 1,800 เมตรอยู่ข้างหน้าต่าง', geo: [[46.592, 7.976], [46.5848, 7.9601], [46.57761, 8.00529]] },
  { ride: 'd5-t3', a: 'Kleine Scheidegg', b: 'Wengen', f: 0.15, stay: 7, side: 'ซ้าย', name: 'Jungfrau กับน้ำแข็งห้อย', text: 'ช่วง Wengernalp อยู่ตรงหน้า Jungfrau พอดี บางวันได้ยินเสียงน้ำแข็งถล่มไกล ๆ', geo: [[46.58, 7.95], [46.5756, 7.9389], [46.53694, 7.9625]] },
  { ride: 'd5-t3', a: 'Kleine Scheidegg', b: 'Wengen', f: 0.8, stay: 3, side: 'ซ้าย', name: 'หุบ Lauterbrunnen จากข้างบน', text: 'หุบตัวยูที่มีผาสองข้าง หมู่บ้านที่เห็นข้างล่างคือที่เราจะไปพรุ่งนี้', geo: [[46.598, 7.929], [46.6049, 7.921], [46.59, 7.903]] },
  { ride: 'd5-t4', a: 'Wengen', b: 'Wengwald', f: 0.4, stay: 4, side: 'ซ้าย', name: 'หุบน้ำตกตอนแสงบ่าย', text: 'มองลงไปเห็นน้ำตกกับโบสถ์ Lauterbrunnen', geo: [[46.607, 7.917], [46.6092, 7.9136], [46.585, 7.903]] },

  { ride: 'd6-t1', a: 'Zweilütschinen', b: 'Lauterbrunnen', f: 0.88, stay: 2, side: 'ขวา', name: 'น้ำตก Staubbach', text: 'เส้นขาวข้างผาเหนือหมู่บ้าน โผล่ก่อนถึงสถานีนิดเดียว', geo: [[46.604, 7.9068], [46.5984, 7.9081], [46.5906, 7.9028]] },
  { ride: 'd6-blm', a: 'Grütschalp', b: 'Winteregg', f: 0.3, stay: 8, side: 'ซ้าย', name: 'สามยอดข้ามหุบ', text: 'Eiger Mönch Jungfrau เรียงกันตลอดทาง หุบเขาลึกอยู่ใต้หน้าต่าง', geo: [[46.59, 7.893], [46.5818, 7.896], [46.53694, 7.9625]] },
  { ride: 'd6-t2', a: 'Mürren BLM', b: 'Winteregg', f: 0.2, stay: 8, side: 'ขวา', name: 'สามยอดขากลับ', text: 'ดูอีกครั้งในแสงบ่าย คราวนี้อยู่ฝั่งขวา', geo: [[46.572, 7.897], [46.5818, 7.896], [46.55833, 7.99722]] },
  { ride: 'd6-t3', a: 'Interlaken Ost', b: 'Brienz', f: 0.25, stay: 10, side: 'ขวา', name: 'ทะเลสาบ Brienz', text: 'รถวิ่งเลียบน้ำสีเขียวอมฟ้า เป็นแสงสุดท้ายของปี', geo: [[46.715, 7.93], [46.7548, 8.0389], [46.712, 7.958]] },
  { ride: 'd6-t3', a: 'Interlaken Ost', b: 'Brienz', f: 0.82, stay: 2, side: 'ขวา', name: 'น้ำตก Giessbach ฝั่งตรงข้าม', text: 'มองหาโรงแรมเก่าในป่าเหนือน้ำ น้ำตกอยู่ข้าง ๆ', geo: [[46.747, 8.01], [46.7548, 8.0389], [46.7345, 8.022]] },

  { ride: 'd7-t1', a: 'Luzern Verkehrshaus', b: 'Meggen Zentrum', f: 0.3, stay: 4, side: 'ขวา', name: 'ทะเลสาบ Luzern เช้าปีใหม่', text: 'น้ำกว้างกับยอด Pilatus อยู่ข้างหลัง', geo: [[47.053, 8.336], [47.047, 8.374], [47.03, 8.37]] },
  { ride: 'd7-t1', a: 'Küssnacht am Rigi', b: 'Arth-Goldau', f: 0.1, stay: 3, side: 'ขวา', name: 'Rigi ภูเขาที่เราจะขึ้น', text: 'ยอดที่มีเสาอากาศคือ Rigi Kulm อีกสองชั่วโมงเราอยู่บนนั้น', geo: [[47.085, 8.443], [47.096, 8.468], [47.0568, 8.485]] },
  { ride: 'd7-t1', a: 'Küssnacht am Rigi', b: 'Arth-Goldau', f: 0.45, stay: 5, side: 'ซ้าย', name: 'ทะเลสาบ Zug', text: 'รถเลียบน้ำไปจนถึง Arth', geo: [[47.085, 8.485], [47.065, 8.525], [47.1, 8.5]] },
  { ride: 'd7-t2', a: 'Rigi Staffel', b: 'Rigi Kulm', f: 0.1, stay: 4, side: 'ขวา', name: 'แนว Alps ทั้งแถว', text: 'สถานีสุดท้ายก่อนถึงยอด วันฟ้าใสเห็นไปถึง Eiger', geo: [[47.0537, 8.475], [47.0552, 8.4852], [46.82, 8.43]] },
  { ride: 'd7-t3', a: 'Rigi Kulm', b: 'Rigi Staffel', f: 0.1, stay: 4, side: 'ซ้าย', name: 'แนว Alps ครั้งสุดท้าย', text: 'ลาภูเขาของทริปนี้ก่อนรถลงเข้าป่า', geo: [[47.0552, 8.4845], [47.0537, 8.4742], [46.82, 8.43]] },
  { ride: 'd7-t4', a: 'Arth-Goldau', b: 'Küssnacht am Rigi', f: 0.35, stay: 5, side: 'ขวา', name: 'ทะเลสาบ Zug', text: 'ฝั่งตรงข้ามกับเมื่อเช้า', geo: [[47.065, 8.525], [47.085, 8.485], [47.1, 8.5]] },
  { ride: 'd7-t4', a: 'Meggen Zentrum', b: 'Luzern Verkehrshaus', f: 0.2, stay: 4, side: 'ซ้าย', name: 'ทะเลสาบ Luzern', text: 'ก่อนกลับเข้าเมือง', geo: [[47.047, 8.374], [47.053, 8.336], [47.03, 8.35]] },
  { ride: 'd7-t5', a: 'Luzern', b: 'Zug', f: 0.75, stay: 4, side: 'ขวา', name: 'ทะเลสาบ Zug จากอีกด้าน', text: 'มองข้ามน้ำไปเห็น Rigi ที่เพิ่งลงมา', geo: [[47.178, 8.463], [47.1737, 8.515], [47.14, 8.485]] },
  { ride: 'd7-t5', a: 'Zug', b: 'Zürich HB', f: 0.6, stay: 5, side: 'ขวา', name: 'ทะเลสาบ Zürich', text: 'น้ำผืนสุดท้ายก่อนถึงสนามบิน', geo: [[47.31, 8.555], [47.34, 8.532], [47.31, 8.585]] },
]
