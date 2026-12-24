import type { Day } from '../data'
import { walkById } from '../data'
import { REGIONS } from '../data/regions'
import { FLIGHTS } from '../data/places'
import { WHAT_IF } from '../data/planb'
import { EMBASSIES, MONEY_TIPS, PASS, SAFETY, SPECIAL_EVENTS } from '../data/reference'
import { PLACE_PASS } from '../data/pass'
import { SPOTS } from '../data/spots'
import { days, rideFor } from './days'
import { townIn } from './guideMode'
import { toTHB } from './money'
import type { Do, Reply } from './reply'
import { AIRPORT_BY, AIRPORT_LAST } from './home'
import { search } from './search'
import { skyBrief } from './skybrief'
import { FIT_TH as GO_TH, optionsFor } from './skyplan'
import { bestDays, regionOf, skyAt } from './skysay'
import { getState } from './store'
import { fmtDur, toMin, zParts } from './time'
import { minutesIn, whatIf } from './whatif'
import { currentBoard } from './weather'

const has = (q: string, ...k: string[]) => k.some((w) => q.includes(w))
const asks = (q: string) => /ไหม|มั้ย|มัย|หรือ|รึ|ยัง|\?/.test(q)
const wi = (k: string) => WHAT_IF.find((w) => w.q.includes(k))?.a ?? ''
const lines = (...x: (string | false | null | undefined | 0)[]) => x.filter(Boolean).join('\n')
const SAVED = ['ข้อมูลในเครื่อง']
const SOS: Do = { t: 'เปิดหน้าขอความช่วยเหลือ', o: { kind: 'sos' } }

/** The region a question names, by any word of its name. */
export function regionIn(q: string) {
  return REGIONS.find((r) => [...r.name.split(/[ ·]+/), r.fx].some((w) => w.length > 3 && !/^(Kleine|Kulm|เมืองเก่า)$/.test(w) && q.includes(w.toLowerCase())))
    ?? (/matterhorn|แมทเทอร์|มัทเทอร์/.test(q) ? REGIONS[0] : undefined)
}

