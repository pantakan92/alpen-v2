import { useMemo } from 'react'
import { ArrowRight, BookOpen, Sparkles, Toilet, Check, ChevronRight, Clock3, LocateFixed, HeartHandshake, Home, Hourglass, House, LifeBuoy, Luggage, Moon, Navigation, Play, QrCode, RotateCcw, ShieldCheck, Shuffle, Sunset, Undo2, X } from 'lucide-react'
import type { Day } from '../data'
import { walkById } from '../data'
import { AIRPORT_PHRASE, AIRPORT_STEPS, COUNTDOWN, DOCUMENTS, MUSCAT, PACKING } from '../data/reference'
import { stayById } from '../data/places'
import { MISSED, PLAN_B } from '../data/planb'
import { useNow, nowMs } from '../lib/clock'
import { dayN, nightKey, nightList, rideFor, useDays } from '../lib/days'
import { baseEvents, FLIGHT_LEGS, HOME_AT, platformBuffer, timedEvents, todayView, travelNow, tripStatus, type TimedEvent, type TodayView, type Travel } from '../lib/engine'
import { progress, retime } from '../lib/walkPlan'
import { lateNow, summarize, type ReplanSummary } from '../lib/replan'
import type { LiveConn } from '../lib/sbb'
import { addAdjust, clearAdjust, dismiss, getState, markBoard, markDone, setPlanB, setSetting, toggleCheck, useStore } from '../lib/store'
import { crossing } from '../lib/sun'
import { bkkClock, daysBetween, fmtClock, fmtDur, thDate, zEpoch, zParts } from '../lib/time'
import { gWalk } from '../lib/links'
import { boardAt, distance, enableGps, fmtDist, freshFix, useGeoWhen, walkMinutes } from '../lib/geo'
import { go } from '../lib/router'
import { can } from '../lib/env'
import { askCompass } from '../lib/heading'
import { open, toast } from '../lib/bus'
import DaySky from '../components/DaySky'
import Postcards from '../components/Postcards'
import Relief from '../components/Relief'
import Scene from '../components/Scene'
import SpotFacts from '../components/SpotFacts'
import SkyBrief from '../components/SkyBrief'
import FlightGuard from '../components/FlightGuard'
import LiftLive from '../components/LiftLive'
import StoryCard from '../components/StoryCard'
import { GuideSwitch, Listen, TownCard } from '../components/TownGuide'
import { GUIDE } from '../data/guide'
import { STORIES } from '../data/stories'
import { thingsToDo } from '../lib/guideMode'
import { BriefCard, FirstTime, WindowGuide } from '../components/RideGuide'
import { tempTh, fxFor, VIEW_PLACE, rate, wmo } from '../lib/weather'
import { whereAt } from '../lib/where'
import { SPOTS } from '../data/spots'
import { photoFor } from '../data/townPhoto'
import DepartureBoard, { RideList, Services } from '../components/Board'
import { hasWay, LiftCard, OutBtn, TaxiCard, ToStay } from '../components/Onward'
import { LIFTS } from '../data/onward'
import { offThen, wayDone } from '../lib/onward'
import EventItem, { KIND, Steps } from '../components/EventItem'
import TopBar from '../components/TopBar'
import { DayWeather, SwapHint, useBoard, WeatherStrip } from '../components/WeatherBits'
import { CheckRow, cx, Ext, img, More, Note, Row, Say, Sec, ShowBtn } from '../components/ui'

const MIN = 60000

export default function Today() {
  const now = useNow(10)
  useStore((s) => s.swap23)
  const st = tripStatus(now)
  const travel = travelNow(now)
  if (travel) return <Flying t={travel} now={now} />
  if (st.phase === 'pre') return <Before now={now} toGo={st.daysToGo} />
  if (st.phase === 'post' || !st.day) return <After now={now} />
  return <TripDay key={st.day.n} day={st.day} now={now} />
}

/* ------------------------------------------------------------------ during a day */

