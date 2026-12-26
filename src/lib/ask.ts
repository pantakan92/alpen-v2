import { STORIES } from '../data/stories'
import { SIGHTS } from '../data/sights'
import { ACTIVITIES, FIT_TH } from '../data/activities'
import { guideSteps,localGuide,stepKey,questions } from './guideSteps'
import { walkById, type Day } from '../data'
import { days, rideFor, servicesFor } from './days'
import { capability } from './env'
import { stayById, FLIGHTS } from '../data/places'
import { PLAN_B, WHAT_IF, planStepsForDay } from '../data/planb'
import { PASS_CHECKED, PASS_TH, PLACE_PASS } from '../data/pass'
import { EMERGENCY, PASS, PHRASES, FOOD } from '../data/reference'
import type { ChatAct, ChatMsg } from './store'
import { AIRPORT_BY, AIRPORT_LAST, homePlan } from './home'
import { pickedTown, resolveHere, type Here } from './here'
import { nearby, pick as choose, townsFor, type NearHit } from './near'
import { NEAR, NEAR_CHECKED, NEAR_TH, TOWNS, type NearKind } from '../data/near'
import { LAST_CHECKED } from '../data/lastrides'
import { todayView, tripStatus } from './engine'
import { fmtClock, fmtDur, thDate, zEpoch, zParts } from './time'
import { getState } from './store'
import { seatFor } from './seat'
import { latestFor } from './sbb'
import { currentFix, freshFix, nearestPlace } from './geo'
import { tempTh, fxFor, currentBoard, basisNow, isDaylight, layerWord, rate, swapAdvice, VIEW_PLACE, wmo } from './weather'
import { FIT_TH as GO_TH, optionsFor, trust, verdict } from './skyplan'
import { ratesOf } from './money'
import { fold } from './field'
import { SPOTS, SPOTS_CHECKED, spotRich } from '../data/spots'
import { GUIDE } from '../data/guide'
import { storiesOf, townIn } from './guideMode'
import { routeNow } from './router'

import { faq, unknown } from './faq'
import { plain, type Do, type Reply } from './reply'
import { newTrail, runTool, TOOL_TH, TOOLS, WEB_TOOL, type Trail } from './tools'

const has = (q: string, ...k: string[]) => k.some((w) => q.includes(w))

/** Which "near me" list a question is after. */
function nearKind(q: string): NearKind | null {
  if (has(q, 'ห้องน้ำ', 'สุขา', 'toilet', 'wc', 'ปวดฉี่')) return 'wc'
  if (has(q, 'ซูเปอร์', 'ซุปเปอร์', 'supermarket', 'coop', 'migros', 'มินิมาร์ท')) return 'shop'
  if (has(q, 'ที่อุ่น', 'หลบหนาว', 'ที่นั่งพัก', 'นั่งพักที่ไหน')) return 'warm'
  if (has(q, 'ใกล้') && has(q, 'กิน', 'ร้าน', 'อาหาร', 'คาเฟ่')) return 'food'
  if (has(q, 'ใกล้') && has(q, 'ตู้ฝาก', 'ล็อกเกอร์', 'ฝากกระเป๋า')) return 'locker'
  return null
}
const wantsHome = (q: string) => has(q, 'กลับที่พัก', 'กลับห้อง', 'กลับโรงแรม', 'อยากกลับ', 'รอบสุดท้าย', 'เที่ยวสุดท้าย', 'ขบวนสุดท้าย', 'รถหมด', 'last train')
/** The sheet that carries on from an answer, if there is one. */
export function actFor(qRaw: string): ChatAct | undefined {
  const q = qRaw.toLowerCase()
  if (wantsHome(q)) return 'home'
  return nearKind(q) ?? (has(q, 'หิว') ? 'food' : has(q.replace(/แม่น้ำ/g, ''), 'เหนื่อย', 'หนาวมาก', 'เดินไม่ไหว') ? 'warm' : undefined)
}
/** Where we are, without a screen. A phone position is used only when `gps` allows it. */
export function hereNow(day: Day, now: number, gps: boolean): Here | null {
  const s = getState()
  return resolveHere({ day, now, fix: gps && s.settings.gps ? currentFix() : null, pick: pickedTown(day.n), st: s })
}
const hitLine = (h: NearHit) => `${h.s.name} ${h.m < 40 ? 'อยู่ตรงนี้' : `เดินราว ${h.min} นาที ทาง${h.dir}`}`
const FROM_TH = { gps: 'จาก GPS', pick: 'ตามเมืองที่เลือก', plan: 'ตามแผน' }

export function nearAnswer(kind: NearKind, q: string, target: Day, today: Day | undefined, now: number, gps = true): string {
  const s = getState()
  const named = TOWNS.find((t) => q.includes(t.name.toLowerCase().replace('สถานี ', '').split(' ')[0]) && !/^สนามบิน/.test(t.name)) ?? (has(q, 'สนามบิน') ? TOWNS[0] : undefined)
  const isToday = !!today && today.n === target.n
  const here: Here | null = named ? { at: named, name: named.name, next: null, via: 'pick' } : isToday ? hereNow(target, now, gps) : null
  if (!here) {
    const rows = townsFor(target).flatMap((t) => { const x = NEAR.filter((n) => n.town === t.id && n.kinds.includes(kind)).slice(0, 2); return x.length ? [`• ${t.name}: ${x.map((n) => n.name).join(' หรือ ')}`] : [] })
    return `${NEAR_TH[kind]}วันที่ ${target.n} ตามเมืองที่ผ่าน\n${rows.join('\n')}\n${today ? '' : 'ยังไม่ถึงวันเดินทาง จึงบอกที่ใกล้สุดไม่ได้ '}กดปุ่มด้านล่างแล้วเลือกเมือง จะเรียงตามระยะให้`
  }
  const list = nearby(kind, here.at, now, { next: here.next, relaxed: s.settings.energy === 'relax', limit: 4 })
  const best = choose(list, kind)
  if (!best) return `ไม่มี${NEAR_TH[kind]}ที่บันทึกไว้ในระยะเดินจาก ${here.name} กดปุ่มด้านล่างเพื่อเปลี่ยนเมือง หรือเปิดรายการสดใน Google Maps`
  const left = isToday && !named ? todayView(target, now, s).target : undefined
  return [
    `${NEAR_TH[kind]}ที่ควรไป: ${hitLine(best)}`,
    best.s.note,
    left && left.leaveAt > now && `${left.label} ${fmtClock(left.leaveAt)} เหลือ ${fmtDur((left.leaveAt - now) / 60000)}`,
    list.length > 1 && `ที่อื่น: ${list.filter((x) => x !== best).slice(0, 2).map(hitLine).join(' · ')}`,
    `นับจาก ${here.name} ${named ? '' : FROM_TH[here.via]} ข้อมูลตรวจ ${NEAR_CHECKED}`.replace(/\s+/g, ' '),
  ].filter(Boolean).join('\n')
}

