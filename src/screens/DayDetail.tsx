import { useState } from 'react'
import { ArrowLeftRight, Camera, ChevronLeft, ChevronRight, Footprints, MapPin, Navigation, Shuffle, TriangleAlert, Utensils } from 'lucide-react'
import type { BudgetStatus, Day } from '../data'
import { stayById } from '../data/places'
import { PLAN_B } from '../data/planb'
import { useNow } from '../lib/clock'
import { nightKey, nightList, useDays } from '../lib/days'
import { timedEvents, todayView, tripStatus } from '../lib/engine'
import { highest, altPath } from '../lib/profile'
import { defaultMode, walkPlan } from '../lib/walkPlan'
import { useStore, setPlanB, toggleCheck } from '../lib/store'
import { gPlace, gWalk } from '../lib/links'
import { go } from '../lib/router'
import { open } from '../lib/bus'
import DayStory from '../components/DayStory'
import EventItem from '../components/EventItem'
import SkyBrief from '../components/SkyBrief'
import FlightGuard from '../components/FlightGuard'
import { DayWeather } from '../components/WeatherBits'
import { CheckRow, cx, img, Note, Page, Pills, Row, Sec, Stat } from '../components/ui'
import { photoFor } from '../data/townPhoto'
import { GUIDE } from '../data/guide'
import { TownCard } from '../components/TownGuide'

type Tab = 'plan' | 'walk' | 'eat' | 'photo' | 'care'
const MONEY: Record<BudgetStatus, { t: string; c: string }> = { paid: { t: 'จ่ายแล้ว', c: 'bg-ok-bg text-ok' }, pass: { t: 'รวมพาส', c: 'bg-ok-bg text-ok' }, onsite: { t: 'จ่ายหน้างาน', c: 'bg-warn-bg text-warn' }, todo: { t: 'ต้องซื้อ', c: 'bg-stop-bg text-stop dark:text-ink' }, optional: { t: 'ไม่บังคับ', c: 'bg-surface-2' } }

export default function DayDetail({ n, tab: start }: { n: number; tab?: string }) {
  const days = useDays()
  const day = days[Math.min(Math.max(n, 1), 7) - 1]
  const [tab, setTab] = useState<Tab>((['plan', 'walk', 'eat', 'photo', 'care'] as Tab[]).find((t) => t === start) ?? 'plan')
  const now = useNow(30)
  const s = useStore((x) => x)
  const live = tripStatus(now).day?.n === day.n
  const pb = s.planB[day.n]
  const top = highest(altPath(day))
  return (
    <Page title={`วันที่ ${day.n} · ${day.title}`} sub={`${day.dow} ${day.dateTh}`} fallback="trip" hero={<DayStory key={day.n} day={day} now={live ? now : undefined} />} action={
      <span className="flex"><button className="icon-btn" aria-label="วันก่อนหน้า" disabled={day.n === 1} onClick={() => go(`day/${day.n - 1}`, true)}><ChevronLeft size={21} /></button><button className="icon-btn" aria-label="วันถัดไป" disabled={day.n === 7} onClick={() => go(`day/${day.n + 1}`, true)}><ChevronRight size={21} /></button></span>
    }>
      <h2 className="t-title mt-5">{day.tagline}</h2>
      <p className="t-body mt-1.5">{day.lead}</p>
      <dl className="mt-4 grid grid-cols-4 gap-3"><Stat k="ตื่น" v={day.wake} /><Stat k="ออก" v={day.leave} /><Stat k="กลับ" v={day.returnBy} /><Stat k="สูงสุด" v={`${top.m.toLocaleString()} ม.`} /></dl>
      <div className="mt-4 space-y-3">
        <Note tone="warn" title={day.notice.title}>{day.notice.text}</Note>
        {(day.cid === 2 || day.cid === 3) && <button className="btn w-full" onClick={() => open({ kind: 'swap' })}><ArrowLeftRight size={18} /> {s.swap23 ? 'สลับวันอยู่ · ดูหรือยกเลิก' : 'คิดจะสลับ Zermatt กับ Colmar'}</button>}
      </div>
      <div className="sticky top-[calc(env(safe-area-inset-top)+3.5rem)] z-20 -mx-4 mt-5 bg-bg/95 px-4 py-1 backdrop-blur">
        <Pills<Tab> label="หมวดของวัน" value={tab} onChange={setTab} options={[{ v: 'plan', label: 'แผน' }, { v: 'walk', label: 'เดิน' }, { v: 'eat', label: 'กินและเงิน' }, { v: 'photo', label: 'ถ่ายรูป' }, { v: 'care', label: 'เตรียมตัว' }]} />
      </div>
      {tab === 'plan' && <Plan day={day} now={now} live={live} pb={pb} />}
      {tab === 'walk' && <Walks day={day} />}
      {tab === 'eat' && <Eat day={day} />}
      {tab === 'photo' && <Photos day={day} />}
      {tab === 'care' && <Care day={day} />}
    </Page>
  )
}

