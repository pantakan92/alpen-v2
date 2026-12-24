import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowLeftRight, BedDouble, Building2, CircleStop, CloudFog, CloudRain, Clock3, Globe, House, Loader2, MapPinned,  OctagonX, Phone, Play, Search as SearchIcon, SendHorizontal, Snowflake, TrainFront, Trash2, BatteryLow, Video, HeartHandshake, Luggage, Sofa, Toilet, UtensilsCrossed, Users, type LucideIcon } from 'lucide-react'
import type { Day } from '../data'
import { stayById, WEBCAMS } from '../data/places'
import { REGIONS } from '../data/regions'
import { NO_LOCKER, OFF_PLAN, PLAN_B, SKY_RULES, WHAT_IF, type OffPlanId } from '../data/planb'
import { EMBASSIES, EMERGENCY, FAMILY_CARD, MEDICAL_PHRASES } from '../data/reference'
import { close, open, toast, useOverlay, confirmAsk, type Overlay } from '../lib/bus'
import { nowMs, shiftSim, startSim, stopSim, useNow } from '../lib/clock'
import { datesNow, daysFor, useDays } from '../lib/days'
import { timedEvents, todayView, tripStatus } from '../lib/engine'
import { isPreview } from '../lib/env'
import { actFor, aiError, askClaude, askOpenRouter, askPreview, offlineAnswer, previewError } from '../lib/ask'
import { METEO, tel } from '../lib/links'
import { shareMyLocation } from '../lib/share'
import { go } from '../lib/router'
import { viewedDay } from '../lib/here'
import { search } from '../lib/search'
import type { NearKind } from '../data/near'
import { session } from '../lib/safe'
import { addAdjust, markBoard, setPlanB, setSetting, setState, setSwap, getState, useStore, type ChatAct, type ChatMsg } from '../lib/store'
import { fmtClock, thDate, zEpoch, zParts } from '../lib/time'
import { fxFor, MODELS, rate, swapAdvice, wmo } from '../lib/weather'
import { CheckRow, Cover, cx, Ext, Fold, Note, Pills, Row, Say, Sec, Sheet, ShowBtn } from './ui'
import SkySheet, { Source } from './SkySheet'
import { LiveHeights, stationsNear } from './Heights'
import { HomeSheet, NearSheet } from './Here'
import { WayMap } from './Onward'
import { fxStamp, ScoreDot, SkyIcon, TONE_BG, useBoard } from './WeatherBits'

export default function Overlays() {
  const o = useOverlay()
  if (!o) return null
  return <One key={o.kind} o={o} />
}
function One({ o }: { o: NonNullable<Overlay> }) {
  switch (o.kind) {
    case 'sos': return <Sheet title="ขอความช่วยเหลือ" onClose={close} full><Sos /></Sheet>
    case 'family': return <Family />
    case 'show': return <Show text={o.text} title={o.title} />
    case 'webcams': return <Sheet title="กล้องสด" sub="ฟ้าสว่างราว 08:15 เวลาสวิส ดูเวลาบนภาพด้วย" onClose={close}><Webcams ids={o.ids} /></Sheet>
    case 'offplan': return <OffPlan first={o.why} />
    case 'near': return <NearSheet what={o.what} day={o.day} />
    case 'home': return <HomeSheet day={o.day} />
    case 'ask': return <Ask q={o.q} />
    case 'sim': return <Sheet title="จำลองวันเดินทาง" sub="ข้อมูลที่เปลี่ยนระหว่างจำลองจะไม่ถูกเก็บ" onClose={close}><Sim /></Sheet>
    case 'search': return <SearchSheet />
    case 'fx': return <SkySheet date={o.date} />
    case 'swap': return <SwapSheet />
    case 'way': return <WayMap id={o.id} />
  }
}
const useToday = () => { const now = useNow(60); const days = useDays(); return { now, day: tripStatus(now).day ?? days[0], live: !!tripStatus(now).day } }

