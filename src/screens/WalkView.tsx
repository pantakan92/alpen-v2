import { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Check, ChevronRight, Compass, Footprints, LocateFixed, MapPin, MountainSnow, Navigation, Play, RotateCcw, Snowflake, UtensilsCrossed } from 'lucide-react'
import { walkById, type Importance, type Stop } from '../data'
import { GUIDE } from '../data/guide'
import { STORIES } from '../data/stories'
import { WALK_MAP } from '../data/maps'
import { SPOTS } from '../data/spots'
import { useNow } from '../lib/clock'
import { useDays } from '../lib/days'
import { timedEvents, tripStatus } from '../lib/engine'
import { can } from '../lib/env'
import { previews } from '../lib/field'
import { distance, enableGps, fmtDist, freshFix, useGeo, walkMinutes } from '../lib/geo'
import { gNear, gPlace, gWalk } from '../lib/links'
import { fmtM, legsOf, metres, remaining, type Leg } from '../lib/path'
import { back, go } from '../lib/router'
import { getState, setSetting, setState, toggleStop, useStore } from '../lib/store'
import { nowPlaying, stopSpeak } from '../lib/speech'
import { compass, sunPos } from '../lib/sun'
import { cues, narration } from '../lib/tour'
import { zEpoch } from '../lib/time'
import { toast } from '../lib/bus'
import { defaultMode, progress, retime, walkPlan, type Mode } from '../lib/walkPlan'
import { setFocusWalk } from '../components/ArrivalAgent'
import Activities from '../components/Activities'
import LeafMap, { type Line, type Pin } from '../components/LeafMap'
import Follow from '../components/Follow'
import { OnwardPanel } from '../components/Onward'
import Arrive from '../components/Arrive'
import { PassTag } from '../components/PassTag'
import { STOP_PASS } from '../data/pass'
import { TRAILS } from '../data/trails'
import { arrivalOf, arriveTags } from '../lib/arrive'
import { afterWalk, stopAt, type Onward } from '../lib/onward'
import { useAwake } from '../lib/awake'
import { askCompass, useHeading } from '../lib/heading'
import SpotFacts from '../components/SpotFacts'
import StoryCard from '../components/StoryCard'
import { GuideSwitch, Know, TinyList } from '../components/TownGuide'
import WalkPlayer from '../components/WalkPlayer'
import { STOP, tellStop } from '../lib/guideMode'
import { cx, Empty, Ext, Fold, img, Page, Row, Say, Sec, Seg, Stat, Toggle } from '../components/ui'

const MODES: { v: Mode; label: string; t: string }[] = [
  { v: 'easy', label: 'สบาย', t: 'จุดหลักและที่พัก เหมาะกับคุณแม่' }, { v: 'express', label: 'เร็ว', t: 'เฉพาะจุดห้ามพลาด' }, { v: 'classic', label: 'ตามแผน', t: 'ตามเวลาในแผน' }, { v: 'explorer', label: 'ครบ', t: 'รวมจุดเสริมทั้งหมด' },
]
const PEAK_AT: Record<string, string> = { gornergrat: 'gornergrat', riffelberg: 'gornergrat', 'kleine-scheidegg': 'scheidegg', murren: 'allmendhubel', allmendhubel: 'allmendhubel', oeschinensee: 'oeschinensee' }
const IMP: Record<Importance, string> = { must: 'ห้ามพลาด', should: 'ควรไป', optional: 'ถ้ามีเวลา' }

type Tab = 'know' | 'walk' | 'act'

/** Checking in by hand also gets the story told, when the guide is on. */
function arrive(key: string) {
  const was = getState().stops[key]
  toggleStop(key)
  if (!was && getState().settings.voice) tellStop(key)
}

