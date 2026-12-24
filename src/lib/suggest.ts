import { days } from './days'
import { todayView, tripStatus } from './engine'
import { getState } from './store'
import { fmtClock } from './time'
import { regionOf } from './skysay'

/** Questions worth asking at this moment: before the flight, by a departure, on a mountain, in the evening. */
export function suggestions(now: number, about: number): string[] {
  const st = tripStatus(now), day = st.day
  if (!day) {
    const d = days()[about - 1]
    return [...(st.phase === 'pre' ? ['ต้องทำอะไรก่อนบิน', 'ไปสนามบินกี่โมง'] : []), 'วันไหนฟ้าดีสุดในทริป', 'ควรสลับวันไหม', `สรุปวันที่ ${d.n}`, `วันที่ ${d.n} ใส่เสื้อกี่ชั้นดี`, 'ปลั๊กไฟใช้แบบไหน', 'ซื้อของฝากอะไรดี']
  }
  const v = todayView(day, now, getState()), out: string[] = []
  const mountain = regionOf(day)?.kind === 'view'
  const left = v.target ? (v.target.leaveAt - now) / 60000 : Infinity
  const hour = Number(fmtClock(now).slice(0, 2))
  const evening = hour >= 18 || v.finished
  if (evening) out.push('พรุ่งนี้ต้องตื่นกี่โมง', 'พรุ่งนี้ใส่เสื้อกี่ชั้นดี', 'รอบสุดท้ายกลับที่พัก', 'สรุปพรุ่งนี้ให้แม่ฟัง')
  if (!v.finished) {
    if (left <= 45) out.push('รถคันต่อไปกี่โมง', 'ถ้าช้าไป 20 นาที ยังทันไหม', 'ห้องน้ำใกล้สุด')
    else out.push('ตอนนี้ต้องทำอะไร', 'อยู่ต่ออีก 30 นาทีได้ไหม')
    if (v.current?.depart || (v.next?.depart && left <= 45)) out.push('คันต่อไปนั่งฝั่งไหนวิวดี')
    if (v.current && !v.current.depart) out.push('ที่นี่มีอะไรน่าดู', 'ที่นี่ถ่ายรูปตรงไหนสวย')
    if (mountain && hour < 15) out.push('ตอนนี้ข้างบนหมอกลงไหม')
  }
  out.push('ห้องน้ำใกล้สุด', 'ตอนนี้คุณแม่เหนื่อย ทำไงดี', 'คืนนี้พักที่ไหน', '20 ฟรังก์กี่บาท')
  return [...new Set(out)].slice(0, 8)
}