function TripDay({ day, now }: { day: Day; now: number }) {
  const s = useStore((x) => x)
  const v = todayView(day, now, s)
  const sum = summarize(v.events, s.adjust[day.n])
  const pb = s.planB[day.n] ? PLAN_B.find((p) => p.id === s.planB[day.n]) : undefined
  const missed = v.events.find((e) => s.board[e.id] === 'missed' && !s.dismissed[`miss:${e.id}`])
  // between two steps nothing is "now": after getting off, what comes next starts right away
  const soon = v.events.find((e) => !v.past.has(e.id))
  // on board counts from the moment we say so, also while it still stands in the station
  const riding = v.events.find((e) => e.depart && s.board[e.id] === 'boarded' && !v.past.has(e.id) && e.s - now < 30 * MIN)
  const cur = riding ?? v.current ?? (v.past.size && soon && !soon.depart && soon.kind !== 'meet' && soon.s > now && soon.s - now < 30 * MIN ? soon : undefined)
  const aboard = cur?.depart && s.board[cur.id] === 'boarded' ? cur : undefined
  const dep = v.events.find((e) => e.depart && !v.past.has(e.id) && e.s > now && e !== cur)
  const evening = fmtClock(now) >= '18:00' || fmtClock(now) < '04:00'
  const guidance = s.settings.guidance ?? 'normal'
  const toEvent = (id: string) => { go(`day/${day.n}`); setTimeout(() => document.getElementById(`ev-${id}`)?.scrollIntoView({ block: 'center' }), 80) }
  // while we are out in a town, the town comes first; the day's picture and light follow below
  const visiting = !missed && !v.confirm && !v.finished && !!cur && !cur.depart && !cur.planB && !!cur.walkId && !!GUIDE[cur.walkId]
  // off the last ride with the bags: first to the bed
  const homeward = cur && !cur.planB && hasWay(cur.id, false) && !s.checks[wayDone(cur.id)] && now < cur.s + 100 * MIN ? cur.id : undefined
  const ahead = v.events.find((e) => !v.past.has(e.id) && e !== cur && e.kind !== 'meet')
  const lift = !cur || cur.planB || aboard ? undefined : LIFTS[cur.id] ? cur.id : ahead && LIFTS[ahead.id] && ahead.s - now < 150 * MIN ? ahead.id : undefined
  const upcoming = v.events.filter((e) => !v.past.has(e.id) && e !== cur && e !== dep).slice(0, 4)
  return (
    <>
      <TopBar title={<>วันที่ {day.n} · {day.title}</>} sub={`${day.dateTh} · ${fmtClock(now)} · ไทย ${bkkClock(now)}`} />
      <div className="mx-auto max-w-2xl px-4">
        {!aboard && !visiting && <DayBanner day={day} now={now} />}
        {!aboard && !visiting && <DaySky day={day} now={now} className="mt-3" onPick={toEvent} />}

        <div className={cx('space-y-4', aboard ? 'mt-1' : 'mt-4')}>
          {day.n === 6 && now > zEpoch(day.date, '21:00') && <NewYear now={now} />}
          {day.cid === 6 && !pb && now < zEpoch(day.date, '14:00') && <LiftLive day={day} />}
          {day.cid === 7 && <FlightGuard day={day} now={now} live />}
          {pb && <Note tone="warn" title={`ใช้แผนสำรอง ${pb.title}`} action={<button className="btn btn-sm" onClick={() => setPlanB(day.n, null)}><Undo2 size={16} /> กลับแผนหลัก</button>}>{pb.bags}</Note>}
          {missed ? <Missed day={day} ev={missed} now={now} />
            : v.confirm && !aboard ? <Confirm ev={v.confirm} now={now} />
            : aboard ? <><Riding day={day} ev={aboard} now={now} />{!aboard.planB && <WindowGuide ev={aboard} now={now} />}</>
            : homeward && cur?.kind === 'stay' ? <ToStay id={homeward} now={now} />
            : v.finished || cur?.kind === 'stay' ? <Tonight day={day} now={now} />
            : cur && !cur.depart ? <>{homeward && <ToStay id={homeward} now={now} />}{lift === cur.id && <LiftCard id={lift} events={v.events} now={now} />}<Here day={day} v={v} ev={cur} now={now} />{cur.walkId && GUIDE[cur.walkId] && !cur.planB && <GuideSwitch />}</> : null}
          {!missed && !v.confirm && lift && lift !== cur?.id && <LiftCard id={lift} events={v.events} now={now} />}
          {!missed && !aboard && dep && v.target?.ev.kind === 'meet' && v.target.ev.s < dep.s && <Meet ev={v.target.ev} now={now} />}
          {!missed && dep && !v.confirm && <Board day={day} ev={dep} now={now} soon={dep.s - now < 90 * MIN} big={!aboard} />}
          {!missed && !aboard && !v.confirm && dep?.kind === 'taxi' && dep.s - now < 90 * MIN && <TaxiCard id={dep.id} day={day} />}
          {!missed && !aboard && (dep ?? cur) && <FirstTime ev={dep && dep.s - now < 45 * MIN ? dep : cur ?? dep!} />}
          {aboard && !aboard.planB && <BriefCard id={aboard.id} />}
          {aboard && <RideMap day={day} ev={aboard} now={now} />}
          {sum && !pb && <Replanned day={day} sum={sum} />}
          {fmtClock(now) < '12:00' && fmtClock(now) >= '04:00' && !missed && <SkyBrief day={day} head="สรุปเช้านี้" />}
          {!v.finished && <Quick day={day} v={v} now={now} />}
        </div>

        {cur && guidance !== 'independent' && !cur.planB && cur.kind !== 'stay' && (
          <Sec title={aboard ? 'ระหว่างนั่งรถ' : 'ทำทีละขั้น'} note={cur.title}>
            <div className="card px-4 py-1"><Steps ev={cur} day={day} aboard={!!aboard} limit={guidance === 'guided' ? 1 : 3} /></div>
          </Sec>
        )}

        <Bags />
        {upcoming.length > 0 && (
          <Sec title="ต่อจากนี้" action={<More to={`day/${day.n}`}>ทั้งวัน</More>}>
            <ol className="card px-4 py-1">{upcoming.map((e, i) => <EventItem key={e.id} ev={e} day={day} now={now} state={i === 0 ? 'next' : undefined} />)}</ol>
          </Sec>
        )}

        <Sec title="ฟ้าและแสงวันนี้">
          {visiting && <div className="mb-3"><DayBanner day={day} now={now} /><DaySky day={day} now={now} className="mt-3" onPick={toEvent} /></div>}
          <DayWeather day={day} />
          <Light day={day} now={now} />
        </Sec>

        {(evening || v.finished) && <NightList date={day.date} />}
        {evening && day.n < 7 && <Tomorrow day={dayN(day.n + 1)} />}
        {evening && dayN(day.n + 1)?.cid === 6 && <div className="mt-3"><LiftLive day={dayN(day.n + 1)} /></div>}
        {evening && day.n < 7 && <SkyBrief day={dayN(day.n + 1)} head="ฟ้าพรุ่งนี้" className="mt-3" />}
        {evening && day.n === 1 && <div className="mt-4"><SwapHint /></div>}
        <Care day={day} />
      </div>
    </>
  )
}

/** Today's landscape in the light of this minute and the sky of the forecast. */
function DayBanner({ day, now }: { day: Day; now: number }) {
  const { board } = useBoard()
  const place = VIEW_PLACE[day.cid ?? day.n]
  const fx = fxFor(board, place, day.date)
  return (
    <button className="block w-full border-0 bg-transparent p-0 text-left" onClick={() => go(`day/${day.n}`)} aria-label={`เปิดแผนวันที่ ${day.n}`}>
      <Scene day={day} at={Math.round(now / 300000) * 300000} fx={fx} live wide id="now" vt={`day-${day.n}`} className="h-52 rounded-card text-white">
        {fx && <span className="absolute inset-x-0 top-0 block bg-gradient-to-b from-[#04181a]/65 to-transparent p-4 pb-10"><span className="t-item block">{place} {tempTh(fx)}</span><span className="t-note block text-white/90">{wmo(fx.code).th} · {rate(place, fx).th} {rate(place, fx).n}</span></span>}
      </Scene>
    </button>
  )
}

