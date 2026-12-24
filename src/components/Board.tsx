import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Loader2, RefreshCw, Armchair, WifiOff, Radio } from 'lucide-react'
import type { Day } from '../data'
import type { RideLeg } from '../data/timetable'
import { TIMETABLE_CHECKED } from '../data/timetable'
import { rideFor, servicesFor } from '../lib/days'
import type { TimedEvent } from '../lib/engine'
import { urgency } from '../lib/engine'
import { can } from '../lib/env'
import { fetchConnections, findPlanned, savedConn, zDateTime, REASON_TH, type LiveConn, type LiveResult } from '../lib/sbb'
import { boardingBuffer, usableService } from '../lib/service'
import { seatFor } from '../lib/seat'
import { useStore } from '../lib/store'
import { fmtClock, fmtDur, zEpoch, zParts } from '../lib/time'
import { nowMs } from '../lib/clock'
import { eventPass } from '../lib/pass'
import { legPass } from '../data/pass'
import { PassTag } from './PassTag'
import { Plate, cx } from './ui'

const MIN = 60000

/** Live lookup for one leg. Quiet when it cannot work; the saved timetable always stays on screen. */
function useLive(from: string | undefined, to: string | undefined, planned: number, on: boolean) {
  const [res, setRes] = useState<LiveResult | null>(null)
  const [busy, setBusy] = useState(false)
  const req = useRef(0)
  const load = useCallback(async (force = false) => {
    if (!from || !to) return
    const id = ++req.current
    setBusy(true)
    const { date, time } = zDateTime(planned - 2 * MIN)
    const r = await fetchConnections(from, to, date, time, force)
    if (id !== req.current) return
    setRes(r)
    setBusy(false)
  }, [from, to, planned])
  useEffect(() => {
    setRes(null)
    if (!on || !can.net) return
    void load()
    const t = setInterval(() => { if (document.visibilityState === 'visible') void load(true) }, 120_000)
    return () => clearInterval(t)
  }, [on, load])
  return { res, busy, load }
}

