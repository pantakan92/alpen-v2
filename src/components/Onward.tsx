import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, BedDouble, CableCar, Check, Copy, ExternalLink, Footprints, KeyRound, LocateFixed, Mail, MapPin, MessageSquare, Navigation, PencilLine, Phone, TriangleAlert, Wallet } from 'lucide-react'
import type { Day } from '../data'
import { walkById } from '../data'
import { BUS_830, BUS_830_BACK, LIFTS, TAXI, TAXI_CALL, TAXI_LIST, WAY_OF } from '../data/onward'
import { stayById } from '../data/places'
import { close, copy, open, toast } from '../lib/bus'
import { useNow } from '../lib/clock'
import { useDays } from '../lib/days'
import { timedEvents, tripStatus, type TimedEvent } from '../lib/engine'
import { can } from '../lib/env'
import { distance, enableGps, fmtDist, freshFix, useGeo, useGeoWhen } from '../lib/geo'
import { askCompass } from '../lib/heading'
import { gPlace, gWalk, tel } from '../lib/links'
import { afterEvent, bySoon, downBy, firstLeg, stopAt, stopWord, wayDone, wayMinutes, wayWalk, type Onward } from '../lib/onward'
import { fmtM } from '../lib/path'
import { go } from '../lib/router'
import { getState, markBoard, markDone, setSetting, setState, toggleCheck, useStore } from '../lib/store'
import { fmtClock, fmtDur, zEpoch } from '../lib/time'
import { LiveLine } from './Board'
import Follow from './Follow'
import { eventPass, passNote } from '../lib/pass'
import { LIFT_PASS } from '../data/pass'
import { PassLine, PassTag } from './PassTag'
import { cx, Ext, Fold, Plate } from './ui'

const MIN = 60000
/** Location and compass must be asked for inside the tap itself. */
export function readyToFollow() {
  void askCompass()
  if (!getState().settings.gps && can.geo) void enableGps((x) => setSetting('gps', x))
}
export const openWay = (id: string) => { readyToFollow(); open({ kind: 'way', id }) }
const toEvent = (day: Day, id: string) => { go(`day/${day.n}`); setTimeout(() => document.getElementById(`ev-${id}`)?.scrollIntoView({ block: 'center' }), 80) }

/* ------------------------------------------------------------------ what comes after a walk */

