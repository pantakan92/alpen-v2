import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight, ArrowUp, ArrowUpLeft, ArrowUpRight, Check, CornerUpLeft, CornerUpRight, Ellipsis, House, LocateFixed, Map as MapIcon, Play, Route, SkipForward, Snowflake, Square, TrainFront, Undo2, Volume2, VolumeX, X } from 'lucide-react'
import type { Day, Stop, Walk } from '../data'
import { WALK_MAP } from '../data/maps'
import { LIFTS, LIFT_OF } from '../data/onward'
import { STORIES } from '../data/stories'
import { useAwake } from '../lib/awake'
import { hush, open } from '../lib/bus'
import { HILLS, TRAILS } from '../data/trails'
import { gWalk } from '../lib/links'
import { drift, markOf, near5, nextTurns, START, turnsOf, turnTh, type Drift, type Turn } from '../lib/nav'
import { askWay, canRoute, keepStreets, marksOf, wants, type Way } from '../lib/route'
import { useNow } from '../lib/clock'
import { timedEvents } from '../lib/engine'
import { hopTime, lineTh, nearHop, type Arrival } from '../lib/arrive'
import { bearing, cut, nearest, screen, side, slack, where } from '../lib/follow'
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
import { setFocusFrom } from './ArrivalAgent'
import { OnwardPanel } from './Onward'
import { cx, Ext } from './ui'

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

type Goal = { key: string; lat: number; lng: number; name: string; ride?: boolean }
/** a new way to it, from where we stood when we asked */
type Alt = Way & { goal: string }
const ICON = (t: Turn | undefined) => { if (!t) return ArrowUp; const x = Math.abs(t.a); return x > 145 ? Undo2 : x < 60 ? (t.a > 0 ? ArrowUpRight : ArrowUpLeft) : t.a > 0 ? CornerUpRight : CornerUpLeft }

/**
 * The map on the whole screen, moving with us: how far to the next stop, which way we face, and a warning when we leave the line.
 * Everything on it works without a connection; only the map picture gets coarser.
 */
