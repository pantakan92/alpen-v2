import type { PlanB } from './types'

export const PLAN_B: PlanB[] = [
  {
    id: 'B1',
    title: 'Thun + Spiez',
    when: 'ยอดเขาเมฆปิด แต่ในเมืองยังเดินได้',
    days: '28 · 30 ธ.ค.',
    bags: 'ไม่กระทบ (Thun/Spiez อยู่บนเส้นทางเดิม)',
    cost: 'รวมในพาส',
    impact: 'ข้ามวิวยอดเขาของวันนั้น ได้เมืองเก่าริมทะเลสาบและปราสาทแทน',
    steps: [
      ['09:00', 'Interlaken West → Thun (~30 นาที)'],
      ['09:30', 'เมืองเก่า Thun · Obere Hauptgasse ถนนสองชั้น'],
      ['10:30', 'Schloss Thun ปราสาทบนเนิน (รวมในพาส)'],
      ['12:00', 'กลางวันริมแม่น้ำ Aare'],
      ['13:30', 'Thun → Spiez เดินริมทะเลสาบ ดูปราสาท Spiez'],
      ['15:00', 'กลับเข้าแผนเดิม (รับกระเป๋า/ขึ้นรถตามวัน)'],
    ],
    links: [
      { label: 'Schloss Thun', q: 'Schloss Thun' },
      { label: 'Schloss Spiez', q: 'Schloss Spiez' },
    ],
    applies: [4, 5],
  },
  {
    id: 'B2',
    title: 'Iseltwald + Brienz',
    when: 'รถไฟภูเขาปิด แต่ทะเลสาบยังดี',
    days: '30 · 31 ธ.ค.',
    bags: 'ไม่กระทบ',
    cost: 'บัส/เรือรวมในพาส · ท่าเรือ Iseltwald ~CHF 5',
    impact: 'ข้าม Kleine Scheidegg หรือ Sulwald ได้หมู่บ้านแกะสลักไม้ริมทะเลสาบแทน',
    steps: [
      ['09:00', 'บัส 103 จาก Interlaken Ost → Iseltwald (~20 นาที)'],
      ['09:30', 'ท่าเรือ Iseltwald + คาบสมุทรเล็ก (ค่าเข้าท่า ~CHF 5)'],
      ['11:00', 'บัส/รถไฟ → Brienz'],
      ['11:30', 'Brienz หมู่บ้านแกะสลักไม้ · Brunngasse'],
      ['12:30', 'กลางวันริมทะเลสาบ'],
      ['14:30', 'กลับ Interlaken / เข้าแผนเดิม'],
    ],
    links: [
      { label: 'Iseltwald pier', q: 'Iseltwald Steg' },
      { label: 'Brienz Brunngasse', q: 'Brunngasse Brienz' },
    ],
    applies: [5, 6],
  },
  {
    id: 'B3',
    title: 'Bern ในร่ม',
    when: 'ฝนตกหนัก / พายุ',
    days: '26–29 · 31 ธ.ค.',
    bags: 'วันที่ 31 ไม่กระทบ · วันที่ 29: เก็บกระเป๋าที่ Bern แล้วไป Interlaken ตรง',
    cost: 'พิพิธภัณฑ์รวมในพาส',
    impact: 'วันที่ 26 ย้าย Mürren ไปวันที่ 31 ได้ (B13) · วันที่ 28 จะข้าม Oeschinensee · วันที่ 31 ข้าม Iseltwald กับ Sulwald',
    steps: [
      ['10:00', 'Bern Historical Museum + Einstein Museum (อาคารเดียวกัน)'],
      ['12:30', 'กลางวันใต้ซุ้มโค้งเมืองเก่า'],
      ['14:00', 'Zentrum Paul Klee (บัส 12)'],
      ['16:30', 'กลับเมือง · วันที่ 29 รับกระเป๋า → Interlaken'],
    ],
    links: [
      { label: 'Bernisches Historisches Museum', q: 'Bernisches Historisches Museum' },
      { label: 'Zentrum Paul Klee', q: 'Zentrum Paul Klee' },
    ],
    applies: [1, 2, 3, 4, 6],
  },
  {
    id: 'B4',
    title: 'Blausee + Thun',
    when: 'กระเช้า Oeschinensee ปิด (ลมแรง)',
    days: '28 ธ.ค. เท่านั้น',
    bags: 'ไม่กระทบ คืนนี้ยังนอน Bern',
    cost: 'รวมในพาส + Blausee ~CHF 11',
    impact: 'ข้าม Oeschinensee ยังได้ Blausee ตอนไฟเปิด',
    steps: [
      ['08:39', 'Bern → Thun ถึง 09:00 · เมืองเก่า + ปราสาท'],
      ['12:30', 'Thun → Frutigen'],
      ['14:15', 'บัส 230 → Blausee'],
      ['14:30', 'Blausee · สีน้ำตอนสว่าง'],
      ['16:00', 'Path of 1000 Lights'],
      ['18:08', 'บัส 230 → Frutigen → Bern ถึง 19:22'],
    ],
    links: [
      { label: 'Blausee', q: 'Blausee Naturpark' },
      { label: 'Schloss Thun', q: 'Schloss Thun' },
    ],
    applies: [4],
  },
  {
    id: 'B5',
    title: 'วันพักผ่อน',
    when: 'เหนื่อยสะสม / มีคนไม่สบาย',
    days: '30 · 31 ธ.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'รวมในพาส',
    impact: 'ข้ามภูเขาของวันนั้น ได้นอนพักและเดินเมืองช้า ๆ',
    steps: [
      ['30 ธ.ค.', 'Interlaken: Höhematte · Unterseen เมืองเก่า · คาเฟ่ · Magic Park'],
      ['30 ธ.ค.', 'หรือไป Grindelwald ไป-กลับ (36 นาทีต่อเที่ยว) นั่งคาเฟ่ดู Eiger'],
      ['31 ธ.ค.', 'Lauterbrunnen สั้น ๆ (น้ำตก Staubbach) แล้วกลับ Interlaken ราวเที่ยง'],
      ['31 ธ.ค.', 'งีบบ่ายที่ Happy Inn แล้วออกไปกินมื้อส่งท้ายปี'],
    ],
    links: [
      { label: 'Unterseen Altstadt', q: 'Unterseen Stadthausplatz' },
      { label: 'น้ำตก Staubbach', q: 'Staubbachfall, Lauterbrunnen' },
    ],
    applies: [5, 6],
  },
  {
    id: 'B6',
    title: 'Niederhorn เลื่อนหิมะ',
    when: 'เช้าวันที่ 1 ฟ้าเปิด หรืออยากเลื่อนหิมะอีกรอบ',
    days: '30 ธ.ค. · 1 ม.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'กระเช้าขึ้นลงมีพาสราว CHF 15.10 + ค่าเช่าเลื่อน',
    impact: 'ข้าม Luzern ได้วิวทะเลสาบ Thun กับสามยอดแทน',
    steps: [
      ['08:20', 'เช็กเอาต์ ฝากกระเป๋าที่ Happy Inn · ดูว่ากระเช้าและทางเลื่อนเปิด'],
      ['09:05', 'บัส 101 Interlaken West → Beatenberg Station ถึง 09:37'],
      ['09:45', 'เช่าเลื่อน ขึ้นกระเช้าไป Niederhorn 1,950 ม. ชมวิวก่อน'],
      ['10:45', 'เลื่อนลง Vorsass 3 กม. ทางสำหรับมือใหม่ แล้วนั่งกระเช้าลง ใครไม่เล่นนั่งกระเช้าลงตรง'],
      ['12:23', 'บัส 101 กลับ Interlaken West ถึง 12:54'],
      ['13:30', 'หยิบกระเป๋าที่ Happy Inn'],
      ['14:04', 'IC 81 ไปสนามบิน ถึง 16:14 · เช็กอินก่อน 17:35 · เครื่องออก 20:35'],
    ],
    links: [
      { label: 'Niederhorn', q: 'Niederhornbahn Beatenberg' },
      { label: 'Vorsass', q: 'Vorsass Beatenberg' },
    ],
    applies: [5, 7],
  },
  {
    id: 'B7',
    title: 'Isenfluh + Sulwald',
    when: 'อยากเห็นสามยอดแบบคนน้อย หรือเลื่อนหิมะทางป่า',
    days: '30 ธ.ค. · 1 ม.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'บัส 142 รวมในพาส · กระเช้าไปกลับ CHF 16 ขึ้นอย่างเดียว 10 · เลื่อน CHF 7',
    impact: 'ข้ามที่เที่ยวเดิมของวันนั้น ได้หมู่บ้านเงียบตรงข้าม Eiger Mönch Jungfrau แทน',
    steps: [
      ['09:57', 'บัส 105 จาก Interlaken West → รถไฟ → บัส 142 ถึง Isenfluh 10:47'],
      ['11:00', 'กระเช้าแดงเล็กขึ้น Sulwald 5 นาที ออกทุก 15 นาที · ถามที่สถานีว่าทางเลื่อนเปิดไหม'],
      ['11:10', 'ชมวิวและกินกลางวันที่ Sulwald Stübli เปิดทุกวันตั้งแต่ 26 ธ.ค.'],
      ['12:10', 'เลื่อนลง Isenfluh ราว 4 กม. ทางถนนป่า คนที่ไม่เล่นนั่งกระเช้าลง'],
      ['13:13', 'บัส 142 กลับ ถึง Interlaken West 14:01 · พลาดแล้วรอถึง 15:13 คันสุดท้าย 17:13'],
    ],
    links: [
      { label: 'กระเช้า Isenfluh–Sulwald', q: 'Luftseilbahn Isenfluh-Sulwald' },
      { label: 'Sulwald Stübli', q: 'Sulwald Stübli' },
    ],
    applies: [5, 7],
  },
  {
    id: 'B8',
    title: 'Männlichen ลงทาง Wengen',
    when: 'ฟ้าเปิด อยากได้วิวสามยอดกว้างสุดแบบเดินน้อย',
    days: '30 · 31 ธ.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'ขึ้น Grindelwald ลง Wengen มีพาสราว CHF 33.50',
    impact: 'ข้าม Kleine Scheidegg หรือ Sulwald ของวันนั้น ยังได้เดินหมู่บ้าน Wengen',
    steps: [
      ['08:57', 'บัส 105 จาก Interlaken West → รถไฟลง Grindelwald Terminal → กอนโดลา ถึง Männlichen 10:01'],
      ['10:10', 'Royal Walk เดินขึ้นยอด 2,343 ม. ราว 30–40 นาทีต่อเที่ยว ใครไม่อยากเดินชมวิวหน้าสถานีได้เลย'],
      ['11:40', 'กลางวันที่ Berghaus Männlichen ข้างสถานี'],
      ['12:45', 'กระเช้าลง Wengen ออกทุก 15 นาที แล้วเดินหมู่บ้าน'],
      ['14:11', 'รถไฟ Wengen → Interlaken West ถึง 15:01 มีทุก 30 นาที'],
    ],
    links: [
      { label: 'สถานี Männlichen', q: 'Männlichen Bergstation' },
      { label: 'Royal Walk', q: 'Royal Walk Männlichen' },
    ],
    applies: [5, 6],
  },
  {
    id: 'B9',
    title: 'Grindelwald First',
    when: 'ฟ้าเปิด อยากเดินสะพานริมผา หรือทะเลสาบหิมะ',
    days: '30 · 31 ธ.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'กอนโดลาไปกลับมีพาส CHF 38 รวม Cliff Walk',
    impact: 'ข้าม Kleine Scheidegg หรือ Sulwald ของวันนั้น ได้ผา Eiger จากฝั่งตรงข้ามแทน',
    steps: [
      ['08:57', 'บัส 105 จาก Interlaken West → รถไฟ → บัส 122 → กอนโดลา ถึง First 10:18'],
      ['10:30', 'First Cliff Walk สะพานเลียบผา ราว 20 นาที เปิดเมื่อกอนโดลาเปิดและอากาศไม่แรง'],
      ['11:15', 'กลางวันบนยอด · ใครแรงดีเดินไป Bachalpsee ราว 1 ชม.ต่อเที่ยว ช่วงแรกชัน'],
      ['13:00', 'กอนโดลาลง Grindelwald 25 นาที · เที่ยวลงสุดท้ายราว 16:15'],
      ['13:47', 'รถไฟ Grindelwald → Interlaken West ถึง 14:31 มีทุก 30 นาที'],
    ],
    links: [
      { label: 'สถานีกอนโดลา First', q: 'Firstbahn Grindelwald' },
      { label: 'First Cliff Walk', q: 'First Cliff Walk' },
    ],
    applies: [5, 6],
  },
  {
    id: 'B10',
    title: 'Schilthorn + Birg',
    when: 'Mürren อยู่ในเมฆ แต่กล้องบนยอดเห็นแดด',
    days: '30 · 31 ธ.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'ถึง Mürren รวมในพาส · ขึ้นยอดไปกลับมีพาส CHF 45.70',
    impact: 'ได้วิวจาก 2,970 ม. แล้วยังเดิน Mürren ต่อได้',
    steps: [
      ['08:20', 'เปิดกล้อง Schilthorn ก่อน ถ้าขาวทั้งภาพให้ไปแผนอื่น'],
      ['08:57', 'บัส 105 จาก Interlaken West → รถไฟ → บัส 141 → กระเช้า ถึง Schilthorn 10:15'],
      ['10:20', 'ชมวิวบนยอด Piz Gloria'],
      ['11:20', 'ลงแวะ Birg · Thrill Walk ทางเหล็กริมผา ข้ามได้ถ้ากลัวความสูง'],
      ['12:15', 'กลางวันและเดินหมู่บ้าน Mürren'],
      ['14:21', 'กระเช้าจาก Mürren → Interlaken West ถึง 15:31 มีทุก 30 นาที'],
    ],
    links: [
      { label: 'Piz Gloria', q: 'Piz Gloria, Schilthorn' },
      { label: 'Birg Thrill Walk', q: 'Thrill Walk Birg' },
    ],
    applies: [5, 6],
  },
  {
    id: 'B11',
    title: 'ถ้ำ St. Beatus',
    when: 'ฝนหรือหิมะตกหนัก ภูเขาปิดหมด',
    days: '30 · 31 ธ.ค. · 1 ม.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'บัส 21 รวมในพาส · ค่าเข้าถ้ำ CHF 22 จ่ายเอง',
    impact: 'ข้ามวิวภูเขาของวันนั้น ได้ถ้ำหินย้อยริมทะเลสาบ Thun ห่างเมือง 17 นาที',
    steps: [
      ['10:16', 'บัส 21 Interlaken West → Beatushöhlen ถึง 10:33'],
      ['10:45', 'เดินขึ้นปากถ้ำ 5–10 นาที · ในถ้ำราว 1 ชม. บันได 297 ขั้น อุ่นคงที่ 8–10° คุณแม่รอที่ร้านอาหารได้'],
      ['12:05', 'กลางวันที่ร้านหน้าถ้ำ'],
      ['13:33', 'บัส 21 กลับ Interlaken West ถึง 13:50'],
    ],
    links: [{ label: 'St. Beatus-Höhlen', q: 'St. Beatus-Höhlen, Sundlauenen' }],
    applies: [5, 6, 7],
  },
  {
    id: 'B12',
    title: 'บ่ายหิมะที่ Lauterbrunnen',
    when: 'หิมะตกสวย หรือกระเช้าหยุดหลังจากเราขึ้นรถไป Lauterbrunnen แล้ว',
    days: '31 ธ.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'รวมในพาส',
    impact: 'เช้าไป Iseltwald เหมือนเดิม ข้าม Sulwald ได้โบสถ์กับน้ำตก Staubbach แทน',
    steps: [
      ['08:57', 'เช้าตามแผนเดิม บัส 103 จาก West ไป Iseltwald'],
      ['10:50', 'บัส 103 กลับ Interlaken Ost ถึง 11:04'],
      ['11:34', 'รถไฟชานชาลา 2A ไป Lauterbrunnen ถึง 11:56'],
      ['12:00', 'กินกลางวันแถวสถานี'],
      ['13:00', 'เดินถนนหมู่บ้านไปโบสถ์ ถ่ายโบสถ์กับน้ำตก'],
      ['13:40', 'น้ำตก Staubbach ดูจากทางเดิน ไม่ยืนใต้ผา'],
      ['14:31', 'รถไฟกลับ แล้วต่อบัส 105 ถึง Interlaken West 15:01 มีทุก 30 นาที'],
      ['15:15', 'พักที่ Happy Inn'],
    ],
    links: [
      { label: 'น้ำตก Staubbach', q: 'Staubbachfall, Lauterbrunnen' },
      { label: 'โบสถ์ Lauterbrunnen', q: 'Reformierte Kirche Lauterbrunnen' },
    ],
    applies: [6],
  },
  {
    id: 'B13',
    title: 'ย้าย Mürren มาวันที่ 31',
    when: 'วันที่ 26 ขาวทั้งวัน แต่วันที่ 31 ฟ้าเปิด',
    days: '31 ธ.ค.',
    bags: 'ไม่กระทบ กระเป๋าอยู่ที่ Happy Inn',
    cost: 'ถึง Mürren รวมในพาส · รถราง Allmendhubel มีพาสราว CHF 8',
    impact: 'ข้าม Iseltwald และ Sulwald ได้ Mürren, Allmendhubel และ Gimmelwald แทน',
    steps: [
      ['08:04', 'Interlaken Ost → Lauterbrunnen ถึง 08:26'],
      ['08:40', 'กระเช้าขึ้น Grütschalp แล้วต่อรถไฟเลียบผา ถึง Mürren ราว 09:00'],
      ['09:15', 'เดินหมู่บ้าน แล้วขึ้น Allmendhubel ถ้าฟ้าเปิด'],
      ['12:00', 'กลางวันใน Mürren'],
      ['13:30', 'กระเช้าลง Gimmelwald เดินหมู่บ้านครึ่งชั่วโมง'],
      ['14:58', 'กระเช้าลง Stechelberg ต่อบัส 141 กลับ Lauterbrunnen'],
      ['16:01', 'รถไฟกลับ ถึง Interlaken Ost 16:24'],
    ],
    links: [
      { label: 'Mürren', q: 'Mürren BLM' },
      { label: 'Gimmelwald', q: 'Gimmelwald Schilthornbahn' },
    ],
    applies: [6],
  },
  {
    id: 'B14',
    title: 'ไปสนามบินผ่าน Bern',
    when: 'ฝนหรือหิมะหนัก สาย Brünig หยุด หรือไม่อยากเสี่ยงต่อรถ',
    days: '1 ม.ค.',
    bags: 'ถือไปด้วย ฝากตู้ใหญ่ที่สถานี Bern แล้วหยิบก่อนขึ้นรถ',
    cost: 'รวมในพาส + ค่าตู้ฝาก',
    impact: 'ข้าม Luzern ได้เดินใต้ซุ้มโค้งที่ Bern และนั่งขบวนตรงถึงสนามบิน',
    steps: [
      ['09:30', 'มื้อเช้าสาย ๆ แล้วเช็กเอาต์ก่อน 10:00'],
      ['10:04', 'IC 81 จาก Interlaken West ถึง Bern ราว 11:00'],
      ['11:20', 'ฝากกระเป๋า เดินใต้ซุ้มโค้งไปหอนาฬิกา กินกลางวันแถวสถานี'],
      ['14:40', 'กลับสถานีหยิบกระเป๋า'],
      ['15:02', 'IC 81 จาก Bern ขบวนตรง ถึงสนามบิน 16:14 · เช็กอินก่อน 17:35'],
    ],
    links: [
      { label: 'Zytglogge', q: 'Zytglogge, Bern' },
      { label: 'ตู้ฝากสถานี Bern', q: 'Schliessfächer Bahnhof Bern' },
    ],
    applies: [7],
  },
  {
    id: 'B15',
    title: 'ตื่นสาย ไป Luzern รอบ 11:04',
    when: 'ตื่นสาย เหนื่อย หรือพลาดรถเช้า',
    days: '1 ม.ค.',
    bags: 'ถือไป Luzern เลย ฝากตู้ครั้งเดียว',
    cost: 'รวมในพาส + ค่าตู้ฝาก',
    impact: 'ข้าม Zürich ยังได้สะพานไม้กับเมืองเก่า Luzern',
    steps: [
      ['09:30', 'มื้อเช้า แล้วเช็กเอาต์ก่อน 10:00'],
      ['10:30', 'รถไฟหรือบัสจาก West ไป Interlaken Ost ดูรอบในแอปเช้านั้น'],
      ['11:04', 'Luzern–Interlaken Express ชานชาลา 4 ถึง Luzern ราว 12:55 นั่งขวา'],
      ['13:10', 'ฝากกระเป๋า เดินสะพานไม้กับเมืองเก่า'],
      ['14:35', 'รถตรงจาก Luzern ถึงสนามบิน 15:44 หรือรอ 15:35 ถึง 16:44'],
    ],
    links: [{ label: 'Kapellbrücke', q: 'Kapellbrücke, Luzern' }],
    applies: [7],
  },
  {
    id: 'B16',
    title: 'ไป Zürich ตรง ๆ ไม่ผ่าน Luzern',
    when: 'สายไป Luzern มีปัญหา หรือเช้านั้นลมแรงแล้ว',
    days: '1 ม.ค.',
    bags: 'ถือไปด้วย ฝากตู้ที่ Zürich HB ครั้งเดียว',
    cost: 'รวมในพาส + ค่าตู้ฝาก',
    impact: 'ข้าม Luzern ได้เวลาใน Zürich ตอนลมยังไม่แรง และอยู่ใกล้สนามบินตั้งแต่เที่ยง',
    steps: [
      ['09:35', 'เช็กเอาต์ เดินไป Interlaken West'],
      ['10:04', 'IC 81 ชานชาลา 1 ขบวนตรง ถึง Zürich HB 11:58'],
      ['12:10', 'ฝากกระเป๋า กินกลางวันในสถานี'],
      ['13:00', 'Lindenhof แล้วเดินลงไปสะพาน Münsterbrücke'],
      ['14:00', 'รถรางจาก Helmhaus กลับสถานี เข้าพิพิธภัณฑ์แห่งชาติ เปิดถึง 17:00'],
      ['15:44', 'รถไปสนามบิน ถึง 15:54'],
    ],
    links: [{ label: 'Lindenhof', q: 'Lindenhof, Zürich' }, { label: 'พิพิธภัณฑ์แห่งชาติ', q: 'Landesmuseum Zürich' }],
    applies: [7],
  },
]