/* ------------------------------------------------------------------ SOS */
const HELP: [string, string, string][] = [
  ['หลงทางหรือพลัดหลง', 'หยุดในจุดที่ปลอดภัย ส่งตำแหน่งให้กัน แล้วนัดหน้าช่องขายตั๋วของสถานี', 'I am separated from my family. Could you help me call them?'],
  ['ขึ้นรถผิด', 'ให้เจ้าหน้าที่ดูปลายทาง ถามจุดเปลี่ยนก่อนลง', 'I am on the wrong train. Where should I change?'],
  ['กระเป๋าหาย', 'จดเวลา เลขขบวน และจุดที่เห็นล่าสุด', 'Where is the lost property office?'],
  ['เจ็บป่วย', 'บอกอาการและชี้จุดที่เจ็บ ขอให้โทร 144', 'We need a doctor. Please call an ambulance.'],
]
function Sos() {
  const { day, live } = useToday()
  const stay = stayById(day.stayId)
  return (
    <div className="space-y-3 pt-1">
      <Ext href={tel('112')} className="flex items-center gap-4 rounded-card bg-[#c8102e] p-5 text-white"><Phone size={34} /><span><span className="clock block text-[3rem]">112</span><span className="t-body">ฉุกเฉินทุกอย่าง ทั้งสวิสและฝรั่งเศส</span></span></Ext>
      <div className="grid grid-cols-2 gap-2">{EMERGENCY.filter((e) => !e.main).map((e) => <Ext key={e.n + e.where} href={tel(e.n)} className="card flex items-center gap-3 p-4"><span className="clock text-[1.625rem] text-stop dark:text-glow-ink">{e.n}</span><span className="t-note leading-snug"><b className="block">{e.label}</b><span className="text-mute">{e.where}</span></span></Ext>)}</div>
      <div className="grid grid-cols-2 gap-2"><button className="btn btn-main !min-h-14" onClick={() => void shareMyLocation(stay)}><MapPinned size={19} /> ส่งตำแหน่งฉัน</button><button className="btn !min-h-14" onClick={() => open({ kind: 'home' })}><House size={19} /> พากลับที่พัก</button></div>
      <button className="btn btn-glow !min-h-14 w-full" onClick={() => open({ kind: 'family' })}>การ์ดคุณแม่ ยื่นให้เจ้าหน้าที่</button>
      <div className="card rows"><Row icon={BedDouble} title={stay.name} sub={`${live ? 'คืนนี้' : 'คืนแรก'} · ${stay.address}`} end={<span className="flex gap-1.5"><Ext href={tel(stay.phone)} className="icon-btn bg-surface-2" label="โทรที่พัก"><Phone size={18} /></Ext><ShowBtn text={`${stay.name}\n${stay.address}`} title="Please take me here" /></span>} /></div>
      <Sec title="พูดขอความช่วยเหลือ" className="!mt-6"><div className="card rows">{MEDICAL_PHRASES.map((m) => <div key={m.lang} className="flex items-center gap-2 px-4 py-3"><p className="t-body min-w-0 flex-1">{m.text}</p><Say text={m.text} lang={m.lang === 'DE' ? 'de-CH' : m.lang === 'FR' ? 'fr-FR' : 'en-GB'} /><ShowBtn text={m.text} /></div>)}</div></Sec>
      <Sec title="เกิดอะไรขึ้น" className="!mt-6"><div className="card rows">{HELP.map(([q, a, en]) => <Fold key={q} title={q}><p className="t-body">{a}</p><div className="mt-2 flex items-center gap-2 rounded-xl bg-surface-2 p-3"><p className="t-body min-w-0 flex-1">{en}</p><Say text={en} lang="en-GB" className="!bg-surface" /><ShowBtn text={en} title={q} /></div></Fold>)}{WHAT_IF.map((w) => <Fold key={w.q} title={w.q}><p className="t-body">{w.a}</p></Fold>)}</div></Sec>
      <Sec title="สถานทูตไทย" className="!mt-6"><div className="card rows">{EMBASSIES.map((e) => <Row key={e.name} icon={Building2} title={e.name} sub={<>{e.address}<br /><span className="num">{e.display}</span></>} href={tel(e.phone)} />)}</div></Sec>
    </div>
  )
}

/* ------------------------------------------------------------------ cards to show to others */
function Family() {
  const phone = useStore((s) => s.settings.sonPhone)
  const { day } = useToday()
  const stay = stayById(day.stayId)
  return (
    <Cover onClose={close} label="การ์ดสำหรับยื่นให้เจ้าหน้าที่">
      <h1 className="text-[2.25rem] font-bold leading-tight">Please help me</h1>
      <p className="mt-3 text-[1.5rem] font-semibold leading-snug">{FAMILY_CARD.en}</p>
      <p className="mt-3 text-[1.3125rem] leading-snug">{FAMILY_CARD.de}</p>
      <p className="mt-2 text-[1.3125rem] leading-snug">{FAMILY_CARD.fr}</p>
      <div className="mt-6 rounded-card bg-[#c8102e] p-6 text-center text-white"><p className="text-[1.125rem]">My son · Mein Sohn · Mon fils</p>{phone ? <a href={tel(phone)} className="num mt-1 block text-[2.125rem] font-bold">{phone}</a> : <button className="mt-2 border-0 bg-transparent text-[1.125rem] font-semibold underline" onClick={() => go('settings')}>ยังไม่ได้ใส่เบอร์ลูก แตะเพื่อใส่</button>}</div>
      <div className="mt-4 rounded-card bg-[#e8f0f0] p-5"><p>Hotel tonight</p><p className="mt-1 text-[1.375rem] font-bold leading-snug">{stay.name}</p><p className="text-[1.1875rem]">{stay.address}</p></div>
      <h2 className="mt-7 text-[1.375rem] font-bold">ถ้าหลงกับลูก ทำแบบนี้</h2>
      <ol className="mt-3 space-y-3">{FAMILY_CARD.steps.map((x, i) => <li key={x} className="flex items-center gap-4 text-[1.25rem] font-semibold"><span className="clock w-7 text-[1.75rem] text-[#c8102e]">{i + 1}</span>{x}</li>)}</ol>
      <div className="mt-7 grid gap-3"><button onClick={() => void shareMyLocation(stay)} className="btn !min-h-16 !bg-[#0b3a3d] text-[1.1875rem] !text-white"><MapPinned size={22} /> ส่งตำแหน่งให้ลูก</button><Ext href={tel('112')} className="btn !min-h-16 !bg-[#c8102e] text-[1.1875rem] !text-white"><Phone size={22} /> ฉุกเฉิน 112</Ext></div>
    </Cover>
  )
}
function Show({ text, title }: { text: string; title?: string }) {
  const size = text.length > 180 ? 'text-[1.5rem]' : text.length > 80 ? 'text-[2rem]' : 'text-[2.75rem]'
  return <Cover onClose={close} label={title ?? 'แสดงข้อความ'}>{title && <p className="t-body text-[#4c6265]">{title}</p>}<p className={cx('mt-3 whitespace-pre-line font-bold leading-snug [overflow-wrap:anywhere]', size)}>{text}</p></Cover>
}