/** Everyday questions that the older keyword rules missed or mistook for something else. Null = not one of these. */
export function faq(q: string, now: number, target: Day, today: Day | undefined, dated: boolean): Reply | null {
  const s = getState()
  const reg = regionIn(q)
  const named = townIn(q)
  /** the day of the place that is named, unless a date was given */
  const day = dated ? target : days().find((d) => (named && d.walks.some((w) => w.id === named)) || (reg?.cid && (d.cid ?? d.n) === reg.cid)) ?? target
  const fr = day.date === days().find((d) => d.cid === 3)?.date

  if (has(q, 'ปวดหัว', 'หายใจไม่', 'หน้ามืด', 'เวียนหัว', 'คลื่นไส้')) return { text: lines('# ลงที่ต่ำก่อน', SAFETY.find((x) => x.title.includes('อากาศบาง'))?.text, wi('ไม่สบาย')), acts: [SOS], used: SAVED }
  if (/(แม่|แฟน|พ่อ|คน|ลูก)\S{0,6}หาย/.test(q)) return { text: lines('# อยู่กับที่ อย่าเดินหา', wi('พลัดหลง')), acts: [SOS, { t: 'การ์ดคุณแม่', o: { kind: 'family' } }], used: SAVED }
  if (/หาย(?!ใจ|ดี|ไหม|ยัง|ปวด)|ทำตก|ลืมของ|ลืมไว้|ขโมย|ล้วงกระเป๋า|โดนล้วง/.test(q)) {
    const cop = fr ? '17 (ตำรวจฝรั่งเศส) หรือ 112' : '117 (ตำรวจสวิส) หรือ 112'
    const emb = EMBASSIES[fr ? 1 : 0]
    if (has(q, 'พาสปอร์ต', 'passport')) return { text: lines('# แจ้งตำรวจ แล้วโทรสถานทูตไทย', `• แจ้งตำรวจเพื่อขอใบแจ้งความ ${cop}`, `• ${emb.name} ${emb.display}`, `• ${emb.address}`, '• เตรียมรูปพาสปอร์ตที่ถ่ายไว้ในมือถือ'), acts: [SOS], used: SAVED }
    if (has(q, 'กระเป๋าสตางค์', 'กระเป๋าตัง', 'บัตร', 'เงินหาย')) return { text: lines('# อายัดบัตรในแอปธนาคารก่อน', '• กดอายัดทุกใบในแอป หรือโทรหลังบัตรจากเบอร์ที่จดไว้', `• แจ้งตำรวจ ${cop} ขอใบแจ้งความไว้เคลมประกัน`, `• ถ้าน่าจะหล่นบนรถ: ${wi('ลืมของ')}`, '• ระหว่างนี้ใช้บัตรอีกใบหรือมือถือของคนอื่นจ่ายก่อน'), acts: [SOS], used: SAVED }
    return { text: lines('# แจ้งที่เคาน์เตอร์สถานีให้เร็วที่สุด', wi('ลืมของ'), `ถ้าถูกขโมย แจ้งตำรวจ ${cop} ขอใบแจ้งความไว้เคลมประกัน`), acts: [SOS], used: SAVED }
  }
  if (/ซิม|อินเทอร์เน็ต|อินเตอร์เน็ต|สัญญาณ|ไม่มีเน็ต|เน็ต|wifi|wi-fi|ไวไฟ|โรมมิ่ง/.test(q) && !/ไม่ใช้เน็ต/.test(q)) return { text: lines('# เปิดโหมดเครื่องบิน 10 วินาทีแล้วปิด', '• ถ้ายังไม่ได้ เปิดโรมมิ่งข้อมูลของซิมท่องเที่ยว แล้วเลือกเครือข่ายเอง', fr && '• วันนี้อยู่ฝรั่งเศส ซิมที่ใช้ได้เฉพาะสวิสจะไม่มีสัญญาณ', `• ${wi('อินเทอร์เน็ต')}`, '• แผนและเวลารถที่บันทึกไว้ในแอปนี้เปิดได้โดยไม่ใช้เน็ต'), used: SAVED }
  if (/แบต|ชาร์จไม่|ชาร์ตไม่/.test(q)) return { text: lines('# เก็บมือถือไว้ในเสื้อชั้นใน', wi('แบตหมด')), used: SAVED }
  if (/ประปา|น้ำก๊อก|ก๊อก|น้ำดื่ม|น้ำเปล่า/.test(q)) return { text: lines('# ดื่มได้ ทั้งสวิสและฝรั่งเศส', '• เติมจากก๊อกหรือน้ำพุในเมืองได้ ยกเว้นที่มีป้าย Kein Trinkwasser หรือ Eau non potable', '• ในร้านขอน้ำก๊อกว่า Leitungswasser บางร้านในสวิสคิดเงิน'), used: SAVED }
  if (/ทิป/.test(q)) return { text: lines('# ไม่ต้องให้', MONEY_TIPS.find((x) => x.includes('ทิป'))), used: SAVED }
  if (/ปลั๊ก|หัวชาร์จ|อะแดปเตอร์|adapter/.test(q)) return { text: lines('# หัวกลมบางสองขา (Type C) ใช้ได้ทั้งสองประเทศ', '• หัวแบนหรือสามขาแบบไทย ต้องใช้ตัวแปลง สวิสเป็น Type J ฝรั่งเศสเป็น Type E', '• ไฟ 230 โวลต์ เท่าไทยโดยประมาณ ที่ชาร์จมือถือใช้ได้เลย'), used: SAVED }
  if (/พาสปอร์ต|passport|วีซ่า|ตม\.?|ข้ามแดน/.test(q)) return { text: lines(fr || reg?.id === 'colmar' ? '# ต้องพกตัวจริงทุกคน' : '# พกติดตัวทุกวัน', 'Colmar อยู่ฝรั่งเศส รถข้ามแดนอาจมีคนตรวจ', `เจ้าหน้าที่รถไฟสวิสขอดูคู่กับพาสด้วย · ${PASS.note}`), used: SAVED }
  if (/แท็กซี่|taxi/.test(q)) {
    const t = s.taxi, d = days().find((x) => x.cid === 3)!, rides = d.events.filter((e) => e.kind === 'taxi')
    return { text: lines(t.phone ? `# โทร ${t.phone}${t.name ? ` ${t.name}` : ''}` : '# ยังไม่ได้ใส่เบอร์คนขับไว้ในแอป', ...rides.map((e) => `@ ${e.start} | ${e.title}`), !t.phone && 'นัดได้แล้วใส่ชื่อ เบอร์ และราคาไว้ จะโทรจากการ์ดวันเดินทางได้เลย'), acts: [{ t: t.phone ? 'ดูข้อมูลแท็กซี่' : 'ใส่เบอร์คนขับ', to: 'guide/wallet' }], used: SAVED }
  }
  if (/ใส่เสื้อ|แต่งตัว|กี่ชั้น|ใส่อะไร|ใส่ไร|เสื้อผ้า|ใส่ชุด/.test(q)) {
    const b = skyBrief(currentBoard(), day, s.swap23, zParts(now).date)
    return b && { text: lines(`# ${b.wear}`, `วันที่ ${day.n} ${day.title}`, day.carry.some((x) => /ลื่น/.test(x)) && 'พกแผ่นกันลื่นไปด้วย', '> ลื่นไหมทางเดิน'), acts: [{ t: 'ดูพยากรณ์', o: { kind: 'fx', date: day.date } }], used: ['พยากรณ์'] }
  }
  if (/ตื่น|ปลุก|ออกจากที่พักกี่โมง|ออกจากห้องกี่โมง|พรุ่งนี้ออกกี่โมง/.test(q)) return { text: lines(`# ${/^[~\d]/.test(target.wake) ? `ตื่น ${target.wake}` : target.wake}`, /^\d/.test(target.leave) && `@ ${target.leave.slice(0, 5)} | ออกจากที่พัก${target.leave.slice(5)}`, `@ ${target.firstTrain.slice(0, 5)} | ${target.firstTrain.slice(5).trim() || 'รถขบวนแรก'}`, `วันที่ ${target.n} ${target.title}`, '> ใส่เสื้อกี่ชั้นดีพรุ่งนี้'), acts: [{ t: `ดูแผนวันที่ ${target.n}`, to: `day/${target.n}` }], used: ['แผนของวัน'] }
  if (/สรุป/.test(q)) {
    const m = has(q, 'แม่')
    return { text: lines(`# ${target.title}`, target.tagline, /^\d/.test(target.leave) && `@ ${target.leave.slice(0, 5)} | ออกจากที่พัก`, ...target.events.filter((e) => e.kind === 'visit' || e.kind === 'walk').slice(0, 5).map((e) => `@ ${e.start} | ${e.title}`), `กลับ ${target.returnBy}`, m && `เดิน ${target.mom.walking} · ที่อุ่น ${target.mom.warm}`), acts: [{ t: `ดูแผนวันที่ ${target.n}`, to: `day/${target.n}` }], used: ['แผนของวัน'] }
  }
  if (/วันไหน/.test(q) && /ฟ้า|อากาศ|แดด|วิว/.test(q)) return bestDays(now)
  if (/ของฝาก|ซื้ออะไรกลับ|ซื้อไรกลับ/.test(q)) return { text: lines('# ช็อกโกแลตจาก Coop หรือ Migros คุ้มสุด', '• แบ่งซื้อในเมืองก่อนวันที่ 1 ม.ค. เพราะร้านส่วนใหญ่ปิด', `• ${MONEY_TIPS.find((x) => /Tax free/.test(x))}`, '• กระเป๋าขากลับ 20 กก. ต่อคน'), used: SAVED }
  if (/จองที่นั่ง|ต้องจองรถ|จองรถไฟ/.test(q)) return { text: lines('# ไม่ต้องจอง', 'รถไฟในแผนขึ้นแล้วหาที่นั่งเองได้ ดูตู้ชั้น 2', 'TER ไป Colmar ต้องมีตั๋ว แต่ไม่ระบุที่นั่ง', '> นั่งฝั่งไหนวิวดี'), used: SAVED }
  if (/พลุ|เคาท์ดาวน์|เคานต์ดาวน์|ข้ามปี|นับถอยหลัง/.test(q)) {
    const e = SPECIAL_EVENTS.find((x) => x.title.includes('พลุ'))!
    return { text: lines('# ริมทะเลสาบแถว Europaplatz คืน 31 ธ.ค.', 'คืนนั้นมีระฆังโบสถ์และพลุของคนทั่วไป ไม่ใช่งานทางการ', `พลุทางการจัด ${e.date} ${e.time.split(' ')[0]} ตอนนั้นเราอยู่บนเครื่องแล้ว`, ...(walkById('luzern-nye')?.walk.stops ?? []).slice(-2).map((x) => `@ ${x.at} | ${x.name}`)), acts: [{ t: 'ดูเส้นทางคืนปีใหม่', to: 'walk/luzern-nye' }], used: SAVED }
  }
  if (/ปีใหม่|วันหยุด|สิ้นปี|1 ม\.?ค|31 ธ\.?ค/.test(q) && /เปิด|ปิด|ร้าน/.test(q)) return { text: lines('# 1 ม.ค. ร้านในเมืองปิดเกือบหมด', ...days().filter((d) => d.n >= 6).map((d) => `• ${d.dateTh}: ${d.notice.text}`), wi('ร้านอาหารเต็ม')), used: SAVED }
  if (/ลื่น|น้ำแข็งบนทาง|เดินยากไหม/.test(q)) {
    const w = day.walks.find((x) => x.id === named) ?? day.walks[0]
    const tips = w ? w.stops.flatMap((x, i) => { const t = SPOTS[`${w.id}:${i}`]?.step; return t ? [`• ${x.name}: ${t}`] : [] }).slice(0, 4) : []
    return { text: lines('# เผื่อว่าลื่น ใส่แผ่นกันลื่นไปด้วย', w && `วันที่ ${day.n} ${w.title}`, ...tips, day.caution && `ระวัง: ${day.caution}`), acts: w ? [{ t: 'ดูเส้นทางเดิน', to: `walk/${w.id}` }] : [], used: ['ข้อมูลจุดเดิน'] }
  }
  if (/ช้า|สาย(?!การบิน)|เลท|อยู่ต่อ|อยู่นาน|นานกว่า|ไม่ทัน/.test(q) && (minutesIn(q) != null || /ถ้า|ทันไหม|ทันมั้ย|อยู่ต่อ/.test(q))) return whatIf(day.date === target.date || !today ? day : target, now, minutesIn(q) ?? 30, q)
  if (reg && !has(q, 'ที่ไหน') && /แทน|เปลี่ยนไป|ย้ายไป|ไปได้ไหม|ไปได้มั้ย/.test(q)) {
    const o = optionsFor(currentBoard(), target.date, s.swap23).find((x) => x.r.id === reg.id)
    if (o) return { text: lines(`# ${o.fit === 'far' ? 'ไกลเกินไปสำหรับวันนั้น' : o.fit === 'plan' ? 'อยู่ในแผนวันนั้นแล้ว' : `ไปได้ ${GO_TH[o.fit]}`}`, `วันที่ ${target.dateTh} ${o.r.name} ได้ ${o.s.n} คะแนน ${o.s.th}`, o.ride, ...o.effect.map((x) => `• ${x}`), `ตั๋ว: ${o.r.passNote}`), acts: [{ t: 'เทียบทุกที่', o: { kind: 'fx', date: target.date } }, { t: 'ค้นรถสด', to: 'guide/live' }], used: ['พยากรณ์', 'เวลาเดินทางโดยประมาณ'] }
  }
  if (/ใช้เงินไป|ใช้ไปเท่า|จ่ายไปเท่า|หมดไปเท่า|ใช้ไปกี่/.test(q)) {
    const one = !has(q, 'ทั้งทริป', 'รวม'), list = s.expenses.filter((e) => !one || e.day === target.n)
    const sum = list.reduce((a, e) => a + toTHB(e.amount, e.cur), 0)
    return { text: lines(list.length ? `# ${Math.round(sum).toLocaleString()} บาท` : '# ยังไม่ได้จดรายจ่าย', `${one ? `วันที่ ${target.n}` : 'ทั้งทริป'} ${list.length} รายการ`, ...list.slice(-4).map((e) => `• ${e.note || e.cat} ${e.cur} ${e.amount}`)), acts: [{ t: 'เปิดค่าใช้จ่าย', to: 'guide/expenses' }], used: ['รายจ่ายที่จดไว้'] }
  }
  if ((reg || named) && /ค่าขึ้น|ค่าตั๋ว|ค่าเข้า|เท่าไหร่|เท่าไร|กี่บาท|กี่ฟรังก์|ราคา/.test(q)) {
    const t = (named && PLACE_PASS[named]?.t) || reg?.passNote
    if (t) return { text: lines(`# ${t}`, has(q, 'บัตร', 'เงินสด') && MONEY_TIPS[0]), acts: [{ t: 'ดูพาสทั้งหมด', to: 'guide/pass' }], used: SAVED }
  }
  if (/ใช้เวลา|กี่ชั่วโมง|กี่นาที|นานไหม|นานแค่ไหน|นานเท่า/.test(q)) {
    const w: string[] = q.match(/[a-zü]{4,}/g) ?? []
    const hit = days().flatMap((d) => d.events.filter((e) => e.depart && e.end).map((e) => ({ d, e, t: e.title.toLowerCase(), n: w.filter((x) => e.title.toLowerCase().includes(x)).length })))
      .filter((x) => x.n >= Math.min(2, w.length) && x.n > 0 && (w.length < 2 || x.t.indexOf(w[0]!) <= x.t.indexOf(w[1]!)))
      .sort((a, b) => Number(b.d.n === day.n) - Number(a.d.n === day.n) || b.n - a.n)[0]
    if (hit) { const m = toMin(hit.e.end!) - toMin(hit.e.start); return { text: lines(`# ราว ${fmtDur(m < 0 ? m + 1440 : m)}`, `@ ${hit.e.start} | ${hit.e.title} ถึง ${hit.e.end}`, `ตามแผนวันที่ ${hit.d.n}${rideFor(hit.e.id)?.length ? ` · ${rideFor(hit.e.id)!.map((r) => r.line).join(' แล้วต่อ ')}` : ''}`), acts: [{ t: 'ค้นรถสด', to: 'guide/live' }], used: ['ตารางรถที่บันทึกไว้'] } }
  }
  if (/ถ่ายรูป|ถ่ายตรงไหน|มุมถ่าย|มุมไหนสวย|ถ่ายที่ไหน/.test(q)) {
    const list = day.photos.slice(0, 4)
    if (list.length) return { text: lines(`# ${list[0].name}`, `${list[0].where} · ${list[0].shot} · ${list[0].lens}`, ...list.slice(1).map((p) => `• ${p.name}: ${p.where} (${p.time})`)), acts: [{ t: 'ดูมุมถ่ายทั้งหมด', to: `day/${day.n}/photo` }], used: ['มุมถ่ายในแผน'] }
  }
  if (!has(q, 'ที่ไหน', 'ที่อื่น', 'ทำไง', 'แผนสำรอง') && /หมอก|เมฆ|วิว|เห็น|ฟ้าเปิด|ฟ้าปิด|ข้างบน|บนยอด/.test(q) && asks(q)) {
    const r = dated || !reg ? regionOf(day) : reg
    const a = r && skyAt(day.date, r.id, now)
    if (a) return today && today.n === day.n && has(q, 'ตอนนี้') ? { ...a, text: a.text.replace('\n', '\nนี่คือพยากรณ์ อยากรู้ตอนนี้จริง ๆ ให้ดูกล้องสด\n') } : a
  }
  if (/แพ็ก|แพค|เอาอะไรไป|เตรียมอะไร|เตรียมไร|ต้องทำอะไรก่อนบิน/.test(q)) return today || dated
    ? { text: lines(`# ของที่ต้องพกวันที่ ${target.n}`, ...target.carry.map((x) => `• ${x}`), `ก่อนออก: ${target.beforeLeave.join(' · ')}`), used: ['แผนของวัน'] }
    : { text: lines('# เช็กเอกสาร ซิม และของกันหนาวก่อน', ...days()[0].carry.map((x) => `• ${x}`), 'รายการเต็มอยู่ในเช็กลิสต์ ติ๊กไปทีละข้อได้'), acts: [{ t: 'เปิดเช็กลิสต์', to: 'guide/checklists' }], used: ['เช็กลิสต์'] }
  if (/ขึ้นเครื่องกี่โมง|ไปสนามบินกี่โมง|เครื่องออกกี่โมง|บินกี่โมง/.test(q) && !today && !dated) { const l = FLIGHTS.out.legs; return { text: lines(`# เครื่องออก ${l[0].dep} ${l[0].date}`, 'ถึงสนามบินราว 17:00 จะได้ไม่รีบ', ...l.map((x) => `@ ${x.dep} | ${x.no} ${x.from} → ${x.to} ถึง ${x.arr}`)), used: ['ตั๋วเครื่องบิน'] } }
  if (/สนามบิน/.test(q) && /กี่โมง|เมื่อไหร่|เมื่อไร/.test(q)) return { text: lines(`# ถึงสนามบิน Zürich ก่อน ${AIRPORT_BY}`, `อย่างช้า ${AIRPORT_LAST} (3 ชม. ก่อนบิน)`, ...FLIGHTS.back.legs.map((l) => `@ ${l.dep} | ${l.no} ${l.from} → ${l.to} ถึง ${l.arr}`)), acts: [{ t: 'ขั้นตอนที่สนามบิน', to: 'guide/airport' }], used: ['ตั๋วเครื่องบิน'] }
  if (/อร่อย|ร้านแนะนำ|แนะนำร้าน/.test(q) && day.restaurants.length) return { text: lines(`# ${day.restaurants[0].name}`, ...day.restaurants.map((r) => `• ${r.meal}: ${r.name} ${r.price} · ${r.hours}`), `ลองสั่ง ${day.mustTry}`), acts: [{ t: 'ดูร้านทั้งหมด', to: `day/${day.n}/eat` }], used: ['ร้านในแผน'] }
  return null
}