/** Approximate activity times, not confirmed public transport departures. */
export function planStepsForDay(plan: PlanB, n: number): PlanB['steps'] {
  if (!plan.applies.includes(n)) return []
  if (plan.id === 'B5') return n === 5 ? [
    ['09:30', 'พักผ่อนที่ Interlaken · เดิน Höhematte และ Unterseen ตามแรง'],
    ['12:00', 'กลางวันและคาเฟ่'],
    ['15:00', 'พักที่โรงแรม หรือเดินเมืองต่อ'],
  ] : [
    ['09:30', 'ตื่นสาย · Lauterbrunnen แบบสั้น ๆ หากมีแรง'],
    ['12:30', 'กลับ Interlaken กินกลางวัน'],
    ['14:00', 'พักที่ Happy Inn · งีบก่อนคืนปีใหม่'],
    ['18:30', 'มื้อเย็นส่งท้ายปี แล้วเดิน Höheweg'],
  ]
  const steps = plan.steps.map(([t, v]): [string, string] => [t, v])
  if (plan.id === 'B1' && n === 4) {
    steps[0] = ['09:00', 'Bern → Thun ราว 20 นาที มีรถทุกครึ่งชั่วโมง']
    steps[1] = ['10:00', 'เมืองเก่า Thun · Obere Hauptgasse']
    steps[steps.length - 1] = ['15:00', 'กลับ Bern ราว 30 นาที · แพ็กกระเป๋า พรุ่งนี้ออก 06:45']
  }
  // the same morning as the plan; the ways part at Interlaken Ost, 11:33 to Brienz, 11:34 to Lauterbrunnen
  if (plan.id === 'B2' && n === 6) return [
    ['08:57', 'บัส 103 จาก Interlaken West ป้าย D ถึง Iseltwald 09:21'],
    ['09:21', 'ท่าน้ำและปลายแหลม'],
    ['10:50', 'บัส 103 กลับ Interlaken Ost ถึง 11:04'],
    ['11:33', 'รถไฟชานชาลา 4 ไป Brienz ถึง 11:53 · รอบถัดไป 12:04 ถึง 12:21'],
    ['12:00', 'กลางวันที่ร้านที่เปิด วันนี้ร้านปิดเร็ว'],
    ['13:15', 'เดินริมทะเลสาบ แล้วเข้า Brunngasse ถนนบ้านไม้แกะสลัก'],
    ['14:37', 'รถไฟกลับ ต่อที่ Ost ถึง Interlaken West 15:03 · รอบถัดไป 15:02 ถึง 15:32'],
    ['18:30', 'มื้อเย็นส่งท้ายปี แล้วเดิน Höheweg'],
  ]
  if (plan.id === 'B3' && n === 6) return [
    ['09:04', 'Interlaken West → Bern ราว 1 ชม.'],
    ['10:15', 'พิพิธภัณฑ์ Bern และ Einstein รวมในพาส เช็กเว็บก่อนว่าวันที่ 31 เปิดกี่โมง'],
    ['12:30', 'กลางวันใต้ซุ้มโค้งเมืองเก่า'],
    ['14:00', 'เดินใต้ซุ้มโค้งต่อ แวะซื้อของก่อนร้านปิด'],
    ['15:34', 'Bern → Interlaken West ดูรอบจริงที่จอ ราว 1 ชม.'],
    ['18:30', 'มื้อเย็นส่งท้ายปี แล้วเดิน Höheweg'],
  ]
  if (plan.id === 'B3' && n === 1) steps.unshift(['08:00', 'ถึง ZRH · ผ่าน ตม. รับกระเป๋า นั่งรถตรงไป Bern · ฝากกระเป๋าก่อนเที่ยว'])
  if (plan.id === 'B3' && n === 1) steps[1] = ['11:30', steps[1][1]]
  if (plan.id === 'B3' && n === 2) steps.unshift(['08:30', 'เช็กเอาต์ Bern · ฝากกระเป๋าในสถานีก่อนเที่ยว'])
  if (plan.id === 'B3') steps[steps.length - 1] = ['16:30', n === 2 ? 'รับกระเป๋า → Interlaken West · เช็กอิน Happy Inn' : 'กลับที่พัก Bern · รับกระเป๋าหากฝากไว้']
  if (plan.id === 'B6' && n === 5) {
    steps.shift()
    steps.splice(-2, 2, ['13:30', 'บ่ายว่าง · Unterseen หรือพักที่ Happy Inn'])
  }
  // the first of January ends at the airport: everything an hour or two earlier, back for the 14:04
  if (plan.id === 'B7' && n === 7) return [
    ['07:30', 'เช็กเอาต์ ฝากกระเป๋าที่ Happy Inn'],
    ['07:57', 'บัส 105 จาก Interlaken West → รถไฟ → บัส 142 ถึง Isenfluh 08:47'],
    ['09:00', 'กระเช้าขึ้น Sulwald ชมวิวเช้า ร้านเปิด 09:00'],
    ['10:15', 'เลื่อนลง หรือนั่งกระเช้าลง ถึง Isenfluh ก่อน 11:05'],
    ['11:13', 'บัส 142 กลับ ถึง Interlaken West 12:01 · ห้ามพลาด คันถัดไป 13:13 ถึง 14:01 ไม่ทันรับกระเป๋า'],
    ['13:30', 'หยิบกระเป๋าที่ Happy Inn'],
    ['14:04', 'IC 81 ไปสนามบิน ถึง 16:14 · เครื่องออก 20:35'],
  ]
  if (plan.id === 'B11' && n === 7) {
    steps.unshift(['09:30', 'เช็กเอาต์ ฝากกระเป๋าที่ Happy Inn · ถ้ำเปิดตามตารางวันศุกร์ เช็กเว็บอีกทีว่าวันปีใหม่ไม่ปิด'])
    steps.splice(-2, 2, ['11:55', 'ออกจากถ้ำ ของว่างที่ร้านหน้าถ้ำ'], ['12:33', 'บัส 21 กลับ Interlaken West ถึง 12:50'], ['13:30', 'หยิบกระเป๋าที่ Happy Inn'], ['14:04', 'IC 81 ไปสนามบิน ถึง 16:14 · เครื่องออก 20:35'])
  }
  if ([7, 8, 9, 10, 11, 12, 13].includes(Number(plan.id.slice(1))) && n === 6) steps.push(['18:30', 'มื้อเย็นส่งท้ายปี แล้วเดิน Höheweg'])
  return steps
}