/* ------------------------------------------------------------------ webcams */
function Webcams({ ids }: { ids: string[] }) {
  const pick = ids.length ? WEBCAMS.filter((w) => ids.includes(w.id)) : WEBCAMS
  // highest first: a white picture below and a clear one above means go up
  const list = ids.length ? [...pick].sort((a, b) => (b.m ?? 0) - (a.m ?? 0)) : pick
  const rest = WEBCAMS.filter((w) => !pick.includes(w))
  const near = stationsNear(REGIONS.filter((r) => r.cams?.some((c) => ids.includes(c))).map((r) => r.id))
  const row = (w: (typeof WEBCAMS)[number]) => <Row key={w.id} icon={Video} title={<>{w.name}{w.m && <span className="num t-note font-normal text-mute"> {w.m.toLocaleString('en-US')} ม.</span>}</>} sub={datesNow(w.use)} href={w.url} />
  const tags = list.filter((w) => w.tag)
  return (
    <div className="space-y-3 pt-1">
      <LiveHeights ids={near.length ? near : ['jun', 'gor', 'pil', 'int', 'ber']} />
      <div className="card rows">{list.map(row)}</div>
      <Sec title="อ่านภาพแล้วทำอะไร" className="!mt-6"><div className="card rows">{SKY_RULES.map((r) => <div key={r.sky} className="flex items-center gap-3 px-4 py-2.5"><span className={cx('h-3 w-3 shrink-0 rounded-full', r.tone === 'go' ? 'bg-ok' : r.tone === 'wait' ? 'bg-warn' : 'bg-stop')} /><span className="t-body flex-1">{r.sky}</span><b className="t-body text-right">{r.action}</b></div>)}</div></Sec>
      {tags.length > 0 && <div className="card"><Fold title="รูปจากคนที่ไป ใน Instagram" sub="ถ้าไม่ล็อกอินจะเห็นแต่คลิปดัง">
        <div className="flex flex-wrap gap-2">{tags.map((w) => <Ext key={w.id} href={`https://www.instagram.com/explore/tags/${w.tag}/`} className="btn btn-sm">#{w.tag}</Ext>)}</div>
        <p className="t-note mt-3 text-mute">คนมักลงรูปช้ากว่าวันที่ถ่าย และ Instagram ดันคลิปดังขึ้นก่อน ใช้ดูมุมถ่ายได้ แต่ถ้าอยากรู้ว่าตอนนี้ฟ้าเป็นยังไงให้ดูกล้องสด</p>
      </Fold></div>}
      {rest.length > 0 && <div className="card"><Fold title="กล้องที่อื่น"><div className="rows -mx-4">{rest.map(row)}</div></Fold></div>}
    </div>
  )
}

/* ------------------------------------------------------------------ plan changed */
const ICONS: Record<string, LucideIcon> = { cloud: CloudFog, train: TrainFront, clock: Clock3, snow: Snowflake, battery: BatteryLow, ban: OctagonX, rain: CloudRain, home: House, toilet: Toilet, food: UtensilsCrossed, lost: Users, bags: Luggage }
/** These have a sheet of their own that works from where we stand. */
const DIRECT: Partial<Record<OffPlanId, (day: number) => Overlay>> = { toilet: (day) => ({ kind: 'near', what: 'wc', day }), hungry: (day) => ({ kind: 'near', what: 'food', day }), home: (day) => ({ kind: 'home', day }) }
function OffPlan({ first }: { first?: OffPlanId }) {
  const { now, day: today, live } = useToday()
  const days = useDays()
  // before the trip the page being read says which day is meant; on the road it is today
  const [n, setN] = useState(live ? today.n : viewedDay() ?? today.n)
  const [why, setWhy] = useState<OffPlanId | null>(first ?? null)
  const day = days[n - 1]
  return (
    <Sheet title={why ? OFF_PLAN.find((r) => r.id === why)!.label : 'มีปัญหาอะไร'} sub={`วันที่ ${day.n} · ${day.title}`} onClose={close}>
      {!live && !why && <Pills<number> label="วัน" value={n} onChange={setN} options={days.map((d) => ({ v: d.n, label: `วัน ${d.n}` }))} />}
      {!why ? <div className="grid grid-cols-2 gap-2 pt-2">{OFF_PLAN.map((r) => { const I = ICONS[r.icon] ?? CloudFog; return <button key={r.id} className="card flex min-h-16 items-center gap-3 border-0 px-3.5 py-3 text-left" onClick={() => (DIRECT[r.id] ? open(DIRECT[r.id]!(day.n)) : setWhy(r.id))}><I size={22} className="shrink-0 text-link" /><span className="t-item min-w-0 leading-snug">{r.label}</span></button> })}</div>
        : <><button className="btn btn-sm btn-text !px-0" onClick={() => setWhy(null)}><ArrowLeft size={16} /> เลือกใหม่</button><Remedy day={day} why={why} now={now} live={live && day.n === today.n} /></>}
    </Sheet>
  )
}
const LOCKER_EN = 'All the lockers are full. Is there another place to leave our luggage?'
function Remedy({ day, why, now, live }: { day: Day; why: OffPlanId; now: number; live: boolean }) {
  const s = useStore((x) => x)
  const stay = stayById(day.stayId)
  const sky = why === 'sky' || why === 'rain' || why === 'closed'
  const weak = why === 'tired' || why === 'cold'
  const plans = PLAN_B.filter((p) => p.applies.includes(day.cid ?? day.n))
  const v = live ? todayView(day, now, s) : null
  const ev = v?.current ?? v?.next
  const late = (min: number) => { if (!ev) return; addAdjust(day.n, { from: ev.id, at: nowMs(), mode: v?.current ? 'extend' : 'late', delay: min }); toast(`จัดเวลาใหม่ ช้ากว่าเดิม ${min} นาที`); go('today') }
  const gone = live ? timedEvents(day, s).filter((e) => e.depart && e.s <= now && e.s >= now - 3 * 3600000 && !s.done[e.id]).reverse().slice(0, 3) : []
  return (
    <div className="space-y-3 pt-1">
      {sky && <><Note title="วันนี้ทำแบบนี้">{day.ifBroken.weather}</Note><div className="grid grid-cols-2 gap-2">{day.webcams.length > 0 && <button className="btn" onClick={() => open({ kind: 'webcams', ids: day.webcams })}><Video size={18} /> กล้องสด</button>}<Ext href={METEO} className="btn">MeteoSwiss</Ext></div></>}
      {why === 'slow' && <>{ev && <div className="card p-4"><p className="t-item">ช้ากว่าแผนเท่าไร</p><p className="t-note text-mute">นับจาก {ev.start} {ev.title}</p><div className="mt-3 grid grid-cols-4 gap-2">{[15, 30, 45, 60].map((m) => <button key={m} className="btn num" onClick={() => late(m)}>{m}</button>)}</div><p className="t-note mt-2 text-mute">แอปจะบอกว่ายังทันรถคันไหน และข้ามจุดไหนได้</p></div>}<Note tone="warn">{day.ifBroken.slow}</Note></>}
      {why === 'missed' && (gone.length ? <div className="card rows"><p className="t-item px-4 py-3">พลาดคันไหน</p>{gone.map((e) => <Row key={e.id} icon={TrainFront} title={<span className="num">{e.start} {e.title}</span>} onClick={() => { markBoard(e.id, 'missed'); setState((x) => { const dismissed = { ...x.dismissed }; delete dismissed[`miss:${e.id}`]; return { ...x, dismissed } }); go('today') }} />)}</div> : <Note title="ยังไม่มีรถที่พลาด">{live ? 'ถ้าคาดว่าจะไม่ทัน เลือก “ช้ากว่าแผน” แล้วแอปจะหารอบถัดไปให้' : 'ใช้ได้ในวันเดินทาง แต่ละคันมีรอบถัดไปบันทึกไว้ในหน้าแผนรายวัน'}</Note>)}
      {weak && <><Note title={why === 'cold' ? 'เข้าที่อุ่นก่อน' : 'ลดแผนลง'}>{day.ifBroken.tired}</Note><div className="grid grid-cols-2 gap-2"><button className="btn btn-main" onClick={() => open({ kind: 'near', what: 'warm', day: day.n })}><Sofa size={18} /> ที่อุ่นใกล้ฉัน</button><button className="btn" onClick={() => open({ kind: 'home', day: day.n })}><House size={18} /> กลับที่พัก</button></div><div className="card rows"><Row title="จุดอุ่น" sub={day.mom.warm} /><Row title="ที่นั่งรอ" sub={day.mom.wait} /><Row title="ทางเลือกที่ง่ายกว่า" sub={day.mom.easy} /></div></>}
      {why === 'lost' && <><Note title="หยุดอยู่กับที่ อย่าเดินหา">นัดเจอหน้าช่องขายตั๋วของสถานีที่เพิ่งลง ถ้าอยู่คนละขบวน ลงสถานีถัดไปแล้วรอที่ช่องขายตั๋ว</Note><div className="grid grid-cols-2 gap-2"><button className="btn btn-main" onClick={() => void shareMyLocation(stay)}><MapPinned size={18} /> ส่งตำแหน่งฉัน</button><button className="btn" onClick={() => open({ kind: 'family' })}><HeartHandshake size={18} /> การ์ดคุณแม่</button></div>{s.settings.sonPhone && <Ext href={tel(s.settings.sonPhone)} className="btn w-full"><Phone size={18} /> โทรหาลูก</Ext>}<div className="card"><Row title="หาไม่เจอเกิน 30 นาที" sub="แจ้งเจ้าหน้าที่สถานี หรือโทรตำรวจ 117 ในสวิส หรือ 112 ได้ทุกที่" /></div></>}
      {why === 'bags' && <><Note title={NO_LOCKER[day.cid ?? day.n] ? 'ทำแบบนี้แทน' : `วันที่ ${day.n} ไม่ต้องฝากกระเป๋า`}>{NO_LOCKER[day.cid ?? day.n]?.th ?? day.bags}</Note>{NO_LOCKER[day.cid ?? day.n]?.stay && <div className="card rows"><Row icon={Phone} title={`โทร ${stayById(NO_LOCKER[day.cid ?? day.n].stay!).name}`} sub={stayById(NO_LOCKER[day.cid ?? day.n].stay!).address} href={tel(stayById(NO_LOCKER[day.cid ?? day.n].stay!).phone)} /></div>}<div className="card flex items-center gap-2 p-4"><p className="t-body min-w-0 flex-1">{LOCKER_EN}<span className="t-note block text-mute">ตู้เต็มหมด มีที่ฝากกระเป๋าที่อื่นไหม</span></p><Say text={LOCKER_EN} lang="en-GB" /><ShowBtn text={LOCKER_EN} title="ฝากกระเป๋า" /></div><button className="btn w-full" onClick={() => open({ kind: 'near', what: 'locker', day: day.n })}>ตู้ฝากที่อื่นใกล้ฉัน</button></>}
      {(sky || weak) && plans.length > 0 && <Sec title="เปลี่ยนไปแผนสำรอง" className="!mt-6"><div className="space-y-2">{plans.map((p) => { const on = s.planB[day.n] === p.id; return <div key={p.id} className="card p-4"><p className="t-item">{p.title}</p><p className="t-note text-mute">{p.impact}</p><p className="t-note text-mute">กระเป๋า: {p.bags}</p><div className="mt-3 grid grid-cols-2 gap-2"><button className="btn btn-sm" onClick={() => go(`planb/${p.id}`)}>รายละเอียด</button><button className={cx('btn btn-sm', !on && 'btn-main')} onClick={() => { setPlanB(day.n, on ? null : p.id); toast(on ? 'กลับแผนหลักแล้ว' : `ใช้แผน ${p.title}`); if (!on) go('today') }}>{on ? 'เลิกใช้' : 'ใช้แผนนี้'}</button></div></div> })}</div></Sec>}
      {(sky || weak) && day.backups.length > 0 && <p className="t-note text-mute">ทางเลือกอื่น: {day.backups.join(', ')}</p>}
      <button className="btn w-full" onClick={() => open({ kind: 'ask', q: `วันที่ ${day.n}: ${OFF_PLAN.find((r) => r.id === why)?.label} ควรทำยังไงดี` })}>ถาม ALPEN ต่อ</button>
    </div>
  )
}

/* ------------------------------------------------------------------ ask */
const SUGGEST = ['ตอนนี้ต้องทำอะไร', 'รถคันต่อไปกี่โมง', 'ห้องน้ำใกล้สุด', 'รอบสุดท้ายกลับที่พัก', 'นั่งฝั่งไหนวิวดี', 'คืนนี้พักที่ไหน', 'แผนสำรองวันนี้', '20 ฟรังก์กี่บาท', 'คุณแม่เหนื่อย ทำไงดี', 'พาสครอบคลุมอะไร']
const NEXT = (what: NearKind) => (day?: number): Overlay => ({ kind: 'near', what, day })
const ACT: Record<ChatAct, [string, (day?: number) => Overlay]> = { wc: ['ดูห้องน้ำใกล้ฉัน', NEXT('wc')], warm: ['ดูที่อุ่นใกล้ฉัน', NEXT('warm')], food: ['ดูของกินใกล้ฉัน', NEXT('food')], shop: ['ดูซูเปอร์ใกล้ฉัน', NEXT('shop')], locker: ['ดูตู้ฝากใกล้ฉัน', NEXT('locker')], home: ['ดูรอบรถกลับจริง', (day) => ({ kind: 'home', day })] }
/** When an answer was worked out, for which clock and which day: an old "in 27 minutes" must not pass for a new one. */
function Stamp({ m }: { m: ChatMsg }) {
  const at = m.at ?? m.ts
  const old = Date.now() - m.ts > 2 * 3600000
  return <span className="num min-w-0">{m.sim ? 'จำลองเวลา' : 'ตอบเมื่อ'} {thDate(zParts(at).date)} {fmtClock(at)} สวิส{m.about ? ` · เรื่องวันที่ ${m.about}` : ''}{old && !m.sim ? <b> · คำตอบเก่า เวลาอาจเปลี่ยนแล้ว</b> : null}</span>
}
function Ask({ q }: { q?: string }) {
  const days = useDays()
  const [about, setAbout] = useState(() => viewedDay() ?? tripStatus(nowMs()).day?.n ?? 1)
  const chat = useStore((s) => s.chat)
  const ai = useStore((s) => s.settings)
  const [text, setText] = useState(() => session.get('ask') ?? '')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState('')
  const ctrl = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const ready = isPreview || (ai.aiProvider === 'openrouter' ? !!ai.orKey : !!ai.apiKey)
  const push = (m: ChatMsg) => setState((s) => ({ ...s, chat: [...s.chat, m].slice(-40) }))
  const type = (v: string) => { setText(v); session.set('ask', v) }
  const send = async (raw: string) => {
    const question = raw.trim()
    if (!question || ctrl.current) return
    type('')
    const mine: ChatMsg = { role: 'user', text: question, ts: Date.now(), sim: getState().sim.on || undefined }
    push(mine)
    const at = nowMs()
    const base = { at, sim: getState().sim.on || undefined, about, act: actFor(question) }
    const offline = () => offlineAnswer(question, at, about)
    if (!ready || (!isPreview && navigator.onLine === false)) return push({ role: 'assistant', text: offline(), ts: Date.now(), src: 'offline', ...base })
    const c = new AbortController()
    ctrl.current = c
    setBusy(true)
    setLive('')
    try {
      // answers from another time or from a rehearsal would mislead the assistant
      const h = [...chat.filter((m) => Date.now() - m.ts < 6 * 3600000 && !!m.sim === !!base.sim).slice(-12), mine]
      const opts = { about, web: ai.webSearch, onText: setLive, signal: c.signal }
      const r = isPreview ? await askPreview(h, at, opts) : ai.aiProvider === 'openrouter' ? await askOpenRouter(h, ai.orKey, ai.orModel, at, opts) : await askClaude(h, ai.apiKey, at, opts)
      push(r.text ? { role: 'assistant', text: r.text, ts: Date.now(), src: isPreview ? 'preview' : ai.aiProvider, web: r.web, sources: 'sources' in r ? (r.sources as ChatMsg['sources']) : undefined, ...base } : { role: 'assistant', text: offline(), ts: Date.now(), src: 'offline', ...base })
    } catch (e) {
      if (!c.signal.aborted) push({ role: 'assistant', text: `${offline()}\n\n${isPreview ? previewError(e) : aiError(e, ai.aiProvider)} จึงตอบจากแผนที่บันทึกไว้`, ts: Date.now(), src: 'offline', ...base })
    } finally {
      ctrl.current = null
      setBusy(false)
      setLive('')
    }
  }
  const first = useRef(false)
  useEffect(() => { if (q && !first.current) { first.current = true; void send(q) } }, [q])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [chat.length, live])
  useEffect(() => () => ctrl.current?.abort(), [])
  return (
    <Sheet title="ถาม ALPEN" sub={isPreview ? 'Claude ตอบโดยอ่านแผนทริปของเรา' : ready ? `ตอบด้วย ${ai.aiProvider === 'openrouter' ? 'OpenRouter' : 'Claude'} และแผนทริป` : 'ตอบจากแผนทริปในเครื่อง'} onClose={close} full foot={
      <>
        <label className="t-note mb-2 flex items-center gap-2"><span className="shrink-0 text-mute">ถามเรื่อง</span><select className="day-pick min-w-0 flex-1" value={about} onChange={(e) => setAbout(Number(e.target.value))}>{days.map((d) => <option key={d.n} value={d.n}>วันที่ {d.n} · {thDate(d.date)} · {d.title}</option>)}</select></label>
        <div className="scroll-x -mx-4 mb-2 px-4">
          {ready && <button aria-pressed={ai.webSearch} className={cx('min-h-10 rounded-full border-0 px-3.5 text-[0.875rem] font-semibold', ai.webSearch ? 'bg-way text-white' : 'bg-surface-2')} onClick={() => setSetting('webSearch', !ai.webSearch)}><Globe size={15} className="mr-1 inline" />ค้นเว็บ{ai.webSearch ? 'อยู่' : ''}</button>}
          {SUGGEST.map((x) => <button key={x} disabled={busy} className="min-h-10 rounded-full border-0 bg-surface-2 px-3.5 text-[0.875rem] font-semibold" onClick={() => void send(x)}>{x}</button>)}
        </div>
        <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(text) }}>
          <textarea rows={1} aria-label="คำถาม" placeholder="ถามอะไรก็ได้เกี่ยวกับทริป" value={text} onChange={(e) => type(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text) } }} className="field max-h-32 flex-1 resize-none !py-3" />
          {busy ? <button type="button" className="icon-btn !h-12 !w-12 bg-surface-2" aria-label="หยุด" onClick={() => ctrl.current?.abort()}><CircleStop size={21} /></button> : <button className="icon-btn !h-12 !w-12 bg-brand text-white" disabled={!text.trim()} aria-label="ส่ง"><SendHorizontal size={20} /></button>}
        </form>
      </>
    }>
      <div className="space-y-4 pt-1">
        {!chat.length && <Note>ถามเรื่องแผน รถ ที่พัก อาหาร เงิน หรือให้ช่วยตัดสินใจก็ได้{!ready && ' ตอนนี้ตอบจากข้อมูลในเครื่อง ถ้าอยากถามได้กว้างขึ้น ใส่รหัสในตั้งค่า'}</Note>}
        {chat.map((m) => m.role === 'user' ? <p key={m.ts + m.text} className="t-body ml-auto w-fit max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-white">{m.text}</p> : (
          <div key={m.ts + 'a'}><p className="t-body whitespace-pre-line rounded-2xl rounded-bl-md bg-surface px-4 py-3 [overflow-wrap:anywhere]">{m.text}</p>{m.sources?.length ? <p className="t-note mt-1.5 flex flex-wrap gap-x-3 px-1">{m.sources.map((x) => <Ext key={x.url} href={x.url} className="text-link underline">{x.title || new URL(x.url).hostname}</Ext>)}</p> : null}<div className="t-tiny mt-1 flex items-center gap-2 px-1 text-mute"><Say text={m.text} className="!h-9 !w-9" />{m.src === 'offline' || !m.src ? 'จากแผนที่บันทึกไว้' : m.src === 'openrouter' ? 'OpenRouter' : 'Claude'}{m.web ? ' · ค้นเว็บแล้ว' : ''}</div><p className="t-tiny px-1 text-mute"><Stamp m={m} /></p>{m.act && <button className="btn btn-sm mt-2" onClick={() => open(ACT[m.act!][1](m.about))}>{ACT[m.act][0]}</button>}</div>
        ))}
        {busy && <p className="t-body whitespace-pre-line rounded-2xl rounded-bl-md bg-surface px-4 py-3" aria-live="polite">{live || <span className="flex items-center gap-2 text-mute"><Loader2 size={17} className="animate-spin" /> กำลังคิด</span>}</p>}
        {chat.length > 0 && !busy && <button className="btn btn-sm btn-text mx-auto flex" onClick={() => void confirmAsk('ล้างแชททั้งหมด?', 'ล้าง').then((ok) => ok && setState((s) => ({ ...s, chat: [] })))}><Trash2 size={15} /> ล้างแชท</button>}
        <div ref={end} />
      </div>
    </Sheet>
  )
}

