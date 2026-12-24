import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight, Check, LocateFixed, Play, Square, X } from 'lucide-react'
import type { Day, Stop, Walk } from '../data'
import { WALK_MAP } from '../data/maps'
import { LIFTS, LIFT_OF } from '../data/onward'
import { STORIES } from '../data/stories'
import { useAwake } from '../lib/awake'
import { hush } from '../lib/bus'
import { useNow } from '../lib/clock'
import { timedEvents } from '../lib/engine'
import { hopTime, lineTh, nearHop, type Arrival } from '../lib/arrive'
import { bearing, cut, nearest, screen, side, where } from '../lib/follow'
import { distance, enableGps, fmtDist, keenGps, useGeo, walkMinutes } from '../lib/geo'
import { STOP, tellStop } from '../lib/guideMode'
import { askCompass, useHeading } from '../lib/heading'
import { bySoon, stopAt, stopWord, type Onward } from '../lib/onward'
import type { Leg } from '../lib/path'
import { fmtM } from '../lib/path'
import { pushLayer } from '../lib/router'
import { canSpeak, nowPlaying, speak, stopSpeak, usePlaying } from '../lib/speech'
import { setSetting, toggleStop, useStore } from '../lib/store'
import { fmtClock, fmtDur, zEpoch } from '../lib/time'
import { narration } from '../lib/tour'
import LeafMap, { type Line, type Pin } from './LeafMap'
import { ArriveSteps, lastLegs } from './Arrive'
import { OnwardPanel } from './Onward'
import { cx } from './ui'

interface Item { s: Stop; i: number; key: string }
interface Props {
  walk: Walk; list: Item[]; legs: Leg[]; pins: Pin[]; at: number; last: number; relaxed: boolean; onClose: () => void
  day: Day
  /** it is this day today, so the clock counts */
  live: boolean
  /** what the plan does when this walk is over */
  onward?: Onward | null
  /** how we get to the first stop */
  arrival?: Arrival | null
  sheet?: string
  /** a plain way between a station and the bed: no stories, its own ending */
  way?: { out: boolean; onArrive: () => void; end?: ReactNode }
}

/**
 * The map on the whole screen, moving with us: how far to the next stop, which way we face, and a warning when we leave the line.
 * Everything on it works without a connection; only the map picture gets coarser.
 */
