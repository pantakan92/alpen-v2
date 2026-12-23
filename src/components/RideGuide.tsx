import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowLeftRight, Backpack, Check, DoorOpen, Eye, Footprints, GraduationCap, MoveHorizontal, Star, TriangleAlert, type LucideIcon } from 'lucide-react'
import { BRIEFS } from '../data/briefs'
import { lessonsFor, type Lesson } from '../data/howto'
import type { Side } from '../data/sights'
import { rideFor } from '../lib/days'
import type { TimedEvent } from '../lib/engine'
import { useGeoWhen } from '../lib/geo'
import { go } from '../lib/router'
import { session } from '../lib/safe'
import { speak } from '../lib/speech'
import { toggleCheck, useStore } from '../lib/store'
import { fmtClock, zParts } from '../lib/time'
import { cuesFor, drift, flip, turnsFor, type Cue } from '../lib/window'
import { cx, Fold, img, Say, ShowBtn } from './ui'

const MIN = 60000
const look = (s: Side) => (s === 'สองฝั่ง' ? 'มองได้สองฝั่ง' : `มอง${s}`)
const said = (c: Cue, side: Side, min: number) => `${min > 0 ? `อีก ${min} นาที ` : ''}${look(side)} จะเห็น${c.name}`

const Arrow = ({ side, size = 24 }: { side: Side; size?: number }) => (side === 'ซ้าย' ? <ArrowLeft size={size} /> : side === 'ขวา' ? <ArrowRight size={size} /> : <MoveHorizontal size={size} />)

/** What is coming up outside, which window to look through, and in how many minutes. */
export function WindowGuide({ ev, now }: { ev: TimedEvent; now: number }) {
  const gps = useStore((s) => s.settings.gps && !s.sim.on)
  const voice = useStore((s) => s.settings.voice)
  const { fix } = useGeoWhen(gps)
  const [back, setBack] = useState(false)
  const legs = rideFor(ev.id)
  const date = zParts(ev.shift?.orig.s ?? ev.s).date
  const moved = ev.shift ? ev.s - ev.shift.orig.s : 0
  const late = drift(legs, date, fix, now - moved)
  const all = cuesFor(ev.id, legs, date).map((c) => ({ ...c, t: c.t + moved + (late ?? 0), until: c.until + moved + (late ?? 0), side: back ? flip(c.side) : c.side }))
  const cur = all.find((c) => now >= c.t - 20_000 && now < c.until)
  const next = all.find((c) => c.t - 20_000 > now)
  const hero = cur ?? next
  const key = cur && `win:${date}:${cur.ride}:${cur.name}`
  useEffect(() => {
    if (!cur || !key || !voice || session.get(key)) return
    session.set(key, '1')
    try { navigator.vibrate?.(120) } catch { /* not allowed */ }
    speak(said(cur, cur.side, 0), 'th-TH')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, voice])
  if (!all.length) return null
  const min = hero ? Math.max(1, Math.round((hero.t - now) / MIN)) : 0
  const turns = turnsFor(ev.id)
  return (
    <section className="card overflow-hidden" aria-label="หน้าต่างรถไฟ">
      {hero ? (
        <div className={cx('relative p-5', cur ? 'bg-glow text-[#2a0a02]' : 'bg-ice')} aria-live="polite">
          <div className="flex items-center gap-4">
            <span className={cx('nudge grid h-16 w-16 shrink-0 place-items-center rounded-full', cur ? 'bg-[#2a0a02] text-white' : 'bg-brand text-white', hero.side === 'ซ้าย' ? 'to-l' : hero.side === 'ขวา' ? 'to-r' : '')}><Arrow side={hero.side} size={30} /></span>
            <div className="min-w-0 flex-1">
              <p className="num text-[1.1875rem] font-semibold">{cur ? `${look(hero.side)}ตอนนี้` : `อีก ${min} นาที ${look(hero.side)}`}</p>
              <h3 className="t-title">{hero.name}</h3>
            </div>
            <Say text={`${said(hero, hero.side, cur ? 0 : min)} ${hero.text}`} className={cur ? '!bg-black/10' : '!bg-surface'} />
          </div>
          <p className="t-body mt-3">{hero.text}</p>
        </div>
      ) : <p className="t-body flex items-center gap-2 p-5"><Check size={18} className="text-ok" /> ผ่านจุดน่าดูของช่วงนี้ครบแล้ว</p>}
      <ol className="rows">
        {all.map((c) => c !== hero && (
          <li key={c.name} className={cx('flex items-center gap-3 px-4 py-3', now >= c.until && 'opacity-55')}>
            <span className="num w-12 font-semibold">{fmtClock(c.t)}</span><span className="t-item min-w-0 flex-1">{c.name}</span><span className="chip"><Arrow side={c.side} size={14} /> {c.side}</span>
          </li>
        ))}
        {turns.map((t) => <li key={t.at} className="t-note flex items-start gap-3 bg-surface-2 px-4 py-3"><ArrowLeftRight size={18} className="mt-0.5 shrink-0 text-link" /><span><b>{t.at}</b> {t.text}</span></li>)}
      </ol>
      <div className="flex items-center gap-3 border-0 border-t border-solid border-line px-4 py-3">
        <p className="t-tiny min-w-0 flex-1 text-mute">{late == null ? 'นับจากตารางรถ' : late > 2 * MIN ? `นับจากตำแหน่งจริง รถช้าราว ${Math.round(late / MIN)} นาที` : 'นับจากตำแหน่งจริงของเรา'}</p>
        <button className="btn btn-sm" aria-pressed={back} onClick={() => setBack(!back)}>{back ? 'นั่งหันหลังอยู่' : 'นั่งหันหน้าอยู่'} · สลับ</button>
      </div>
    </section>
  )
}