/** Nothing in the app answers this: say so, and point at what comes closest. */
export function unknown(q: string, key: boolean, image = false): Reply {
  const w: string[] = q.match(/[a-zü]{4,}/g) ?? []
  const near = w.length ? search(w[0]!, 3) : []
  return {
    text: lines(image ? '# อ่านรูปตอนนี้ไม่ได้' : '# เรื่องนี้ไม่มีคำตอบในเครื่อง', image ? 'การอ่านรูปต้องต่อเน็ตและใส่ OpenRouter key ในตั้งค่า' : key ? 'ตอนนี้ตอบจากข้อมูลที่บันทึกไว้เท่านั้น ลองใหม่ตอนมีเน็ต' : 'ถ้าใส่ OpenRouter key ในตั้งค่า จะถามเรื่องทั่วไปได้', near.length > 0 && 'ที่ใกล้เคียงในแอป', ...near.map((h) => `• ${h.title}: ${h.sub}`)),
    acts: [...near.slice(0, 2).flatMap((h): Do[] => (h.to ? [{ t: h.title.slice(0, 28), to: h.to }] : h.open ? [{ t: h.title.slice(0, 28), o: h.open }] : [])), ...(key ? [] : [{ t: 'ไปตั้งค่า', to: 'settings' }])],
  }
}
