import type { Walk } from './types'

/** Walks that are ready to use but not in the plan any more. `day` is the day whose bed and trains suit them best. */
export const EXPLORE: { day: number; why: string; walk: Walk }[] = [
  { day: 4, why: 'บ่อน้ำใสในป่าใกล้ Kandersteg ตัดออกแล้วเพราะอากาศไม่ดี บัส 230 ชั่วโมงละเที่ยว', walk: {
      id: 'blausee',
      title: 'Blausee',
      subtitle: 'ชมสีน้ำตอนสว่าง รอดูไฟตอนเย็น',
      start: '15:08',
      marks: [
        ['15:10', 'สีน้ำตอนสว่าง'],
        ['16:45', 'ทางเดินไฟ'],
        ['17:50', 'เดินไปป้ายรถ'],
        ['18:08', 'บัส 230'],
      ],
      totals: { walk: 33, stay: 100, buffer: 42 },
      area: 'Blausee',
      stops: [
        { name: 'ป้ายรถ Blausee BE (ลงรถ)', lat: 46.53437, lng: 7.66809, at: '15:08', walk: 0, stay: 3, imp: 'must', note: 'พิกัดป้ายตาม OpenStreetMap · ถ่ายรูปป้ายไว้' },
        { name: 'ทางเข้าอุทยาน · จุดขายบัตร', lat: 46.53365, lng: 7.66674, at: '15:15', walk: 4, stay: 7, imp: 'must', note: 'ซื้อบัตรเข้า (~CHF 10–11 ตรวจราคาหน้างาน) ถามว่าวันนี้เปิดไฟไหม' },
        { name: 'ริมทะเลสาบ · จุดถ่ายเงาสะท้อน', lat: 46.53294, lng: 7.66533, at: '15:27', walk: 5, stay: 25, imp: 'must', note: 'เก็บสีน้ำกับเงาต้นสนก่อนมืด', lens: '16–35mm' },
        { name: 'ทางริมบ่อ · สะพานไม้', lat: 46.53248, lng: 7.66416, at: '15:58', walk: 6, stay: 20, imp: 'should', note: 'เดินเฉพาะทางเปิด มองย้อนไปทางอาคารกับแนวป่า' },
        { name: 'Blausee-Shop · จุดเริ่มทางไฟ', lat: 46.53365, lng: 7.66674, at: '16:25', walk: 7, stay: 45, imp: 'must', note: 'ร้านอยู่ข้างทางเข้า · Path of 1000 Lights 16:00–20:00 · งดถ้าลมแรง' },
        { name: 'ทางออกอุทยาน', lat: 46.53365, lng: 7.66674, at: '17:16', walk: 6, stay: 0, imp: 'should', note: 'เข้าห้องน้ำก่อนออก' },
        { name: 'ป้ายรถกลับ · ทิศ Frutigen', lat: 46.53437, lng: 7.66809, at: '17:21', walk: 5, stay: 0, imp: 'must', note: 'ป้ายเดียวกับที่ลง ดูเสาป้ายว่าเขียน Frutigen · บัส 18:08' },
      ],
      story: {
        title: 'บ่อน้ำกลางป่าที่ดูได้สองเวลา',
        text: 'น้ำใสจนเห็นลำต้นไม้จมอยู่ด้านล่าง ลองมองหาประติมากรรมหญิงสาวใต้น้ำ พอฟ้ามืดตะเกียงตามทางในป่าจะเด่นขึ้นแทน',
        tip: 'ดูน้ำตอนสว่างก่อน แล้วกลับมาถ่ายเงาไฟ',
      },
      extras: [{ name: 'Path of 1000 Lights', meta: '25 ธ.ค.–3 ม.ค. 16:00–20:00 · รวมในบัตรเข้า' }],
  } },
  { day: 7, why: 'เมืองเก่าฝั่งตรงข้ามแม่น้ำ เดินจากที่พักได้ ใช้เมื่อเลือกอยู่ Interlaken ทั้งเช้า', walk: {
      id: 'unterseen',
      title: 'Unterseen + Höheweg',
      subtitle: 'จากสถานี West ข้ามแม่น้ำไปเมืองเก่า แล้วเดินริมน้ำไปทุ่งกลางเมือง',
      start: '10:55',
      marks: [
        ['10:55', 'ลงบัสที่ West'],
        ['11:05', 'เมืองเก่า Unterseen'],
        ['11:42', 'Höhematte · กลางวัน'],
        ['13:00', 'ดนตรีเริ่ม'],
        ['13:20', 'ถึง Happy Inn'],
      ],
      totals: { walk: 30, stay: 115, buffer: 5 },
      area: 'Interlaken',
      stops: [
        { name: 'Interlaken West', lat: 46.68263, lng: 7.85146, at: '10:55', walk: 0, stay: 0, imp: 'must', note: 'ลงบัสหน้าสถานี เดินข้ามสะพานแม่น้ำ Aare ไปทางเหนือ' },
        { name: 'Stadthausplatz · Unterseen', lat: 46.68693, lng: 7.84936, at: '11:05', walk: 10, stay: 25, imp: 'should', note: 'ลานกลางเมืองเก่า ศาลาว่าการกับบ้านหลังคาชันล้อมรอบ', lens: '16–35mm' },
        { name: 'Höhematte · Höheweg', lat: 46.68673, lng: 7.85774, at: '11:42', walk: 12, stay: 90, imp: 'must', note: 'กินกลางวันแถวนี้ เวที Touch the Mountains เริ่ม 13:00 ฟรี' },
        { name: 'Happy Inn Lodge', lat: 46.68371, lng: 7.85545, at: '13:20', walk: 8, stay: 0, imp: 'must', note: 'หยิบกระเป๋า แล้วเดินไปสถานี West 8 นาที' },
      ],
      story: {
        title: 'เมืองที่สร้างมาแข่งกับอาราม',
        text: 'Unterseen ก่อตั้งในปี 1279 ฝั่งตรงข้ามแม่น้ำจากอาราม Interlaken ขุนนางแถวนี้สร้างเมืองไว้คุมสะพานและถ่วงอำนาจของอาราม เมืองไหม้ใหญ่สองครั้ง ปี 1364 และ 1470 แล้ว Bern สร้างให้ใหม่โดยวางศาลาว่าการไว้กลางเมือง',
      },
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