export const SWAPS: { title: string; text: string }[] = [
  { title: '30 ↔ 31 (Kleine Scheidegg ↔ Sulwald)', text: 'สลับได้อิสระ เพราะนอน Interlaken ทั้งสามคืน วันไหนฟ้าดีกว่าให้ไป Kleine Scheidegg' },
  { title: '26 → 31 (ย้าย Mürren)', text: 'ถ้าวันที่ 26 ขาวทั้งวัน อยู่ Bern (B3) แล้วไป Mürren วันที่ 31 แทน Sulwald (B13) กดเลือกเองในหน้าวัน แอปไม่ย้ายให้' },
  { title: '1 ม.ค. Luzern ↔ Niederhorn', text: 'ฟ้าปิดไป Luzern ตามแผน ฟ้าเปิดและลมสงบไปเลื่อนหิมะที่ Niederhorn (แผน B6) แล้วขึ้นขบวนตรง 14:04 ไปสนามบิน ข้าม Luzern' },
]

export const SKY_RULES: { sky: string; action: string; tone: 'go' | 'wait' | 'swap' }[] = [
  { sky: 'ยอดเขาฟ้าใสทั้งภาพ', action: 'ไปตามแผน', tone: 'go' },
  { sky: 'เมฆบางส่วน ยอดโผล่เป็นช่วง', action: 'ไปได้ ดูกล้องทุกชั่วโมง', tone: 'go' },
  { sky: 'หมู่บ้านมีหมอก แต่ยอดใส', action: 'ไป (ทะเลหมอก!)', tone: 'go' },
  { sky: 'ขาวทั้งภาพ แต่พยากรณ์ดีขึ้น', action: 'เที่ยวหมู่บ้านก่อน เช็กใหม่ 11:00', tone: 'wait' },
  { sky: 'ปิดทั้งวัน', action: 'สลับวัน หรือแผน B', tone: 'swap' },
  { sky: 'รถไฟ/กระเช้าหยุดวิ่ง', action: 'ใช้แผน B ของวันนั้น', tone: 'swap' },
]

