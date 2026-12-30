import { useState } from 'react'
import { BedDouble, BookOpen, Bus, CableCar, CarTaxiFront, ChevronDown, Clock3, Footprints, HandHelping, Luggage, MapPin, Navigation, Plane, Sunrise, TrainFront, Undo2, Users, type LucideIcon } from 'lucide-react'
import { walkById, type Day, type EventKind } from '../data'
import { rideFor } from '../lib/days'
import { timedEvents, type TimedEvent } from '../lib/engine'
import { guideSteps, pocketPhrase, stationFor, stepKey } from '../lib/guideSteps'
import { headwayMin, HEADWAY_NOTE } from '../lib/replan'
import { gTransitHere, gWalk } from '../lib/links'
import { boardAt } from '../lib/geo'
import { LIFTS, TAXI, WAY_OF } from '../data/onward'
import { rail } from '../lib/tour'
import { SIGHTS } from '../data/sights'
import { seatFor } from '../lib/seat'
import { clearAdjust, markBoard, markDone, toggleCheck, useStore } from '../lib/store'
import { go } from '../lib/router'
import { open } from '../lib/bus'
import { LiveLine, RideList, Services } from './Board'
import LiftLive from './LiftLive'
import { LiftCard, openWay, TaxiCard } from './Onward'
import { eventPass, passNote } from '../lib/pass'
import { PassLine, PassTag } from './PassTag'
import { BriefCard, SightList } from './RideGuide'
import { CheckRow, cx, Ext, Plate, Say, ShowBtn } from './ui'

export const KIND: Record<EventKind, { icon: LucideIcon; th: string }> = {
  train: { icon: TrainFront, th: 'รถไฟ' }, bus: { icon: Bus, th: 'บัส' }, lift: { icon: CableCar, th: 'กระเช้า' }, taxi: { icon: CarTaxiFront, th: 'แท็กซี่' },
  walk: { icon: Footprints, th: 'เดิน' }, visit: { icon: MapPin, th: 'เที่ยว' }, meet: { icon: Users, th: 'จุดนัด' }, bags: { icon: Luggage, th: 'กระเป๋า' },
  stay: { icon: BedDouble, th: 'ที่พัก' }, flight: { icon: Plane, th: 'เที่ยวบิน' }, prep: { icon: Sunrise, th: 'เตรียมตัว' }, deadline: { icon: Clock3, th: 'กำหนดเวลา' },
}

/** Step-by-step guidance for one event; ticks are remembered. */
export function Steps({ ev, day, aboard = false, limit }: { ev: TimedEvent; day: Day; aboard?: boolean; limit?: number }) {
  const checks = useStore((s) => s.checks)
  const [all, setAll] = useState(false)
  const steps = guideSteps(ev, day, aboard)
  const base = stepKey(ev, aboard)
  const first = steps.findIndex((_, i) => !checks[base + i])
  const at = first < 0 ? steps.length : first
  const list = steps.map((t, i) => ({ t, i })).filter(({ i }) => all || !limit || (i >= at && i < at + limit))
  return (
    <div className="rows -mx-4">
      {list.map(({ t, i }) => <CheckRow key={i} on={!!checks[base + i]} onToggle={() => toggleCheck(base + i)}>{t}</CheckRow>)}
      {limit && steps.length > limit && <button className="btn btn-text btn-sm mx-2 my-1 border-0" onClick={() => setAll(!all)}>{all ? 'ย่อ' : `ดูครบ ${steps.length} ขั้น`}</button>}
      {limit && !all && list.length === 0 && <p className="t-note px-4 py-2 text-mute">ทำครบทุกขั้นแล้ว</p>}
    </div>
  )
}

const cuesKnown = (id: string) => SIGHTS.some((x) => x.ride === id)