/** The end of a walk hands over to the next thing: the vehicle to catch, the lift, the next town, or the bed. */
export function OnwardPanel({ o, day, events, live, away, onClose }: { o: Onward; day: Day; events: TimedEvent[]; live: boolean; /** metres to the stop */ away: number | null; onClose?: () => void }) {
  const now = useNow(5)
  const phone = useStore((s) => s.taxi.phone)
  if (o.is === 'ride') {
    const { ev } = o
    const { lines, pl } = firstLeg(ev)
    const pass = eventPass(ev)
    const left = Math.round((ev.s - now) / MIN)
    const at = stopAt(o)
    const taxi = ev.kind === 'taxi'
    const spot = taxi ? TAXI[ev.id] : undefined
    const gone = live && now > ev.s + MIN
    const board = () => { markBoard(ev.id, 'boarded'); toast('เดินทางปลอดภัย'); go('today') }
    return (
      <div>
        <p className="num t-note text-mute">เที่ยวต่อไป{live ? gone ? ` · ออกไป ${fmtDur(-left)} แล้ว` : ` · ${taxi ? 'นัด' : 'ออก'}อีก ${fmtDur(left)}` : ' ตามแผน'}</p>
        <div className="mt-0.5 flex items-center gap-3">
          <span className="clock text-[2.5rem]">{ev.start}</span>
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{lines.map((l, i) => <span key={i} className="linebox">{l}</span>)}</span>
          {pl && <span className="text-center"><span className="t-tiny block text-mute">ชานชาลา</span><Plate pl={pl} /></span>}
        </div>
        <h2 className="t-item">{ev.title}{pass && <PassTag k={pass} className="ml-2 align-middle" />}</h2>
        {pass && pass !== 'free' && <p className="t-note">{passNote(ev.id, pass)}</p>}
        <p className="num t-note text-mute">{o.meet ? `${o.meet.title} ${o.meet.start}` : `ถึง${stopWord(ev)}ก่อน ${fmtClock(bySoon(o))}`}{away != null && away > 80 ? ` · ห่างราว ${fmtM(away)}` : ''}</p>
        {live && <div className="mt-1.5"><LiveLine ev={ev} on /></div>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {spot && phone ? <a className="btn btn-main" href={tel(phone)}><Phone size={18} /> โทรคนขับ</a>
            : at && (away == null || away > 80) ? <Ext href={gWalk(spot ? { ...spot.at, q: spot.q } : at)} className="btn btn-main"><Navigation size={18} /> นำทางไป{stopWord(ev)}</Ext>
            : <button className="btn btn-main" onClick={() => toEvent(day, ev.id)}>{taxi ? 'เบอร์แท็กซี่' : 'รายละเอียดรถ'}</button>}
          {!live ? <button className="btn" onClick={onClose ?? (() => toEvent(day, ev.id))}>{onClose ? 'ปิดแผนที่' : 'ดูในแผน'}</button>
            : gone ? <button className="btn" onClick={() => { markBoard(ev.id, 'missed'); go('today') }}>ไม่ทัน ดูรอบถัดไป</button>
            : <button className="btn btn-glow" onClick={board}><Check size={18} /> ขึ้นแล้ว</button>}
        </div>
        {gone && <button className="btn btn-glow mt-2 w-full" onClick={board}><Check size={18} /> ขึ้นทัน อยู่บนรถแล้ว</button>}
      </div>
    )
  }
  if (o.is === 'lift') {
    const l = LIFTS[o.ev.id]
    return (
      <div>
        <p className="t-note text-mute">ต่อไป</p>
        <h2 className="t-head">{l?.name ?? o.ev.title}</h2>
        {l && <p className="t-body text-mute">{l.every} · นั่ง {l.ride}</p>}
        {LIFT_PASS[o.ev.id] && <PassLine k={LIFT_PASS[o.ev.id]} t={passNote(o.ev.id, LIFT_PASS[o.ev.id])} className="mt-1.5" />}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {l ? <Ext href={l.url} className="btn"><ExternalLink size={18} /> สถานะวันนี้</Ext> : <span />}
          {o.walkId && <button className="btn btn-glow" onClick={() => { readyToFollow(); go(`walk/${o.walkId}/go`) }}>แผนที่ต่อไป <ArrowRight size={18} /></button>}
        </div>
      </div>
    )
  }
  if (o.is === 'walk') {
    const w = walkById(o.walkId)?.walk
    return (
      <div>
        <p className="num t-note text-mute">ต่อไป · ตามแผน {o.ev.start}</p>
        <h2 className="t-head">{o.ev.title}</h2>
        <p className="t-body line-clamp-2 text-mute">{w?.subtitle ?? o.ev.detail}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="btn" onClick={() => go(`walk/${o.walkId}/know`)}>รู้จักที่นี่</button>
          <button className="btn btn-glow" onClick={() => { readyToFollow(); go(`walk/${o.walkId}/go`) }}>เดินต่อ <ArrowRight size={18} /></button>
        </div>
      </div>
    )
  }
  const w = wayWalk(o.ev.id)
  void events
  const stay = stayById(day.stayId)
  return (
    <div>
      <p className="num t-note text-mute">{o.is === 'bags' ? `ถึงที่พักแล้ว · ตามแผน ${o.ev.start}` : w ? 'ต่อไป' : 'ถึงที่พักแล้ว'}</p>
      <h2 className="t-head">{o.is === 'bags' ? o.ev.title : stay.name}</h2>
      <p className="t-body text-mute">{o.is === 'bags' ? o.ev.detail : w ? `เดินอีก ${fmtM(w.way.m)} ราว ${wayMinutes(w.way, false)} นาที` : stay.address}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a className="btn" href={tel(stay.phone)}><Phone size={18} /> โทรที่พัก</a>
        {w ? <button className="btn btn-glow" onClick={() => { go('today'); setTimeout(() => openWay(o.ev.id), 120) }}>{o.is === 'bags' ? 'พาไปสถานี' : 'พาไปที่พัก'} <ArrowRight size={18} /></button>
          : <button className="btn btn-glow" onClick={() => { const i = events.findIndex((e) => e.id === o.ev.id); if (i > 0) markDone(events[i - 1].id); go('today') }}><Check size={18} /> จบวันนี้</button>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ between a station and the bed */

/** The follow map for the walk home from the station, or out to it in the morning. */
export function WayMap({ id }: { id: string }) {
  const w = wayWalk(id)
  const day = useDays().find((d) => d.events.some((e) => e.id === id))
  const planB = useStore((s) => s.planB), adjust = useStore((s) => s.adjust)
  const relaxed = useStore((s) => s.settings.energy === 'relax')
  const checked = useStore((s) => !!s.checks[wayDone(id)])
  const gps = useStore((s) => s.settings.gps)
  const { fix } = useGeo()
  const now = useNow(10)
  const [here, setHere] = useState(false)
  const goal = w?.list[1].s
  const at = gps && fix && freshFix(fix) && fix.acc < 60 && goal ? distance(fix, goal) : null
  const done = w?.out ? here : checked
  useEffect(() => { if (at != null && at < 30 && !done) { if (w?.out) setHere(true); else toggleCheck(wayDone(id), true) } }, [at, done]) // eslint-disable-line react-hooks/exhaustive-deps
  const events = useMemo(() => (day ? timedEvents(day, { planB, adjust }) : []), [day, planB, adjust])
  if (!w || !day) return null
  const stay = stayById(w.way.stay)
  const o = w.out ? afterEvent(events, id) : null
  const live = tripStatus(now).day?.n === day.n
  const pins = w.list.map((x, i) => ({ id: x.key, lat: x.s.lat, lng: x.s.lng, label: x.s.name, text: i ? '2' : '1', tone: done ? 'done' as const : i ? 'glow' as const : 'opt' as const }))
  return (
    <Follow walk={w.walk} sheet={w.way.sheet} list={w.list} legs={w.legs} pins={pins} at={done ? -1 : 1} last={done ? 1 : -1} relaxed={relaxed} onClose={close} day={day} onward={o} live={live}
      way={{
        out: w.out, onArrive: () => (w.out ? setHere(true) : toggleCheck(wayDone(id), true)),
        end: w.out ? undefined : (
          <div>
            <p className="t-note text-mute">ถึงที่พักแล้ว</p>
            <h2 className="t-head">{stay.name}</h2>
            <StayFacts id={stay.id} short />
            <div className="mt-3 grid grid-cols-2 gap-2"><a className="btn" href={tel(stay.phone)}><Phone size={18} /> โทรที่พัก</a><button className="btn btn-glow" onClick={() => { if (day.events.find((e) => e.id === id)?.kind === 'stay') markDone(id); close() }}><Check size={18} /> เข้าห้องแล้ว</button></div>
          </div>
        ),
      }} />
  )
}

const StayFacts = ({ id, short }: { id: string; short?: boolean }) => {
  const stay = stayById(id)
  return (
    <ul className="mt-3 space-y-2">
      <li className="t-body flex gap-3"><KeyRound size={18} className="mt-0.5 shrink-0 text-link" /><span>{stay.checkIn}{short ? '' : <span className="t-note block text-mute">{stay.notes.split(' · ')[0]}</span>}</span></li>
      {!stay.paid && <li className="t-body flex gap-3"><Wallet size={18} className="mt-0.5 shrink-0 text-glow-ink" /><span>{stay.payment}</span></li>}
    </ul>
  )
}

/** Just off the last ride: the bed is this far, this way. */
export function ToStay({ id, now }: { id: string; now: number }) {
  const w = wayWalk(id)
  const relaxed = useStore((s) => s.settings.energy === 'relax')
  const { fix } = useGeoWhen(useStore((s) => s.settings.gps && !s.sim.on))
  if (!w) return null
  const stay = stayById(w.way.stay)
  const m = freshFix(fix) ? distance(fix, w.list[1].s) : null
  const close_ = m != null && m < 2500 ? m * 1.2 : null
  void now
  return (
    <section className="card overflow-hidden" aria-label="เดินเข้าที่พัก">
      <div className="bg-[#0b3a3d] p-5 text-white dark:bg-[#0f464b]">
        <p className="t-note flex items-center gap-2 text-white/85"><BedDouble size={16} /> เดินเข้าที่พัก</p>
        <h2 className="t-title mt-1">{stay.name}</h2>
        <p className="num t-item mt-1">{close_ != null && close_ < 60 ? 'อยู่ตรงนี้แล้ว' : `จาก${w.way.from.startsWith('สถานี') ? '' : ' '}${w.way.from} ${fmtM(w.way.m)} · ราว ${wayMinutes(w.way, relaxed)} นาที`}{close_ != null && close_ >= 60 ? ` · ตอนนี้ห่าง ${fmtDist(close_)}` : ''}</p>
        {WAY_OF[id].first && <p className="t-item mt-3 rounded-xl bg-white/12 px-3 py-2">{WAY_OF[id].first}</p>}
        <p className="t-body mt-2 text-white/90">{w.way.hint}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="btn btn-glow" onClick={() => openWay(id)}><LocateFixed size={18} /> เดินตาม</button>
          <Ext href={gWalk(stay)} className="btn bg-white/15 !text-white"><Navigation size={18} /> Google Maps</Ext>
        </div>
      </div>
      <div className="p-5 pt-2">
        <StayFacts id={stay.id} />
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a className="btn" href={tel(stay.phone)}><Phone size={18} /> โทรที่พัก</a>
          <button className="btn" onClick={() => { toggleCheck(wayDone(id), true); if (id === 'd4-checkin') toast('เช็กอินเรียบร้อย') }}><Check size={18} /> ถึงแล้ว</button>
        </div>
      </div>
    </section>
  )
}
export const hasWay = (id: string | undefined, out: boolean) => !!id && !!WAY_OF[id] && !!WAY_OF[id].out === out

/* ------------------------------------------------------------------ lifts without a timetable */

export function LiftCard({ id, events, now, flat }: { id: string; events?: TimedEvent[]; now?: number; flat?: boolean }) {
  const l = LIFTS[id]
  if (!l) return null
  const down = events && downBy(events, id)
  const left = down && now != null ? Math.round((down.at - now) / MIN) : null
  const Fact = ({ k, v }: { k: string; v: string }) => <div><dt className="t-tiny text-mute">{k}</dt><dd className="t-item">{v}</dd></div>
  return (
    <section className={flat ? 'rounded-2xl bg-surface-2 p-4' : 'card p-5'} aria-label={l.name}>
      <p className="t-note flex items-center gap-2 text-mute"><CableCar size={18} className="text-link" /> {l.dir === 'up' ? 'ขึ้นที่' : 'ลงจาก'}{l.station}</p>
      <h3 className="t-head mt-0.5">{l.name}</h3>
      <dl className="num mt-3 grid grid-cols-2 gap-x-3 gap-y-3"><Fact k="รอบ" v={l.every} /><Fact k="นั่งนาน" v={l.ride} /><Fact k="เปิด" v={l.hours} /><Fact k="ลงรอบสุดท้าย" v={l.last} /></dl>
      {down && <p className={cx('num t-body mt-3 rounded-xl px-3.5 py-2.5', left != null && left < 20 ? 'bg-warn-bg font-semibold' : flat ? 'bg-surface' : 'bg-surface-2')}>ต่อคิวลงภายใน <b>{fmtClock(down.at)}</b> จะทัน{down.for.kind === 'bus' ? 'บัส' : 'รถ'} {down.for.start}</p>}
      {LIFT_PASS[id] && <PassLine k={LIFT_PASS[id]} t={passNote(id, LIFT_PASS[id])} className="mt-3" />}
      <ul className="t-body mt-2 list-disc space-y-1 pl-5">{l.do.map((x) => <li key={x}>{x}</li>)}</ul>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Ext href={l.url} className="btn btn-main"><ExternalLink size={18} /> สถานะวันนี้</Ext>
        <Ext href={gWalk({ ...l.at, q: l.q })} className="btn"><Navigation size={18} /> นำทางไปขึ้น</Ext>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ the taxi to Eguisheim */

const FR_DAY = (date: string) => `${Number(date.slice(8))} décembre`
const enc = encodeURIComponent
/** Where the driver waits, how to reach him, and what to do when nobody comes. */
export function TaxiCard({ id, day, flat, trouble }: { id: string; day: Day; flat?: boolean; trouble?: boolean }) {
  const taxi = useStore((s) => s.taxi)
  const [edit, setEdit] = useState(false)
  const [f, setF] = useState(taxi)
  const spot = TAXI[id]
  if (!spot) return null
  const back = id === 'd3-taxi2'
  const sunday = new Date(zEpoch(day.date, '12:00')).getUTCDay() === 0
  const here = `Bonjour, nous sommes trois personnes, nous vous attendons ${spot.here}. Nous allons à ${spot.toFr}. Merci !`
  const book = `Bonjour, nous voudrions réserver un taxi pour trois personnes le ${FR_DAY(day.date)} : à 10h15 de la gare de Colmar à Eguisheim (Grand-Rue), puis à 13h00 d'Eguisheim à Colmar (pont Saint-Pierre). Quel serait le prix ? Merci beaucoup.`
  const save = () => { setState((s) => ({ ...s, taxi: { name: f.name.trim().slice(0, 40), phone: f.phone.replace(/[^\d+ ]/g, '').trim().slice(0, 24), price: f.price.trim().slice(0, 20) } })); setEdit(false); toast('บันทึกเบอร์คนขับแล้ว') }
  const form = (
    <div className="space-y-2.5">
      <input className="field" aria-label="ชื่อคนขับ" placeholder="ชื่อคนขับหรือบริษัท" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <div className="grid grid-cols-[1fr_7rem] gap-2">
        <input className="field num" aria-label="เบอร์คนขับ" type="tel" inputMode="tel" placeholder="+33 6 …" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        <input className="field num" aria-label="ราคาที่ตกลง" placeholder="ราคา €" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
      </div>
      <button className="btn btn-main w-full" disabled={f.phone.replace(/\D/g, '').length < 8} onClick={save}><Check size={18} /> บันทึก</button>
    </div>
  )
  const calls = (
    <ul className="rows -mx-1">
      {TAXI_CALL.map((c) => <li key={c.name} className="flex items-center gap-3 px-1 py-2.5"><span className="min-w-0 flex-1"><b className="t-item block">{c.name}</b><span className="num t-note block text-mute">{c.tel} · {c.note}</span></span><a className="btn btn-sm" href={tel(c.tel)} aria-label={`โทร ${c.name}`}><Phone size={16} /> โทร</a></li>)}
    </ul>
  )
  return (
    <section className={flat ? 'space-y-4' : 'card space-y-4 p-5'} aria-label="แท็กซี่">
      {trouble && <p className="t-head flex items-center gap-2"><TriangleAlert size={20} className="text-glow-ink" /> รถยังไม่มา ทำตามนี้</p>}
      <div>
        <p className="t-note text-mute">จุดนัด {back ? '13:00' : '10:15'} · ไป {spot.to}</p>
        <h3 className="t-head">{spot.name}</h3>
        <p className="t-body text-mute">{spot.look}</p>
        <div className="mt-3 grid grid-cols-2 gap-2"><Ext href={gWalk({ ...spot.at, q: spot.q })} className="btn btn-main"><Navigation size={18} /> นำทาง</Ext><Ext href={gPlace({ ...spot.at, q: spot.q })} className="btn"><MapPin size={18} /> ดูจุดนัด</Ext></div>
      </div>
      {taxi.phone && !edit ? (
        <div className="rounded-2xl bg-ice p-4">
          <div className="flex items-start gap-3"><span className="min-w-0 flex-1"><b className="t-item block">{taxi.name || 'คนขับของเรา'}</b><span className="num t-note block">{taxi.phone}{taxi.price ? ` · ${taxi.price}` : ''}</span></span><button className="icon-btn -mr-2 -mt-2" aria-label="แก้เบอร์คนขับ" onClick={() => { setF(taxi); setEdit(true) }}><PencilLine size={18} /></button></div>
          <div className="mt-3 grid grid-cols-2 gap-2"><a className="btn bg-surface" href={tel(taxi.phone)}><Phone size={18} /> โทร</a><a className="btn bg-surface" href={`sms:${taxi.phone.replace(/\s/g, '')}?body=${enc(here)}`}><MessageSquare size={18} /> ส่งข้อความ</a></div>
          <p className="t-tiny mt-2 text-mute">ข้อความเป็นภาษาฝรั่งเศส: เรา 3 คน รออยู่ที่จุดนัด และจะไปที่ไหน</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-ice p-4"><p className="t-item">{edit ? 'แก้เบอร์คนขับ' : 'ใส่เบอร์คนขับที่จองไว้'}</p><p className="t-note mb-3 text-mute">เก็บในเครื่องนี้ แล้วกดโทรได้ทันทีในวันจริง</p>{form}</div>
      )}
      {!taxi.phone && !trouble && (
        <Fold title="ยังไม่ได้จอง ส่งข้อความจองเลย" sub="ภาษาฝรั่งเศส มีวัน เวลา และจำนวนคนครบ" openAt>
          <p lang="fr" className="t-body rounded-xl bg-surface-2 p-3.5">{book}</p>
          <p className="t-note mt-2 text-mute">แปลว่า ขอจองแท็กซี่ 3 คน ไป 10:15 จากสถานี Colmar กลับ 13:00 จาก Eguisheim ถามราคาเท่าไร</p>
          <div className="mt-3 grid grid-cols-2 gap-2"><button className="btn" onClick={() => void copy(book, 'คัดลอกข้อความจองแล้ว')}><Copy size={18} /> คัดลอก</button><a className="btn" href={`mailto:taxi.norbert68@gmail.com,taxilaligneverte@gmail.com?subject=${enc(`Réservation taxi ${FR_DAY(day.date)}`)}&body=${enc(book)}`}><Mail size={18} /> อีเมล 2 เจ้า</a></div>
          <div className="mt-2">{calls}</div>
          <Ext href={TAXI_LIST} className="t-note text-link underline">รายชื่อแท็กซี่ของสำนักงานท่องเที่ยว Colmar</Ext>
        </Fold>
      )}
      <Fold title="ถ้ารถไม่มา" sub="รอ 10 นาทีแล้วเริ่มข้อ 1" openAt={trouble}>
        <ol className="t-body list-decimal space-y-3 pl-5">
          <li>{taxi.phone ? <>โทรคนขับ <a className="num font-semibold text-link" href={tel(taxi.phone)}>{taxi.phone}</a></> : 'โทรคนขับที่จองไว้'} ถามว่าอยู่ตรงไหน</li>
          <li>ไม่รับสาย โทรเรียกคันอื่น{taxi.phone || trouble ? calls : ' จากรายชื่อด้านบน'}</li>
          {back ? <li>{sunday ? 'วันอาทิตย์บัส 830 ไม่วิ่ง ใช้แท็กซี่เท่านั้น' : <>ขึ้นบัส 830 ที่ป้าย Place de Gaulle ไปสถานี Colmar รอบ <b className="num">{BUS_830_BACK.slice(0, 3).join(' · ')}</b> ราว 17 นาที <Ext href={BUS_830} className="text-link underline">เช็กรอบวันนี้</Ext></>}</li>
            : <li>เลย 10:45 แล้วยังไม่มีรถ ให้เดินเที่ยว Colmar ก่อน แล้วค่อยนั่งแท็กซี่ไป Eguisheim ช่วงบ่าย ช่วงสายไม่มีบัสไป</li>}
          {back && <li>ให้ร้านที่กินมื้อกลางวันหรือศาลาว่าการหมู่บ้านช่วยโทรเรียกรถ</li>}
        </ol>
      </Fold>
    </section>
  )
}
/** A small button on a card in the morning: the same map, out to the station. */
export const OutBtn = ({ id }: { id: string }) => <button className="btn" onClick={() => openWay(id)}><Footprints size={18} /> พาไปสถานี</button>