export default function Follow({ walk, list, legs, pins, at: planned, last, relaxed, onClose, day, live, onward, arrival, sheet, way: plain }: Props) {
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
  // stops left out on purpose: the map goes on to a later one without ticking them off
  const [skip, setSkip] = useState(-1)
  const at = planned < 0 || skip >= list.length ? -1 : Math.max(planned, skip)
  useEffect(() => { setFocusFrom(skip); return () => setFocusFrom(-1) }, [skip])
  const spot = me ? where(legs, list.map((x) => x.s), me, Math.max(0, at - 1)) : null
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
  /* ---- where to: the next stop, or straight to the vehicle when somebody asks for that ---- */
  const [toRide, setToRide] = useState(false)
  const rideAt = onward ? stopAt(onward) : null
  const goal: Goal | null = toRide && rideAt ? { key: 'ride', ...rideAt, name: onward!.is === 'ride' ? `${stopWord(onward!.ev)}${onward!.ev.from ? ` ${onward!.ev.from}` : ''}` : onward!.is === 'lift' ? LIFTS[onward!.ev.id].station : 'จุดขึ้นรถ', ride: true } : next ? { key: next.key, lat: next.s.lat, lng: next.s.lng, name: next.s.name } : null
  const [alt, setAlt] = useState<Alt | null>(null)
  const detour = alt && goal && alt.goal === goal.key ? alt : null
  const pts = detour?.pts ?? (goal?.ride ? undefined : leg?.pts)
  const lift = !detour && !goal?.ride && leg?.kind === 'lift'
  const guess = !detour && !goal?.ride && leg?.kind === 'guess' && leg.m > 14

  /* ---- how far along that line we are, which pass of it, and whether we are going the right way ---- */
  const line = pts && goal ? `${goal.key}:${detour ? detour.m : 'plan'}:${pts.length}` : ''
  const track = useRef<{ line: string; done?: number; d: Drift; ts: number }>({ line: '', d: START, ts: 0 })
  if (track.current.line !== line) track.current = { line, d: START, ts: 0 }
  const way = me && pts && !far ? cut(pts, me, track.current.done) : null
  const near = way && way.off < 150 ? way : null
  /** how far we had come when we turned round; 0 while going the right way */
  const [back, setBack] = useState(0)
  useEffect(() => {
    const t = track.current
    if (!near || !fix || t.ts === fix.ts) { if (!near) setBack(0); return }
    // a line we join half-way starts there
    if (near.off < slack(fix.acc)) { t.d = t.done == null ? { peak: near.done, low: near.done, back: false } : drift(t.d, near.done, fix.acc); t.done = near.done }
    t.ts = fix.ts
    setBack(t.d.back && !lift ? Math.round(t.d.peak) || 1 : 0)
  }, [fix?.ts, line]) // eslint-disable-line react-hooks/exhaustive-deps
  const left = me && goal ? (near ? near.m + (near.off > 25 ? near.off : 0) : distance(me, goal)) : null

  /* ---- off the line ---- */
  const out = old || !me || me.acc > 60 ? null
    : detour ? (near && near.off < slack(me.acc) + 5 ? null : way ? { m: way.off, at: way.at } : null)
    : spot?.is === 'off' && !coming && !goal?.ride ? spot : null
  const since = useRef<number | null>(null)
  const [off, setOff] = useState(false)
  useEffect(() => {
    if (!out) { since.current = null; setOff(false); return }
    since.current ??= Date.now()
    if (off || Date.now() - since.current < 7_000) return
    setOff(true)
    if (!detour) navigator.vibrate?.([220, 120, 220])
  })
  const talk = useStore((x) => x.settings.sayTurns ?? x.settings.voice)
  const to = out && me ? side(bearing(me, { lat: out.at[0], lng: out.at[1] }), heading) : ''

  /* ---- a new way from here: when off the line, when asked for, and to a first stop nobody drew a line to ---- */
  const [asking, setAsking] = useState(false)
  const [failed, setFailed] = useState(false)
  const asked = useRef(0)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const find = async (g: Goal, quick = false) => {
    if (!me || asking || (!quick && Date.now() - asked.current < (failed ? 30_000 : 12_000))) return
    asked.current = Date.now()
    setAsking(true)
    const w = distance(me, g) < 4000 ? await askWay(me, g) : null
    if (!alive.current) return
    setAsking(false)
    setFailed(!w)
    if (w) { setAlt({ ...w, goal: g.key }); setFollow(true) }
  }
  const lost = goal && me && !far && !lift && !here && !old && me.acc <= 60 && (off || (!detour && (goal.ride || (at === 0 && !stage)) && (left ?? 0) > 60 && (left ?? 0) < 4000))
  useEffect(() => { if (lost && canRoute()) void find(goal!) })
  useEffect(() => { setFailed(false) }, [goal?.key])
  // reached the vehicle: the plan takes over again
  useEffect(() => { if (goal?.ride && me && distance(me, goal) < 35) { setToRide(false); setSkip(list.length) } }, [goal?.ride, me?.lat, me?.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- the next turn ---- */
  const turns = useMemo(() => (pts && !lift && !guess ? turnsOf(pts) : []), [line, lift, guess]) // eslint-disable-line react-hooks/exhaustive-deps
  const [names, setNames] = useState(0)
  useEffect(() => { let on = true; void keepStreets(wants(walk, legs).map((l) => ({ w: walk, l })), () => on && canRoute(), () => on && setNames((n) => n + 1)); return () => { on = false } }, [walk.id, legs]) // eslint-disable-line react-hooks/exhaustive-deps
  const marks = useMemo(() => detour?.marks ?? marksOf(walk, leg), [detour, walk, leg, names])
  const tell = (t: Turn) => { const m = markOf(t, marks); return { th: turnTh(t, HILLS.has(walk.id) || (!!marks && !m)), name: m?.[2] ?? '' } }
  // with a position that may be 40 metres out, a turn would be called at the wrong corner
  const sharp = me && me.acc <= 35 && !old && near && near.off < slack(me.acc)
  const ahead = sharp ? nextTurns(turns, near.done) : []
  const turn = ahead[0]
  const gap = turn && near ? Math.max(0, turn.at - near.done) : null
  const walking = !!sharp && !off && !back && !here && !stage && !lift && !guess && !!goal

  /* ---- said aloud: the turn, the wrong way, a new way ---- */
  const spoken = useRef(new Set<string>())
  useEffect(() => { if (!off) spoken.current.delete('off') }, [off])
  const say = (id: string, text: string, buzz: number | number[]) => {
    if (spoken.current.has(id)) return
    spoken.current.add(id)
    if (buzz) navigator.vibrate?.(buzz)
    if (talk && !nowPlaying()) speak(text)
  }
  useEffect(() => {
    if (off && to && !(canRoute() && !failed && !detour)) return say('off', `ออกนอกเส้นทางแล้ว เส้นทางอยู่${to}`, 0)
    if (back && !here) return say(`back:${line}:${back}`, 'เดินย้อนทางแล้ว กลับหลังหัน', [220, 120, 220])
    if (!walking || !turn || gap == null) return
    const th = tell(turn).th
    if (gap <= 14) say(`now:${line}:${Math.round(turn.at)}`, `${th}ตรงนี้`, 70)
    else if (gap <= 45) say(`soon:${line}:${Math.round(turn.at)}`, `อีก ${near5(gap).replace('ม.', 'เมตร')} ${th}`, 0)
  })
  const found = useRef('')
  useEffect(() => { if (detour && found.current !== line) { found.current = line; if (talk && !nowPlaying()) speak(`หาทางใหม่ให้แล้ว ไป ${detour.m} เมตร`) } }, [line]) // eslint-disable-line react-hooks/exhaustive-deps

  const lines = useMemo<Line[]>(() => {
    const all: Line[] = hop ? [{ pts: hop.pts, tone: 'ride', dash: true }] : []
    all.push(...legs.flatMap((l, k): Line[] => {
      const dash = l.kind !== 'path'
      if (l.m <= 14 && l.kind !== 'lift') return []
      if (detour || goal?.ride) return [{ pts: l.pts, tone: k < at - 1 || (at >= 0 && k === at - 1) || goal?.ride ? 'done' : 'todo', dash }]
      if (at >= 0 && k === at - 1) return near ? [{ pts: near.gone, tone: 'done', dash }, { pts: near.left, tone: 'next', dash }] : [{ pts: l.pts, tone: 'next', dash }]
      return [{ pts: l.pts, tone: at < 0 || k < at - 1 ? 'done' : 'todo', dash }]
    }))
    if (detour) all.push(...(near ? [{ pts: near.gone, tone: 'done' as const }, { pts: near.left, tone: 'next' as const }] : [{ pts: detour.pts, tone: 'next' as const }]))
    const link = off && out ? out.at : me && goal?.ride && !detour ? [goal.lat, goal.lng] as [number, number] : me && next && !leg && !detour && !far && !stage ? [next.s.lat, next.s.lng] as [number, number] : me && goalAt && away != null && away > 80 && away < 2500 ? [goalAt.lat, goalAt.lng] as [number, number] : null
    return link && me ? [...all, { pts: [[me.lat, me.lng], link], tone: 'link', dash: true }] : all
  }, [legs, at, near?.m, near?.off, off, far, me?.lat, me?.lng, away, hop, stage, detour, goal?.key]) // eslint-disable-line react-hooks/exhaustive-deps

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
  const [menu, setMenu] = useState(false)
  const act = (f: () => void) => () => { setMenu(false); f() }
  const undo = () => { if (here) { toggleStop(here.key); setMoved(null) } }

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
  /** "อีก 35 ม. เลี้ยวขวา", the street it leads into, and how much is left after it */
  function steer(t: Turn, m: number): { t: string; s: string; dir: Turn | null } {
    const { th, name } = tell(t), then = ahead[1] && ahead[1].at - t.at < 28 ? ` แล้ว${tell(ahead[1]).th}ทันที` : ''
    const rest = `ถึง ${goal!.name} อีก ${fmtM(left ?? 0)}`
    if (m > 130) return { t: `ตรงไป ${near5(m)}`, s: `แล้ว${th}${name ? ` เข้า ${name}` : ''} · ${rest}`, dir: null }
    return { t: m <= 14 ? `${th}ตรงนี้` : `อีก ${near5(m)} ${th}`, s: `${name ? `เข้า ${name}` : ''}${then}${name || then ? ' · ' : ''}${rest}`, dir: t }
  }
  const head: { t: string; s: string; warn?: boolean; dir?: Turn | null } = !gps || (!me && error === 'denied') ? { t: 'ยังไม่เห็นว่าเราอยู่ไหน', s: error === 'denied' ? 'อนุญาตตำแหน่งในเบราว์เซอร์ แล้วกดเปิดอีกครั้ง' : 'เปิดตำแหน่งก่อน แผนที่จะเลื่อนตามเรา' }
    : !me ? { t: 'กำลังหาตำแหน่ง', s: 'ออกมาที่โล่ง จะเจอเร็วขึ้น' }
    : over && !goal && !far ? ending()
    : off && out ? { t: asking || (canRoute() && !failed) ? 'ออกนอกเส้นทาง กำลังหาทางใหม่' : 'ออกนอกเส้นทาง', s: `เส้นเดิมอยู่${to} ราว ${fmtM(out.m)}${canRoute() && !failed ? '' : ' · หาทางใหม่ไม่ได้ อาจมีแม่น้ำหรือตึกขวาง'}`, warn: true }
    : far ? { t: plain ? 'ยังอยู่ไกล' : `ยังไม่ถึง ${walk.title.split(' ')[0]}`, s: `ห่างราว ${spot.m > 20_000 ? `${Math.round(spot.m / 1000).toLocaleString('en')} กม.` : fmtDist(spot.m)} ไปถึงแล้วจะเลื่อนตามเอง` }
    : back && goal && !here ? { t: 'เดินย้อนทาง', s: `กลับหลังหัน ${goal.name} อยู่อีกทาง อีก ${fmtM(left ?? 0)}`, warn: true }
    : stage && !goal?.ride ? boarding()
    : here ? { t: 'ถึงแล้ว', s: next && left != null ? `ต่อไป ${next.s.name} อีก ${fmtM(left)}` : here.s.name }
    : !goal || !next ? { t: 'ครบเส้นทางแล้ว', s: 'ปิดแผนที่ แล้วดูแผนต่อได้' }
    : lift ? { t: walk.id === 'allmendhubel' ? 'นั่งรถรางลง' : 'นั่งกระเช้า', s: `ไป ${next.s.name}${cabin ? ` · ${cabin.ride} · ${cabin.every}` : ''}` }
    : guess ? { t: `อีก ${fmtM(left ?? 0)}`, s: `ทิศโดยประมาณ ไป ${next.s.name} เดินตามป้ายและทางที่เปิดเท่านั้น` }
    : walking && (turn || detour) && gap != null && turn ? steer(turn, gap)
    : coming && !detour && (left ?? 0) > 900 ? { t: `อีก ${fmtM(left ?? 0)}`, s: `ถึง ${next.s.name} แล้วเริ่มเดิน` }
    : { t: `อีก ${fmtM(left ?? 0)}`, s: `เดินราว ${walkMinutes((left ?? 0) / (near ? 1.3 : 1), relaxed)} นาที ถึง ${goal.name}${goal.ride && !detour ? ' · เส้นประคือทิศตรง' : ''}` }
  const Arrow = walking && head.dir !== undefined ? ICON(head.dir ?? undefined) : null

  return (
    <div role="dialog" aria-modal="true" aria-label={`เดินตามแผนที่ ${walk.title}`} className="fade-in fixed inset-0 z-[60] bg-bg" style={{ '--sheet': `${room.bottom}px`, '--head': `${room.top}px` } as CSSProperties}>
      <LeafMap pins={pins} lines={lines} sheets={[sheet ?? WALK_MAP[walk.id]]} fitKey={`follow:${walk.id}:${far}`} me={me && !far ? { lat: me.lat, lng: me.lng, acc: me.acc, old } : null} heading={heading} follow={{ on: follow && !!me && !far, set: setFollow, top: room.top, bottom: room.bottom }} tools="top-[calc(var(--head)+0.25rem)]" className="h-full w-full" />

      <div ref={top} role="status" className={cx('absolute inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[460] flex items-center gap-3 rounded-[1.375rem] py-3 pl-5 pr-3 shadow-lg', head.warn ? 'bg-glow text-[#2a0a02]' : 'bg-[#0b3a3d] text-white')}>
        {Arrow && <Arrow size={40} strokeWidth={2.6} className="-ml-1 shrink-0" aria-hidden="true" />}
        <div className="min-w-0 flex-1"><p className={cx('num font-bold leading-tight', head.t.length > 12 && (head.warn || head.t.length > 17) ? 'text-[1.25rem]' : 'text-[1.625rem]')}>{head.t}</p><p className={cx('t-body', head.warn ? 'line-clamp-3' : 'line-clamp-2')}>{head.s}</p></div>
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
            {hurry && !coming && !toRide && <p aria-live="polite" data-hurry="" className={cx('num t-note mb-3 flex items-center gap-2 rounded-xl px-3 py-2', hurry.late ? 'bg-stop-bg font-semibold' : hurry.soon ? 'bg-warn-bg font-semibold' : 'bg-surface-2')}><span className="clock text-[1.125rem]">{ride!.ev.start}</span><span className="min-w-0 flex-1">{hurry.text}</span></p>}
            {!coming && <>
            <p className="num t-note text-mute">{here ? 'ตอนนี้อยู่ที่' : toRide && ride ? `เดินไปขึ้นรถ · ออก ${ride.ev.start}` : toRide ? 'เดินไปขึ้นรถ' : plain ? `${plain.out ? 'ไปขึ้นรถ' : 'เข้าที่พัก'} · ทั้งหมด ${fmtM(legs[0].m)}` : `จุดที่ ${at + 1} จาก ${list.length} · ตามแผน ${show.s.at}`}{me && me.acc > 60 ? ` · ตำแหน่งคลาดได้ ${Math.round(me.acc)} ม.` : old && me ? ' · สัญญาณตำแหน่งหาย' : ''}</p>
              <div className="flex items-start gap-2"><h2 className="t-head line-clamp-2 min-w-0 flex-1">{toRide && goal ? goal.name : show.s.name}</h2><button className={cx('icon-btn -mt-2 shrink-0', menu && 'bg-surface-2')} aria-label="ทางเลือกอื่น" aria-expanded={menu} onClick={() => setMenu(!menu)}><Ellipsis size={22} /></button></div>
              {!toRide && <p className={cx('t-body', plain ? '' : 'line-clamp-2')}>{STORIES[show.key]?.title ?? show.s.note}</p>}
            </>}
            {menu && !coming && <div className="card rows mt-2 max-h-[38dvh] overflow-y-auto !bg-surface-2">
              {me && goal && !far && !here && canRoute() && <Opt icon={Route} t="หาทางใหม่จากตรงนี้" onClick={act(() => void find(goal, true))} />}
              {here && !plain && <Opt icon={Undo2} t="ยังไม่ถึงจุดนี้" s="ยกเลิกเครื่องหมายถึงแล้ว" onClick={act(undo)} />}
              {next && !plain && at < list.length - 1 && !toRide && <Opt icon={SkipForward} t={`ข้าม ${next.s.name}`} s={`ไป ${list[at + 1].s.name} เลย`} onClick={act(() => { if (here) setMoved(here.key); setSkip(at + 1); if (me && !far) void find({ key: list[at + 1].key, lat: list[at + 1].s.lat, lng: list[at + 1].s.lng, name: list[at + 1].s.name }, true) })} />}
              {rideAt && !plain && !toRide && me && !far && <Opt icon={TrainFront} t="เดินไปขึ้นรถเลย" s={onward!.is === 'ride' ? `${onward!.ev.from ?? ''} ออก ${onward!.ev.start}` : undefined} onClick={act(() => { if (here) setMoved(here.key); setToRide(true) })} />}
              {toRide && <Opt icon={Undo2} t="กลับไปเดินตามเส้นทาง" onClick={act(() => setToRide(false))} />}
              {!plain && <Opt icon={House} t="กลับที่พัก" s="รอบรถถัดไป และกระเป๋าที่ต้องรับ" onClick={act(() => { onClose(); setTimeout(() => open({ kind: 'home', day: day.n }), 350) })} />}
              {goal && <Ext href={gWalk(goal)} className="flex min-h-12 w-full items-center gap-3 px-4 py-2"><MapIcon size={20} className="shrink-0 text-link" /><span className="t-item">นำทางใน Google Maps</span></Ext>}
              {TRAILS[walk.id] && <Ext href={TRAILS[walk.id]} className="flex min-h-12 w-full items-center gap-3 px-4 py-2"><Snowflake size={20} className="shrink-0 text-link" /><span className="t-item">เช็กทางเดินที่เปิดวันนี้</span></Ext>}
              {canSpeak() && <Opt icon={talk ? Volume2 : VolumeX} t={talk ? 'ปิดเสียงบอกทาง' : 'เปิดเสียงบอกทาง'} onClick={act(() => { setSetting('sayTurns', !talk); if (!talk) speak('จะบอกก่อนถึงทางเลี้ยว') })} />}
            </div>}
            {menu ? null : toRide && goal ? <div className="mt-3 grid grid-cols-2 gap-2"><button className="btn" onClick={() => setToRide(false)}>กลับเส้นเดิม</button><Ext href={gWalk(goal)} className="btn btn-main"><MapIcon size={18} /> Google Maps</Ext></div> : <div className="mt-3 grid grid-cols-2 gap-2">
              {plain ? <button className="btn" onClick={onClose}>ปิดแผนที่</button> : canSpeak() ? <button className="btn btn-main" onClick={listen}>{playing === pid ? <><Square size={16} fill="currentColor" /> หยุดฟัง</> : <><Play size={18} fill="currentColor" /> ฟังไกด์เล่า</>}</button> : <span />}
              {here && next ? <button className="btn btn-glow" onClick={() => setMoved(here.key)}>ไปต่อ <ArrowRight size={18} /></button> : here ? <button className="btn btn-glow" onClick={onClose}>จบเส้นทาง</button> : <button className="btn btn-glow" onClick={arrive}><Check size={18} /> {coming ? 'ถึงจุดที่ 1' : 'ถึงแล้ว'}</button>}
            </div>}
          </>
        ) : <button className="btn btn-main w-full" onClick={onClose}>กลับไปหน้าเดิน</button>}
      </div>
    </div>
  )
}

function Opt({ icon: I, t, s, onClick }: { icon: typeof Route; t: string; s?: string; onClick: () => void }) {
  return <button className="flex min-h-12 w-full items-center gap-3 border-0 bg-transparent px-4 py-2 text-left" onClick={onClick}><I size={20} className="shrink-0 text-link" /><span className="min-w-0"><span className="t-item block">{t}</span>{s && <span className="t-note block text-mute">{s}</span>}</span></button>
}