export function homeAnswer(target: Day, today: Day | undefined, now: number, gps = true): string {
  const live = !!today && today.n === target.n
  const at = live ? now : zEpoch(target.date, '14:00')
  const here = hereNow(target, at, live && gps)
  if (!here) return `คืนนั้นพักที่ ${stayById(target.stayId).name} ${stayById(target.stayId).fromStation}`
  const p = homePlan(target, here.at, at, getState())
  const stay = stayById(target.stayId)
  const last = p.last[p.last.length - 1]
  const next = p.saved.slice(0, 3)
  return [
    p.goal === 'airport' ? `วันที่ ${target.n} ปลายทางคือสนามบิน Zürich ควรถึงก่อน ${AIRPORT_BY} อย่างช้า ${AIRPORT_LAST}` : `${live ? 'คืนนี้' : `คืนวันที่ ${target.n} `}พัก ${stay.name} ลงที่ ${stay.station}`,
    `นับจาก ${here.name} ${live ? FROM_TH[here.via] : 'ตามแผนตอน 14:00'}`,
    p.bag && (p.bag.sure ? `รับกระเป๋าที่ ${p.bag.stop} ก่อน` : `ถ้ายังไม่ได้รับกระเป๋าที่ ${p.bag.stop} แวะก่อน`),
    p.walk?.best ? `อยู่ใกล้แล้ว เดินราว ${p.walk.min} นาที` : p.pre,
    next.length > 0 && !p.walk?.best && `${p.dense ? 'รอบถัดไป' : 'รอบที่บันทึกไว้'}จาก ${p.from}: ${next.map((r) => `${r.depHM} ถึง ${r.to ? `${r.to} ` : ''}${r.arrHM}`).join(' · ')}`,
    last && p.goal === 'stay' && !p.walk?.best && `รอบสุดท้าย ${last.depHM} ถึง ${last.arrHM} (${last.line})`,
    p.walk?.best ? 'กดปุ่มด้านล่างเพื่อนำทางเดินกลับ' : `ตารางที่บันทึกไว้ ${LAST_CHECKED} กดปุ่มด้านล่างเพื่อดูรอบจริงตอนนี้`,
  ].filter(Boolean).join('\n')
}