function Plan({ day, now, live, pb }: { day: Day; now: number; live: boolean; pb?: string }) {
  const s = useStore((x) => x)
  const list = timedEvents(day, s)
  const v = live ? todayView(day, now, s) : null
  const options = PLAN_B.filter((p) => p.applies.includes(day.cid ?? day.n))
  const towns = day.walks.filter((w) => GUIDE[w.id] && w.id !== 'zermatt-transfer')
  return (
    <>
      <section className="card mt-3 p-5"><h2 className="t-item mb-2">สามอย่างที่ห้ามพลาด</h2><ol className="space-y-3">{day.priorities.map((p, i) => <li key={p.title} className="flex gap-3"><span className="clock w-6 shrink-0 text-[1.375rem] text-glow-ink">{i + 1}</span><span><b className="t-item block">{p.title}</b><span className="t-body text-mute">{p.text}</span></span></li>)}</ol></section>
      {day.cid === 7 && <Sec title="ไปสนามบินให้ทัน"><FlightGuard day={day} now={now} live={live} /></Sec>}
      {towns.length > 0 && <Sec title="ไกด์ของวันนี้" note="ฟังเรื่องเมือง และดูว่ามีอะไรน่าทำ"><div className="card rows">{towns.map((w) => <TownCard key={w.id} id={w.id} />)}</div></Sec>}
      {pb && <div className="mt-3"><Note tone="warn" title={`ใช้แผนสำรอง ${PLAN_B.find((p) => p.id === pb)?.title}`} action={<button className="btn btn-sm" onClick={() => setPlanB(day.n, null)}>กลับแผนหลัก</button>} /></div>}
      <Sec title="ลำดับเวลา" note="แตะเพื่อดูสถานีย่อย ชานชาลา และวิธีไป"><ol className="card py-1 pl-2 pr-4">{list.map((e) => <EventItem key={e.id} ev={e} day={day} now={now} state={v ? (v.past.has(e.id) ? 'past' : v.current?.id === e.id ? 'now' : undefined) : undefined} />)}</ol></Sec>
      <Sec title="ฟ้าวันนี้"><SkyBrief day={day} head={`สรุปวันที่ ${day.n}`} className="mb-3" /><DayWeather day={day} /></Sec>
      <Sec title="ถ้าไม่เป็นไปตามแผน">
        <div className="card rows">
          <Row icon={TriangleAlert} title="ช้ากว่าแผน" sub={day.ifBroken.slow} /><Row icon={TriangleAlert} title="เหนื่อย" sub={day.ifBroken.tired} /><Row icon={TriangleAlert} title="ฟ้าปิดหรือฝนตก" sub={day.ifBroken.weather} />
          {options.map((p) => <Row key={p.id} icon={Shuffle} title={`แผนสำรอง ${p.title}`} sub={p.when} onClick={() => go(`planb/${p.id}`)} />)}
        </div>
      </Sec>
    </>
  )
}

function Walks({ day }: { day: Day }) {
  const energy = useStore((s) => s.settings.energy)
  const stops = useStore((s) => s.stops)
  return (
    <div className="mt-3 space-y-3">
      <button className="btn w-full" onClick={() => go(`guide/pins/${day.n}`)}><MapPin size={18} /> หมุดทุกที่ของวันนี้ใน Google Maps</button>
      {day.walks.map((w) => {
        const p = walkPlan(w, defaultMode(energy))
        const done = p.list.filter((x) => stops[x.key]).length
        return (
          <button key={w.id} className="card block w-full overflow-hidden border-0 text-left" onClick={() => go(`walk/${w.id}/walk`)}>
            <img src={img(photoFor(w.id) ?? day.heroes[0])} alt="" loading="lazy" className="h-36 w-full object-cover" />
            <span className="block p-4"><span className="t-head block">{w.title}</span><span className="t-body block text-mute">{GUIDE[w.id]?.hook ?? w.subtitle}</span><span className="num t-note mt-2 flex items-center gap-2"><Footprints size={16} className="text-link" /> เริ่ม {w.start} · {p.list.length} จุด · เดิน {p.minutes} นาที{done > 0 && ` · ถึงแล้ว ${done}`}</span></span>
          </button>
        )
      })}
      <dl className="card grid grid-cols-2 gap-4 p-5"><Stat k="ระยะเดินรวม" v={day.walkKm} /><Stat k="ทางขึ้น" v={day.climb} /><div className="col-span-2"><dt className="t-tiny text-mute">ความเหนื่อย {day.tired} จาก 5</dt><dd className="mt-1.5 flex gap-1">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={cx('h-2 flex-1 rounded-full', i <= day.tired ? 'bg-link' : 'bg-surface-2')} />)}</dd><p className="t-note mt-2 text-mute">{day.tiredWhy}</p></div></dl>
    </div>
  )
}