export default function Follow({ walk, list, legs, pins, at, last, relaxed, onClose, day, live, onward, arrival, sheet, way: plain }: Props) {
  const gps = useStore((s) => s.settings.gps)
  const voice = useStore((s) => s.settings.voice)
  const { fix, error } = useGeo()
  const compass = useHeading(true)
  useAwake(true)
  const now = useNow(5) // so that a position going stale is noticed
  useEffect(() => { screen.open = true; hush(); const drop = keenGps(); return () => { screen.open = false; drop() } }, [])
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => pushLayer(() => close.current()), [])

  const age = fix ? Date.now() - fix.ts : Infinity
  const old = age > 60_000
  const me = gps && fix && age < 10 * 60_000 ? fix : null
  const heading = compass ?? me?.course ?? null
  const spot = me ? where(legs, list.map((x) => x.s), me) : null
  const far = spot?.is === 'far'

  const [follow, setFollow] = useState(true)
  const next = at >= 0 ? list[at] : undefined
  const before = last >= 0 ? list[last] : undefined
  // on reaching a stop the card stays with it until we walk on; without a position, only when we ticked it off here
  const [opened] = useState(before?.key)
  const [moved, setMoved] = useState<string | null>(null)
  const here = before && moved !== before.key && (me ? distance(me, before.s) < 40 : before.key !== opened) ? before : undefined
  // once we have walked on, coming back past the place does not bring its card back
  useEffect(() => { if (before && me && me.acc < 40 && distance(me, before.s) > 55) setMoved(before.key) }, [before?.key, me?.lat, me?.lng]) // eslint-disable-line react-hooks/exhaustive-deps
  const show = here ?? next
  // the walk is over: the next vehicle, lift, town or bed takes the place of the stop
  const over = !next
  const goalAt = over && onward ? stopAt(onward) : null
  const away = goalAt ? (me && !far ? distance(me, goalAt) : before ? distance(before.s, goalAt) : null) : null
  const events = useStore((s) => s.adjust)
  const planB = useStore((s) => s.planB)
  const plan = useMemo(() => timedEvents(day, { planB, adjust: events }), [day, planB, events])

  /* ---- not at the first stop yet: the bus, lift or path that leads to it ---- */
  const coming = !plain && at === 0 && next && arrival && !here && !(me && distance(me, next.s) < 110) ? arrival : null
  const hop = coming?.hop
  const onHop = hop && me && !far ? nearest(hop.pts, me).m < 140 : false
  const stage: 'board' | 'riding' | 'foot' | null = !hop || !me || far ? null : hop.by === 'walk' ? (onHop ? 'foot' : null) : nearHop(hop, me) ? 'board' : onHop ? 'riding' : null
  const hopLeft = stage && hop && me ? cut(hop.pts, me).m : null

  const leg = at > 0 ? legs[at - 1] : undefined
  const way = me && leg && !far ? cut(leg.pts, me) : null
  const near = way && way.off < 150 ? way : null
  const left = me && next ? (near ? near.m + (near.off > 25 ? near.off : 0) : distance(me, next.s)) : null

  /* ---- off the line ---- */
  const out = spot?.is === 'off' && !old && !coming ? spot : null
  const since = useRef<number | null>(null)
  const [off, setOff] = useState(false)
  useEffect(() => {
    if (!out) { since.current = null; setOff(false); return }
    since.current ??= Date.now()
    if (off || Date.now() - since.current < 7_000) return
    setOff(true)
    navigator.vibrate?.([220, 120, 220])
  })
  const to = out && me ? side(bearing(me, { lat: out.at[0], lng: out.at[1] }), heading) : ''
  const said = useRef(false)
  useEffect(() => {
    if (!off) { said.current = false; return }
    if (said.current || !voice || !to || nowPlaying()) return
    said.current = true
    speak(`ออกนอกเส้นทางแล้ว เส้นทางอยู่${to}`)
  }, [off, voice, to])

  const lines = useMemo<Line[]>(() => {
    const all: Line[] = hop ? [{ pts: hop.pts, tone: 'ride', dash: true }] : []
    all.push(...legs.flatMap((l, k): Line[] => {
      const dash = l.kind !== 'path'
      if (l.m <= 14 && l.kind !== 'lift') return []
      if (at >= 0 && k === at - 1) return near ? [{ pts: near.gone, tone: 'done', dash }, { pts: near.left, tone: 'next', dash }] : [{ pts: l.pts, tone: 'next', dash }]
      return [{ pts: l.pts, tone: at < 0 || k < at - 1 ? 'done' : 'todo', dash }]
    }))
    const goal = off && out ? out.at : me && next && !leg && !far && !stage ? [next.s.lat, next.s.lng] as [number, number] : me && goalAt && away != null && away > 80 && away < 2500 ? [goalAt.lat, goalAt.lng] as [number, number] : null
    return goal && me ? [...all, { pts: [[me.lat, me.lng], goal], tone: 'link', dash: true }] : all
  }, [legs, at, near?.m, near?.off, off, far, me?.lat, me?.lng, away, hop, stage]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- room taken by the cards, so the blue dot sits in the middle of what is left ---- */
  const top = useRef<HTMLDivElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState({ top: 110, bottom: 210 })
  useEffect(() => {
    const read = () => setRoom({ top: (top.current?.getBoundingClientRect().bottom ?? 110) + 8, bottom: (bottom.current?.offsetHeight ?? 210) })
    const ro = new ResizeObserver(read)
    if (top.current) ro.observe(top.current)
    if (bottom.current) ro.observe(bottom.current)
    read()
    return () => ro.disconnect()
  }, [])

  const playing = usePlaying()
  const pid = show ? STOP + show.key : ''
  const listen = () => { if (!show) return; if (playing === pid) stopSpeak(); else if (here) tellStop(show.key); else speak(narration(show.key, show.s), 'th-TH', undefined, pid) }
  const arrive = () => { if (plain) return plain.onArrive(); if (!next) return; toggleStop(next.key); if (voice) tellStop(next.key) }
  const turnOn = async () => { void askCompass(); await enableGps((v) => setSetting('gps', v)) }

  const lift = leg?.kind === 'lift'
  const cabin = lift ? LIFTS[LIFT_OF[walk.id]] : undefined

  /* ---- is there still time for the rest of this walk before the ride leaves ---- */
  const ride = onward?.is === 'ride' ? onward : null
  const rest = !next ? 0 : legs.slice(Math.max(0, at - 1)).reduce((sum, l, k) => sum + (l.kind === 'path' ? walkMinutes((k === 0 && at > 0 && left != null ? left : l.m) / 1.3, relaxed) : k === 0 && at > 0 && left != null && !lift ? walkMinutes(left, relaxed) : list[Math.max(1, at) + k]?.s.walk ?? 0), 0)
  const spare = ride && live && next && !far ? Math.floor((bySoon(ride) - now) / 60_000) - rest : null
  const hurry = spare != null && spare < 45 && ride ? { late: spare < 0, soon: spare < 8, text: spare < 0 ? plain ? `เดิน ${rest} นาที อาจไม่ทัน ออกเลย` : `ทางที่เหลือเดิน ${rest} นาที อาจไม่ทัน ข้ามจุดที่เหลือแล้วกลับเลย` : spare < 8 ? `${plain ? 'ออกเดินได้แล้ว' : 'เริ่มเดินกลับได้แล้ว ทางที่เหลือ'} ${plain ? `ใช้ ${rest}` : rest} นาที` : plain ? `มีเวลา เดินแค่ ${rest} นาที` : `แวะได้อีก ${spare} นาที ทางที่เหลือเดิน ${rest} นาที` } : null
  function ending(): { t: string; s: string; warn?: boolean } {
    if (plain && !plain.out) return { t: 'ถึงที่พักแล้ว', s: walk.title }
    if (!onward) return { t: 'ครบเส้นทางแล้ว', s: 'ปิดแผนที่ แล้วดูแผนต่อได้' }
    if (onward.is === 'ride') {
      const { ev } = onward, min = (ev.s - now) / 60_000, word = stopWord(ev)
      if (live && min < -1) return { t: `เลยเวลารถ ${ev.start} แล้ว`, s: 'ถ้าไม่ทัน กดดูรอบถัดไปได้', warn: true }
      if (away != null && away > 80) return { t: `อีก ${fmtM(away)}`, s: `เดินไป${word}${ev.from ? ` ${ev.from}` : ''}${live ? ` · รถออกอีก ${fmtDur(min)}` : ''}` }
      return { t: live ? `${ev.kind === 'taxi' ? 'แท็กซี่มาอีก' : 'รถออกอีก'} ${fmtDur(min)}` : 'ถึงแล้ว', s: `ถึง${word}แล้ว รอที่นี่ได้เลย` }
    }
    if (onward.is === 'lift') return away != null && away > 80 ? { t: `อีก ${fmtM(away)}`, s: `เดินไป${LIFTS[onward.ev.id].station}` } : { t: 'ถึงสถานีขึ้นเขาแล้ว', s: LIFTS[onward.ev.id].every }
    return onward.is === 'stay' && plain == null ? { t: 'จบเส้นทางวันนี้', s: 'พักผ่อนได้เลย' } : { t: 'ครบเส้นทางแล้ว', s: `ต่อไป ${onward.ev.title}` }
  }
  /** standing where the bus or lift leaves, riding it, or walking the way from the station */
  function boarding(): { t: string; s: string } {
    const l = coming!.legs[coming!.legs.length - 1], name = lineTh(l)
    if (stage === 'riding') return { t: `อีก ${fmtM(hopLeft ?? 0)}`, s: `อยู่บน${l.kind === 'bus' ? 'บัส' : l.line} ลงที่ ${next!.s.name}` }
    if (stage === 'foot') return { t: `อีก ${fmtM(hopLeft ?? 0)}`, s: `เดินราว ${walkMinutes((hopLeft ?? 0) / 1.3, relaxed)} นาที ถึง ${next!.s.name}` }
    if (!hop!.times) return { t: `ขึ้น${name}ตรงนี้`, s: `${l.note ?? ''} ถึงจุดที่ 1` }
    const t = live ? hopTime(hop!, fmtClock(now)) : l.dep
    if (!t) return { t: `ต่อ${name}`, s: `${hop!.where} ดูรอบถัดไปที่ป้าย` }
    return { t: `ต่อ${name} ออก ${t}`, s: `${hop!.where}${live ? ` · อีก ${fmtDur((zEpoch(day.date, t) - now) / 60_000)}` : ''} · นั่ง ${hop!.ride}` }
  }
  const head: { t: string; s: string; warn?: boolean } = !gps || (!me && error === 'denied') ? { t: 'ยังไม่เห็นว่าเราอยู่ไหน', s: error === 'denied' ? 'อนุญาตตำแหน่งในเบราว์เซอร์ แล้วกดเปิดอีกครั้ง' : 'เปิดตำแหน่งก่อน แผนที่จะเลื่อนตามเรา' }
    : !me ? { t: 'กำลังหาตำแหน่ง', s: 'ออกมาที่โล่ง จะเจอเร็วขึ้น' }
    : over && !far ? ending()
    : off && out ? { t: 'ออกนอกเส้นทาง', s: `เส้นทางอยู่${to} ราว ${fmtM(out.m)}`, warn: true }
    : far ? { t: plain ? 'ยังอยู่ไกล' : `ยังไม่ถึง ${walk.title.split(' ')[0]}`, s: `ห่างราว ${spot.m > 20_000 ? `${Math.round(spot.m / 1000).toLocaleString('en')} กม.` : fmtDist(spot.m)} ไปถึงแล้วจะเลื่อนตามเอง` }
    : stage ? boarding()
    : here ? { t: 'ถึงแล้ว', s: next && left != null ? `ต่อไป ${next.s.name} อีก ${fmtM(left)}` : here.s.name }
    : !next ? { t: 'ครบเส้นทางแล้ว', s: 'ปิดแผนที่ แล้วดูแผนต่อได้' }
    : lift ? { t: walk.id === 'allmendhubel' ? 'นั่งรถรางลง' : 'นั่งกระเช้า', s: `ไป ${next.s.name}${cabin ? ` · ${cabin.ride} · ${cabin.every}` : ''}` }
    : coming && (left ?? 0) > 900 ? { t: `อีก ${fmtM(left ?? 0)}`, s: `ถึง ${next.s.name} แล้วเริ่มเดิน` }
    : { t: `อีก ${fmtM(left ?? 0)}`, s: `เดินราว ${walkMinutes((left ?? 0) / (near ? 1.3 : 1), relaxed)} นาที ถึง ${next.s.name}` }

  return (
    <div role="dialog" aria-modal="true" aria-label={`เดินตามแผนที่ ${walk.title}`} className="fade-in fixed inset-0 z-[60] bg-bg" style={{ '--sheet': `${room.bottom}px` } as CSSProperties}>
      <LeafMap pins={pins} lines={lines} sheets={[sheet ?? WALK_MAP[walk.id]]} fitKey={`follow:${walk.id}:${far}`} me={me && !far ? { lat: me.lat, lng: me.lng, acc: me.acc, old } : null} heading={heading} follow={{ on: follow && !!me && !far, set: setFollow, top: room.top, bottom: room.bottom }} tools="top-[calc(env(safe-area-inset-top)+7.75rem)]" className="h-full w-full" />

      <div ref={top} role="status" className={cx('absolute inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[460] flex items-center gap-3 rounded-[1.375rem] py-3 pl-5 pr-3 shadow-lg', head.warn ? 'bg-glow text-[#2a0a02]' : 'bg-[#0b3a3d] text-white')}>
        <div className="min-w-0 flex-1"><p className="num text-[1.625rem] font-bold leading-tight">{head.t}</p><p className="t-body line-clamp-2">{head.s}</p></div>
        <button className={cx('icon-btn shrink-0', head.warn ? 'bg-black/10 text-[#2a0a02]' : 'bg-white/15 text-white')} aria-label="ปิดแผนที่เต็มจอ" onClick={onClose}><X size={20} /></button>
      </div>

      <div ref={bottom} className="absolute inset-x-0 bottom-0 z-[460] rounded-t-[1.75rem] bg-surface px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 shadow-[0_-4px_24px_rgb(0_0_0/0.18)]">
        {!gps || (!me && error === 'denied') ? (
          <button className="btn btn-glow w-full" onClick={() => void turnOn()}><LocateFixed size={18} /> เปิดตำแหน่งของฉัน</button>
        ) : over && plain?.end ? plain.end
        : over && onward ? <OnwardPanel o={onward} day={day} events={plan} live={live} away={away} onClose={onClose} />
        : show ? (
          <>
            {coming && <div className="mb-1 max-h-[32dvh] overflow-y-auto"><p className="t-note mb-2 text-mute">ก่อนถึงจุดที่ 1</p><ArriveSteps a={coming} first={show.s} from={stage === 'foot' ? coming.legs.length : stage ? coming.legs.length - 1 : lastLegs(coming)} flat={stage !== 'board'} dep={stage === 'board' && live && hop ? hopTime(hop, fmtClock(now)) : undefined} /></div>}
            {hurry && !coming && <p aria-live="polite" data-hurry="" className={cx('num t-note mb-3 flex items-center gap-2 rounded-xl px-3 py-2', hurry.late ? 'bg-stop-bg font-semibold' : hurry.soon ? 'bg-warn-bg font-semibold' : 'bg-surface-2')}><span className="clock text-[1.125rem]">{ride!.ev.start}</span><span className="min-w-0 flex-1">{hurry.text}</span></p>}
            {!coming && <>
            <p className="num t-note text-mute">{here ? 'ตอนนี้อยู่ที่' : plain ? `${plain.out ? 'ไปขึ้นรถ' : 'เข้าที่พัก'} · ทั้งหมด ${fmtM(legs[0].m)}` : `จุดที่ ${at + 1} จาก ${list.length} · ตามแผน ${show.s.at}`}{me && me.acc > 60 ? ` · ตำแหน่งคลาดได้ ${Math.round(me.acc)} ม.` : old && me ? ' · สัญญาณตำแหน่งหาย' : ''}</p>
              <h2 className="t-head line-clamp-2">{show.s.name}</h2>
              <p className={cx('t-body', plain ? '' : 'line-clamp-2')}>{STORIES[show.key]?.title ?? show.s.note}</p>
            </>}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {plain ? <button className="btn" onClick={onClose}>ปิดแผนที่</button> : canSpeak() ? <button className="btn btn-main" onClick={listen}>{playing === pid ? <><Square size={16} fill="currentColor" /> หยุดฟัง</> : <><Play size={18} fill="currentColor" /> ฟังไกด์เล่า</>}</button> : <span />}
              {here && next ? <button className="btn btn-glow" onClick={() => setMoved(here.key)}>ไปต่อ <ArrowRight size={18} /></button> : here ? <button className="btn btn-glow" onClick={onClose}>จบเส้นทาง</button> : <button className="btn btn-glow" onClick={arrive}><Check size={18} /> {coming ? 'ถึงจุดที่ 1' : 'ถึงแล้ว'}</button>}
            </div>
          </>
        ) : <button className="btn btn-main w-full" onClick={onClose}>กลับไปหน้าเดิน</button>}
      </div>
    </div>
  )
}