const Line = ({ I, k, children, warn }: { I: LucideIcon; k: string; children: React.ReactNode; warn?: boolean }) => (
  <div className="grid grid-cols-[1.5rem_1fr] gap-x-3"><I size={19} className={cx('mt-0.5', warn ? 'text-glow-ink' : 'text-link')} aria-hidden="true" /><div><dt className="t-tiny text-mute">{k}</dt><dd className="t-body">{children}</dd></div></div>
)

/** Read on the way: what the next place is, what to have ready, and which way to go when the doors open. */
export function BriefCard({ id, fold }: { id: string; fold?: boolean }) {
  const b = BRIEFS[id]
  const checks = useStore((s) => s.checks)
  if (!b) return null
  const body = (
    <>
      <p className="t-body">{b.what}</p>
      <dl className="mt-4 grid gap-3">
        <Line I={Star} k="ของดีที่สุด">{b.best}</Line>
        <Line I={DoorOpen} k="ลงแล้วไปทางไหน">{b.exit}</Line>
        <Line I={TriangleAlert} k="คนมักพลาด" warn>{b.slip}</Line>
      </dl>
      <p className="t-item mt-4 flex items-center gap-2"><Backpack size={18} className="text-link" /> เตรียมก่อนลง</p>
      <ul className="-mx-1 mt-1">
        {b.prep.map((p, i) => { const k = `brief:${id}:${i}`; const on = !!checks[k]; return (
          <li key={p}><button type="button" role="checkbox" aria-checked={on} className="flex min-h-11 w-full items-start gap-3 border-0 bg-transparent px-1 py-2 text-left" onClick={() => toggleCheck(k)}><span className={cx('mt-px grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2', on ? 'border-ok bg-ok text-surface' : 'border-mute/50')}>{on && <Check size={15} strokeWidth={3.2} />}</span><span className={cx('t-body', on && 'text-mute line-through')}>{p}</span></button></li>
        ) })}
      </ul>
      <div className="mt-3 flex items-center gap-2">
        {b.walk && <button className="btn btn-sm" onClick={() => go(`walk/${b.walk}`)}><Footprints size={16} /> ดูเส้นทางเดิน</button>}
        <Say text={`ต่อไปคือ ${b.to} ${b.what} ${b.exit} ระวัง ${b.slip}`} />
      </div>
    </>
  )
  if (fold) return <div className="-mx-1 rounded-2xl bg-surface-2"><Fold title={`รู้ก่อนถึง ${b.to}`} sub={b.best}>{body}</Fold></div>
  return (
    <section className="card overflow-hidden">
      <div className="relative">
        {b.photo && <img src={img(b.photo)} alt="" className="par h-40 w-full object-cover" />}
        <div className={cx(b.photo ? 'absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04181a]/90 to-transparent p-5 pt-14 text-white' : 'p-5 pb-0')}><p className="t-note">ต่อไปคือ</p><h2 className="t-title">{b.to}</h2></div>
      </div>
      <div className="p-5">{body}</div>
    </section>
  )
}