/* ------------------------------------------------------------------ search */
function SearchSheet() {
  const [q, setQ] = useState('')
  const hits = search(q)
  const [show, setShow] = useState<string | null>(null)
  return (
    <Sheet title="ค้นหา" onClose={close} full>
      <label className="relative block"><SearchIcon size={19} className="absolute left-3.5 top-3.5 text-mute" /><input autoFocus type="search" enterKeyHint="search" aria-label="ค้นหา" className="field !pl-11" placeholder="สถานที่ รถ อาหาร ป้าย เครื่องมือ" value={q} onChange={(e) => { setQ(e.target.value); setShow(null) }} /></label>
      {!q.trim() ? <div className="mt-4 flex flex-wrap gap-2">{['Matterhorn', 'ล็อกเกอร์', 'ห้องน้ำ', 'ฟองดูว์', 'Visp', 'Gleis', 'ตกรถ', 'แสงทอง', 'วีซ่า'].map((x) => <button key={x} className="btn btn-sm" onClick={() => setQ(x)}>{x}</button>)}</div>
        : hits.length ? <div className="card rows mt-3">{hits.map((h) => { const id = `${h.title}${h.to ?? ''}`; return <div key={id}><Row title={h.title} sub={h.sub} end={<span className="chip">{h.group}</span>} onClick={() => (h.text ? setShow(show === id ? null : id) : h.open ? open(h.open) : go(h.to!))} />{show === id && <p className="t-body px-4 pb-4">{h.text}</p>}</div> })}</div>
        : <div className="mt-4"><Note title={`ไม่พบ “${q}”`} action={<button className="btn btn-main btn-sm" onClick={() => open({ kind: 'ask', q })}>ถาม ALPEN แทน</button>}>ลองคำสั้นลง หรือชื่อเมืองภาษาอังกฤษ</Note></div>}
    </Sheet>
  )
}