function Board({ day, ev, now, soon, big }: { day: Day; ev: TimedEvent; now: number; soon: boolean; big: boolean }) {
  const { fix } = useGeoWhen(useStore((s) => s.settings.gps && !s.sim.on))
  const relaxed = useStore((s) => s.settings.energy === 'relax')
  const at = boardAt(ev)
  const m = at && freshFix(fix) ? distance(fix, at) : null
  const st = useStore((s) => s)
  const plat = platformBuffer(ev, timedEvents(day, st))
  // still on the train before: the distance to the station is not a walk
  const walk = plat.change == null && m != null && m > 60 && m < 5000 ? walkMinutes(m, relaxed) : null
  const buffer = (plat.min + (walk ?? 0)) * MIN
  if (!big) return (
    <button className="card flex w-full items-center gap-4 border-0 p-4 text-left" onClick={() => go(`day/${day.n}`)}>
      <span className="clock text-[1.75rem]">{ev.start}</span><span className="min-w-0 flex-1"><span className="t-tiny block text-mute">คันต่อไป</span><span className="t-item block">{ev.title}</span></span><ChevronRight size={18} className="text-mute" />
    </button>
  )
  return (
    <DepartureBoard day={day} ev={ev} now={now} leaveAt={ev.s - buffer} label={walk != null ? `ออกเดินภายใน (${fmtDist(m!)} · เดิน ${walk} นาที)` : ev.kind === 'taxi' ? 'พร้อมที่จุดรับ' : ev.kind === 'bus' ? 'ถึงป้ายรถภายใน' : ev.kind === 'lift' ? 'ถึงสถานีกระเช้าภายใน' : plat.change != null ? `เปลี่ยนรถ ${plat.change} นาที ขึ้นรถให้ทันภายใน` : 'ถึงชานชาลาภายใน'} live={soon}>
      <div className="flex flex-wrap gap-2 pt-1">
        {at && <Ext href={gWalk(at)} className="btn btn-sm bg-white text-[#0b3a3d]"><Navigation size={16} /> นำทาง</Ext>}
        <button className="btn btn-sm bg-white/15 text-white" onClick={() => { markBoard(ev.id, 'boarded'); toast('เดินทางปลอดภัย') }}><Check size={16} /> ขึ้นแล้ว</button>
        <button className="btn btn-sm bg-white/15 text-white" onClick={() => { go(`day/${day.n}`); setTimeout(() => document.getElementById(`ev-${ev.id}`)?.scrollIntoView({ block: 'center' }), 80) }}>รายละเอียด</button>
      </div>
    </DepartureBoard>
  )
}

/** Last hours of the year in Interlaken. */
function NewYear({ now }: { now: number }) {
  useNow(1)
  const left = Math.max(0, Math.floor((zEpoch('2027-01-01', '00:00') - nowMs()) / 1000))
  void now
  const two = (n: number) => String(n).padStart(2, '0')
  return (
    <section className="relative overflow-hidden rounded-card text-center text-white">
      <img src={img('jungfrau')} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="relative bg-[#04181a]/60 px-5 py-9">{left > 0 ? <><p className="t-body">ปีใหม่ที่ Interlaken อีก</p><p className="clock mt-1 text-[4rem]" role="timer">{two(Math.floor(left / 3600))}:{two(Math.floor(left / 60) % 60)}:{two(left % 60)}</p></> : <><p className="t-hero">สวัสดีปีใหม่ 2027</p><p className="t-body mt-1">Es guets Neus!</p></>}</div>
    </section>
  )
}

function Meet({ ev, now }: { ev: TimedEvent; now: number }) {
  const left = Math.round((ev.s - now) / MIN)
  return <div className="flex items-center gap-4 rounded-card bg-ice p-4"><span className="clock text-[1.75rem]">{ev.start}</span><div className="min-w-0 flex-1"><p className="t-item">{ev.title}</p><p className="t-note text-mute">อีก {fmtDur(left)}</p></div></div>
}