export const WHAT_IF: { q: string; a: string; icon: string }[] = [
  { icon: 'train', q: 'ขึ้นรถไฟผิดขบวน', a: 'ลงสถานีถัดไป เปิดแอป SBB ค้นจากตำแหน่งปัจจุบัน พาสใช้ได้ทุกขบวนในสวิส (ยกเว้นรถภูเขาบางช่วงและฝรั่งเศส) ไม่ต้องตกใจ' },
  { icon: 'split', q: 'ขึ้นตู้ผิดส่วนที่ Zweilütschinen', a: 'ลงที่ Zweilütschinen หรือสถานีถัดไป แล้วนั่งกลับมาต่อตู้ที่ถูก รถวิ่งทุก 30 นาที' },
  { icon: 'locker', q: 'ตู้ล็อกเกอร์เต็ม', a: 'Bern: วางที่ Airbnb ได้ · Zermatt: เคาน์เตอร์ฝากของในสถานี CHF 12 ต่อใบ' },
  { icon: 'key', q: 'ตู้เปิดไม่ออก', a: 'เปิดรูปใบเสร็จ/รหัสที่ถ่ายไว้ แล้วไปเคาน์เตอร์ SBB (ป้าย Reisezentrum / Info)' },
  { icon: 'battery', q: 'มือถือแบตหมด', a: 'ใช้พาสกระดาษ + พาสปอร์ต · เก็บพาวเวอร์แบงก์ในเสื้อด้านใน (หนาวทำแบตลดไว) · แอปนี้ทำงานออฟไลน์' },
  { icon: 'wifi', q: 'ไม่มีอินเทอร์เน็ต', a: 'ใช้แผนที่ออฟไลน์ใน Google Maps · ดูจอในสถานี · สถานีใหญ่มี Wi-Fi ฟรี (SBB-FREE)' },
  { icon: 'food', q: 'ร้านอาหารเต็ม/ปิด', a: 'ร้านในสถานี Coop Pronto · Migrolino · avec เปิดทุกวันรวมวันหยุด' },
  { icon: 'users', q: 'พลัดหลงกัน', a: 'อยู่กับที่ ห้ามเดินหา · นัดหน้าเคาน์เตอร์ขายตั๋วของสถานีที่เพิ่งลง · ถ้าอยู่คนละขบวน ลงสถานีถัดไปแล้วรอที่เคาน์เตอร์' },
  { icon: 'bag', q: 'ลืมของบนรถไฟ', a: 'แจ้งเคาน์เตอร์ SBB หรือในแอป SBB (Lost property) โดยเร็ว บอกเวลา/ขบวน/ตู้' },
  { icon: 'pill', q: 'ไม่สบาย', a: 'ร้านขายยากากบาทสีเขียว Apotheke/Pharmacie · ฉุกเฉินโทร 144 (สวิส) / 15 (ฝรั่งเศส) · ปวดหัวบนยอดสูงให้ลงที่ต่ำทันที' },
]