export default function WalkView({ id, tab: start, stop }: { id: string; tab?: string; stop?: string }) {
  const planned = walkById(id)
  const days = useDays()
  const planB = useStore((s) => s.planB)
  const adjust = useStore((s) => s.adjust)
  const found = useMemo(() => {
    const d = days.find((x) => x.cid === planned?.day.n)
    return planned && d ? { ...planned, walk: retime(planned.walk, timedEvents(d, { planB, adjust }).find((e) => e.walkId === id)) } : planned
  }, [planned?.walk, days, planB, adjust, id]) // eslint-disable-line react-hooks/exhaustive-deps
  const energy = useStore((s) => s.settings.energy)
  const stops = useStore((s) => s.stops)
  const gps = useStore((s) => s.settings.gps)
  const want = stop && planned?.walk.stops[+stop] ? `${id}:${+stop}` : null
  const shown = (m: Mode, k: string | null) => !k || !planned || walkPlan(planned.walk, m).list.some((x) => x.key === k)
  const [mode, setMode] = useState<Mode>(() => { const m = defaultMode(energy); return shown(m, want) ? m : 'explorer' })
  // meet the town first; once we have started ticking off stops, open on the walk itself
  const [tab, setTab] = useState<Tab>(() => (start === 'go' ? 'walk' : start === 'walk' || start === 'act' || start === 'know' ? start : planned && Object.keys(getState().stops).some((k) => k.startsWith(`${id}:`)) ? 'walk' : 'know'))
  const [picked, setPicked] = useState<{ key: string; at: number } | null>(want ? { key: want, at: 0 } : null)

  const [follow, setFollow] = useState(start === 'go')
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null)
  const [sun, setSun] = useState(false)
  const now = useNow(60)
  const { fix } = useGeo()
  useEffect(() => () => { setFocusWalk(null); if (!nowPlaying()?.startsWith('guide:')) stopSpeak() }, [id])
  useEffect(() => { if (picked && tab === 'walk') setTimeout(() => document.getElementById(`stop-${picked.key}`)?.scrollIntoView({ block: 'start' }), 60) }, [picked, tab])
  const list = useMemo(() => (found ? walkPlan(found.walk, mode).list : []), [found, mode])
  useEffect(() => { setFocusWalk(id, list.map((x) => x.key), follow) }, [id, list, follow])
  const { last, next: at } = progress(list, stops)
  const day = days.find((d) => d.cid === found?.day.n)
  const events = useMemo(() => (day ? timedEvents(day, { planB, adjust }) : []), [day, planB, adjust])
  // before the first stop is reached, the map also shows how we get there: the station, and the bus or lift from it
  const whole = useMemo(() => arrivalOf(events, id), [events, id])
  // a shorter version of a walk may begin further on: then the hop to the first stop is not its beginning
  const arrival = useMemo(() => (whole && list[0]?.i !== 0 ? { ...whole, hop: undefined } : whole), [whole, list])
  const coming = at === 0 ? arrival : null
  const pins = useMemo<Pin[]>(() => {
    const tags = coming ? arriveTags(coming) : {}
    const list_ = list.map((x, k): Pin => ({ id: x.key, lat: x.s.lat, lng: x.s.lng, label: x.s.name, text: stops[x.key] ? '✓' : String(k + 1), tone: stops[x.key] ? 'done' : k === at ? 'glow' : x.s.imp === 'must' ? 'main' : 'opt', ...(k === 0 && tags.start ? { tag: tags.start } : {}), onClick: () => document.getElementById(`stop-${x.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }))
    return coming?.hop ? [{ id: 'from', lat: coming.hop.at.lat, lng: coming.hop.at.lng, label: coming.hop.name, icon: coming.hop.icon, tone: 'way', tag: tags.from }, ...list_] : list_
  }, [list, stops, at, coming])
  const legs = useMemo(() => (found ? legsOf(found.walk, list) : []), [found, list])
  const lines = useMemo<Line[]>(() => [
    ...(coming?.hop ? [{ pts: coming.hop.pts, tone: 'ride' as const, dash: true }] : []),
    ...legs.filter((l) => l.m > 14 || l.kind === 'lift').map((l): Line => {
      const k = legs.indexOf(l)
      return { pts: l.pts, dash: l.kind !== 'path', tone: at < 0 || k < at - 1 ? 'done' : k === Math.max(0, at - 1) && !coming?.hop ? 'next' : 'todo' }
    }),
  ], [legs, at, coming])
  const drive = useRef<{ move: (p: [number, number] | null) => void; frame: (pts: [number, number][]) => void } | null>(null)
  const [play, setPlay] = useState(false)
  useEffect(() => setPlay(false), [mode])
  const live = !!day && tripStatus(now).day?.n === day.n
  const onward = useMemo(() => afterWalk(events, id), [events, id])
  const next = at >= 0 ? list[at] : undefined
  const watching = tab === 'walk' && gps && live
  useAwake(watching && !follow)
  const heading = useHeading(watching && !follow)
  const sunMs = day && next ? (live ? now : zEpoch(day.date, next.s.at, next.s.at < '04:00')) : 0
  const sp = next && sunMs ? sunPos(sunMs, next.s.lat, next.s.lng) : null
  const rays = useMemo<[number, number, number, string][] | undefined>(() => (sun && sp && sp.alt > -1 && next ? [[next.s.lat, next.s.lng, sp.az, '#ff9d2e']] : undefined), [sun, sp?.az, sp?.alt, next?.key])
  if (!found || !day) return <Page title="ไม่พบเส้นทาง" fallback="trip"><Empty icon={MapPin} title="ไม่พบเส้นทางเดินนี้" text="เลือกใหม่จากหน้าทริป" action={<button className="btn btn-main" onClick={() => go('trip')}>ไปหน้าทริป</button>} /></Page>
  const { walk } = found
  const plan = walkPlan(walk, mode)
  const done = list.length - list.filter((x) => !stops[x.key]).length
  const me = fix && Date.now() - fix.ts < 300_000 ? fix : null
  const reset = () => setState((s) => { const st = { ...s.stops }; list.forEach((x) => delete st[x.key]); return { ...s, stops: st } })
  const stopPlay = () => setPlay(false)
  const pick = (t: Tab) => { setTab(t); setPlay(false); setPicked(null); window.scrollTo({ top: 0 }) }
  const openStop = (i: number) => { const key = `${walk.id}:${i}`; if (!shown(mode, key)) setMode('explorer'); setTab('walk'); setPicked({ key, at: Date.now() }) }
  const guide = GUIDE[walk.id]
  // the compass question must be asked inside the tap itself
  const startFollow = async () => { stopPlay(); void askCompass(); setFollow(true); if (!gps && can.geo) await enableGps((v) => setSetting('gps', v)) }
  return (
    <Page title={walk.title} sub={`วันที่ ${day.n} · ${walk.subtitle}`} fallback={`day/${day.n}--walk`}>
      {follow && <Follow walk={walk} list={list} legs={legs} pins={pins} at={at} last={last} relaxed={mode === 'easy'} onClose={() => setFollow(false)} day={day} live={live} onward={onward} arrival={arrival} />}
      <div className="sticky top-[calc(env(safe-area-inset-top)+3.5rem)] z-20 -mx-4 bg-bg/95 px-4 pb-2 pt-1 backdrop-blur"><Seg<Tab> label="มุมมอง" value={tab} onChange={pick} options={[{ v: 'know', label: 'รู้จักที่นี่' }, { v: 'walk', label: 'เดิน' }, { v: 'act', label: 'กิจกรรม' }]} /></div>
      {tab === 'know' && <Know id={walk.id} onStop={openStop} onMore={() => pick('act')} onStart={() => pick('walk')} />}
      {tab === 'act' && (
        <>
          {guide && <Sec title="ทำได้เลยระหว่างเดิน" note="อยู่บนเส้นทางของเรา ไม่ต้องจอง" className="!mt-4"><TinyList id={walk.id} list={guide.do} onStop={openStop} /></Sec>}
          <Activities id={walk.id} />
          {guide?.taste && <Sec title="กินอะไรที่นี่"><div className="card rows"><Row icon={UtensilsCrossed} title={guide.taste[0]} sub={guide.taste[1]} /><Row title="ร้านและงบของวันนี้" onClick={() => go(`day/${day.n}/eat`)} /></div></Sec>}
        </>
      )}
      {tab === 'walk' && (
        <>
          {!play && coming && <Arrive key={walk.id} a={coming} first={list[0].s} />}
          <LeafMap pins={pins} lines={lines} drive={drive} sheets={[WALK_MAP[walk.id]]} fitKey={`${walk.id}:${mode}:${play ? 1 : 0}:${coming ? 0 : 1}`} focus={focus} me={me} heading={heading ?? me?.course} rays={rays} className="mt-3 h-[34dvh] min-h-60 w-full rounded-card" />
          {!play && next && <button className="btn btn-main mt-3 w-full" onClick={() => void startFollow()}><LocateFixed size={18} /> เดินตามแผนที่เต็มจอ</button>}
          {play && <WalkPlayer walk={walk} list={list} legs={legs} drive={drive} onEnd={() => setPlay(false)} />}
          {!play && last >= 0 && STORIES[list[last].key] && <section className="card mt-3 p-4"><p className="t-note text-mute">ตอนนี้อยู่ที่</p><h2 className="t-head mb-3">{list[last].s.name}</h2><StoryCard k={list[last].key} /></section>}
          {play ? null : next ? <NextStop n={at + 1} total={list.length} x={next} leg={at > 0 ? legs[at - 1] : undefined} live={live} gps={gps} fix={fix} relaxed={mode === 'easy'} onFocus={() => setFocus({ lat: next.s.lat, lng: next.s.lng })} /> : <div className="mt-4 rounded-card bg-ok-bg p-5 text-center"><p className="t-head">{done === list.length ? 'ครบทุกจุดแล้ว' : 'ถึงจุดสุดท้ายแล้ว'}</p>{!onward && <button className="btn btn-sm mt-3" onClick={() => back(`day/${day.n}`)}>กลับไปแผนวันนี้</button>}</div>}
          {!play && onward && (!next || (live && at === list.length - 1)) && <section className="card mt-3 p-5" aria-label="เที่ยวต่อไป"><OnwardPanel o={onward} day={day} events={events} live={live} away={gap(onward, list[list.length - 1]?.s, me)} /></section>}
          <GuideSwitch className="mt-3" />
          {TRAILS[walk.id] && <div className="card mt-3"><Ext href={TRAILS[walk.id]} className="flex w-full items-center gap-3 px-4 py-3"><Snowflake size={20} className="shrink-0 text-link" /><span className="min-w-0 flex-1"><span className="t-item block">เช็กทางเดินที่เปิดวันนี้</span><span className="t-note block text-mute">ประกาศจากผู้ดูแลเส้นทาง ดูก่อนออกเดินบนหิมะ</span></span><ChevronRight size={18} className="shrink-0 text-mute" /></Ext></div>}

          <Sec title="จุดแวะ" note="แตะเพื่ออ่านเรื่องของแต่ละจุด" action={done > 0 ? <button className="btn btn-sm btn-text" onClick={() => { reset(); toast('เริ่มนับใหม่แล้ว') }}><RotateCcw size={16} /> เริ่มใหม่</button> : undefined}>
            <ol className="card rows">{list.map((x, k) => <StopRow key={`${x.key}:${picked?.key === x.key ? picked.at : ''}`} openAt={picked?.key === x.key} k={x.key} n={k + 1} s={x.s} leg={k > 0 ? legs[k - 1] : undefined} done={!!stops[x.key]} next={k === at} onFocus={() => { setFocus({ lat: x.s.lat, lng: x.s.lng }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />)}</ol>
          </Sec>

          <Sec title="เส้นทาง">
            <Seg<Mode> label="ความยาวเส้นทาง" value={mode} onChange={setMode} options={MODES} />
            <p className="t-note mt-1.5 text-center text-mute">{MODES.find((m) => m.v === mode)!.t}</p>
            <dl className="card mt-3 grid grid-cols-4 gap-2 p-4"><Stat k="เริ่ม" v={walk.start} /><Stat k="ถึงแล้ว" v={`${done}/${list.length}`} /><Stat k="เดิน" v={fmtM(metres(legs))} /><Stat k="เวลาเดิน" v={`${plan.minutes} นาที`} /></dl>
            {!play && list.length > 2 && <button className="btn mt-3 w-full" onClick={() => { setPlay(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Play size={18} className="text-glow-ink" /> เล่นเส้นทางให้ดูก่อน</button>}
            <div className="card rows mt-3">
              {sp && <Toggle label="แสดงทิศแดด" sub={sp.alt > -1 ? `ทิศ${compass(sp.az)} สูง ${Math.max(0, Math.round(sp.alt))}° ${live ? 'ตอนนี้' : `เวลา ${next!.s.at}`}` : 'ดวงอาทิตย์ลับแล้ว'} on={sun} onChange={setSun} />}
              {can.geo && <Toggle label="เช็กอินอัตโนมัติ" sub="ใช้ตำแหน่งขณะเปิดแอป ไม่ส่งไปไหน" on={gps} onChange={async (v) => { if (!v) return setSetting('gps', false); toast((await enableGps((x) => setSetting('gps', x))) ? 'เปิดตำแหน่งแล้ว' : 'ยังใช้ตำแหน่งไม่ได้ ตรวจสิทธิ์ในเบราว์เซอร์') }} />}
              {PEAK_AT[walk.id] && <><Row icon={Compass} tone="glow" title="ส่องยอดเขา" sub="ยกมือถือขึ้น อ่านชื่อยอดตรงหน้า ไม่ต้องใช้เน็ต" onClick={() => go('guide/finder')} /><Row icon={MountainSnow} title="พาโนรามาวาดพร้อมชื่อ" sub="ดูก่อนไป พร้อมทิศแดด" onClick={() => go(`guide/peaks/${PEAK_AT[walk.id]}`)} /></>}
            </div>
            <div className="card mt-3"><Fold title="เปิดทั้งเส้นใน Google Maps" sub="ใช้ตอนอยากดูล่วงหน้า ระหว่างเดินกดนำทางทีละจุดจะง่ายกว่า"><div className="flex flex-wrap gap-2">{previews(walk, list).map((u, i, a) => <Ext key={u} href={u} className="btn btn-sm">{a.length > 1 ? `ช่วงที่ ${i + 1}` : 'เปิดเส้นทาง'}</Ext>)}</div></Fold></div>
          </Sec>

          {walk.marks.length > 0 && <Sec title="เวลาสำคัญ"><ol className="card rows">{walk.marks.map(([t, l]) => <li key={t + l} className="flex gap-4 px-4 py-2.5"><b className="num w-12">{t}</b><span className="t-body">{l}</span></li>)}</ol></Sec>}
          <Sec title="ใกล้ตรงนี้"><div className="grid grid-cols-3 gap-2">{[['ห้องน้ำ', 'toilet'], ['คาเฟ่', 'cafe'], ['ร้านขายยา', 'pharmacy']].map(([t, q]) => <Ext key={q} href={gNear(`${q} ${walk.area}`, next?.s)} className="btn">{t}</Ext>)}</div><p className="t-tiny mt-3 text-mute">เส้นทึบคือทางเดินจริงจาก OpenStreetMap{legs.some((l) => l.kind === 'guess' && l.m > 14) ? ' · เส้นประคือทิศคร่าว ๆ ให้เดินตามป้ายหน้างาน' : ''}{legs.some((l) => l.kind === 'lift') ? ' · เส้นประยาวคือกระเช้า' : ''}{coming?.hop ? ` · เส้นกรมท่าคือ${coming.hop.by === 'walk' ? 'ทางเดินจากสถานี' : 'ช่วงนั่งรถมาถึงจุดที่ 1'}` : ''} · หน้าหนาวบางช่วงอาจปิด · เผื่อเวลาไว้แล้ว {walk.totals.buffer} นาที</p></Sec>
        </>
      )}
    </Page>
  )
}

/** How far the next ride leaves from here: from where we stand, else from the last stop of the walk. */
function gap(o: Onward, end: Stop | undefined, me: { lat: number; lng: number } | null) {
  const to = stopAt(o), from = me ?? end
  if (!to || !from) return null
  const m = distance(from, to)
  return m < 5000 ? m : end ? distance(end, to) : null
}
const legText = (l: Leg | undefined, s: Stop) => (l?.kind === 'lift' || s.liftUrl ? `กระเช้า ${s.walk} นาที` : l && l.m > 14 ? `เดิน ${fmtM(l.m)}${s.walk ? ` · ${s.walk} นาที` : ''}` : s.walk ? `เดิน ${s.walk} นาที` : '')

function NextStop({ n, total, x, leg, live, gps, fix, relaxed, onFocus }: { n: number; total: number; x: { s: Stop; key: string }; leg?: Leg; live: boolean; gps: boolean; fix: ReturnType<typeof useGeo>['fix']; relaxed: boolean; onFocus: () => void }) {
  const near = gps && freshFix(fix)
  const m = near ? (leg?.kind === 'path' ? remaining(leg, fix) : null) ?? distance(fix, x.s) : null
  const [id, i] = x.key.split(':')
  const lift = !!x.s.liftUrl
  const spot = SPOTS[x.key]
  return (
    <section className="card mt-3 overflow-hidden">
      <div className="relative bg-[#0b3a3d] text-white dark:bg-[#0f464b]">
        {spot?.photo && <img src={img(spot.photo)} alt="" className="par h-40 w-full object-cover" />}
        <div className={cx('p-5', spot?.photo && 'absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04181a] via-[#04181a]/75 to-transparent !pb-3 pt-14')}>
          <p className="num t-note text-white/85">จุดถัดไป {n} จาก {total} · {live ? '' : 'ตามแผน '}{x.s.at}</p>
          <button className="flex min-h-11 items-center border-0 bg-transparent p-0 text-left" onClick={onFocus}><h2 className="t-title">{x.s.name}</h2></button>
          <p className="num t-body mt-0.5 font-semibold text-[#ffb7a5]">{m != null && m < 5000 ? `เหลือ ${fmtDist(m)} · เดิน ${walkMinutes(m, relaxed)} นาที` : legText(leg, x.s)}</p>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2">
          <Ext href={x.s.liftUrl ?? gWalk({ ...x.s, q: spot?.q })} className="btn btn-main flex-1"><Navigation size={18} /> {lift ? 'รอบกระเช้า' : 'นำทาง'}</Ext>
          <button className="btn btn-glow flex-1" onClick={() => arrive(x.key)}><Check size={18} /> ถึงแล้ว</button>
          <Say text={narration(x.key, x.s)} pid={STOP + x.key} label="ฟังไกด์เล่าจุดนี้" />
        </div>
        <StoryCard k={x.key} className="mt-4" />
        <p className="t-body mt-4">{x.s.note}</p>
        <SpotFacts k={x.key} className="mt-4 border-0 border-t border-solid border-line pt-4" />
        {cues[id]?.[+i] && <p className="t-body mt-4 rounded-2xl bg-surface-2 p-3">{cues[id][+i]}</p>}
        <Ext href={gPlace({ ...x.s, q: spot?.q })} className="btn mt-4 w-full"><MapPin size={18} /> ดูสถานที่ใน Google Maps</Ext>
      </div>
    </section>
  )
}

function StopRow({ k, n, s, leg, done, next, onFocus, openAt }: { openAt?: boolean; k: string; n: number; s: Stop; leg?: Leg; done: boolean; next: boolean; onFocus: () => void }) {
  const [on, setOn] = useState(!!openAt)
  const story = STORIES[k]
  const [id, i] = k.split(':')
  const spot = SPOTS[k]
  return (
    <li id={`stop-${k}`} className="scroll-mt-32">
      <div className="flex items-start gap-3 px-4 py-3.5">
        <button role="checkbox" aria-checked={done} aria-label={`ถึง ${s.name} แล้ว`} onClick={() => arrive(k)} className={cx('num grid h-9 w-9 shrink-0 place-items-center rounded-full border-0 font-bold', done ? 'bg-ok text-surface' : next ? 'bg-glow text-[#2a0a02]' : s.imp === 'must' ? 'bg-brand text-white' : 'bg-surface-2')}>{done ? <Check size={18} strokeWidth={3} /> : n}</button>
        <button className="flex min-w-0 flex-1 items-start gap-3 border-0 bg-transparent p-0 text-left" aria-expanded={on} onClick={() => setOn(!on)}>
          <span className="min-w-0 flex-1">
            <span className={cx('t-item block', done && 'text-mute')}>{s.name}</span>
            {STOP_PASS[k] && <span className="my-0.5 block"><PassTag k={STOP_PASS[k]} /></span>}
            <span className="num t-note block text-mute">{[s.at, legText(leg, s), s.stay ? `แวะ ${s.stay} นาที` : ''].filter(Boolean).join(' · ')}</span>
            {!on && (story ? <span className="t-note mt-1 flex items-start gap-1.5 text-link"><BookOpen size={16} className="mt-0.5 shrink-0" aria-label="มีเรื่องเล่า" />{story.title}</span> : <span className="t-note mt-0.5 line-clamp-1 block">{s.imp === 'must' ? s.note : `${IMP[s.imp]} · ${s.note}`}</span>)}
          </span>
          {!on && spot?.photo && <img src={img(spot.photo)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />}
        </button>
        <ChevronRight size={18} className={cx('mt-2 shrink-0 text-mute transition-transform', on && 'rotate-90')} />
      </div>
      {on && (
        <div className="rise px-4 pb-5">
          {spot?.photo && <img src={img(spot.photo)} alt="" className="par mb-3 h-44 w-full rounded-2xl object-cover" />}
          <StoryCard k={k} />
          <p className={cx('t-body', story && 'mt-3')}>{s.note}</p>
          <SpotFacts k={k} className="mt-3" />
          {cues[id]?.[+i] && <p className="t-body mt-3 rounded-2xl bg-ice p-3">{cues[id][+i]}</p>}
          {s.lens && <p className="t-note mt-2 text-mute">เลนส์ {s.lens}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2"><button className="btn btn-sm" onClick={onFocus}><LocateFixed size={16} /> ดูบนแผนที่</button><Ext href={gPlace({ ...s, q: spot?.q })} className="btn btn-sm"><MapPin size={16} /> Google Maps</Ext><Ext href={s.liftUrl ?? gWalk({ ...s, q: spot?.q })} className="btn btn-sm"><Footprints size={16} /> {s.liftUrl ? 'รอบกระเช้า' : 'นำทาง'}</Ext><Say text={narration(k, s)} pid={STOP + k} label="ฟังไกด์เล่าจุดนี้" /></div>
        </div>
      )}
    </li>
  )
}