/** We are somewhere: how long can we stay, and what is next here. */
function Here({ day, v, ev, now }: { day: Day; v: TodayView; ev: TimedEvent; now: number }) {
  const stops = useStore((s) => s.stops)
  const found = ev.walkId ? walkById(ev.walkId)?.walk : undefined
  const walk = found && retime(found, ev)
  const until = ev.leaveBy ? zEpoch(day.date, ev.leaveBy, ev.leaveBy < '04:00') : ev.e
  const left = (until - now) / MIN
  const all = walk?.stops.map((s, i) => ({ s, key: `${walk.id}:${i}`, i })) ?? []
  // nobody has checked in yet: go by the clock instead of always pointing at the first stop
  const byClock = [...all].reverse().find((x) => zEpoch(day.date, x.s.at, x.s.at < '04:00') <= now) ?? all[0]
  const on = progress(all, stops)
  const next = on.last >= 0 ? all[on.next] : byClock
  // the story of the place we are standing at, not of the one we are walking to
  const at = on.last >= 0 && STORIES[all[on.last].key] ? all[on.last] : undefined
  const K = KIND[ev.kind]
  const guide = walk && !ev.planB ? GUIDE[walk.id] : undefined
  // what is still ahead of us on this walk comes first
  const ideas = guide ? [...guide.do].sort((a, b) => Number((a.stop ?? 99) < (next?.i ?? 0)) - Number((b.stop ?? 99) < (next?.i ?? 0))).slice(0, 2) : []
  const pct = Math.min(100, Math.max(0, ((now - ev.s) / Math.max(1, until - ev.s)) * 100))
  const photo = day.heroes[0]
  return (
    <section className="card overflow-hidden">
      {ev.kind === 'visit' && photo && !ev.planB && !(day.n === 6 && now > zEpoch(day.date, '21:00')) && <img src={img((next && SPOTS[next.key]?.photo) ?? photoFor(ev.walkId ?? ev.id) ?? photo)} alt="" className="par h-40 w-full object-cover" />}
      <div className="p-5">
        <p className="t-note flex items-center gap-1.5 text-mute"><span className="now-dot relative h-2 w-2 rounded-full bg-glow" /> ตอนนี้ · {K.th}</p>
        <h2 className="t-title mt-1">{ev.title}</h2>
        {guide && <p className="t-body mt-1">{guide.hook}</p>}
        <p className={cx('mt-1 text-mute', guide ? 't-note' : 't-body')}>{ev.detail}</p>
        {guide && walk && <div className="mt-4 flex gap-2"><Listen id={walk.id} short className="btn-main flex-1" /><button className="btn flex-1" onClick={() => go(`walk/${walk.id}/know`)}><BookOpen size={18} /> รู้จักที่นี่</button></div>}
        <div className="mt-4 flex items-end justify-between gap-3">
          <div><p className="t-note text-mute">{ev.leaveBy ? 'ต้องออกภายใน' : 'ถึงเวลา'}</p><p className="clock text-[2.25rem]">{fmtClock(until)}</p></div>
          <p className={cx('num text-right text-[1.1875rem] font-semibold', left <= 15 && 'text-glow-ink')}>{left < 0 ? `เลยมา ${fmtDur(-left)}` : `เหลือ ${fmtDur(left)}`}</p>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className={cx('h-full rounded-full', left <= 15 ? 'bg-glow' : 'bg-link')} style={{ width: `${pct}%` }} /></div>
        {next && walk && (
          <button className="mt-4 flex w-full items-center gap-3 rounded-2xl border-0 bg-surface-2 p-3 text-left" onClick={() => go(`walk/${walk.id}/walk/${next.i}`)}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-glow font-bold text-[#2a0a02]">{next.i + 1}</span>
            <span className="min-w-0 flex-1"><span className="num t-tiny block text-mute">จุดที่ {next.i + 1} ตามแผน {next.s.at}</span><span className="t-item block">{next.s.name}</span><span className="t-note line-clamp-2 block text-mute">{next.s.note}</span></span><ChevronRight size={18} className="shrink-0 text-mute" />
          </button>
        )}
        {at ? <div className="mt-4"><p className="t-note mb-2 text-mute">ตอนนี้อยู่ที่ <b className="font-semibold text-ink">{at.s.name}</b></p><StoryCard k={at.key} /></div> : next && <StoryCard k={next.key} className="mt-4" />}
        {next && <SpotFacts k={next.key} only={['stand', 'hours', 'wc']} className="mt-4" />}
        {ideas.length > 0 && walk && (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-3"><h3 className="t-item">น่าทำที่นี่</h3><button className="btn btn-sm btn-text shrink-0" onClick={() => go(`walk/${walk.id}/act`)}>ทั้งหมด {thingsToDo(walk.id)}<ChevronRight size={16} /></button></div>
            <ul className="mt-1 space-y-2.5">{ideas.map((a) => <li key={a.t} className="flex gap-3"><Sparkles size={18} className="mt-0.5 shrink-0 text-glow-ink" /><span className="min-w-0 flex-1"><b className="t-item block">{a.t}</b><span className="t-note block text-mute">{a.how}</span></span></li>)}</ul>
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <button className="btn btn-main flex-1" onClick={() => { markDone(ev.id); toast('ไปต่อ') }}><Check size={18} /> เสร็จแล้ว ไปต่อ</button>
          {hasWay(ev.id, true) && <OutBtn id={ev.id} />}
          {walk && <button className="btn" onClick={() => { void askCompass(); if (!getState().settings.gps && can.geo) void enableGps((x) => setSetting('gps', x)); go(`walk/${walk.id}/go`) }}><LocateFixed size={18} /> เดินตาม</button>}
        </div>
      </div>
      {v.target && left < -5 && <p className="t-note bg-warn-bg px-5 py-3">เลยเวลาที่ควรออกแล้ว กด “ช้ากว่าแผน” ด้านล่างให้แอปจัดเวลาที่เหลือใหม่</p>}
    </section>
  )
}

function Confirm({ ev, now }: { ev: TimedEvent; now: number }) {
  return (
    <section className="rounded-card bg-glow p-5 text-[#2a0a02]" role="alert">
      <p className="t-body">{ev.kind === 'taxi' ? `นัดไว้ ${ev.start} เลยมา` : `รถ ${ev.start} ออกมา`} {Math.max(1, Math.round((now - ev.s) / MIN))} นาทีแล้ว</p>
      <h2 className="t-title mt-0.5">{ev.kind === 'taxi' ? 'แท็กซี่มาหรือยัง' : `ขึ้น ${ev.title} ทันไหม`}</h2>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button className="btn bg-[#2a0a02] text-white" onClick={() => { markBoard(ev.id, 'boarded'); toast('เดินทางปลอดภัย') }}><Check size={18} /> ขึ้นแล้ว</button>
        <button className="btn bg-white text-[#2a0a02]" onClick={() => markBoard(ev.id, 'missed')}><X size={18} /> {ev.kind === 'taxi' ? 'ยังไม่มา' : 'ไม่ทัน'}</button>
      </div>
    </section>
  )
}

function Riding({ day, ev, now }: { day: Day; ev: TimedEvent; now: number }) {
  const moved = !!ev.shift && ev.s !== ev.shift.orig.s
  const legs = moved ? undefined : rideFor(ev.id)
  const left = Math.max(0, Math.round((ev.e - now) / MIN))
  const flat = legs?.flatMap((l, i) => l.stops.map(([n, hm], k) => ({ n, t: zEpoch(day.date, hm), end: k === l.stops.length - 1, i })))
  const nextStop = flat?.find((x) => x.t > now)
  const change = flat?.find((x) => x.t > now && x.end)
  const leg = change && legs?.[change.i + 1]
  const st = useStore((s) => s)
  const then = ev.planB ? null : offThen(day, timedEvents(day, st), ev, st)
  return (
    <section className="card overflow-hidden">
      <div className="bg-[#0b3a3d] p-5 text-white dark:bg-[#0f464b]">
        <p className="t-note flex items-center gap-1.5 text-white/80"><span className="now-dot relative h-2 w-2 rounded-full bg-glow" /> อยู่บนรถ</p>
        <h2 className="t-title mt-1">{ev.title}</h2>
        <p className="num mt-2 text-[1.1875rem] font-semibold">{change ? <>{leg ? 'เปลี่ยนรถที่' : 'ลงที่'} {change.n} อีก {fmtDur((change.t - now) / MIN)}</> : <>ถึง {ev.end ?? fmtClock(ev.e)} อีก {fmtDur(left)}</>}</p>
        {leg && <p className="t-body text-white/85">แล้วต่อ {leg.line}{leg.pl ? ` ที่ชานชาลา ${leg.pl}` : ''} ไป {leg.stops[leg.stops.length - 1][0]}</p>}
        {now < ev.s ? <p className="num t-note text-white/75">รถออก {ev.start}</p> : nextStop && change && nextStop.n !== change.n && <p className="t-note text-white/75">สถานีหน้า {nextStop.n} {fmtClock(nextStop.t)}</p>}
        {then && !leg && <p className="t-body mt-1 text-white/90">ลงแล้ว{then}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-sm bg-white text-[#0b3a3d]" onClick={() => { markBoard(ev.id, null); markDone(ev.id); toast('ถึงแล้ว'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Check size={16} /> ถึงแล้ว</button>
          <button className="btn btn-sm bg-white/15 text-white" onClick={() => markBoard(ev.id, null)}><Undo2 size={16} /> ยังไม่ได้ขึ้น</button>
        </div>
      </div>
    </section>
  )
}

/** Where the train is, and every stop still to come. */
function RideMap({ day, ev, now }: { day: Day; ev: TimedEvent; now: number }) {
  if (ev.shift && ev.s !== ev.shift.orig.s) return null
  const legs = rideFor(ev.id)
  return (
    <section className="card overflow-hidden">
      <Relief cid={day.cid} ratio={1.5} dot={whereAt(day, now)} className="w-full" />
      {legs && <div className="p-4"><RideList legs={legs} now={now} date={day.date} /></div>}
    </section>
  )
}

function Missed({ day, ev, now }: { day: Day; ev: TimedEvent; now: number }) {
  const tip = MISSED.find((m) => m.day === day.cid && m.dep === (ev.shift?.orig.start ?? ev.start))?.next
  const pick = (c: LiveConn) => {
    addAdjust(day.n, { from: ev.id, at: nowMs(), mode: 'dep', depAt: c.dep, ...(c.arr ? { arrAt: c.arr } : {}) })
    markBoard(ev.id, null)
    dismiss(`miss:${ev.id}`)
    toast(`ปรับแผนแล้ว ขึ้นรอบ ${c.depHM}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  if (ev.kind === 'taxi') return (
    <div className="space-y-3">
      <TaxiCard id={ev.id} day={day} trouble />
      <div className="grid grid-cols-2 gap-2"><button className="btn btn-main" onClick={() => { if (now < ev.e) markBoard(ev.id, 'boarded'); else { markBoard(ev.id, null); markDone(ev.id) } }}><Check size={18} /> รถมาแล้ว</button><button className="btn" onClick={() => { dismiss(`miss:${ev.id}`); toast('ไปต่อตามแผน') }}>ไปวิธีอื่นแล้ว</button></div>
      <button className="btn w-full" onClick={() => open({ kind: 'offplan' })}><Shuffle size={18} /> เปลี่ยนแผนวันนี้</button>
    </div>
  )
  return (
    <section className="card p-5" role="alert">
      <p className="t-note text-mute">ไม่ทันรถ {ev.shift?.orig.start ?? ev.start} · ไม่เป็นไร</p>
      <h2 className="t-title mb-4 mt-0.5">เลือกรอบใหม่ แล้วแอปจะจัดเวลาที่เหลือให้</h2>
      <Services ev={ev} now={now} onPick={pick} limit={4} live />
      {(ev.missed || tip) && <p className="t-note mt-3 rounded-xl bg-surface-2 p-3">{ev.missed ?? tip}{ev.missed && tip ? <><br />{tip}</> : null}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn btn-sm" onClick={() => { markBoard(ev.id, 'boarded') }}><Undo2 size={16} /> จริง ๆ ขึ้นทัน</button>
        <button className="btn btn-sm" onClick={() => open({ kind: 'offplan' })}><Shuffle size={16} /> เปลี่ยนแผนวันนี้</button>
      </div>
    </section>
  )
}

function Replanned({ day, sum }: { day: Day; sum: ReplanSummary }) {
  return (
    <section className={cx('rounded-card p-4', sum.critical ? 'bg-stop-bg' : 'bg-warn-bg')}>
      <p className="t-item">{sum.critical ? 'เสี่ยงไม่ทันเที่ยวบิน' : sum.delay ? `แผนที่เหลือเลื่อน ${fmtDur(sum.delay)}` : sum.backOnPlan ? `จัดเวลาใหม่แล้ว กลับมาทันแผนที่รถ ${sum.backOnPlan.start}` : 'จัดเวลาใหม่แล้ว ยังทันตามแผน'}</p>
      <ul className="t-note mt-1 space-y-0.5">
        {sum.departures.slice(0, 4).map((e) => <li key={e.id} className="num flex gap-2">{e.s !== e.shift!.orig.s ? <><s className="text-mute">{e.shift!.orig.start}</s><b>{e.start}</b></> : <b>{e.start}</b>}<span className="min-w-0 flex-1 truncate">{e.title}</span><span className="shrink-0">{e.shift?.catch === 'missed' ? (e.shift.known ? 'รอบถัดไป' : 'ประมาณ') : e.s !== e.shift!.orig.s ? 'รอบใหม่' : e.shift?.catch === 'tight' ? 'ทันแบบฉิวเฉียด' : 'ทัน'}</span></li>)}
        {sum.cuts.map((c) => <li key={c.ev.id}>ข้ามได้ที่ {c.ev.title}: {c.names.join(', ')}</li>)}
      </ul>
      <button className="btn btn-main btn-sm mr-2 mt-3" onClick={() => go('sync')}><QrCode size={16} /> ส่งให้คนอื่น</button><button className="btn btn-sm mt-3" onClick={() => { clearAdjust(day.n); toast('กลับไปใช้เวลาเดิมแล้ว') }}><RotateCcw size={16} /> ใช้เวลาเดิม</button>
    </section>
  )
}

function Quick({ day, v, now }: { day: Day; v: TodayView; now: number }) {
  const cur = v.current
  const late = () => {
    const ev = cur ?? v.next
    if (!ev) return
    const orig = baseEvents(day).find((e) => e.id === ev.id) ?? ev
    const delay = lateNow(orig, now)
    if (cur && now < orig.e - 10 * MIN && !cur.depart) return open({ kind: 'offplan' })
    addAdjust(day.n, { from: ev.id, at: nowMs(), mode: cur ? 'extend' : 'late', delay })
    toast(`จัดเวลาใหม่ ช้ากว่าเดิม ${delay} นาที`)
  }
  const items: [string, typeof Clock3, () => void | string][] = [
    ['ช้ากว่าแผน', Hourglass, late],
    ['รอบตัวฉัน', Toilet, () => open({ kind: 'near' })],
    [(day.cid ?? day.n) === 7 ? 'ไปสนามบิน' : 'กลับที่พัก', House, () => open({ kind: 'home' })],
    ['การ์ดคุณแม่', HeartHandshake, () => open({ kind: 'family' })],
  ]
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-4 gap-2">
        {items.map(([t, I, f]) => <button key={t} className="card flex min-h-20 flex-col items-center justify-center gap-1.5 border-0 px-1 py-3" onClick={() => void f()}><I size={21} className="text-link" /><span className="t-tiny text-center font-semibold">{t}</span></button>)}
      </div>
      <button className="card flex w-full items-center gap-3 border-0 px-4 py-3 text-left" onClick={() => open({ kind: 'offplan' })}><LifeBuoy size={21} className="shrink-0 text-link" /><span className="min-w-0 flex-1"><span className="t-item block">มีปัญหา</span><span className="t-note block text-mute">ตกรถ หิว หลงกัน ฟ้าปิด กดดูวิธีแก้</span></span><ChevronRight size={18} className="shrink-0 text-mute" /></button>
    </div>
  )
}

/** Bags still in a locker, tied to the last moment to collect them. */
export function Bags() {
  const list = useStore((s) => s.luggage).filter((l) => !l.collected)
  if (!list.length) return null
  return (
    <Sec title="กระเป๋าที่ฝากไว้" action={<More to="guide/bags">จัดการ</More>}>
      <div className="card rows">{list.map((l) => <Row key={l.id} icon={Luggage} title={`${l.place}${l.locker ? ` · ตู้ ${l.locker}` : ''}`} sub={[l.code && `รหัส ${l.code}`, l.until && `รับก่อน ${l.until}`].filter(Boolean).join(' · ')} onClick={() => go('guide/bags')} />)}</div>
    </Sec>
  )
}

function Light({ day, now }: { day: Day; now: number }) {
  const w = day.weather[0]
  const noon = zEpoch(day.date, '12:00')
  const gold = crossing(noon, 8, w.lat, w.lng, 5, false)
  const set = crossing(noon, 8, w.lat, w.lng, -0.83, false)
  const blue = crossing(noon, 8, w.lat, w.lng, -6, false)
  if (!gold || !set || !blue) return null
  const label = now < gold ? `แสงทองเย็นเริ่มอีก ${fmtDur((gold - now) / MIN)}` : now < set ? `แสงทองเหลือ ${fmtDur((set - now) / MIN)}` : now < blue ? `ช่วงฟ้าสีน้ำเงินเหลือ ${fmtDur((blue - now) / MIN)}` : 'มืดแล้ว เดินบนทางที่มีไฟ'
  return (
    <button className="card mt-3 flex w-full items-center gap-3 border-0 p-4 text-left" onClick={() => go('guide/light')}>
      <Sunset size={22} className="shrink-0 text-glow-ink" /><span className="min-w-0 flex-1"><span className="t-item block">{label}</span><span className="num t-note block text-mute">แสงทอง {fmtClock(gold)} · อาทิตย์ตก {fmtClock(set)} · มืด {fmtClock(blue)}</span></span><ChevronRight size={18} className="text-mute" />
    </button>
  )
}

function Tonight({ day, now }: { day: Day; now: number }) {
  const stay = stayById(day.stayId)
  const nye = day.n === 6
  const midnight = zEpoch('2027-01-01', '00:00')
  return (
    <section className="card overflow-hidden">
      <div className="bg-[#0a202c] p-5 text-white">
        <p className="t-note flex items-center gap-2 text-white/80"><Moon size={16} /> {nye ? 'คืนส่งท้ายปี' : 'จบแผนวันนี้แล้ว'}</p>
        <h2 className="t-title mt-1">{nye && now < midnight ? `อีก ${fmtDur((midnight - now) / MIN)} ถึงปีใหม่` : nye ? 'สวัสดีปีใหม่ 2027' : `เดินไป ${day.walkKm}`}</h2>
        <p className="t-body text-white/80">{day.mustTry}</p>
      </div>
      <div className="rows">
        {day.n < 7 && <Row icon={Home} title={stay.name} sub={stay.address} href={gWalk(stay)} />}
        <Row icon={HeartHandshake} title="จดบันทึกและค่าใช้จ่ายของวันนี้" sub="ใช้เวลาไม่ถึงนาที" onClick={() => go('guide/journal')} />
      </div>
    </section>
  )
}

export function NightList({ date }: { date: string }) {
  const checks = useStore((s) => s.checks)
  const list = nightList(date)
  if (!list.length) return null
  const n = list.filter((_, i) => checks[nightKey(date, i)]).length
  return (
    <Sec title="เตรียมก่อนนอน" note={`${n} จาก ${list.length}`}>
      <div className="card rows">{list.map((t, i) => <CheckRow key={t} on={!!checks[nightKey(date, i)]} onToggle={() => toggleCheck(nightKey(date, i))}>{t}</CheckRow>)}</div>
    </Sec>
  )
}

function Tomorrow({ day }: { day: Day }) {
  return (
    <Sec title="พรุ่งนี้" action={<More to={`day/${day.n}`}>ดูแผน</More>}>
      <button className="card block w-full overflow-hidden border-0 text-left" onClick={() => go(`day/${day.n}`)}>
        <img src={img(day.heroes[0])} alt="" className="par h-32 w-full object-cover" />
        <span className="block p-4"><span className="t-item block">{day.title}</span><span className="num t-body mt-1 block text-mute">{/\d/.test(day.leave) ? `ตื่น ${day.wake} · ออก ${day.leave} · ` : `${day.wake} · `}รถ {day.firstTrain}</span></span>
      </button>
    </Sec>
  )
}

function Care({ day }: { day: Day }) {
  return (
    <Sec title="ดูแลคุณแม่">
      <div className="card rows">
        {([['ห้องน้ำ', day.mom.toilets], ['จุดอุ่นและที่นั่ง', `${day.mom.warm} · ${day.mom.wait}`], ['ทางเดิน', `${day.mom.walking} · ${day.mom.stairs}`], ['ถ้าเหนื่อย', day.mom.easy]] as const).map(([k, v]) => <Row key={k} title={k} sub={v} />)}
        <Row icon={HeartHandshake} title="เปิดจอคุณแม่" sub="ตัวใหญ่ เห็นแค่เรื่องที่ต้องทำตอนนี้" onClick={() => setSetting('mom', true)} />
      </div>
    </Sec>
  )
}

/* ------------------------------------------------------------------ before the trip */

export function readiness(checks: Record<string, boolean>) {
  const docs = DOCUMENTS.map((d, i) => ({ ok: d.status === 'done' || d.status === 'onsite' || !!checks[`doc:${i}`] }))
  const todo = COUNTDOWN.map((_, i) => ({ ok: !!checks[`cd:${i}`] }))
  const pack = PACKING.flatMap((g) => g.items.map((_, i) => ({ ok: !!checks[`pack:${g.group}:${i}`] })))
  const all = [...docs, ...todo, ...pack]
  return { pct: Math.round((all.filter((x) => x.ok).length / all.length) * 100), pack: pack.filter((x) => x.ok).length, packAll: pack.length, todo: todo.filter((x) => !x.ok).length, docs: docs.filter((x) => !x.ok).length }
}

/** It always snows on the cover. */
const SNOW = { hi: 0, lo: 0, code: 73, rain: 0, wind: 0, snow: 1, sun: 0, cloud: 50 }

function Before({ now, toGo }: { now: number; toGo: number }) {
  const checks = useStore((s) => s.checks)
  const days = useDays()
  const r = readiness(checks)
  const today = zParts(now).date
  const open_ = COUNTDOWN.map((c, i) => ({ ...c, key: `cd:${i}` })).filter((c) => !checks[c.key]).sort((a, b) => a.date.localeCompare(b.date))
  const fly = FLIGHT_LEGS[0].dep - now
  return (
    <>
      <TopBar title="ALPEN" sub={`${fmtClock(now)} น. ที่สวิส · ${bkkClock(now)} น. ที่ไทย`} />
      <div className="mx-auto max-w-2xl px-4">
        <section className="relative overflow-hidden rounded-card bg-[#0b3a3d] text-white">
          <Scene day={days.find((d) => d.cid === 2)!} at={Math.round(now / 300000) * 300000} fx={SNOW} bright live id="hero" className="h-[25rem]" />
          <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-[#04181a]/80 via-[#04181a]/45 to-transparent p-5 pb-20">
            <p className="flex items-end gap-3"><span className="clock text-[5.5rem]">{Math.max(0, toGo)}</span><span className="pb-1.5 text-[1.1875rem] font-semibold leading-tight">วัน<br />ถึงสวิส</span></p>
            <p className="t-body mt-2 text-white/90">26 ธ.ค. – 1 ม.ค. · 3 คน · 7 วัน · ขึ้นเครื่องอีก {fmtDur(fly / MIN)}</p>
          </div>
        </section>

        <Sec title="เจ็ดวันของเรา" action={<More to="trip">ทั้งทริป</More>} className="!mt-6"><Postcards /></Sec>
        <div className="mt-4 space-y-3"><SwapHint /><WeatherStrip /></div>

        <Sec title="รู้จักแต่ละที่ก่อนไป" note="ฟังไกด์เล่า ดูว่ามีอะไรน่าทำ" action={<More to="guide/towns">ทุกเมือง</More>}>
          <div className="card rows">{['luzern-town', 'gornergrat', 'colmar'].map((id) => <TownCard key={id} id={id} />)}</div>
        </Sec>

        <Sec title="ต้องทำก่อนบิน" note={open_.length ? `เหลือ ${open_.length} เรื่อง` : 'ครบทุกเรื่องแล้ว'} action={<More to="guide/checklists">เช็กลิสต์</More>}>
          <div className="card rows">
            {open_.slice(0, 5).map((c) => (
              <CheckRow key={c.title} on={false} onToggle={() => { toggleCheck(c.key, true); toast('เรียบร้อย') }}>
                <b className="font-semibold">{c.title}</b><span className="t-note block text-mute">{c.date < today ? <span className="font-semibold text-glow-ink">เลยกำหนด {thDate(c.date)}</span> : c.date === today ? <span className="font-semibold text-glow-ink">วันนี้</span> : `ภายใน ${thDate(c.date)}`} · {c.detail}</span>
              </CheckRow>
            ))}
            {!open_.length && <Row icon={Check} title="พร้อมออกเดินทาง" sub="เหลือแค่แพ็กของ" />}
          </div>
        </Sec>

        <Sec title="ความพร้อม" note={`${r.pct}% ของเอกสาร งาน และของที่ต้องแพ็ก`}>
          <div className="card p-4">
            <div className="h-2.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-link transition-[width]" style={{ width: `${r.pct}%` }} /></div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {([['เอกสาร', r.docs ? `ขาด ${r.docs}` : 'ครบ', 'guide/wallet'], ['งานค้าง', r.todo ? `${r.todo} เรื่อง` : 'ครบ', 'guide/checklists'], ['แพ็กของ', `${r.pack}/${r.packAll}`, 'guide/checklists']] as const).map(([k, v, to]) => <button key={k} className="rounded-xl border-0 bg-surface-2 p-3 text-left" onClick={() => go(to)}><span className="t-tiny block text-mute">{k}</span><span className="num block font-semibold">{v}</span></button>)}
            </div>
          </div>
        </Sec>

        

        <Sec title="ลองก่อนไปจริง">
          <div className="card rows">
            <Row icon={ShieldCheck} title="เช็กความพร้อมของเครื่อง" sub="ทำบนมือถือทุกเครื่องก่อนบิน" onClick={() => go('guide/ready')} />
            <Row icon={QrCode} title="ส่งแผนให้อีกเครื่อง" sub="QR หรือลิงก์" onClick={() => go('sync')} />
            <Row icon={Play} title="จำลองวันเดินทาง" sub="เลื่อนเวลาไปวันไหนก็ได้ ดูว่าแอปจะบอกอะไร" onClick={() => open({ kind: 'sim' })} />
            <Row icon={HeartHandshake} title="ตั้งค่าจอคุณแม่" sub="ใส่เบอร์ลูก ลองเปิดจอแบบตัวใหญ่" onClick={() => go('settings')} />
          </div>
        </Sec>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ in the air and at airports */

function Flying({ t, now }: { t: Travel; now: number }) {
  const legs = FLIGHT_LEGS.filter((_, i) => (t.dir === 'out' ? i < 2 : i > 1))
  const local = (ms: number, tz: string) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms)
  const { leg } = t
  const air = t.kind === 'air'
  const pct = air ? ((now - leg.dep) / (leg.arr - leg.dep)) * 100 : 0
  const muscat = t.kind === 'layover' && t.dir === 'back'
  const tips = t.dir === 'out' ? AIRPORT_STEPS.slice(t.kind === 'before' ? 0 : leg.no === 'SQ346' && air ? 2 : 1, 3) : AIRPORT_STEPS.slice(muscat ? 4 : 3)
  const title = t.kind === 'before' ? 'วันนี้ออกเดินทาง' : air ? `อยู่บน ${leg.no}` : `ต่อเครื่องที่${leg.fromCity}`
  return (
    <>
      <TopBar title={title} sub={`ไทย ${bkkClock(now)} · สวิส ${fmtClock(now)}`} />
      <div className="mx-auto max-w-2xl px-4">
        <section className="rounded-card bg-[#0a202c] p-5 text-white">
          <p className="t-body text-white/80">{leg.no} · {leg.fromCity} ไป {leg.toCity}</p>
          <div className="mt-3 flex items-end justify-between">
            <div><p className="clock text-[2.75rem]">{leg.from}</p><p className="num t-body mt-1">{leg.depHM}</p></div>
            <div className="mb-8 mx-4 h-0.5 flex-1 bg-white/25"><div className="relative h-full bg-[#ff6b4a]" style={{ width: `${pct}%` }}>{air && <span className="absolute -right-1.5 -top-[5px] h-3 w-3 rounded-full bg-[#ff6b4a] ring-2 ring-white" />}</div></div>
            <div className="text-right"><p className="clock text-[2.75rem]">{leg.to}</p><p className="num t-body mt-1">{leg.arrHM}</p></div>
          </div>
          <p className="num mt-4 text-[1.1875rem] font-semibold">{air ? `ถึงอีก ${fmtDur((leg.arr - now) / MIN)}` : `ออกอีก ${fmtDur((leg.dep - now) / MIN)}`}</p>
          <p className="t-note text-white/75">เวลาท้องถิ่น {leg.fromCity} {local(now, leg.tzFrom)} · {leg.toCity} {local(now, leg.tzTo)}</p>
        </section>
        {muscat && (
          <Sec title="พักที่ Muscat 16 ชั่วโมง" note="ทางเลือก ไม่ใช่แผนบังคับ">
            <ol className="card rows">{MUSCAT.map((m) => <li key={m.time} className="flex gap-4 px-4 py-3"><span className="num w-12 shrink-0 font-semibold">{m.time}</span><span><b className="t-item block">{m.title}</b><span className="t-note text-mute">{m.text}</span></span></li>)}</ol>
          </Sec>
        )}
        <Sec title="ทำตอนนี้"><div className="card rows">{tips.map((a) => <Row key={a.title} title={a.title} sub={a.text} />)}</div></Sec>
        <div className="card mt-4 flex items-center gap-2 p-4"><p className="t-body min-w-0 flex-1">{AIRPORT_PHRASE}</p><Say text={AIRPORT_PHRASE} lang="en-GB" /><ShowBtn text={AIRPORT_PHRASE} /></div>
        <Sec title="เที่ยวบิน"><div className="card rows">{legs.map((l) => <div key={l.no} className="flex items-center gap-3 px-4 py-3"><span className="linebox">{l.no}</span><span className="num t-body flex flex-1 items-center gap-2">{l.from} {l.depHM}<ArrowRight size={15} />{l.to} {l.arrHM}</span></div>)}</div></Sec>
        {t.dir === 'out' && <NightList date="2026-12-25" />}
        {t.dir === 'out' && <Tomorrow day={dayN(1)} />}
        <Sec title="อ่านเพิ่ม"><div className="card rows"><Row icon={Navigation} title="ขั้นตอนสนามบินทั้งหมด" onClick={() => go('guide/airport')} /></div></Sec>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ home again */

function After({ now }: { now: number }) {
  const s = useStore((x) => x)
  const days = useDays()
  const stops = Object.values(s.stops).filter(Boolean).length
  const n = daysBetween(zParts(HOME_AT).date, zParts(now).date)
  const cards = useMemo(() => days.map((d) => ({ d, j: s.journal.filter((e) => e.day === d.n).length })), [days, s.journal])
  return (
    <>
      <TopBar title="กลับถึงบ้านแล้ว" sub={n > 0 ? `${n} วันหลังจบทริป` : 'ยินดีต้อนรับกลับ'} />
      <div className="mx-auto max-w-2xl px-4">
        <section className="relative overflow-hidden rounded-card text-white"><img src={img('jungfrau')} alt="" className="h-72 w-full object-cover" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04181a] to-transparent p-5 pt-20"><h2 className="t-hero">7 วัน 2 ประเทศ</h2><p className="t-body text-white/90">เช็กอิน {stops} จุด · บันทึก {s.journal.length} เรื่อง · รายจ่าย {s.expenses.length} รายการ</p></div></section>
        <Sec title="เก็บความทรงจำ"><div className="card rows">
          <Row icon={HeartHandshake} title="บันทึกการเดินทาง" sub="รวมเรื่องและรูปทั้งทริป" onClick={() => go('guide/journal')} />
          <Row icon={Clock3} title="สรุปค่าใช้จ่ายและเคลียร์เงิน" onClick={() => go('guide/expenses')} />
          <Row icon={Luggage} title="สำรองข้อมูลทั้งหมดเก็บไว้" onClick={() => go('settings')} />
        </div></Sec>
        {<Sec title="ย้อนดูแต่ละวัน"><div className="grid grid-cols-2 gap-3">{cards.map(({ d, j }) => <button key={d.n} className="card flex flex-col overflow-hidden border-0 p-0 text-left" onClick={() => go(`day/${d.n}`)}><img src={img(d.heroes[0])} alt="" loading="lazy" className="h-24 w-full object-cover" /><span className="block p-3"><span className="t-item block">{d.title}</span><span className="t-tiny text-mute">{j ? `${j} บันทึก` : d.dateTh}</span></span></button>)}</div></Sec>}
      </div>
    </>
  )
}