export function LiveLine({ ev, on, dark }: { ev: TimedEvent; on?: boolean; dark?: boolean }) {
  const sim = useStore((s) => s.sim.on)
  const [asked, setAsked] = useState(false)
  const { res, busy, load } = useLive(ev.from, ev.to, ev.s, !sim && (!!on || asked))
  if (!ev.from || !ev.to || ev.kind === 'taxi') return null
  const mute = dark ? 'text-white/75' : 'text-mute'
  if (!can.net || sim) return <p className={cx('t-tiny flex items-center gap-1.5', mute)}><WifiOff size={14} className="shrink-0" /> ตารางที่บันทึกไว้ ตรวจเมื่อ {TIMETABLE_CHECKED}</p>
  if (!on && !asked) return <button className="btn btn-sm" onClick={() => setAsked(true)}><Radio size={16} /> เช็กเวลาสด</button>
  if (!res) return <p className={cx('t-note flex items-center gap-2', mute)}><Loader2 size={15} className="animate-spin" /> กำลังเช็กเวลาจริง…</p>
  const again = <button className="icon-btn -my-2 ml-auto" aria-label="เช็กอีกครั้ง" disabled={busy} onClick={() => void load(true)}><RefreshCw size={16} className={busy ? 'animate-spin' : ''} /></button>
  if (!res.ok) return <div className={cx('t-note flex items-center gap-2', mute)}><WifiOff size={15} className="shrink-0" />{REASON_TH[res.reason]}{again}</div>
  const hit = findPlanned(res.list, ev.s)
  const near = res.list.find((c) => c.dep >= ev.s - MIN) ?? res.list[0]
  const early = ev.s - Date.now() > 90 * MIN
  const late = hit?.delay ?? 0
  return (
    <div className="flex items-center gap-2">
      <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', !hit || late >= 5 || hit.platformChanged ? 'bg-[#ff8a70]' : late > 0 ? 'bg-[#f7c572]' : 'bg-[#5fd3a4]')} />
      <p className="t-note min-w-0 flex-1">
        {hit ? (
          <><b>{early ? 'มีในตาราง' : hit.delay == null ? 'ตามตาราง' : late > 0 ? `ช้า ${late} นาที ออก ${hit.expHM}` : 'ตรงเวลา'}</b>{hit.platform ? ` · ชานชาลา ${hit.platform}${hit.platformChanged ? ' (เปลี่ยน)' : ''}` : ''}</>
        ) : <><b>ไม่พบรถ {fmtClock(ev.s)}</b>{near ? ` · ใกล้สุด ${near.depHM}${near.platform ? ` ชานชาลา ${near.platform}` : ''}` : ''}</>}
        <span className={cx('t-tiny block', mute)}>เช็กเมื่อ {fmtClock(res.at)} · ยืนยันกับจอสถานี</span>
      </p>
      {again}
    </div>
  )
}

/** Every stop of a journey, with the change of platform between trains spelled out. */
export function RideList({ legs, now, date }: { legs: RideLeg[]; now?: number; date?: string }) {
  return (
    <ol className="space-y-0">
      {legs.map((leg, i) => {
        const next = legs[i + 1]
        const wait = next ? Math.round((zEpoch('2026-12-27', next.stops[0][1]) - zEpoch('2026-12-27', leg.stops[leg.stops.length - 1][1])) / MIN) : 0
        return (
          <li key={i}>
            <div className="mb-1 flex flex-wrap items-center gap-2"><span className="linebox">{leg.line}</span>{leg.pl && <span className="t-note flex items-center gap-1.5">ชานชาลา <Plate pl={leg.pl} small /></span>}<PassTag k={legPass(leg)} /><span className="t-tiny text-mute">{leg.stops.length > 2 ? `ผ่าน ${leg.stops.length - 2} สถานี` : 'ไม่จอดระหว่างทาง'}</span></div>
            <ul className="relative">
              {leg.stops.map(([name, hm], k) => {
                const end = k === 0 || k === leg.stops.length - 1
                const t = date ? zEpoch(date, hm) : 0
                const gone = now != null && date ? now >= t : false
                return (
                  <li key={name + hm} className="relative flex items-baseline gap-3 py-[0.1875rem]">
                    <span className={cx('num w-11 shrink-0 text-right', end ? 't-body font-semibold' : 't-tiny text-mute')}>{hm}</span>
                    <span className="relative flex w-3 shrink-0 self-stretch justify-center">
                      <span className={cx('absolute w-0.5', gone ? 'bg-glow' : 'bg-link/40', k === 0 ? 'top-1/2 bottom-0' : k === leg.stops.length - 1 ? 'top-0 bottom-1/2' : 'inset-y-0')} />
                      <span className={cx('relative self-center rounded-full border-2', end ? 'h-3 w-3 bg-surface' : 'h-2 w-2 bg-surface', gone ? 'border-glow' : 'border-link')} />
                    </span>
                    <span className={cx('min-w-0 flex-1', end ? 't-body font-semibold' : 't-tiny text-mute')}>{name}{k === leg.stops.length - 1 && leg.plTo ? <span className="t-tiny ml-1.5 font-normal text-mute">เข้าชานชาลา {leg.plTo}</span> : null}</span>
                  </li>
                )
              })}
            </ul>
            {next && (
              <div className={cx('my-2 rounded-xl px-3 py-2 t-note', wait <= 6 ? 'bg-warn-bg' : 'bg-surface-2')}>
                <b>เปลี่ยนรถ มีเวลา {wait} นาที</b>{next.pl ? ` · ไปชานชาลา ${next.pl}` : ' · ดูป้ายปลายทาง'}{wait <= 6 ? ' · ยืนรอใกล้ประตูก่อนถึง' : ''}
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Next possible departures from the saved timetable; live ones replace them when there is a connection. */
export function Services({ ev, now, onPick, limit = 3, live }: { ev: TimedEvent; now: number; onPick?: (c: LiveConn) => void; limit?: number; live?: boolean }) {
  const planned = ev.shift?.orig.s ?? ev.s
  const date = zParts(planned).date
  const base = Math.max(now, planned)
  const sim = useStore((s) => s.sim.on)
  const [more, setMore] = useState<LiveConn[] | null>(null)
  useEffect(() => {
    if (!live || !can.net || sim || !ev.from || !ev.to) return
    let on = true
    const { date: d, time } = zDateTime(Math.max(nowMs() + boardingBuffer, planned))
    void fetchConnections(ev.from, ev.to, d, time).then((r) => on && r.ok && setMore(r.list.filter((c) => usableService(c, nowMs(), planned))))
    return () => { on = false }
  }, [live, sim, ev.from, ev.to, planned])
  const saved = servicesFor(ev.id).map((s) => savedConn(date, s)).filter((c) => (onPick ? c.dep >= base + (now > planned ? 2 * MIN : 0) : c.dep > ev.s))
  const list = (more?.length ? more : saved).slice(0, limit)
  if (!list.length) return onPick ? <p className="t-body">ไม่มีรอบที่บันทึกไว้หลังเวลานี้ ดูจอในสถานีหรือแอป SBB</p> : null
  return (
    <ul className="space-y-1.5">
      {list.map((c) => (
        <li key={c.dep + c.line} className="flex items-center gap-3">
          <span className="clock w-14 text-[1.375rem]">{c.depHM}</span>
          <span className="t-note min-w-0 flex-1"><span className="num">ถึง {c.arrHM}</span>{(c.delay ?? 0) > 0 && <b className="text-stop dark:text-glow-ink"> ช้า {c.delay} นาที</b>}<span className="t-tiny block truncate text-mute">{c.line}{c.platform ? ` · ชานชาลา ${c.platform}` : ''}</span></span>
          {onPick && <button className="btn btn-main btn-sm" onClick={() => onPick(c)}>ใช้รอบนี้</button>}
        </li>
      ))}
      <li className="t-tiny text-mute">{more?.length ? 'ตารางสด' : `ตารางที่บันทึกไว้ ${TIMETABLE_CHECKED}`} · ดูจอสถานีอีกครั้งก่อนขึ้น</li>
    </ul>
  )
}

const TONE = { green: 'bg-[#5fd3a4]', yellow: 'bg-[#f7c572]', orange: 'bg-[#ff6b4a]', red: 'bg-[#ff6b4a]' } as const

/** The departure board: what leaves, when, from where, and how long until we must move. */
export default function DepartureBoard({ day, ev, now, leaveAt, label, live, children }: { day: Day; ev: TimedEvent; now: number; leaveAt: number; label: string; live?: boolean; children?: React.ReactNode }) {
  const legs = ev.shift && ev.s !== ev.shift.orig.s ? undefined : rideFor(ev.id)
  const seat = seatFor(day, ev)
  const left = (leaveAt - now) / MIN
  const u = urgency(left)
  // another service of the same leg: line and platform from the saved timetable
  const other = legs ? undefined : servicesFor(ev.id).find(([dep]) => dep === ev.start)
  const pl = legs?.[0]?.pl || other?.[3]
  const pass = eventPass(ev)
  const [from, ...rest] = ev.title.split(' → ')
  const to = rest.join(' → ')
  return (
    <section className="overflow-hidden rounded-card bg-[#0b3a3d] text-white dark:bg-[#0f464b]" aria-label={`รถออก ${ev.start}`}>
      <div className="p-5 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2.5"><span className="clock text-[3.75rem]">{ev.start}</span>{ev.shift && ev.s !== ev.shift.orig.s && <s className="num text-white/60">{ev.shift.orig.start}</s>}</div>
            {ev.end && <p className="num t-note mt-1 text-white/80">ถึง {ev.end} · {fmtDur((ev.e - ev.s) / MIN)}</p>}
          </div>
          {pl && <div className="text-center"><span className="t-tiny block text-white/80">ชานชาลา</span><span className="plate mt-1 h-13 min-w-13 text-[1.75rem] ring-2 ring-white/25">{pl}</span></div>}
        </div>
        <p className="t-title mt-3 flex flex-wrap items-center gap-x-2">{to ? <>{from}<ArrowRight size={20} className="text-[#ff9c84]" />{to}</> : ev.title}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {legs?.map((l, i) => <span key={i} className="flex items-center gap-2">{i > 0 && <ArrowRight size={13} className="text-white/60" />}<span className="linebox">{l.line}</span></span>)}
          {other?.[2] && <span className="linebox">{other[2]}</span>}
          {pass && <PassTag k={pass} dark />}
          {seat && <span className="chip bg-white/15 text-white"><Armchair size={15} /> นั่งฝั่ง{seat.side}</span>}
          {ev.shift?.est && <span className="chip bg-white/15 text-white">เวลาประมาณ</span>}
        </div>
      </div>
      <div className="bg-black/20 px-5 py-3.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="t-body text-white/90">{label} <b className="num">{fmtClock(leaveAt)}</b></span>
          <span className="num text-right text-[1.1875rem] font-semibold leading-tight">{left < 0 ? `เลยมา ${fmtDur(-left)}` : left < 1 ? 'ตอนนี้' : `อีก ${fmtDur(left)}`}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20"><div className={cx('h-full rounded-full transition-[width] duration-700', TONE[u])} style={{ width: `${Math.max(3, Math.min(100, 100 - (left / 60) * 100))}%` }} /></div>
        <div className="mt-3"><LiveLine ev={ev} on={live} dark /></div>
      </div>
      {children && <div className="bg-black/20 px-5 pb-4">{children}</div>}
    </section>
  )
}