export function LessonBody({ l }: { l: Lesson }) {
  return (
    <>
      <ol className="space-y-3">{l.steps.map(([h, t], i) => <li key={h} className="flex gap-3"><span className="num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand font-bold text-white">{i + 1}</span><span><b className="t-item block">{h}</b><span className="t-body text-mute">{t}</span></span></li>)}</ol>
      <div className="mt-4 rounded-2xl bg-warn-bg p-3.5"><p className="t-item">คนมักพลาด</p><ul className="t-body mt-1 space-y-1">{l.slip.map((x) => <li key={x}>{x}</li>)}</ul></div>
      {l.say && <div className="mt-3 flex items-center gap-2 rounded-2xl bg-surface-2 py-2 pl-3.5 pr-2"><span className="t-note min-w-0 flex-1"><b className="block">{l.say[0]}</b>{l.say[1]}<span className="block text-mute">{l.say[2]}</span></span><Say text={l.say[0]} lang="de-CH" label="ฟังภาษาเยอรมัน" /><ShowBtn text={l.say.join('\n\n')} /></div>}
    </>
  )
}

/** The first time something is about to be needed, a short lesson waits right there. It goes away once understood. */
export function FirstTime({ ev }: { ev: TimedEvent }) {
  const checks = useStore((s) => s.checks)
  const list = lessonsFor(ev).filter((l) => !checks[`how:${l.id}`]).slice(0, 2)
  if (!list.length) return null
  return (
    <div className="card rows overflow-hidden">
      {list.map((l) => (
        <Fold key={l.id} title={<span className="flex items-center gap-2.5"><GraduationCap size={20} className="shrink-0 text-glow-ink" />{l.title}</span>} sub={`ครั้งแรกอ่าน ${l.steps.length} ขั้นนี้ก่อน`}>
          <LessonBody l={l} />
          <button className="btn btn-main mt-4 w-full" onClick={() => toggleCheck(`how:${l.id}`)}><Check size={18} /> เข้าใจแล้ว ไม่ต้องแสดงอีก</button>
        </Fold>
      ))}
    </div>
  )
}

/** The list of sights for the plan page, before the ride. */
export function SightList({ ev }: { ev: TimedEvent }) {
  const all = cuesFor(ev.id, rideFor(ev.id), zParts(ev.shift?.orig.s ?? ev.s).date)
  if (!all.length) return null
  return (
    <div>
      <p className="t-note flex items-center gap-1.5 font-semibold"><Eye size={16} className="text-link" /> มองนอกหน้าต่าง</p>
      <ul className="mt-1 space-y-1">{all.map((c) => <li key={c.name} className="t-note flex items-baseline gap-2.5"><span className="num w-10 shrink-0 text-mute">{fmtClock(c.t)}</span><b className="w-14 shrink-0">{c.side}</b><span className="min-w-0 [overflow-wrap:anywhere]">{c.name}</span></li>)}</ul>
    </div>
  )
}
