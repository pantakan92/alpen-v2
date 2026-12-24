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
]
export const SIGHTS: Sight[] = [
  { ride: 'd1-t1', a: 'Zürich HB', b: 'Zug', f: 0.4, stay: 5, side: 'ซ้าย', name: 'ทะเลสาบ Zürich', text: 'น้ำผืนแรกของทริป บ้านริมฝั่งเรียงไปตลอดทาง', geo: [[47.34, 8.532], [47.31, 8.555], [47.31, 8.585]] },
  { ride: 'd1-t1', a: 'Zug', b: 'Luzern', f: 0.25, stay: 4, side: 'ซ้าย', name: 'ทะเลสาบ Zug', text: 'ภูเขาที่ตั้งเดี่ยวอีกฝั่งน้ำคือ Rigi', geo: [[47.1737, 8.515], [47.178, 8.463], [47.14, 8.485]] },
  { ride: 'd1-t2', a: 'Luzern', b: 'Sursee', f: 0.6, stay: 5, side: 'ขวา', name: 'ทะเลสาบ Sempach', text: 'รถเลียบน้ำช่วง Nottwil ฝั่งตรงข้ามเป็นเนินฟาร์ม', geo: [[47.118, 8.172], [47.137, 8.137], [47.145, 8.16]] },
  { ride: 'd1-t2', a: 'Zofingen', b: 'Bern', f: 0.97, stay: 1, side: 'ซ้าย', name: 'เมืองเก่า Bern เหนือแม่น้ำ', text: 'รถข้ามแม่น้ำ Aare ก่อนเข้าสถานี มองลงไปเห็นน้ำสีเขียวกับหลังคาเมืองเก่า', geo: [[46.9535, 7.447], [46.9488, 7.4391], [46.9482, 7.4515]] },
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
  { ride: 'd6-t2', a: 'Stechelberg, Schilthornbahn', b: 'Trümmelbachfälle', f: 0.4, stay: 3, side: 'ขวา', name: 'ผา Jungfrau จากก้นหุบ', text: 'เงยหน้าดู ผาชันขึ้นไปจนสุดสายตา', geo: [[46.555, 7.9017], [46.567, 7.9095], [46.5554, 7.93]] },
  { ride: 'd6-t2', a: 'Trümmelbachfälle', b: 'Lauterbrunnen, Kirche', f: 0.75, stay: 2, side: 'ซ้าย', name: 'น้ำตก Staubbach ตอนบ่าย', text: 'สายเดียวกับที่ดูเมื่อเช้า คราวนี้มองจากอีกด้าน', geo: [[46.585, 7.9088], [46.5925, 7.9086], [46.5906, 7.9028]] },

  { ride: 'd7-t1', a: 'Bönigen See', b: 'Iseltwald, Dorfplatz', f: 0.4, stay: 8, side: 'ซ้าย', name: 'ทะเลสาบ Brienz', text: 'น้ำสีเขียวอมฟ้าติดข้างถนน เขาฝั่งตรงข้ามคือแนว Brienzer Rothorn', geo: [[46.69, 7.905], [46.7, 7.935], [46.712, 7.92]] },
  { ride: 'd7-t2', a: 'Iseltwald, Dorfplatz', b: 'Bönigen See', f: 0.4, stay: 8, side: 'ขวา', name: 'ทะเลสาบ Brienz ขากลับ', text: 'คราวนี้น้ำอยู่ฝั่งขวา', geo: [[46.7, 7.935], [46.69, 7.905], [46.712, 7.92]] },
  { ride: 'd7-t5', a: 'Interlaken West', b: 'Spiez', f: 0.35, stay: 9, side: 'ขวา', name: 'ทะเลสาบ Thun', text: 'รถเลียบน้ำยาวจนถึง Spiez เขาอีกฝั่งคือ Niederhorn', geo: [[46.676, 7.74], [46.684, 7.7], [46.7, 7.74]] },
  { ride: 'd7-t5', a: 'Spiez', b: 'Thun', f: 0.4, stay: 5, side: 'ขวา', name: 'ลาทะเลสาบกับภูเขา', text: 'วิวภูเขาช่วงสุดท้ายของทริป หลังจากนี้เป็นที่ราบ', geo: [[46.7, 7.66], [46.735, 7.64], [46.72, 7.7]] },
]
