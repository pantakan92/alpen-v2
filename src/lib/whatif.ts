import type { Day } from '../data'
import { baseEvents, timedEvents, todayView, tripStatus, type TimedEvent } from './engine'
import { nextService } from './replan'
import type { Reply } from './reply'
import { getState, type Adjust } from './store'
import { fmtClock } from './time'

const MIN = 60000
/** Minutes named in a question: "40 นาที", "ครึ่งชั่วโมง", "ชั่วโมงครึ่ง", "2 ชม." */
export function minutesIn(q: string): number | null {
  const m = q.match(/(\d+)\s*(นาที|min|น\.)/), h = q.match(/(\d+(?:\.5)?)\s*(ชั่วโมง|ชม)/)
  if (h) return Math.round(Number(h[1]) * 60) + (m ? Number(m[1]) : /ครึ่ง/.test(q) ? 30 : 0)
  if (m) return Number(m[1])
  if (/ครึ่ง\s*(ชั่วโมง|ชม)/.test(q)) return 30
  if (/(ชั่วโมง|ชม\.?)ครึ่ง/.test(q)) return 90
  return /ชั่วโมง|ชม\.?/.test(q) ? 60 : null
}
const words = (s: string) => s.toLowerCase().match(/[a-zü]{4,}/g) ?? []

/** The stop of the day a question is about: named, else where we are, else the first visit. */
function stopFor(day: Day, now: number, q: string): TimedEvent | undefined {
  const s = getState(), live = tripStatus(now).day?.n === day.n, v = live ? todayView(day, now, s) : null
  const list = timedEvents(day, s)
  const named = list.filter((e) => !e.depart && e.end && words(e.title).some((w) => q.toLowerCase().includes(w)) && !v?.past.has(e.id))[0]
  return named ?? v?.current ?? v?.next ?? list.find((e) => e.kind === 'visit') ?? list[0]
}

/** What happens to the rest of the day if we run `min` minutes late: worked out with the same rules that re-plan the day. */
export function whatIf(day: Day, now: number, min: number, q = ''): Reply {
  const s = getState(), live = tripStatus(now).day?.n === day.n
  const ev = stopFor(day, now, q)
  const late = Math.max(5, Math.min(300, Math.round(min)))
  if (!ev) return { text: '# วันนี้ไม่มีอะไรที่ต้องทันแล้ว' }
  const old = s.adjust[day.n] ?? [], same = old.find((a) => a.from === ev.id)
  const mode = ev.depart && !(live && todayView(day, now, s).current?.id === ev.id) ? 'late' : 'extend'
  const a: Adjust = { from: ev.id, at: now, mode, delay: late + (same && same.mode !== 'dep' ? same.delay : 0) }
  const before = timedEvents(day, s)
  const after = timedEvents(day, { ...s, adjust: { ...s.adjust, [day.n]: [...old.filter((x) => x.from !== ev.id), a] } })
  const i0 = before.findIndex((e) => e.id === ev.id)
  const moved = after.filter((e, i) => i > i0 && e.depart && e.s !== before[i]?.s)
  const cut = after.filter((e, i) => i > i0 && !e.depart && e.end && Math.round((before[i].e - before[i].s - (e.e - e.s)) / MIN) >= 5)
  const last = [...after].reverse().find((e) => e.depart || e.kind === 'flight')
  const risk = after.some((e, i) => i >= i0 && e.shift?.critical && !before[i].shift?.critical)
  const lastSame = last && last.s === before[after.indexOf(last)].s
  const rows = moved.slice(0, 4).map((e) => `@ ${fmtClock(e.s)} | ${e.title} ถึง ${fmtClock(e.e)}${e.shift?.est ? ' (ประมาณ)' : ''} · เดิม ${fmtClock(before[after.indexOf(e)].s)}`)
  // staying on the same train past a short stop can save the whole delay
  const first = moved[0], stop = first && after[after.indexOf(first) + 1], onward = stop && !stop.depart ? after[after.indexOf(first) + 2] : undefined
  const through = first && onward?.depart && stop!.title.length < 30 && first.kind === onward.kind ? nextService(baseEvents(day).find((e) => e.id === onward.id) ?? onward, first.e) : null
  const skip = through && through.s - first!.e <= 3 * MIN && through.s < onward!.s ? `ถ้าไม่แวะ ${stop!.title} นั่งต่อได้เลย ถึง ${onward!.title.split('→').pop()!.trim()} ${fmtClock(through.e)}` : ''
  // no spare time on the platform: they may still make it, but nobody should plan on it
  const tight = after.filter((e, i) => i > i0 && e.shift?.catch === 'tight' && before[i].shift?.catch !== 'tight')
  const at = ev.title.replace(/^เที่ยว /, '')
  const head = risk ? 'เสี่ยงไม่ทันนัดสำคัญ ต้องตัดบางอย่าง' : tight.length && !moved.length ? 'เฉียดมาก ไม่มีเวลาเผื่อเลย' : moved.length ? `ทัน แต่ต้องเปลี่ยนรถ ${moved.length} คัน` : 'ทัน รถทุกคันเหมือนเดิม'
  return {
    text: [
      `# ${head}`,
      `ถ้าช้า ${late} นาทีที่ ${at}`,
      ...tight.filter((e) => !moved.includes(e)).slice(0, 2).map((e) => `@ ${fmtClock(e.s)} | ${e.title} ต้องถึงชานชาลาพอดีเวลารถออก`),
      ...rows,
      last && !moved.includes(last) && !tight.includes(last) && `@ ${fmtClock(last.s)} | ${last.title} ${lastSame ? 'เหมือนเดิม' : ''}`,
      cut.length > 0 && `เวลาที่หายไป: ${cut.slice(0, 3).map((e) => `${e.title} เหลือ ${Math.round((e.e - e.s) / MIN)} นาที`).join(' · ')}`,
      skip,
      `> ถ้าช้า ${late + 30} นาทีล่ะ`,
      '> รอบสุดท้ายกลับที่พัก',
    ].filter(Boolean).join('\n'),
    acts: [...(live ? [{ t: 'ปรับแผนตามนี้', adj: { day: day.n, a, say: `จัดเวลาวันนี้ใหม่ โดยนับว่าช้า ${late} นาทีที่ ${at}?` } }] : []), { t: 'ค้นรถสด', to: 'guide/live' }],
    used: ['แผนของวัน', 'ตารางรถที่บันทึกไว้'],
  }
}
