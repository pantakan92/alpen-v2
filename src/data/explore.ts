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