function Eat({ day }: { day: Day }) {
  return (
    <>
      <section className="card mt-3 p-5"><p className="t-note text-mute">ต้องลอง</p><h2 className="t-head">{day.mustTry}</h2></section>
      <Sec title="ร้านของวันนี้"><div className="card rows">{day.restaurants.map((r) => <Row key={r.name} icon={Utensils} title={r.name} sub={<>{r.meal} · <span className="num">{r.price}</span><br />{r.menu}<br />{r.hours}</>} href={gPlace({ q: r.q })} />)}</div><p className="t-tiny mt-2 text-mute">ช่วงวันหยุดเวลาร้านเปลี่ยนได้ แตะเพื่อดูเวลาล่าสุดใน Google Maps</p></Sec>
      <Sec title="เงินที่ใช้วันนี้" note={`ราว ${day.budget.perPerson} (${day.budget.thb}) ต่อคน`}><div className="card rows">{day.budget.items.map((b) => <div key={b.label} className="flex items-center gap-3 px-4 py-3"><span className="t-body min-w-0 flex-1">{b.label}</span><span className={cx('chip', MONEY[b.status].c)}>{MONEY[b.status].t}</span><b className="num t-body w-24 text-right">{b.amount}</b></div>)}</div></Sec>
      {day.showThis && <Sec title="ยื่นให้เจ้าหน้าที่"><button className="card block w-full border-0 p-5 text-left" onClick={() => open({ kind: 'show', text: day.showThis! })}><span className="t-head block whitespace-pre-line">{day.showThis}</span><span className="t-note mt-2 block text-link">แตะเพื่อขยายเต็มจอ</span></button></Sec>}
    </>
  )
}

function Photos({ day }: { day: Day }) {
  return (
    <>
      <div className="card rows mt-3">{day.photos.map((p) => <div key={p.name} className="px-4 py-3.5"><h3 className="t-item">{p.name}</h3><p className="t-body">{p.shot}</p><p className="t-note text-mute">{p.where} · {p.time} · {p.lens}</p></div>)}</div>
      <p className="t-body mt-3 rounded-card bg-ice p-4">{day.cameraTip}</p>
      <button className="btn mt-3 w-full" onClick={() => go('guide/light')}><Camera size={18} /> ดูทิศแดดและแสงทอง</button>
      {day.heroes.slice(1).map((h) => <img key={h} src={img(h)} alt="" loading="lazy" className="mt-3 h-56 w-full rounded-card object-cover" />)}
    </>
  )
}

function Care({ day }: { day: Day }) {
  const checks = useStore((s) => s.checks)
  const stay = stayById(day.stayId)
  const list = (t: string, items: string[], k: (i: number) => string) => items.length > 0 && <Sec title={t} className="!mt-6"><div className="card rows">{items.map((x, i) => <CheckRow key={x} on={!!checks[k(i)]} onToggle={() => toggleCheck(k(i))}>{x}</CheckRow>)}</div></Sec>
  const c = day.cid ?? day.n
  const prev = new Date(Date.parse(`${day.date}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)
  return (
    <>
      {list('คืนก่อนหน้า', nightList(prev), (i) => nightKey(prev, i))}
      {list('ก่อนออกจากห้อง', day.beforeLeave, (i) => `bl:${c}:${i}`)}
      {list('พกไปด้วย', day.carry, (i) => `cr:${c}:${i}`)}
      <Sec title="คุณแม่"><div className="card rows">{([['ทางเดิน', day.mom.walking], ['ทางขึ้น', day.mom.climb], ['บันได', day.mom.stairs], ['ห้องน้ำ', day.mom.toilets], ['ช่วงที่ไม่มีห้องน้ำ', day.mom.noToilet], ['จุดอุ่น', day.mom.warm], ['ที่นั่งรอ', day.mom.wait], ['ทางเลือกที่ง่ายกว่า', day.mom.easy]] as const).map(([k, v]) => <Row key={k} title={k} sub={v} />)}</div></Sec>
      <Sec title="จุดนัด"><ul className="card rows">{day.meetups.map((m) => <li key={m} className="t-body px-4 py-3">{m}</li>)}</ul></Sec>
      <Sec title="กระเป๋า"><p className="card t-body p-4">{day.bags}</p></Sec>
      <Sec title="คืนนี้นอนที่"><div className="card rows"><Row icon={Navigation} title={stay.name} sub={stay.address} href={gWalk(stay)} /></div></Sec>
    </>
  )
}
