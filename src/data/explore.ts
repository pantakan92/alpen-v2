import type { Walk } from './types'

/** Walks that are ready to use but not in the plan any more. `day` is the day whose bed and trains suit them best. */
export const EXPLORE: { day: number; why: string; walk: Walk }[] = [
  { day: 1, why: 'สวนบนเนินเหนือเมืองเก่า ขึ้นบัส 10 ถึงได้ เหมาะกับเย็นที่มีแรงเหลือ', walk: {
      id: 'bern-east',
      title: 'Bern ตอนพระอาทิตย์ตก',
      subtitle: 'จากสถานีผ่านลานมหาวิหารและสวนหมี ขึ้นเนินไปดูเมืองทั้งเมือง',
      start: '15:20',
      marks: [
        ['15:20', 'ออกจากสถานี'],
        ['16:13', 'ถึง Rosengarten'],
        ['16:46', 'พระอาทิตย์ตก'],
        ['16:58', 'บัส 15 กลับสถานี'],
      ],
      totals: { walk: 38, stay: 51, buffer: 3 },
      area: 'Bern Altstadt',
      stops: [
        { name: 'สถานี Bern', lat: 46.94886, lng: 7.43978, at: '15:20', walk: 0, stay: 0, imp: 'must', note: 'ฝากกระเป๋าแล้วออกฝั่งเมืองเก่า' },
        { name: 'Münsterplattform', lat: 46.94653, lng: 7.45182, at: '15:36', walk: 16, stay: 10, imp: 'should', note: 'ลานข้างมหาวิหาร มองลงไปเห็นแม่น้ำ Aare กับย่าน Matte', lens: '16–35mm' },
        { name: 'Bärengraben สวนหมี', lat: 46.9482, lng: 7.45954, at: '15:56', walk: 10, stay: 8, imp: 'should', note: 'มองลงไปในสวนริมน้ำ หน้าหนาวหมีอาจนอน ดูฟรีจากทางเดิน' },
        { name: 'Rosengarten', lat: 46.95116, lng: 7.46043, at: '16:13', walk: 9, stay: 33, imp: 'must', note: 'ขึ้นเนินราว 40 ม. เดินช้า ๆ · เห็นโค้งแม่น้ำกับหลังคาเมืองเก่าทั้งผืน', lens: '16–35mm / 70–200mm' },
        { name: 'ป้ายบัส Rosengarten', lat: 46.95212, lng: 7.46119, at: '16:49', walk: 3, stay: 0, imp: 'must', note: 'บัส 15 ทาง Bahnhof 16:52 · 16:58 · 17:04' },
      ],
      story: {
        title: 'เมืองในโค้งแม่น้ำ',
        text: 'แม่น้ำ Aare วนรอบเมืองเก่า Bern เกือบครบวง คนยุคกลางจึงได้คูเมืองจากธรรมชาติสามด้าน จากสวนบนเนินฝั่งนี้เห็นทั้งโค้งในภาพเดียว หอสูงที่สุดคือมหาวิหาร Münster',
        tip: 'ไฟถนนเริ่มเปิดหลังตะวันตกราว 10 นาที อยู่รอได้ถึงบัส 16:58',
      },
      extras: [{ name: 'เดินกลับทางเมืองเก่า', meta: '25 นาที · ผ่าน Kramgasse และ Zytglogge ตอนไฟเปิด' }],
  } },
  { day: 7, why: 'เมืองริมทะเลสาบ แวะระหว่างทางไปสนามบิน', walk: {
      id: 'luzern-town',
      title: 'Luzern เมืองเก่า',
      subtitle: 'ข้ามสะพานไม้ กินกลางวัน แล้วเลียบทะเลสาบกลับสถานี',
      start: '11:05',
      marks: [
        ['11:05', 'เดินสะพานไม้'],
        ['11:46', 'มื้อกลางวัน'],
        ['13:17', 'กลับถึงสถานี'],
        ['14:00', 'รถไป Bern'],
      ],
      totals: { walk: 37, stay: 95, buffer: 23 },
      area: 'Luzern Altstadt',
      stops: [
        { name: 'Bahnhofplatz', lat: 47.05105, lng: 8.31022, at: '11:05', walk: 0, stay: 3, imp: 'must', note: 'ซุ้มประตูเก่าหน้าสถานี จำทางเข้าไว้ ขากลับเข้าประตูเดิม' },
        { name: 'Kapellbrücke', lat: 47.05174, lng: 8.30763, at: '11:16', walk: 8, stay: 12, imp: 'must', note: 'เดินข้ามสะพานไม้ ดูภาพเขียนใต้หลังคา', lens: '16–35mm' },
        { name: 'Rathausquai', lat: 47.05241, lng: 8.30663, at: '11:32', walk: 4, stay: 10, imp: 'should', note: 'มุมถ่ายสะพาน + หอน้ำ Wasserturm', lens: '16–35mm / 50mm' },
        { name: 'มื้อกลางวันในเมืองเก่า', lat: 47.05217, lng: 8.30741, at: '11:46', walk: 4, stay: 50, imp: 'must', note: 'Restaurant Des Alpes ริมแม่น้ำ หรือซื้อของกินง่าย ๆ จากสถานีมานั่งริมน้ำ' },
        { name: 'Schweizerhofquai', lat: 47.05357, lng: 8.31004, at: '12:46', walk: 10, stay: 10, imp: 'should', note: 'ทางเดินริมทะเลสาบ วันฟ้าใสเห็นแนวเขาอีกฝั่ง' },
        { name: 'Europaplatz · Eiszauber', lat: 47.05109, lng: 8.31117, at: '13:04', walk: 8, stay: 10, imp: 'optional', note: 'ลานน้ำแข็งหน้า KKL ริมทะเลสาบ ดูฟรี' },
        { name: 'สถานี Luzern', lat: 47.0506, lng: 8.31024, at: '13:17', walk: 3, stay: 0, imp: 'must', note: 'เข้าห้องน้ำ หยิบกระเป๋า รถไป Bern ออก 14:00 ชานชาลา 8' },
      ],
      story: {
        title: 'สะพานไม้ที่รอดไฟ',
        text: 'Kapellbrücke สร้างราวศตวรรษที่ 14 เป็นสะพานไม้มีหลังคาที่เก่าแก่ที่สุดในยุโรป ภาพเขียนสามเหลี่ยมใต้หลังคาเล่าประวัติเมือง ปี 1993 ไฟไหม้สะพานไปเกือบหมด แต่สร้างใหม่ตามแบบเดิม ส่วนหอน้ำ Wasserturm ข้างสะพานเคยเป็นคุกและห้องเก็บสมบัติ',
        tip: 'ภาพที่ยังดำอยู่คือแผ่นที่รอดจากไฟ',
      },
      extras: [{ name: 'Löwendenkmal สิงโตหิน', meta: '30 นาที · ฟรี · เดินขึ้นเหนือจาก Schweizerhofquai ไปกลับ' }],
  } },
  { day: 6, why: 'กระเช้าจาก Mürren ลงมา 5 นาที ใช้เมื่อย้ายวัน Mürren', walk: {
      id: 'gimmelwald',
      title: 'Gimmelwald',
      subtitle: 'เดินขึ้นกลางหมู่บ้าน ดูวิวหุบ แล้วกลับกระเช้า',
      start: '13:56',
      marks: [
        ['13:56', 'ลงกระเช้า'],
        ['14:09', 'กลางหมู่บ้าน'],
        ['14:42', 'กลับถึงสถานี'],
        ['14:58', 'กระเช้าลง'],
      ],
      totals: { walk: 21, stay: 25, buffer: 8 },
      area: 'Gimmelwald',
      stops: [
        { name: 'สถานีกระเช้า Gimmelwald', lat: 46.54714, lng: 7.89349, at: '13:56', walk: 0, stay: 5, imp: 'must', note: 'ถ่ายรูปป้ายเวลาลง · Mountain Hostel อยู่ข้างสถานี' },
        { name: 'กลางหมู่บ้าน', lat: 46.54749, lng: 7.89123, at: '14:09', walk: 8, stay: 12, imp: 'must', note: 'Honesty Shop ของ Pension Gimmelwald อยู่ใกล้สถานีกระเช้า แวะตอนเดินขึ้นหรือขากลับ เตรียมเหรียญไว้' },
        { name: 'ทางเดินบนหมู่บ้าน', lat: 46.54809, lng: 7.89124, at: '14:24', walk: 3, stay: 8, imp: 'should', note: 'มองกลับลงมาเห็นหลังคาไม้กับผาอีกฝั่งหุบ', lens: '16–35mm' },
        { name: 'สถานีกระเช้า Gimmelwald (กลับ)', lat: 46.54714, lng: 7.89349, at: '14:42', walk: 10, stay: 0, imp: 'must', note: 'กระเช้าลง Stechelberg 14:58 ไม่ใช่กระเช้ากลับ Mürren' },
      ],
      story: {
        title: 'หมู่บ้านที่รอดจากการเป็นรีสอร์ต',
        text: 'พื้นที่นี้ถูกประกาศเป็นเขตหิมะถล่ม โครงการใหญ่จึงไม่ได้สร้าง Gimmelwald เลยยังเป็นหมู่บ้านไม้หลังเล็กเรียงตามไหล่เขา มีชื่อในเอกสารตั้งแต่ปี 1346 และยังไม่มีถนนให้รถขึ้นมา',
      },
  } },
]