/** A single sight named in the question. */
function placeIn(q: string) {
  const words = fold(q)
  return days().flatMap((d) => d.walks.flatMap((w) => w.stops.map((x, i) => ({ d, x, k: `${w.id}:${i}`, names: x.name.split(/[·(]/).concat(SPOTS[`${w.id}:${i}`]?.q?.split(',')[0] ?? []).map((n) => fold(n)).filter((n) => /[a-z]{5}/.test(n)) }))))
    .filter(({ k, names }) => (spotRich(k) || STORIES[k]) && names.some((n) => words.includes(n)))[0]
}
const wantsGuide = (q: string) => has(q, 'น่าสนใจ', 'มีอะไร', 'มีไร', 'เล่า', 'รู้จัก', 'ไกด์', 'ประวัติ', 'น่าเที่ยว', 'ดูอะไร', 'ดูไร', 'ดังเรื่อง', 'น่าดู')
/** The town a question is about: named, else where we are today, else the town page that is open. */
function townAsked(q: string, target: Day, today: Day | undefined, now: number): string | undefined {
  const named = townIn(q)
  if (named) return named
  if (today && today.n === target.n) { const v = todayView(today, now, getState()); const id = v.current?.walkId ?? v.events.find((e) => e.walkId && !v.past.has(e.id))?.walkId; if (id) return id }
  const r = routeNow()
  return r[0] === 'walk' && target.walks.some((w) => w.id === r[1]) ? r[1] : undefined
}
function guideAnswer(id: string | undefined, target: Day): string {
  const w = id ? walkById(id) : undefined
  const g = id ? GUIDE[id] : undefined
  if (!w || !g) return `วันที่ ${target.n} ${target.title}\n${target.walks.filter((x) => GUIDE[x.id]).map((x) => `• ${x.title}: ${GUIDE[x.id].hook}`).join('\n')}\nถามชื่อเมืองมาได้เลย หรือเปิดหน้าเมืองแล้วกด “ฟังไกด์เล่า”`
  const tales = storiesOf(id!)
  return [`${w.walk.title}: ${g.hook}`, g.talk, `ลองมองหา\n${g.find.map((f) => `• ${f.t}: ${f.why}`).join('\n')}`, `น่าทำ\n${g.do.slice(0, 3).map((a) => `• ${a.t}`).join('\n')}`, tales.length > 0 && `มีเรื่องเล่ารายจุดอีก ${tales.length} เรื่องในหน้าเดินของเมืองนี้`].filter(Boolean).join('\n')
}

/** Deterministic offline answers drawn straight from the trip plan. `about` is the day the question is about when it names none: the day page that is open. */
export const offlineAnswer = (q: string, now: number, about?: number): string => plain(offlineReply(q, now, about).text)
/** The same with its buttons and what it was based on. */
export function offlineReply(qRaw: string, now: number, about?: number, key = false): Reply {
  const x = byRules(qRaw, now, about)
  return typeof x === 'string' ? { text: x, used: ['แผนที่บันทึกไว้'] } : x ?? unknown(qRaw.toLowerCase(), key)
}
function byRules(qRaw: string, now: number, about?: number): Reply | string | null {
  const q = qRaw.toLowerCase()
  const st = tripStatus(now)
  const DAYS = days()
  const day: Day = st.day ?? (st.phase === 'pre' ? DAYS[0] : DAYS[6])
  const s = getState()

  if (questions.includes(qRaw.trim())) {
    const view=todayView(day,now,s)
    const ev=view.current??view.next
    if(!st.day || !ev)return 'ยังไม่มีช่วงเดินทางปัจจุบัน · ลองจำลองวันเดินทางได้ในตั้งค่า'
    const aboard=s.board[ev.id]==='boarded'
    const pending=guideSteps(ev,day,aboard).filter((_,i)=>!s.checks[stepKey(ev,aboard)+i])
    const timeLeft=Math.max(0,Math.floor((Math.min(ev.e,view.target?.leaveAt??ev.e)-now)/60000))
    if ((ev.depart||!view.current)&&[questions[3],questions[4]].includes(qRaw.trim())) return 'ตรวจรอบและชานชาลาก่อน · '+ev.title+' ตามแผน '+ev.start+' ยังยืนยันเวลาว่างไม่ได้'
    return localGuide(qRaw.trim(),day,ev,pending,timeLeft)??ev.detail
  }

  let target = about ? DAYS[about - 1] ?? day : day
  const dated = q.match(/(?:วันที่|วัน|day)?\s*(\d{1,2})\s*(ธ\.?ค|dec|ม\.?ค|jan)?/)
  if (dated && (dated[2] || /(วันที่|วัน|day)\s*\d/.test(q))) {
    const n = Number(dated[1])
    if (dated[2] && /ม|jan/.test(dated[2])) target = DAYS[6]
    else if (n >= 26 && n <= 31) target = DAYS[n - 26]
    else if (!dated[2] && n >= 1 && n <= 7) target = DAYS[n - 1]
  } else if (has(q, 'พรุ่งนี้', 'tomorrow')) target = DAYS[Math.min(st.day ? day.n : 0, 6)]

  // on the road "now", "tonight" and "if we are late" mean today, whichever day page is open
  else if (st.day && (has(q, 'ตอนนี้', 'วันนี้', 'คืนนี้', 'ที่นี่', 'ใกล้', 'คันต่อไป', 'กลับที่พัก', 'อยู่ต่อ') || /^ถ้าช้า/.test(q))) target = st.day
  const isDated = /พรุ่งนี้|tomorrow/.test(q) || !!(dated && (dated[2] || /(วันที่|วัน|day)\s*\d/.test(q)))
  if (has(q.replace(/หมอก/g, ''), 'ฉุกเฉิน', 'emergency', 'เจ็บ', 'ป่วย', 'รถพยาบาล', 'หมอ', 'ตำรวจ')) {
    return `เบอร์ฉุกเฉิน: ${EMERGENCY.map((e) => `${e.n} ${e.label} (${e.where})`).join(' · ')}\nกดปุ่ม SOS สีแดงเพื่อโทรได้ทันที`
  }
  if (has(q, 'หลง', 'lost', 'พลัด')) {
    return 'อยู่กับที่ ห้ามเดินหา · นัดเจอหน้าเคาน์เตอร์ขายตั๋วของสถานีที่เพิ่งลง · ถ้าอยู่คนละขบวน ลงสถานีถัดไปแล้วรอที่เคาน์เตอร์ · คุณแม่เปิดการ์ดคุณแม่จากปุ่ม SOS'
  }
  if (has(q, 'ตกรถ', 'พลาดรถ', 'missed', 'ไม่ทันรถ') && !/ช้า.*ทัน(ไหม|มั้ย)/.test(q)) {
    const events = todayView(target, now, s).events.filter(e => e.depart)
    const recent = target.n === day.n ? events.filter(e => e.s <= now && e.s >= now - 3 * 3600000 && s.board[e.id] !== 'boarded') : []
    const ev = recent[recent.length - 1] ?? events.find((e) => e.s > now)
    const later = ev ? servicesFor(ev.id).filter((x) => x[0] > (recent.length ? fmtClock(now) : ev.start)).slice(0, 3) : []
    return [
      ev && `${recent.length ? 'คันที่อาจพลาด' : 'คันต่อไปตามแผน'}: ${ev.start} ${ev.title}`,
      later.length && `รอบหลังจากนั้น: ${later.map((x) => `${x[0]} ถึง ${x[1]}${x[3] ? ` ชานชาลา ${x[3]}` : ''}`).join(' · ')}`,
      ev?.missed,
      'กด “ไม่ทัน” ในหน้าวันนี้แล้วเลือกรอบใหม่ แอปจะจัดเวลาที่เหลือให้ ตรวจจอสถานีก่อนขึ้น',
    ].filter(Boolean).join('\n')
  }
  const known = !/ห้องน้ำ/.test(q) || /หาย/.test(q) ? faq(q, now, target, st.day, isDated) : null
  if (known) return known
  if (wantsHome(q)) return homeAnswer(target, st.day, now)
  const kind = nearKind(q)
  if (kind) return nearAnswer(kind, q, target, st.day, now)
  if (has(q.replace(/ก่อนนอน/g, ''), 'ที่พัก', 'พักที่ไหน', 'พักไหน', 'โรงแรม', 'hotel', 'นอน', 'เช็กอิน', 'check-in', 'check in')) {
    const stay = stayById(target.stayId)
    return `คืนนี้ (${target.dateTh}): ${stay.name}\n${stay.address}\nเช็กอิน: ${stay.checkIn}\nเช็กเอาต์: ${stay.checkOut}\n${stay.payment}\n${stay.fromStation}`
  }
  if (has(q, 'สลับ')) {
    const a = swapAdvice(currentBoard(), s.swap23)
    return a ? `# ${a.better ? 'สลับน่าจะดีกว่า' + (a.split ? ' แต่ยังไม่ชัด รอดูคืนวันที่ 26' : '') : 'ยังไม่ต้องสลับ'}\nGornergrat วันที่ 27 ได้ ${a.d27} วันที่ 28 ได้ ${a.d28}\nColmar วันที่ 27 ได้ ${a.c27} วันที่ 28 ได้ ${a.c28}\nเฉลี่ยสองวัน ลำดับเดิม ${a.plain} ถ้าสลับ ${a.traded}\n${a.better && a.safer ? `${a.backers}ว่าวันที่ ${s.swap23 ? 27 : 28} เปิด แต่อีกวันยังขัดกัน ถ้ายังไม่ได้ซื้อตั๋ว วันที่ ${s.swap23 ? 27 : 28} ปลอดภัยกว่า` : a.split ? 'แต่โมเดลพยากรณ์ยังขัดกัน รอดูคืนวันที่ 26 ก่อน' : a.better ? (s.swap23 ? 'กลับลำดับเดิมน่าจะดีกว่า' : 'สลับน่าจะดีกว่า') : 'ยังไม่คุ้มเปลี่ยน'}\nถ้าสลับ ต้องใช้ตั๋ว TER 27 ธ.ค. 09:21 และนัดแท็กซี่ใหม่ ดูรายละเอียดที่การ์ดสลับวันในหน้าทริป` : 'ยังไม่มีพยากรณ์พอจะเทียบ'
  }
  if (has(q, 'พระอาทิตย์', 'อาทิตย์ตก', 'แสงทอง', 'มืดกี่โมง', 'golden')) return `วันที่ ${target.n}: อาทิตย์ขึ้น ${target.sun.rise} ตก ${target.sun.set} มืดราว ${target.sun.dark}\n${target.cameraTip}`
  if (has(q, 'กระเป๋า', 'ล็อกเกอร์', 'locker', 'bag')) {
    return `วันที่ ${target.n}: ${target.bags}`
  }
  if (has(q, 'อากาศ', 'ฟ้า', 'พยากรณ์', 'weather', 'หมอก') && has(q, 'ที่ไหน', 'ไหนดี', 'ที่อื่น', 'where')) {
    const board = currentBoard()
    const list = optionsFor(board, target.date, s.swap23)
    const v = verdict(list, swapAdvice(board, s.swap23))
    const near = list.filter((o) => o.fit !== 'far')
    const line = (o: (typeof list)[number]) => `• ${o.r.name} ${o.s.n} คะแนน ${o.sky?.th ?? o.s.th} · ${o.fit === 'plan' || o.fit === 'swap' ? GO_TH[o.fit] : o.ride}`
    return `${target.dateTh}: ${v.title}${v.text ? `\n${v.text}` : ''}\nวิวภูเขา\n${near.filter((o) => o.r.kind === 'view').slice(0, 4).map(line).join('\n')}\nเดินเมือง\n${near.filter((o) => o.r.kind === 'town').slice(0, 3).map(line).join('\n')}\nพยากรณ์จาก Open-Meteo.com เมื่อ ${thDate(zParts(board.at).date)} ${fmtClock(board.at)} น. เวลาสวิส · ${trust(target.date, zParts(now).date)}`
  }
  if (has(q, 'อากาศ', 'หนาว', 'weather', 'องศา', 'หิมะ')) {
    const board = currentBoard()
    const rows = target.weather.map((w) => ({ w, f: fxFor(board, w.place, target.date) })).map(({ w, f }) => (f ? `• ${w.place}: ${wmo(f.code).th} ${tempTh(f)} แดด ${f.sun} ชม. ลม ${f.wind} กม./ชม.${f.snow ? ` หิมะ ${f.snow} ซม.` : ''}` : `• ${w.place}: ปกติ ${w.lo}° ถึง ${w.hi}°`))
    const view = fxFor(board, VIEW_PLACE[target.cid ?? target.n], target.date)
    return `วันที่ ${target.n} (${target.dateTh})\n${rows.join('\n')}${view ? `\n${VIEW_PLACE[target.cid ?? target.n]}: ${rate(VIEW_PLACE[target.cid ?? target.n], view).th} (${rate(VIEW_PLACE[target.cid ?? target.n], view).n} คะแนน)` : ''}\nพยากรณ์จาก Open-Meteo.com เมื่อ ${thDate(zParts(board.at).date)} · อาทิตย์ขึ้น ${target.sun.rise} ตก ${target.sun.set}`
  }
  if (has(q.replace(/เกิน/g, ''), 'กิน', 'ร้าน', 'อาหาร', 'food', 'eat', 'หิว')) {
    return `วันที่ ${target.n} ร้านที่เลือกไว้:\n${target.restaurants.map((r) => `• ${r.meal}: ${r.name} (${r.price}) ${r.hours}`).join('\n')}\nเมนูต้องลอง: ${target.mustTry}`
  }
  if (has(q.replace(/แม่น้ำ/g, ''), 'แม่', 'mom', 'เดินไหว', 'เหนื่อย')) {
    const m = target.mom
    const here = st.day && st.day.n === target.n ? hereNow(target, now, true) : null
    const sit = here && choose(nearby('warm', here.at, now, { next: here.next, relaxed: true, limit: 4 }))
    if (has(q, 'เหนื่อย', 'ไม่ไหว')) return [`วันที่ ${target.n} ${target.title}`, sit && `นั่งพักใกล้สุด: ${hitLine(sit)} ${sit.s.note}`, `ลดแผน: ${target.ifBroken.tired}`, `• แบบง่าย: ${m.easy}`, `• จุดอุ่น: ${m.warm}`, `• จุดนั่งรอ: ${m.wait}`].filter(Boolean).join('\n')
    return `สำหรับคุณแม่ วันที่ ${target.n}:\n• เดิน: ${m.walking}\n• ทางชัน: ${m.climb}\n• จุดอุ่น: ${m.warm}\n• จุดนั่งรอ: ${m.wait}\n• แบบง่าย: ${m.easy}`
  }
  if (has(q, 'แผนสำรอง', 'plan b', 'ฟ้าปิด', 'ฝน', 'เมฆ')) {
    const plans = PLAN_B.filter((p) => p.applies.includes(target.n))
    return `วันที่ ${target.n}:\n• ฟ้าปิด: ${target.ifBroken.weather}\n• เหนื่อย: ${target.ifBroken.tired}\n• ช้า: ${target.ifBroken.slow}\n${plans.length ? `แผนสำรองที่ใช้ได้: ${plans.map((p) => `${p.id} ${p.title}`).join(' · ')}` : ''}`
  }
  if (has(q, 'นั่งฝั่ง', 'ฝั่งไหน', 'ที่นั่ง', 'seat', 'วิวดี')) {
    const tips = target.events.map((e) => ({ e, t: seatFor(target, e) })).filter((x) => x.t)
    return tips.length
      ? `วันที่ ${target.n} นั่งฝั่งไหนวิวดี (ซ้าย/ขวา เมื่อหันหน้าไปทางที่รถวิ่ง):\n${tips.map(({ e, t }) => `• ${e.start} ${e.title}: นั่ง${t!.side}${t!.text && t!.text !== `นั่ง${t!.side}` ? ` · ${t!.text}` : ''}`).join('\n')}`
      : `วันที่ ${target.n} ไม่มีขาไหนที่ต้องเลือกฝั่ง นั่งฝั่งไหนก็ได้`
  }
  const place = placeIn(q)
  if (wantsGuide(q) && !(place && !place.k.endsWith(':0') && !townIn(q))) return guideAnswer(townAsked(q, target, st.day, now), target)
  if (has(q, 'กิจกรรม', 'ทำอะไรดี', 'ทำไรดี', 'น่าทำ', 'เล่นอะไร', 'activity', 'สเก็ต', 'เลื่อนหิมะ', 'จองอะไร')) {
    const id = townAsked(q, target, st.day, now)
    const w = id ? walkById(id)?.walk : undefined
    if (w && GUIDE[id!]) return [`ที่ ${w.title} ทำได้เลยระหว่างเดิน\n${GUIDE[id!].do.map((a) => `• ${a.t}: ${a.how}`).join('\n')}`, ACTIVITIES[id!] && `ต้องซื้อตั๋วหรือเลือก\n${ACTIVITIES[id!].map((a) => `• ${a.name} ${a.price} · ${FIT_TH[a.fit]}`).join('\n')}`].filter(Boolean).join('\n')
    const list = target.walks.flatMap((w) => (ACTIVITIES[w.id] ?? []).map((a) => `• ${a.name} (${w.title}) ${a.price} · ${FIT_TH[a.fit]} · ${a.ahead ? 'ต้องจองล่วงหน้า' : 'ไม่ต้องจอง'}`))
    if (list.length) return `กิจกรรมวันที่ ${target.n}:\n${list.join('\n')}\nเปิดหน้าเมืองแล้วแตะ “กิจกรรม” เพื่อดูวิธีจองและสิ่งที่ทำได้ระหว่างเดิน`
  }
  if (has(q, 'พาส', 'pass', 'ตั๋ว', 'ticket')) {
    return `${PASS.name} (${PASS.valid})\nฟรี: ${PASS.free.slice(0, 6).join(', ')} ฯลฯ\nลด 50%: ${PASS.half.join(', ')}\nลด 25%: ${PASS.quarter.join(', ')}\nไม่รวม: ${PASS.none.join(', ')}\nค่าใช้จ่ายเพิ่มวันที่ ${target.n}: ${target.extra}`
  }
  if (has(q, 'เงิน', 'แลก', 'บาท', 'chf', 'eur', 'ยูโร', 'ฟรังก์')) {
    const rate = ratesOf(s)
    const CUR = '(chf|eur|thb|฿|บาท|ยูโร|ฟรังก์|ฟรังค์|ฟรัง|franc)'
    const m = q.match(new RegExp(`${CUR}?\\s*(\\d+(?:[.,]\\d+)?)\\s*${CUR}?`))
    if (m) {
      const v = Number(m[2].replace(',', '.'))
      const tok = m[3] ?? m[1] ?? 'chf'
      const cur = /eur|ยูโร/.test(tok) ? 'EUR' : /thb|฿|บาท/.test(tok) ? 'THB' : 'CHF'
      if (cur === 'EUR') return `EUR ${v} ≈ ${Math.round(v * rate.eur).toLocaleString()} บาท ≈ CHF ${((v * rate.eur) / rate.chf).toFixed(2)}`
      if (cur === 'THB') return `${v.toLocaleString()} บาท ≈ CHF ${(v / rate.chf).toFixed(2)} ≈ EUR ${(v / rate.eur).toFixed(2)}`
      return `CHF ${v} ≈ ${Math.round(v * rate.chf).toLocaleString()} บาท ≈ EUR ${((v * rate.chf) / rate.eur).toFixed(2)}\n(เรต ${rate.chf} บาทต่อฟรังก์)`
    }
    return `เรตโดยประมาณ: 1 CHF ≈ ${rate.chf} บาท · 1 EUR ≈ ${rate.eur} บาท · แปลงได้ในเครื่องมือ > แปลงเงิน`
  }
  if (has(q, 'บิน', 'flight', 'เครื่อง', 'สนามบิน', 'airport')) {
    const o = FLIGHTS.out, b = FLIGHTS.back
    return `ขาไป: ${o.legs.map((l) => `${l.no} ${l.date} ${l.dep} ${l.from}→${l.to} ${l.arr}`).join(' · ')}\nขากลับ: ${b.legs.map((l) => `${l.no} ${l.date} ${l.dep} ${l.from}→${l.to} ${l.arr}`).join(' · ')}\nวันที่ 1 ม.ค. ถึงสนามบินก่อน 16:30 · อย่างช้า 17:35`
  }
  if (has(q, 'พูด', 'ภาษา', 'ขอบคุณ', 'สวัสดี', 'say')) {
    return PHRASES.map((p) => `${p.th}: ${p.de} (${p.deSay}) / ${p.fr} (${p.frSay})`).join('\n')
  }
  if (has(q, 'ฟองดูว์', 'ราเคล็ตต์', 'อาหารท้องถิ่น', 'เมนู')) {
    return FOOD.map((f) => `• ${f.name} (${f.where}) ${f.price}`).join('\n')
  }
  if (place) {
    const f = SPOTS[place.k] ?? {}
    const story = STORIES[place.k]
    return [`${place.x.name} · วันที่ ${place.d.n} ราว ${place.x.at}`, story && `${story.title}: ${story.t}`, f.hours && `เวลา: ${f.hours}`, f.fee && `ค่าเข้า: ${f.fee}`, f.stand && `ยืนถ่าย: ${f.stand}`, f.wc && `ห้องน้ำ: ${f.wc}`, f.step && `ทางเดิน: ${f.step}`, `ตรวจข้อมูล ${SPOTS_CHECKED}`].filter(Boolean).join('\n')
  }
  for (const w of WHAT_IF) {
    if (q.includes(w.q.slice(0, 6))) return w.a
  }
  if (has(q, 'รถไฟ', 'ขบวน', 'รถบัส', 'train', 'bus', 'รถต่อไป', 'รถออก', 'รถคัน', 'คันต่อไป', 'คันถัดไป', 'ชานชาลา')) {
    if (!st.day) return `ยังไม่ถึงวันเดินทาง · รถขบวนแรกวันที่ 1: ${DAYS[0].firstTrain}`
    const v = todayView(st.day, now, s)
    const deps = v.events.filter((e) => e.depart && !v.past.has(e.id) && e.s + 15 * 60000 > now)
    if (!deps.length) return 'วันนี้ไม่มีรถที่ต้องขึ้นแล้ว · เปิด SBB ถ้าต้องเดินทางเพิ่ม'
    const [a, b2] = deps
    const lines = [`รถคันต่อไป: ${a.start} ${a.title}${a.s > now ? ` (อีก ${fmtDur((a.s - now) / 60000)})` : ' (ถึงเวลาแล้ว)'}`, a.detail]
    const ride = rideFor(a.id)
    if (ride?.[0]?.pl) lines.push(`ชานชาลา ${ride[0].pl} · ${ride.map((r) => r.line).join(' → ')} (ตามตารางที่บันทึกไว้)`)
    const later = servicesFor(a.id).filter((x) => x[0] > a.start).slice(0, 2)
    if (later.length) lines.push(`ถ้าพลาด: ${later.map((x) => `${x[0]} ถึง ${x[1]}`).join(' หรือ ')}`)
    if (a.seat) lines.push(`นั่งฝั่ง${a.seat}`)
    if (b2) lines.push(`คันถัดไป: ${b2.start} ${b2.title}`)
    lines.push('ตรวจชานชาลา/ความล่าช้าในแอป SBB ก่อนเสมอ')
    return lines.join('\n')
  }
  if (has(q, 'ตอนนี้', 'ทำอะไร', 'ต่อไป', 'next', 'now', 'กี่โมง', 'ออก')) {
    if (!st.day) return `ยังไม่ถึงวันเดินทาง · อีก ${st.daysToGo} วันจะถึงวันที่ 26 ธ.ค. ลองจำลองวันเดินทางในตั้งค่าได้`
    const v = todayView(st.day, now, s)
    const parts: string[] = []
    if (v.current) parts.push(`ตอนนี้: ${v.current.start} ${v.current.title}`)
    if (v.target) parts.push(`${v.target.label} ${fmtClock(v.target.leaveAt)} (อีก ${fmtDur((v.target.leaveAt - now) / 60000)}) → ${v.target.ev.title}`)
    if (v.next) parts.push(`ถัดไป: ${v.next.start} ${v.next.title}`)
    return parts.join('\n') || 'วันนี้ครบทุกกิจกรรมแล้ว พักผ่อนได้เลย'
  }
  // the plan of a day only when that is what was asked; anything else is honestly unknown
  if (isDated || has(q, 'แผน', 'โปรแกรม', 'ไปไหน', 'วันนี้')) return `# วันที่ ${target.n} ${target.title}\n${target.lead}\nออกจากที่พัก ${target.leave} · รถแรก ${target.firstTrain} · กลับ ${target.returnBy}`
  return null
}

/** Live state: time, today's position in the plan, corrections, location, live departures. Changes every call — not cached. */
function liveContext(now: number, about?: number): string {
  const st = tripStatus(now)
  const s = getState()
  const lines: string[] = []
  lines.push(`Current Zurich time: ${fmtClock(now)} on ${st.zDate}. Trip phase: ${st.phase}.`)
  if (about && about !== st.day?.n) lines.push(`The user is reading day ${about} in the app. If the question names no day and is not about "now", answer for day ${about} and say which day in the first line.`)
  if (s.sim.on) lines.push('The clock above is a rehearsal (simulation) the user started, not the real time.')
  if (st.day) {
    const day = st.day
    const here = hereNow(day, now, s.settings.aiLocation)
    if (here) {
      const say = (k: NearKind) => nearby(k, here.at, now, { next: here.next, limit: 3 }).map((h) => `${h.s.name} ~${h.min} min walk (${h.s.note})`).join('; ') || 'none within a walk'
      lines.push(`Position ${here.via === 'gps' ? 'from the phone' : 'according to the plan'}: ${here.name}. Saved places (checked ${NEAR_CHECKED}), nearest first. Toilets: ${say('wc')}. Warm seats: ${say('warm')}. Supermarkets: ${say('shop')}.`)
      const p = homePlan(day, here.at, now, s)
      lines.push(`Going back now: leave from ${p.from ?? 'the nearest stop'} to ${p.to}. Saved timetable (${LAST_CHECKED}): next ${p.saved.slice(0, 3).map((r) => `${r.depHM}-${r.arrHM}${r.to ? ` to ${r.to}` : ''}`).join(', ') || 'not saved'}; last ${p.last.map((r) => r.depHM).slice(-1)[0] ?? 'not saved'}.${p.bag ? ` Bags are in a locker at ${p.bag.stop}${p.bag.sure ? '' : ' unless already collected'}: collect them first.` : ''}`)
    }
    const v = todayView(day, now, s)
    lines.push(`Today is day ${day.n}: ${day.title}.`)
    if (v.current) lines.push(`Current activity: ${v.current.start} ${v.current.title} — ${v.current.detail}`)
    if (v.next) lines.push(`Next: ${v.next.start} ${v.next.title}`)
    if (v.target) lines.push(`Must ${v.target.label} ${fmtClock(v.target.leaveAt)} for ${v.target.ev.start} ${v.target.ev.title}.`)
    const pb = s.planB[day.n]
    if (pb) lines.push(`Plan B active today: ${pb}`)
    const shifted = v.events.filter((e) => e.shift && e.s !== e.shift.orig.s)
    if (shifted.length) {
      lines.push(`The group is running late; the app re-planned today (est = estimated next service, verify): ${shifted.map((e) => `${e.title} ${e.shift!.orig.start}→${e.start}${e.shift!.est ? ' (est)' : ''}`).join('; ')}`)
    }
    const missed = Object.entries(s.board).filter(([id, b]) => b === 'missed' && v.events.some((e) => e.id === id))
    if (missed.length) lines.push(`Missed today: ${missed.map(([id]) => v.events.find((e) => e.id === id)!.title).join(', ')}`)
    const deps = v.events.filter((e) => e.depart && e.from && e.to && !v.past.has(e.id) && e.s + 15 * 60000 > now).slice(0, 3)
    for (const d of deps) {
      const seat = seatFor(day, d)
      if (seat) lines.push(`Seat tip for ${d.title}: sit on the ${seat.side === 'ขวา' ? 'right' : 'left'} (facing the direction of travel)${seat.text ? ` — ${seat.text}` : ''}.`)
      const live = latestFor(d.from!, d.to!)
      if (live) {
        const rows = live.list.slice(0, 4).map((c) => `${c.depHM}${c.delay ? ` +${c.delay}min` : ''}${c.platform ? ` pl.${c.platform}` : ''}${c.arrHM ? ` arr ${c.arrHM}` : ''}`)
        lines.push(`Live SBB ${d.from} → ${d.to} (fetched ${fmtClock(live.at)}): ${rows.join(', ')}`)
      }
    }
  }
  const board = currentBoard()
  lines.push(`Forecast (${board.source}, fetched ${new Date(board.at).toISOString().slice(0, 16)}Z; score 0-100 = how worth going, NOT a probability of seeing the summit, computed by this app from ${isDaylight(board) ? basisNow() === 'stay' ? 'the hours we are at each place' : 'the hours 08-16 only' : 'whole-day values'}: open sky for mountains, no rain for towns; not a probability; dates more than 5 days ahead are only a trend): ${days().map((d) => { const f = fxFor(board, VIEW_PLACE[d.cid ?? d.n], d.date); return f ? `day ${d.n} ${VIEW_PLACE[d.cid ?? d.n]} ${wmo(f.code).th} cloud ${f.cloud}% sun ${f.sun}h ${f.lo}..${f.hi}C score ${rate(VIEW_PLACE[d.cid ?? d.n], f).n}${layerWord(board, VIEW_PLACE[d.cid ?? d.n], d.date) ? ` (${layerWord(board, VIEW_PLACE[d.cid ?? d.n], d.date)!.th})` : ''}` : '' }).join('; ')}`)
  const misty = days().flatMap((d) => [...new Set([VIEW_PLACE[d.cid ?? d.n], ...d.weather.map((w) => w.place)])].flatMap((p) => { const m = fxFor(board, p, d.date)?.mist; return m ? [`${d.date} ${p} ${m === 'fog' ? 'fog' : 'fog possible'}`] : [] }))
  lines.push(`Fog in the lowland towns is NOT part of the score (a town score only says how dry it is), so always mention it: ${misty.join(', ') || 'none forecast'}. Models are weak at this fog; tell them to check a live camera.`)
  lines.push(`Scores of every place we could go, per date (source Open-Meteo.com): ${days().map((d) => `${d.date}: ${optionsFor(board, d.date, s.swap23).map((o) => `${o.r.name} ${o.s.n} (${o.fit}${o.views ? `, models ${o.views.agree}` : ''})`).join(', ')}`).join('; ')}. Fit: plan = that day's plan, swap = can be traded inside the app, easy/day/long = reachable from where we sleep, far = not realistic. models same/near/split = whether MeteoSwiss, DWD, ECMWF and GFS agree; split means do not change tickets yet.`)
  lines.push(`Zermatt/Colmar days ${s.swap23 ? 'ARE swapped (Colmar 27 Dec, Zermatt 28 Dec)' : 'are in the original order (Zermatt 27 Dec, Colmar 28 Dec); swapping is possible but TER tickets and the taxi must be booked for the new date'}.`)
  lines.push(`Energy mode: ${s.settings.energy}.`)
  const f = currentFix()
  if (s.settings.aiLocation && s.settings.gps && freshFix(f)) {
    const near = nearestPlace(f)
    lines.push(`User's phone location: ${f.lat.toFixed(4)}, ${f.lng.toFixed(4)} (±${Math.round(f.acc)} m)${near ? `; nearest known place: ${near.name}, ~${Math.round(near.m)} m away` : ''}.`)
  }
  return lines.join('\n')
}

/** The whole trip plan. Stable between calls, so it can be cached. */
function tripContext(): string {
  const list = days().map((d) => {
    const ev = d.events.map((e) => {
      const ride = rideFor(e.id)
      const alt = servicesFor(e.id).filter((x) => x[0] > e.start).slice(0, 3).map((x) => x[0])
      return `${e.start}${e.end ? '–' + e.end : ''} ${e.title}${e.leaveBy ? ` (leave by ${e.leaveBy})` : ''}${ride ? ` [${ride.map((l) => `${l.line}${l.pl ? ` pl.${l.pl}` : ''} ${l.stops[0][0]} ${l.stops[0][1]}→${l.stops[l.stops.length - 1][0]} ${l.stops[l.stops.length - 1][1]}`).join(', ')}${alt.length ? `; later: ${alt.join(', ')}` : ''}]` : ''}`
    }).join('; ')
    const stay = stayById(d.stayId)
    return `Day ${d.n} ${d.date} ${d.title}. Stay: ${stay.name}, ${stay.address}. Bags: ${d.bags}. Extra cost: ${d.extra}. Events: ${ev}. If slow: ${d.ifBroken.slow} If tired: ${d.ifBroken.tired} If weather bad: ${d.ifBroken.weather} Activities: ${d.walks.flatMap((w) => (ACTIVITIES[w.id] ?? []).map((a) => `${a.name} ${a.price} [${a.fit}] ${a.book}`)).join('; ')}. Restaurants: ${d.restaurants.map((r) => `${r.name} ${r.price} ${r.hours}`).join('; ')}. Mom: ${d.mom.walking}; wait at ${d.mom.wait}.${d.seats.length ? ` Seats: ${d.seats.map((x) => `${x.leg}: ${x.side}`).join('; ')}.` : ''}`
  }).join('\n')
  const pass = days().flatMap((d) => d.walks.flatMap((w) => (PLACE_PASS[w.id] ? [`${w.title}: ${PASS_TH[PLACE_PASS[w.id].k].t} (${PLACE_PASS[w.id].t})`] : []))).join('\n')
  const plans = PLAN_B.map((p) => `${p.id} ${p.title} (${p.when}; days ${p.days}): ${p.applies.map(n => 'day ' + n + ' (estimated): ' + planStepsForDay(p, n).map(x => x.join(' ')).join('; ')).join(' | ')}`).join('\n')
  const spots = days().flatMap((d) => d.walks.flatMap((w) => w.stops.map((x, i) => { const f = spotRich(`${w.id}:${i}`); return f ? `day ${d.n} ${x.at} ${x.name}: ${[f.hours, f.fee, f.stand, f.wc, f.step].filter(Boolean).join(' | ')}` : '' }))).filter(Boolean).join('\n')
  return `Group: 3 Thai travellers (son who leads, his partner, his mother).\n\nITINERARY\n${list}\n\nSWISS TRAVEL PASS by place (checked ${PASS_CHECKED})\n${pass}\n\nPLACES (hours | fee | where to stand | toilet | footing; checked ${SPOTS_CHECKED})\n${spots}\n\nSTORIES told in the app, by place (full text of the ones that matter now is under NOW)\n${Object.keys(GUIDE).map((id) => `${id}: ${GUIDE[id].hook} | ${storiesOf(id).map((x) => x.story.title).join('; ')}`).join('\n')}\n\nTRAIN WINDOWS (side facing forward)\n${SIGHTS.map((x) => `${x.ride} ${x.a}-${x.b} ${x.side}: ${x.name}`).join('; ')}\n\nPLAN B\n${plans}\n\nPASS: free ${PASS.free.join(', ')}; 50% off ${PASS.half.join(', ')}; 25% off ${PASS.quarter.join(', ')}; not covered ${PASS.none.join(', ')}.\nEMERGENCY: ${EMERGENCY.map((e) => `${e.n} ${e.label} ${e.where}`).join('; ')}.`
}

const SYSTEM = `You are ALPEN, a calm, practical Thai-speaking travel companion for a family of three (a son who leads the trip, his partner, and his mother) on a winter trip in Switzerland and Alsace, 26 Dec 2026 – 1 Jan 2027.
Answer in Thai, for reading on a phone in the cold: the answer itself first, then at most 5 short lines.
FORMAT, always:
# the answer in one short line (a decision, a time, a yes or no with the reason; never a topic title)
@ 13:07 | a line that starts with a time or a height, one per line, only when times matter
plain lines or "• " bullets for the rest
> a short question the user may want to ask next (one or two of these, last)
No other Markdown, no tables, no bold.
You have tools that read this app and the live timetable. Call them instead of guessing whenever the question is about trains now, whether they can still make it or stay longer, fog, cloud or view, what is nearby, the way home, or money spent. Call several at once if useful. For general knowledge or what is already in the trip data below, answer directly without tools.
You cannot change the plan. When a tool says a button is shown, you may tell the user to press it.
If a photo is attached, read it: translate menus and signs, read departure boards and ticket machines, and relate it to the plan. For food, name what contains pork, beef, nuts, dairy or alcohol only if the text says so, and say when you cannot read something. Never name a person in a photo.
Ground every schedule, price, address and booking detail in the trip data provided. If something is not in the data or may have changed (live timetables, opening hours, weather), say so plainly and tell them to check SBB, the operator, or MeteoSwiss. Never invent train times; live departures are only those from live_trains or listed under "Live SBB".
If the user's location is given, use it for nearby advice (how far, which way, what is close), but say distances are approximate.
You may answer general travel questions beyond the plan (culture, food, history, phrases) as a knowledgeable guide.
Prioritise safety (mountain weather, ice, darkness ~16:45) and the mother's comfort.`

const WEB_NOTE = 'Web search is available: use it for things that change (opening hours today, events, closures, news, weather alerts) or that are not in the trip data, and name the source briefly.'

export interface AskOpts {
  /** the day page that is open */
  about?: number
  web: boolean
  onText: (t: string) => void
  /** what is being looked up right now, in Thai */
  onStep?: (t: string) => void
  signal?: AbortSignal
  /** photos of this session by message time, as data URLs */
  photos?: Map<number, string>
}

export interface AskResult {
  text: string
  web: boolean
  acts?: Do[]
  used?: string[]
  sources?: { url: string; title: string }[]
}
const done = (text: string, t: Trail): AskResult => ({ text, web: t.used.includes(TOOL_TH.search_web[1]), acts: t.acts.slice(0, 3), used: t.used, sources: t.sources.slice(0, 4) })
const ROUNDS = 5

function history(h: ChatMsg[]) {
  return h
    .filter((m) => m.text.trim())
    .slice(-12)
    .map((m) => ({ m, role: m.role, content: m.role === 'assistant' ? plain(m.text) : m.text }))
}

/** Full stories for the day in hand and for any town the question names, so the rest need not be sent every time. */
function talesFor(h: ChatMsg[], now: number, about?: number): string {
  const d = tripStatus(now).day ?? days()[(about ?? 1) - 1]
  const named = townIn(h.filter((m) => m.role === 'user').at(-1)?.text ?? '')
  const ids = [...new Set([...(named ? [named] : []), ...d.walks.map((w) => w.id)])]
  return `\nSTORIES (sourced)\n${ids.map((id) => `${id}: ${GUIDE[id]?.talk ?? ''} ${storiesOf(id).map((x) => `${x.s.name}: ${x.story.t}`).join(' ')}`).join('\n')}`
}

/** The last photos are sent with their question; older ones have been answered. */
const photoOf = (m: ChatMsg, h: ChatMsg[], o: AskOpts) => (h.filter((x) => o.photos?.has(x.ts)).slice(-2).includes(m) ? o.photos!.get(m.ts) : undefined)

/** Ask Claude with the user's own API key (browser → api.anthropic.com). Streams text into onText. */
export async function askClaude(h: ChatMsg[], apiKey: string, now: number, o: AskOpts): Promise<AskResult> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 })
  const st = tripStatus(now)
  const system = [
    { type: 'text' as const, text: SYSTEM },
    { type: 'text' as const, text: tripContext(), cache_control: { type: 'ephemeral' as const } },
    { type: 'text' as const, text: `${o.web ? `${WEB_NOTE}\n\n` : ''}NOW\n${liveContext(now, o.about)}${talesFor(h, now, o.about)}` },
  ]
  const own = TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters }))
  const search = { type: 'web_search_20260318' as const, name: 'web_search' as const, max_uses: 3, user_location: { type: 'approximate' as const, country: st.day?.cid === 3 ? 'FR' : 'CH', timezone: 'Europe/Zurich' } }

  const run = async (web: boolean): Promise<AskResult> => {
    const trail = newTrail()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const messages: any[] = history(h).map(({ m, role, content }) => {
      const p = photoOf(m, h, o)?.match(/^data:(image\/\w+);base64,(.+)$/)
      return { role, content: p ? [{ type: 'image', source: { type: 'base64', media_type: p[1], data: p[2] } }, { type: 'text', text: content }] : content }
    })
    let text = ''
    for (let round = 0; round < ROUNDS; round++) {
      let acc = ''
      const stream = client.beta.messages.stream(
        {
          model: 'claude-opus-5-5',
          max_tokens: 2500,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: 'low' },
          system,
          messages,
          tools: web ? [...own, search] : own,
          ...(round === ROUNDS - 1 ? { tool_choice: { type: 'none' as const } } : {}),
        },
        { signal: o.signal },
      )
      stream.on('text', (t) => { acc += t; o.onText(acc) })
      const final = await stream.finalMessage()
      if (final.content.some((b) => b.type === 'server_tool_use') && !trail.used.includes(TOOL_TH.search_web[1])) trail.used.push(TOOL_TH.search_web[1])
      if (final.stop_reason === 'refusal') return done(acc || 'ขออภัย คำถามนี้ตอบไม่ได้ ลองถามใหม่อีกแบบ', trail)
      if (acc.trim()) text = acc
      messages.push({ role: 'assistant', content: final.content })
      if (final.stop_reason === 'pause_turn') continue
      const calls = final.content.flatMap((b) => (b.type === 'tool_use' ? [b] : []))
      if (final.stop_reason !== 'tool_use' || !calls.length) break
      o.onText('')
      o.onStep?.(TOOL_TH[calls[0].name]?.[0] ?? 'กำลังดูข้อมูล')
      messages.push({ role: 'user', content: await Promise.all(calls.map(async (c) => ({ type: 'tool_result', tool_use_id: c.id, content: await runTool(c.name, c.input, { now, about: o.about }, trail) }))) })
    }
    return done(text, trail)
  }

  if (!o.web) return run(false)
  try {
    return await run(true)
  } catch (e) {
    // web search not enabled for this key/organization: answer without it rather than fail
    if ((e as { status?: number })?.status === 400) return run(false)
    throw e
  }
}