export function EventBody({ ev, day, now }: { ev: TimedEvent; day: Day; now: number }) {
  const legs = ev.planB ? undefined : rideFor(ev.id)
  const st = stationFor(ev)
  const pass = eventPass(ev)
  const walk = ev.walkId ? walkById(ev.walkId)?.walk : undefined
  const seat = seatFor(day, ev)
  const board = useStore((s) => s.board[ev.id])
  const done = useStore((s) => !!s.done[ev.id])
  const adjust = useStore((s) => s.adjust)
  const at = boardAt(ev)
  const phrase = pocketPhrase(ev.kind, ev.to ?? ev.title)
  const today = now >= ev.s - 12 * 3600000 && now <= ev.e + 12 * 3600000
  return (
    <div className="space-y-4 pb-5 pt-1">
      {pass && <PassLine k={pass} t={passNote(ev.id, pass)} className="rounded-xl bg-surface-2 px-3 py-2.5" />}
      {legs && <RideList legs={legs} now={today ? now : undefined} date={day.date} />}
      {ev.depart && ev.kind !== 'taxi' && <LiveLine ev={ev} />}
      {seat && <p className="t-body"><b>นั่งฝั่ง{seat.side}</b>{seat.text && seat.text !== seat.side ? ` · ${seat.text}` : ''}</p>}
      {!ev.planB && <SightList ev={ev} />}
      {rail[ev.id] && !cuesKnown(ev.id) && <p className="t-body text-mute">{rail[ev.id]}</p>}
      {!ev.planB && <BriefCard id={ev.id} fold />}
      {TAXI[ev.id] && <TaxiCard id={ev.id} day={day} flat />}
      {ev.id === 'd6-cable' && <LiftLive day={day} flat />}
      {LIFTS[ev.id] && <LiftCard id={ev.id} events={timedEvents(day, { planB: {}, adjust })} now={today ? now : undefined} flat />}
      {WAY_OF[ev.id] && <button className="btn w-full" onClick={() => openWay(ev.id)}><Footprints size={18} /> {WAY_OF[ev.id].out ? 'เดินตามไปสถานี' : 'เดินตามเข้าที่พัก'}</button>}
      {walk && (
        <div className="grid grid-cols-2 gap-2"><button className="btn btn-main" onClick={() => go(`walk/${walk.id}/know`)}><BookOpen size={18} /> รู้จักที่นี่</button><button className="btn" onClick={() => go(`walk/${walk.id}/walk`)}><Footprints size={18} /> เดิน {walk.stops.length} จุด</button></div>
      )}
      <div><p className="t-note font-semibold">ทำตามนี้</p><Steps ev={ev} day={day} /></div>
      {ev.depart && ev.kind !== 'taxi' && (
        <div className="rounded-xl bg-surface-2 p-3.5">
          <p className="t-item mb-2">ถ้าพลาดคันนี้</p>
          <Services ev={ev} now={now} />
          {ev.missed && <p className="t-note mt-2 text-mute">{ev.missed}</p>}
        </div>
      )}
      {st && (
        <div>
          <p className="t-note font-semibold">ในสถานี {st.name}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{st.signs.map((x) => <span key={x} className="chip bg-way text-white">{x}</span>)}</div>
          <p className="t-note mt-1.5 text-mute">{st.note}</p>
        </div>
      )}
      {(ev.depart || ev.kind === 'bags') && (
        <div className="flex items-center gap-2 rounded-xl bg-surface-2 py-2 pl-3.5 pr-2">
          <span className="t-note min-w-0 flex-1"><b className="block">ถามเจ้าหน้าที่</b>{day.cid === 3 && /Colmar|TER/.test(ev.title) ? phrase[2] : phrase[1]}</span>
          <Say text={day.cid === 3 && /Colmar|TER/.test(ev.title) ? phrase[2] : phrase[1]} lang={day.cid === 3 && /Colmar|TER/.test(ev.title) ? 'fr-FR' : 'de-CH'} />
          <ShowBtn text={phrase.join('\n\n')} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {ev.from && <Ext href={at ? gWalk(at) : gTransitHere(ev.from)} className="btn btn-sm"><Navigation size={16} /> นำทางไป {ev.from}</Ext>}
        {today && (board || done ? (
          <button className="btn btn-sm" onClick={() => { markBoard(ev.id, null); markDone(ev.id, false); clearAdjust(day.n) }}><Undo2 size={16} /> ยกเลิก “{board === 'missed' ? 'พลาด' : board ? 'ขึ้นแล้ว' : 'เสร็จแล้ว'}”</button>
        ) : ev.depart ? null : <button className="btn btn-sm" onClick={() => markDone(ev.id)}>เสร็จแล้ว</button>)}
        {ev.kind === 'visit' && <button className="btn btn-sm" onClick={() => open({ kind: 'ask', q: `ที่ ${ev.title} ควรดูอะไรก่อน` })}><HandHelping size={16} /> ถามเรื่องนี้</button>}
      </div>
      {ev.shift?.est && <p className="t-tiny text-mute">{HEADWAY_NOTE} (ทุกราว {headwayMin(ev.kind)} นาที)</p>}
    </div>
  )
}

/** One line of the day's timeline; opens to everything known about it. */
export default function EventItem({ ev, day, now, state, openAt }: { ev: TimedEvent; day: Day; now: number; state?: 'past' | 'now' | 'next'; openAt?: boolean }) {
  const [on, setOn] = useState(!!openAt)
  const K = KIND[ev.kind]
  const legs = ev.planB || (ev.shift && ev.s !== ev.shift.orig.s) ? undefined : rideFor(ev.id)
  const missed = ev.shift?.catch === 'missed'
  const pass = eventPass(ev)
  return (
    <li id={`ev-${ev.id}`} className={cx('relative scroll-mt-32 pl-[4.75rem]', state === 'past' && !on && 'opacity-60')}>
      <span className="absolute bottom-0 left-[3.8125rem] top-0 w-0.5 bg-line" aria-hidden="true" />
      <span className={cx('absolute left-[3.375rem] top-5 h-4 w-4 rounded-full border-[3px] border-bg', state === 'now' ? 'now-dot bg-glow' : state === 'past' ? 'bg-mute' : ev.depart ? 'bg-link' : 'bg-line')} aria-hidden="true" />
      <button className="flex w-full items-start gap-2 border-0 bg-transparent py-3.5 text-left" aria-expanded={on} onClick={() => setOn(!on)}>
        <span className="absolute left-0 top-3.5 w-12 text-right">
          <span className={cx('num block font-semibold leading-normal', state === 'now' && 'text-glow-ink')}>{ev.start}</span>
          {ev.shift && ev.s !== ev.shift.orig.s ? <s className="num t-tiny block text-mute">{ev.shift.orig.start}</s> : ev.end && <span className="num t-tiny block text-mute">{ev.end}</span>}
        </span>
        <span className="min-w-0 flex-1 pl-2.5">
          <span className="t-item flex items-start gap-2"><K.icon size={18} className="mt-0.5 shrink-0 text-link" aria-label={K.th} /><span className="min-w-0">{ev.title}</span></span>
          {!on && <span className="t-note mt-0.5 line-clamp-2 block text-mute">{ev.detail}</span>}
          <span className="mt-1.5 flex flex-wrap items-center gap-1.5 empty:hidden">
            {state === 'now' && <span className="chip bg-glow text-[#2a0a02]">ตอนนี้</span>}
            {legs?.map((l, i) => <span key={i} className="linebox">{l.line}</span>)}
            {legs?.[0]?.pl && <Plate pl={legs[0].pl} small />}
            {pass && <PassTag k={pass} />}
            {ev.leaveBy && <span className="chip bg-warn-bg text-warn">ออกไม่เกิน {ev.leaveBy}</span>}
            {missed && <span className="chip bg-stop-bg text-stop dark:text-ink">รอบเดิมไม่ทัน</span>}
            {ev.shift?.squeezed ? <span className="chip bg-warn-bg text-warn">สั้นลง {ev.shift.squeezed} นาที</span> : null}
          </span>
        </span>
        <ChevronDown size={18} className={cx('mt-1 shrink-0 text-mute transition-transform', on && 'rotate-180')} />
      </button>
      {on && <div className="rise pl-2.5"><p className="t-body mb-3">{ev.detail}</p>{ev.shift?.cut && <p className="t-body mb-3 rounded-xl bg-warn-bg p-3"><b>แนะนำให้ข้าม</b> {ev.shift.cut.join(' · ')}</p>}<EventBody ev={ev} day={day} now={now} /></div>}
    </li>
  )
}