export const MISSED: { day: number; dep: string; label: string; next: string }[] = [
  { day: 1, dep: '10:34', label: 'Bern → Interlaken Ost', next: '11:04 ถึง Mürren 12:54 ยังครบ · 12:04 ถึง 13:54 ตัด Allmendhubel' },
  { day: 1, dep: '14:58', label: 'Mürren → Lauterbrunnen', next: 'มีทุก 15 นาที 15:13 · 15:28' },
  { day: 1, dep: '16:31', label: 'Lauterbrunnen → Bern', next: '17:01 ถึง 18:25 · 17:31 ถึง 18:56' },
  { day: 2, dep: '18:03', label: 'Zermatt → Visp', next: '18:33 ถึง Interlaken West 20:53 · 19:03 ถึง 21:25' },
  { day: 3, dep: '18:23', label: 'TER Colmar → Basel', next: '19:23 ถึง Bern 21:26 · ถามเจ้าหน้าที่ SNCF ว่าตั๋วใช้รอบถัดไปได้ไหม · Basel → Bern ทุก 30 นาที' },
  { day: 4, dep: '14:14', label: 'Kandersteg → Bern', next: '15:14 ถึง 16:22 แล้วบัส 15 ตรงไป Rosengarten' },
  { day: 5, dep: '08:53', label: 'Interlaken West → Ost', next: '09:23 ถึง Grindelwald 10:10 ยังทันรถขึ้นเขา 11:15' },
  { day: 5, dep: '15:11', label: 'Wengen → Interlaken Ost', next: '15:41 ถึง 16:24 · 16:11 ถึง 16:54' },
  { day: 6, dep: '08:57', label: 'บัส 103 → Iseltwald', next: '09:27 ถึง 09:51 ยังกลับ 10:50 ได้' },
  { day: 6, dep: '10:50', label: 'Iseltwald → Interlaken Ost', next: '11:25 ถึง 11:47 กินกลางวันที่ Ost แล้วขึ้น 13:04 ต่อบัส 13:35' },
  { day: 6, dep: '12:05', label: 'บัส 142 → Isenfluh', next: '13:35 ถึง 13:47 แล้วกลับ 16:13' },
  { day: 6, dep: '15:13', label: 'Isenfluh → Interlaken West', next: '16:13 ถึง 17:01 · 17:13 ถึง 18:01 คันสุดท้าย' },
  { day: 7, dep: '08:44', label: 'Interlaken West → Ost', next: '08:53 ถึง 08:59 เหลือ 5 นาที ไม่ทันให้ขึ้น 10:04' },
  { day: 7, dep: '09:04', label: 'Interlaken Ost → Luzern', next: '10:04 ถึง 11:55 ข้ามสิงโตหิน ที่เหลือตามแผน' },
  { day: 7, dep: '14:09', label: 'Luzern → Zürich HB', next: '14:35 ชานชาลา 5 นั่งยาวถึงสนามบิน 15:44' },
  { day: 7, dep: '17:04', label: 'Zürich HB → สนามบิน', next: '17:08 ถึง 17:21 · 17:14 ถึง 17:24 · 17:16 ถึง 17:29 คันสุดท้ายที่ทัน 17:35' },
]

