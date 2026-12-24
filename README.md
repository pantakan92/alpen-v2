# ALPEN v2

แอปคู่มือทริปสวิสและอัลซาส 26 ธ.ค. 2026 – 1 ม.ค. 2027 ติดตั้งบนมือถือได้ ใช้ออฟไลน์ได้

เว็บ: https://pantakan92.github.io/alpen-v2/

## พัฒนา

- `npm ci && npm run dev` เปิดในเครื่อง
- `npm test` ตรวจแผน ตารางรถ และการคำนวณ · `npm run build` สร้างไฟล์ใน `dist`
- push ขึ้น `main` แล้ว GitHub Actions ทดสอบ สร้าง และอัปเดตเว็บเอง (Settings > Pages > Source ต้องเป็น GitHub Actions)

## โครงสร้าง

- `src/data` แผน ตารางรถ สถานที่ เส้นทางเดิน แผนสำรอง
- `src/lib` การคำนวณ: `engine` ตอนนี้ต้องทำอะไร, `replan` ปรับเวลาเมื่อตกรถ, `sync` ส่งแผนข้ามเครื่องด้วยลิงก์หรือ QR, `path` ทางเดิน, `sbb` เวลารถสด, `weather` พยากรณ์จาก Open-Meteo คะแนน และลูกศรเทียบครั้งก่อน, `daylight` คิดเฉพาะช่วงที่เลือกและเทียบชั้นเมฆกับความสูงยอดเขา, `stay` เวลาที่เราอยู่จริงตามแผน, `heights` เมฆที่ความสูงของแต่ละจุดที่ไป, `stations` ค่าวัดจริงล่าสุดจากสถานี MeteoSwiss, `skybrief` สรุปประจำวันจากกฎ ไม่ใช้ AI, `skyplan` ที่ไหนฟ้าดีในแต่ละวันและต้องทำอะไรถ้าจะย้าย
- `src/screens` หน้าจอ: `Sync` ส่งและรับแผน, `Ready` เช็กความพร้อมของเครื่อง
- API key ของ AI ผู้ใช้ใส่เองในตั้งค่า เก็บในเครื่องนั้นเท่านั้น ห้าม commit

- `src/data/sights` จุดน่ามองนอกหน้าต่างรถไฟ (ชุดทดสอบคำนวณซ้ายขวาซ้ำจากพิกัด), `stories` เรื่องเล่าพร้อมที่มา, `briefs` รู้ก่อนถึง, `howto` บทเรียนมือใหม่
- `src/screens`: `Live` ค้นรถสด, `Finder` ส่องยอดเขาด้วยเข็มทิศ
- การเปลี่ยนหน้าใช้ View Transitions และภาพขยับตามเลื่อนใช้ scroll-driven animations เครื่องที่ไม่รองรับหรือปิดการเคลื่อนไหวไว้จะเห็นหน้าแบบนิ่ง

ข้อมูล: transport.opendata.ch, Open-Meteo (MeteoSwiss, DWD, ECMWF, NOAA), สถานีวัด MeteoSwiss (data.geo.admin.ch), OpenStreetMap contributors, รูปจาก Wikimedia Commons (เครดิตในแอป)