/* ------------------------------------------------------------------ forecast board and day swap */
const SWAP_TODO = ['ซื้อหรือเปลี่ยนตั๋ว TER เป็น 27 ธ.ค. ไป 09:21 กลับ 19:23', 'นัดแท็กซี่ Colmar 27 ธ.ค. ไป 10:15 กลับ 13:00', 'ดูกล้องและพยากรณ์ Gornergrat อีกครั้งคืนวันที่ 26']
function SwapSheet() {
  const { board } = useBoard()
  const on = useStore((s) => s.swap23)
  const checks = useStore((s) => s.checks)
  const a = swapAdvice(board, on)
  const [plain, swapped] = [daysFor(false), daysFor(true)]
  const cell = (place: string, date: string) => { const f = fxFor(board, place, date); return f ? { f, s: rate(place, f) } : null }
  const now = useNow(300)
  const started = zParts(now).date >= '2026-12-27'
  const cols: [string, string, string][] = [['2026-12-27', 'อา. 27', '27'], ['2026-12-28', 'จ. 28', '28']]
  return (
    <Sheet title="สลับ Zermatt กับ Colmar" sub={fxStamp(board)} onClose={close} foot={started ? undefined : <button className={cx('btn w-full', on ? '' : 'btn-main')} onClick={() => { setSwap(!on); toast(on ? 'กลับลำดับเดิมแล้ว' : 'สลับแล้ว ทุกหน้าเปลี่ยนตาม'); close() }}><ArrowLeftRight size={18} /> {on ? 'กลับไปลำดับเดิม' : 'สลับวันในแอป'}</button>}>
      <div className="space-y-4 pt-1">
        {a && <Note tone={a.sure && a.better ? 'ok' : 'info'} title={a.better && a.safer ? `วันที่ ${on ? 27 : 28} ปลอดภัยกว่าสำหรับ Gornergrat` : a.split ? 'โมเดลยังขัดกัน รอดูคืนวันที่ 26' : a.better ? `${on ? 'กลับลำดับเดิม' : 'สลับ'}น่าจะดีกว่า` : 'ลำดับนี้ดีอยู่แล้ว'}>{a.better ? 'พยากรณ์ยังเปลี่ยนได้ ดูอีกครั้งก่อนจ่ายเงินที่คืนไม่ได้' : 'คิดรวมสองวันแล้ว ยังไม่คุ้มที่จะเปลี่ยน'}</Note>}
        {a && <div className="card rows">{([['27 Zermatt · 28 Colmar', a.plain, `Gornergrat ${a.d27} · Colmar ${a.c28}`, !on], ['27 Colmar · 28 Zermatt', a.traded, `Colmar ${a.c27} · Gornergrat ${a.d28}`, on]] as const).map(([t, n, sub, now]) => <div key={t} className="flex items-center gap-3 px-4 py-3"><ScoreDot n={n} th={`เฉลี่ย ${n} คะแนน`} /><span className="min-w-0 flex-1"><span className="t-item block">{t}{now && <span className="t-note font-normal text-mute"> · ตอนนี้</span>}</span><span className="num t-note block text-mute">{sub}</span></span></div>)}</div>}
        {a?.views.d27 && a.views.d28 && <div className="card px-4 py-3">
          <div className="t-note grid grid-cols-[1fr_3rem_3rem] items-center gap-x-3 gap-y-2"><b>วิว Gornergrat แต่ละเจ้า</b><span className="num text-center text-mute">27</span><span className="num text-center text-mute">28</span>
            {MODELS.map((m) => { const n = [a.views.d27, a.views.d28].map((v) => v!.list.find((x) => x.id === m.id)!.n); return <div key={m.id} className="contents"><span>{m.name} <span className="t-tiny text-mute">{m.org}</span></span>{n.map((x, i) => <span key={i} className="justify-self-center">{x == null ? <span className="text-mute" aria-label="ไกลเกินระยะ">–</span> : <ScoreDot n={x} th={`${m.org} วันที่ ${27 + i} ${x} คะแนน`} />}</span>)}</div> })}
          </div>
        </div>}
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-2">
          <span />{cols.map(([, l]) => <b key={l} className="t-item text-center">{l}</b>)}
          {(['Gornergrat', 'Colmar'] as const).map((p) => <div key={p} className="contents"><span className="t-note self-center font-semibold">{p}</span>{cols.map(([date]) => { const c = cell(p, date); return <div key={date} className="card flex flex-col items-center gap-1 p-3 text-center">{c && <><SkyIcon code={c.f.code} size={24} className="text-link" /><span className="t-note font-semibold">{wmo(c.f.code).th}</span><span className="num t-tiny text-mute">แดด {c.f.sun} ชม. · {c.f.lo}° ถึง {c.f.hi}°</span><span className={cx('chip mt-0.5', TONE_BG[c.s.tone])}>{c.s.n} คะแนน</span></>}</div> })}</div>)}
        </div>
        <p className="t-note text-mute">ตัวเลขในวงกลมคือค่าเฉลี่ยของสองวัน Gornergrat คิดจากฟ้าเปิด Colmar คิดจากฝน เพราะเที่ยวในเมือง</p>
        <Sec title="อะไรเปลี่ยนบ้าง" className="!mt-6"><div className="card rows">
          <Row title="Zermatt" sub={`รถทุกขบวนเวลาเดิม ออก ${plain[1].leave}`} />
          <Row title="Colmar วันอาทิตย์" sub={`ไม่มี TER 08:51 ใช้ 09:21 ออกจากห้อง ${swapped[1].leave} แทน ${plain[2].leave} ถึง Colmar 10:04`} />
          <Row title="ตลาดคริสต์มาส" sub="เปิดทั้งสองวัน Eguisheim ถึง 30 ธ.ค. Colmar ถึง 29 ธ.ค." />
          <Row title="ร้านทั่วไป" sub="วันอาทิตย์ปิดเป็นส่วนใหญ่ โทรถามร้านอาหารก่อน" />
        </div></Sec>
        <Sec title="ถ้าจะสลับ ต้องทำ" className="!mt-6"><div className="card rows">{SWAP_TODO.map((t, i) => <CheckRow key={t} on={!!checks[`swap:${i}`]} onToggle={() => setState((s) => ({ ...s, checks: { ...s.checks, [`swap:${i}`]: !s.checks[`swap:${i}`] } }))}>{t}</CheckRow>)}</div></Sec>
        <Source board={board} />
      </div>
    </Sheet>
  )
}