/** reasons shown in the "แผนไม่เป็นไปตามคาด" sheet */
export const OFF_PLAN = [
  { id: 'missed', label: 'ตกรถ', icon: 'train' },
  { id: 'slow', label: 'ช้ากว่าแผน', icon: 'clock' },
  { id: 'toilet', label: 'หาห้องน้ำ', icon: 'toilet' },
  { id: 'hungry', label: 'หิว', icon: 'food' },
  { id: 'lost', label: 'พลัดหลงกัน', icon: 'lost' },
  { id: 'tired', label: 'เหนื่อย', icon: 'battery' },
  { id: 'cold', label: 'หนาวมาก', icon: 'snow' },
  { id: 'sky', label: 'ฟ้าปิด / เมฆหนา', icon: 'cloud' },
  { id: 'rain', label: 'ฝน/หิมะหนัก', icon: 'rain' },
  { id: 'closed', label: 'ทาง/กระเช้าปิด', icon: 'ban' },
  { id: 'bags', label: 'ฝากกระเป๋าไม่ได้', icon: 'bags' },
  { id: 'home', label: 'กลับที่พักเดี๋ยวนี้', icon: 'home' },
] as const

export type OffPlanId = (typeof OFF_PLAN)[number]['id']

/** No free locker on a moving day: what to do instead (the same fallbacks as in the day's own steps). */
export const NO_LOCKER: Record<number, { th: string; stay?: string }> = {
  1: { th: 'โฮสต์ยืนยันแล้วว่าวางกระเป๋าก่อนเช็กอินได้ ถ้าเข้าไม่ได้ให้ใช้ตู้ใหญ่ในสถานี Bern แล้วขึ้นรอบ 11:04', stay: 'bern' },
  2: { th: 'ใช้เคาน์เตอร์ฝากของในสถานี Zermatt CHF 12 ต่อใบ ถามเวลาปิดก่อนฝาก เพราะเรารับคืนราว 17:35' },
  7: { th: 'ตู้ที่ Luzern เต็ม ให้ผลัดกันเฝ้ากระเป๋าหน้าสถานี หรือขึ้น 14:35 ไปสนามบิน' },
}