const OR_URL = 'https://openrouter.ai/api/v1/chat/completions'
type Note = { type?: string; url_citation?: { url?: string; title?: string } }
interface Call { id: string; name: string; args: string }
interface Chunk { error?: { message?: string; code?: number }; choices?: { delta?: { content?: string; reasoning?: string; reasoning_details?: unknown[]; annotations?: Note[]; tool_calls?: { index?: number; id?: string; function?: { name?: string; arguments?: string } }[] } }[] }
const cite = (list: Note[] | undefined, t: Trail) => { for (const a of list ?? []) { const u = a.url_citation?.url; if (u && /^https?:\/\//.test(u) && !t.sources.some((s) => s.url === u)) t.sources.push({ url: u, title: a.url_citation?.title ?? '' }) } }

/** Ask any model through OpenRouter (OpenAI-compatible chat completions, streamed), letting it call the app's own tools. */
export async function askOpenRouter(h: ChatMsg[], key: string, model: string, now: number, o: AskOpts): Promise<AskResult> {
  const post = async (body: Record<string, unknown>) => {
    const res = await fetch(OR_URL, {
      method: 'POST',
      signal: o.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'HTTP-Referer': location.origin, 'X-Title': 'ALPEN Swiss Guide' },
      body: JSON.stringify({ model: model || 'openrouter/auto', ...body }),
    })
    if (res.ok && res.body) return res
    let msg = ''
    try { msg = ((await res.json()) as { error?: { message?: string } })?.error?.message ?? '' } catch { /* not json */ }
    throw Object.assign(new Error(msg || `HTTP ${res.status}`), { status: res.status })
  }
  /** a separate short request, so only questions that need the web pay for a search */
  const web = async (q: string, t: Trail) => {
    const res = await post({ max_tokens: 1200, reasoning: { effort: 'low' }, plugins: [{ id: 'web', max_results: 4 }], messages: [{ role: 'user', content: `Today is ${zParts(now).date}. Answer from the web results in at most 6 short lines, with dates and the name of the source. Say so if the results do not answer it. Question: ${q}` }] })
    const j = (await res.json()) as { choices?: { message?: { content?: string; annotations?: Note[] } }[] }
    const m = j.choices?.[0]?.message
    cite(m?.annotations, t)
    return m?.content || 'Nothing found.'
  }
  const read = async (res: Response) => {
    const reader = res.body!.getReader(), dec = new TextDecoder()
    const out = { text: '', reasoning: '', details: [] as unknown[], notes: [] as Note[], calls: [] as Call[] }
    let buf = ''
    for (;;) {
      const { value, done: end } = await reader.read()
      if (end) return out
      buf += dec.decode(value, { stream: true })
      let nl: number
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim()
        buf = buf.slice(nl + 1)
        if (!line.startsWith('data:')) continue // comments (": OPENROUTER PROCESSING") and blank lines
        const data = line.slice(5).trim()
        if (data === '[DONE]') return out
        let j: Chunk
        try { j = JSON.parse(data) as Chunk } catch { continue }
        if (j.error) throw Object.assign(new Error(j.error.message ?? 'error'), { status: j.error.code ?? 500 })
        const d = j.choices?.[0]?.delta
        if (!d) continue
        if (d.reasoning) out.reasoning += d.reasoning
        if (d.reasoning_details) out.details.push(...d.reasoning_details)
        if (d.annotations) out.notes.push(...d.annotations)
        for (const c of d.tool_calls ?? []) {
          const i = c.index ?? 0
          const x = (out.calls[i] ??= { id: '', name: '', args: '' })
          if (c.id) x.id = c.id
          if (c.function?.name) x.name = c.function.name
          if (c.function?.arguments) x.args += c.function.arguments
        }
        if (d.content) { out.text += d.content; o.onText(out.text) }
      }
    }
  }
  const sys = `${SYSTEM}${o.web ? `\n${WEB_NOTE}` : ''}\n\n${tripContext()}\n\nNOW\n${liveContext(now, o.about)}${talesFor(h, now, o.about)}`
  const tools = [...TOOLS, ...(o.web ? [WEB_TOOL] : [])].map((f) => ({ type: 'function', function: f }))
  const run = async (withTools: boolean): Promise<AskResult> => {
    const trail = newTrail()
    const messages: Record<string, unknown>[] = [{ role: 'system', content: sys }, ...history(h).map(({ m, role, content }) => {
      const p = photoOf(m, h, o)
      return { role, content: p ? [{ type: 'text', text: content }, { type: 'image_url', image_url: { url: p } }] : content }
    })]
    let text = ''
    for (let round = 0; round < ROUNDS; round++) {
      const r = await read(await post({ stream: true, max_tokens: 3000, reasoning: { effort: 'low' }, messages, ...(withTools ? { tools, ...(round === ROUNDS - 1 ? { tool_choice: 'none' } : {}) } : o.web ? { plugins: [{ id: 'web', max_results: 3 }] } : {}) }))
      cite(r.notes, trail)
      if (r.text.trim()) text = r.text
      const calls = r.calls.filter((c) => c?.name)
      if (!calls.length) break
      o.onText('')
      o.onStep?.(TOOL_TH[calls[0].name]?.[0] ?? 'กำลังดูข้อมูล')
      calls.forEach((c, i) => { c.id ||= `call_${round}_${i}` })
      // the model's own reasoning has to come back unchanged, or some of them refuse the next step
      messages.push({ role: 'assistant', content: r.text || null, tool_calls: calls.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: c.args || '{}' } })), ...(r.details.length ? { reasoning_details: r.details } : r.reasoning ? { reasoning: r.reasoning } : {}) })
      const results = await Promise.all(calls.map(async (c) => {
        let args: unknown = {}
        try { args = JSON.parse(c.args || '{}') } catch { return 'The arguments were not valid JSON.' }
        return runTool(c.name, args, { now, about: o.about, web: o.web ? web : undefined }, trail)
      }))
      calls.forEach((c, i) => messages.push({ role: 'tool', tool_call_id: c.id, content: results[i] }))
    }
    if (!withTools && o.web && trail.sources.length) trail.used.push(TOOL_TH.search_web[1])
    return done(text, trail)
  }
  try {
    return await run(true)
  } catch (e) {
    // a model without function calling still answers, from the trip data alone
    const { status, message } = e as { status?: number; message?: string }
    if ((status === 400 || status === 404) && /tool|function/i.test(message ?? '')) return run(false)
    throw e
  }
}

