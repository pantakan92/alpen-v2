import { NEAR, NEAR_TH, TOWNS } from '../data/near'
import { BINGO, DOCUMENTS, EMERGENCY, FOOD, PACKING, PHRASES, SAFETY, SIGNS, SPECIAL_EVENTS } from '../data/reference'
import { OFF_PLAN, PLAN_B, WHAT_IF } from '../data/planb'
import { STATIONS, STAYS } from '../data/places'
import { PEAKS, VIEWS } from '../data/peaks'
import { ACTIVITIES } from '../data/activities'
import { SPOTS } from '../data/spots'
import { STORIES } from '../data/stories'
import { GUIDE } from '../data/guide'
import { walkById } from '../data'
import { BRIEFS } from '../data/briefs'
import { LESSONS } from '../data/howto'
import { days } from './days'
import { fold } from './field'
import type { Overlay } from './bus'

export interface Hit { title: string; sub: string; group: string; to?: string; open?: Overlay; text?: string }
interface Entry extends Hit { key: string; body: string }

let cache: { swap: unknown; list: Entry[] } | null = null

/** Everything in the app as one flat list, built the first time someone searches. */
function index(): Entry[] {
  const all = days()
  if (cache?.swap === all) return cache.list
  const list: Entry[] = []
  const add = (h: Hit, more = '') => list.push({ ...h, key: fold(h.title), body: fold(`${h.title} ${h.sub} ${more}`) })
  for (const d of all) {
    add({ title: `วันที่ ${d.n} ${d.title}`, sub: `${d.dow} ${d.dateTh}`, group: 'แผน', to: `day/${d.n}` }, `${d.tagline} ${d.summary}`)
    for (const e of d.events) add({ title: e.title, sub: `วันที่ ${d.n} · ${e.start}`, group: 'แผน', to: `day/${d.n}` }, `${e.detail} ${(e.steps ?? []).join(' ')}`)
    for (const w of d.walks) {
      add({ title: `เดิน ${w.title}`, sub: `วันที่ ${d.n} · ${w.subtitle}`, group: 'สถานที่', to: `walk/${w.id}` }, `${GUIDE[w.id]?.hook ?? ''} ${GUIDE[w.id]?.talk ?? ''}`)
      for (const s of w.stops) add({ title: s.name, sub: `วันที่ ${d.n} · ${s.at} · ${w.title}`, group: 'สถานที่', to: `walk/${w.id}/walk/${w.stops.indexOf(s)}` }, `${s.note} ${Object.values(SPOTS[`${w.id}:${w.stops.indexOf(s)}`] ?? {}).filter((x) => typeof x === 'string').join(' ')}`)
    }
    for (const w of d.walks) for (const a of ACTIVITIES[w.id] ?? []) add({ title: a.name, sub: `วันที่ ${d.n} · ${a.price}`, group: 'กิจกรรม', to: `walk/${w.id}/act` }, `${a.note} ${a.book} ${a.q}`)
    for (const w of d.walks) for (const a of GUIDE[w.id]?.do ?? []) add({ title: a.t, sub: `วันที่ ${d.n} · ${w.title}`, group: 'กิจกรรม', to: `walk/${w.id}/act` }, a.how)
    for (const r of d.restaurants) add({ title: r.name, sub: `วันที่ ${d.n} · ${r.price}`, group: 'กิน', to: `day/${d.n}/eat` }, `${r.menu} ร้านอาหาร`)
    for (const p of d.photos) add({ title: p.name, sub: `มุมถ่ายรูปวันที่ ${d.n}`, group: 'ถ่ายรูป', to: `day/${d.n}/photo` }, `${p.shot} ${p.where}`)
  }
  for (const [k, s] of Object.entries(STORIES)) add({ title: s.title, sub: `เรื่องเล่าที่ ${walkById(k.split(':')[0])?.walk.title ?? ''}`, group: 'เรื่องเล่า', to: `walk/${k.replace(':', '/walk/')}` }, `${s.t} ${s.quick ?? ''}`)
  for (const l of LESSONS) add({ title: l.title, sub: l.when, group: 'มือใหม่', to: 'guide/howto' }, l.steps.flat().join(' ') + l.slip.join(' '))
  for (const [id, b] of Object.entries(BRIEFS)) add({ title: `รู้ก่อนถึง ${b.to}`, sub: b.best, group: 'แผน', to: `day/${all.find((d) => d.events.some((e) => e.id === id))?.n ?? 1}` }, `${b.what} ${b.exit} ${b.slip}`)
  for (const v of VIEWS) for (const p of v.peaks) add({ title: p, sub: `${PEAKS[p][2].toLocaleString()} ม. · มองจาก ${v.name}`, group: 'ยอดเขา', to: `guide/peaks/${v.id}` })
  for (const s of STATIONS) add({ title: `สถานี ${s.name}`, sub: s.title, group: 'สถานที่', to: 'guide/stations' }, `${s.steps.join(' ')} ${s.signs.join(' ')} ${s.note} ล็อกเกอร์ ห้องน้ำ`)
  for (const s of STAYS) add({ title: s.name, sub: `ที่พัก ${s.city} · ${s.address}`, group: 'ที่พัก', to: 'guide/wallet' }, `โรงแรม ${s.notes} ${s.fromStation}`)
  for (const f of FOOD) add({ title: f.name, sub: `${f.where} · ${f.price}`, group: 'กิน', to: 'guide/food' }, f.text)
  for (const p of PHRASES) add({ title: p.th, sub: `${p.de} · ${p.fr}`, group: 'ภาษา', to: 'guide/language' }, `${p.deSay} ${p.frSay}`)
  for (const s of SIGNS) add({ title: s.de, sub: `${s.th} · ฝรั่งเศส ${s.fr}`, group: 'ป้าย', to: 'guide/language' })
  for (const o of OFF_PLAN) add({ title: o.label, sub: 'มีปัญหา กดดูวิธีแก้', group: 'แก้ปัญหา', open: o.id === 'toilet' ? { kind: 'near', what: 'wc' } : o.id === 'hungry' ? { kind: 'near', what: 'food' } : o.id === 'home' ? { kind: 'home' } : { kind: 'offplan', why: o.id } }, o.id === 'missed' ? 'พลาดรถ ไม่ทันรถ missed train' : o.id === 'home' ? 'รถเที่ยวสุดท้าย รอบสุดท้าย กลับโรงแรม last train' : '')
  for (const w of WHAT_IF) add({ title: w.q, sub: 'ถ้าเกิดเหตุ', group: 'แก้ปัญหา', text: w.a }, w.a)
  for (const s of SAFETY) add({ title: s.title, sub: s.text, group: 'แก้ปัญหา', to: 'guide/safety' })
  for (const p of PLAN_B) add({ title: `แผนสำรอง ${p.title}`, sub: p.when, group: 'แผน', to: `planb/${p.id}` }, p.steps.map((x) => x[1]).join(' '))
  for (const e of EMERGENCY) add({ title: `${e.n} ${e.label}`, sub: e.where, group: 'ฉุกเฉิน', open: { kind: 'sos' } }, 'ฉุกเฉิน sos')
  for (const d of DOCUMENTS) add({ title: d.title, sub: d.detail, group: 'เอกสาร', to: 'guide/wallet' })
  for (const e of SPECIAL_EVENTS) add({ title: e.title, sub: `${e.date} · ${e.time}`, group: 'งานพิเศษ', to: 'guide/events' }, e.text)
  for (const g of PACKING) for (const i of g.items) add({ title: i, sub: `แพ็กของ · ${g.group}`, group: 'เช็กลิสต์', to: 'guide/checklists' })
  for (const [t, s, to, more] of [
    ['แปลงเงิน', 'ฟรังก์ ยูโร บาท', 'guide/money', 'เรต chf eur thb'], ['ค่าใช้จ่าย', 'จดและหารเงิน', 'guide/expenses', 'หารกัน เคลียร์เงิน'], ['ฝากกระเป๋า', 'เลขตู้ รหัส รูป', 'guide/bags', 'ล็อกเกอร์ locker schliessfächer'],
    ['Swiss Travel Pass', 'อะไรฟรี อะไรลด ไล่ตามวัน', 'guide/pass', 'พาส ตั๋ว ส่วนลด ฟรี จ่าย swiss pass'], ['แสงและทิศแดด', 'แสงทอง พระอาทิตย์ตก', 'guide/light', 'golden hour ถ่ายรูป'], ['สนามบินและ Muscat', 'ต่อเครื่อง', 'guide/airport', 'zurich changi oman visa วีซ่า'],
    ['ค้นรถสด', 'ทุกสถานี ทุกเวลา', 'guide/live', 'ตารางรถ รถไฟ บัส สด เวลารถ sbb departure timetable'], ['ส่องยอดเขา', 'เข็มทิศบอกชื่อยอดตรงหน้า', 'guide/finder', 'ภูเขา ชื่ออะไร peak finder ar กล้อง'], ['มือใหม่เริ่มตรงนี้', 'ขึ้นรถไฟ บัส ล็อกเกอร์', 'guide/howto', 'ครั้งแรก วิธีขึ้น'],
    ['หมุดใน Google Maps', 'ทุกจุดแยกตามวัน', 'guide/pins', 'google map รีวิว แผนที่'], ['ส่งแผนให้อีกเครื่อง', 'QR หรือลิงก์', 'sync', 'แชร์ ซิงก์ sync qr'], ['เช็กความพร้อมของเครื่อง', 'ออฟไลน์ GPS รุ่นแอป', 'guide/ready', 'offline อัปเดต version'],
    ['ตั้งค่า', 'ตัวอักษร จอคุณแม่ สำรองข้อมูล', 'settings', 'ธีม มืด api key'], ['บันทึกการเดินทาง', 'ไดอารี่และรูป', 'guide/journal', 'journal'], ['บิงโก', BINGO[0], 'guide/fun', 'เกม'],
  ]) add({ title: t, sub: s, group: 'เครื่องมือ', to }, more)
  add({ title: 'รอบตัวฉัน', sub: 'ห้องน้ำ ที่อุ่น ของกิน ซูเปอร์ ตู้ฝาก', group: 'เครื่องมือ', open: { kind: 'near' } }, 'ใกล้ฉัน ใกล้สุด toilet wc supermarket coop migros ล็อกเกอร์ คาเฟ่ อุ่น')
  for (const n of NEAR) add({ title: n.name, sub: `${TOWNS.find((t) => t.id === n.town)?.name} · ${n.kinds.map((k) => NEAR_TH[k]).join(' ')}`, group: 'ใกล้ ๆ', text: n.note }, n.note)
  add({ title: 'ที่ไหนฟ้าดี', sub: 'พยากรณ์ทุกที่ ทุกวัน', group: 'เครื่องมือ', open: { kind: 'fx' } }, 'เมืองสำรอง Thun Spiez Iseltwald Brienz อากาศ พยากรณ์ หมอก เมฆ weather forecast สลับวัน ฝน หิมะ')
  cache = { swap: all, list }
  return list
}

export function search(q: string, limit = 30): Hit[] {
  const words = fold(q).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const whole = words.join(' ')
  const seen = new Set<string>()
  return index()
    .filter((e) => words.every((w) => e.body.includes(w)))
    .map((e) => ({ e, r: e.key.startsWith(whole) ? 0 : e.key.includes(whole) ? 1 : words.every((w) => e.key.includes(w)) ? 2 : 3 }))
    .sort((a, b) => a.r - b.r)
    .map(({ e }) => e)
    .filter((e) => { const k = `${e.title}|${e.to ?? ''}`; if (seen.has(k)) return false; seen.add(k); return true })
    .slice(0, limit)
}