/* ------------------------------------------------------------------ rehearsal */
const PRESETS: [string, string, string, string][] = [
  ['ขึ้นเครื่องที่กรุงเทพฯ', '2026-12-25', '11:00', 'เคาน์ต์ดาวน์เที่ยวบินและเช็กลิสต์'], ['วันแรก รถเพิ่งออก', '2026-12-26', '09:49', 'แอปถามว่าขึ้นทันไหม ลองกดไม่ทัน'], ['ใกล้ต้องออกจาก Gruyères', '2026-12-26', '15:38', 'เวลาที่เหลือและจุดถัดไป'],
  ['บน Gornergrat', '2026-12-27', '11:30', 'จุดชมวิวและรถลง'], ['ต่อรถที่ Visp', '2026-12-27', '08:10', 'ชานชาลาและรอบถัดไป'], ['บ่ายที่ Blausee', '2026-12-29', '16:10', 'แสงทองและทางเดินไฟ'], ['คืนส่งท้ายปี', '2026-12-31', '23:40', 'นับถอยหลังที่ Luzern'], ['ต่อเครื่องที่ Muscat', '2027-01-02', '08:00', '16 ชั่วโมงทำอะไรดี'],
]
function Sim() {
  const on = useStore((s) => s.sim.on)
  const now = useNow(1)
  const [date, setDate] = useState(zParts(now).date)
  const [time, setTime] = useState(fmtClock(now))
  const start = (d: string, t: string) => { startSim(zEpoch(d, t)); go('today') }
  return (
    <div className="space-y-3 pt-1">
      {on && <div className="rounded-card bg-[#0b3a3d] p-5 text-white"><p className="t-note text-white/80">กำลังจำลอง เวลาสวิส</p><p className="clock mt-1 text-[2.25rem]">{thDate(zParts(now).date)} {fmtClock(now)}</p><div className="mt-4 grid grid-cols-4 gap-2">{[-60, -15, 15, 60].map((m) => <button key={m} className="btn btn-sm num bg-white/15 text-white" onClick={() => shiftSim(m)}>{m > 0 ? '+' : '−'}{Math.abs(m)}</button>)}</div><button className="btn mt-3 w-full bg-white text-[#0b3a3d]" onClick={() => { stopSim(); close(); toast('กลับมาเวลาจริงแล้ว') }}>เลิกจำลอง</button></div>}
      <div className="card rows">{PRESETS.map(([l, d, t, s]) => <Row key={l} icon={Play} title={l} sub={`${thDate(d)} ${t} · ${s}`} onClick={() => start(d, t)} />)}</div>
      <form className="card p-4" onSubmit={(e) => { e.preventDefault(); if (date && time) start(date, time) }}><p className="t-item mb-2">เลือกเวลาเอง (เวลาสวิส)</p><div className="flex gap-2"><input type="date" aria-label="วันที่" className="field num min-w-0 flex-1" min="2026-12-20" max="2027-01-05" value={date} onChange={(e) => setDate(e.target.value)} /><input type="time" aria-label="เวลา" className="field num w-32" value={time} onChange={(e) => setTime(e.target.value)} /></div><button className="btn btn-main mt-3 w-full">เริ่ม</button></form>
    </div>
  )
}