export function aiError(e: unknown, provider: 'claude' | 'openrouter' = 'claude'): string {
  const err = e as { status?: number; name?: string; message?: string }
  const who = provider === 'claude' ? 'Claude' : 'OpenRouter'
  if (err?.name === 'AbortError') return 'ยกเลิกแล้ว'
  if (err?.status === 401) return 'API key ไม่ถูกต้อง ตรวจในหน้าตั้งค่า'
  if (err?.status === 402) return 'เครดิต OpenRouter ไม่พอ เติมเครดิตที่ openrouter.ai'
  if (/image/i.test(err?.message ?? '') && (err?.status === 404 || err?.status === 400)) return 'โมเดลที่เลือกไว้อ่านรูปไม่ได้ เปลี่ยนโมเดลในหน้าตั้งค่า'
  if (err?.status === 404 && provider === 'openrouter') return 'ไม่พบโมเดลนี้ใน OpenRouter ตรวจชื่อโมเดลในหน้าตั้งค่า'
  if (err?.status === 429) return 'เรียกใช้ถี่เกินไป รอสักครู่แล้วลองใหม่'
  if (err?.status && err.status >= 500) return `เซิร์ฟเวอร์ ${who} ขัดข้องชั่วคราว ใช้คำตอบออฟไลน์ไปก่อน`
  return `ต่อ ${who} ไม่ได้ (ออฟไลน์?) ใช้คำตอบออฟไลน์แทน`
}


interface SampleResult { text: string; truncated?: boolean; sources?: { url: string; title: string }[] }
type Sample = ((input: { role: 'user' | 'assistant'; content: string }[], opts?: Record<string, unknown>) => Promise<SampleResult>) & { limits?: () => Promise<{ webSearch?: boolean }> }

/** In the Claude preview the page can ask Claude directly: no key to paste. */
export async function askPreview(h: ChatMsg[], now: number, o: AskOpts): Promise<AskResult & { sources?: { url: string; title: string }[] }> {
  const sample = await capability<Sample>('sample')
  if (!sample) throw Object.assign(new Error('unavailable'), { code: 'not_granted' })
  const web = o.web && !!(await sample.limits?.().catch(() => null))?.webSearch
  const turns = history(h)
  const brief = `${SYSTEM}${web ? `\n${WEB_NOTE}` : ''}\nNo tools are available here: answer from the data below.\n\n${tripContext()}\n\nNOW\n${liveContext(now, o.about)}${talesFor(h, now, o.about)}`
  // the conversation must start with the user and carry its own instructions
  const first = turns.findIndex((m) => m.role === 'user')
  const input = turns.slice(Math.max(0, first)).map((m, i) => ({ role: m.role, content: i === 0 ? `${brief}\n\n---\nQuestion: ${m.content}` : m.content })) as { role: 'user' | 'assistant'; content: string }[]
  const r = await sample(input, { cache: false, signal: o.signal, onText: ({ text }: { text: string }) => o.onText(text), ...(web ? { webSearch: true } : {}) })
  return { text: r.text, web: !!r.sources?.length, sources: r.sources?.filter((s) => /^https?:\/\//.test(s.url)).slice(0, 5) }
}

export function previewError(e: unknown): string {
  const code = (e as { code?: string })?.code
  if ((e as Error)?.name === 'AbortError') return 'หยุดแล้ว'
  if (code === 'not_granted') return 'ยังไม่ได้อนุญาตให้ถาม Claude จากหน้านี้'
  if (code === 'rate_limited') return 'ถามถี่เกินไป รอสักครู่แล้วลองใหม่'
  return 'ตอนนี้ถาม Claude ไม่ได้'
}
