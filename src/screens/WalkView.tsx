import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, Compass, Footprints, LocateFixed, MapPin, MountainSnow, Navigation, Play, RotateCcw } from 'lucide-react'
import { walkById, type Importance, type Stop } from '../data'
import { ACTIVITIES } from '../data/activities'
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
import { observe } from '../lib/guideSteps'
import { back, go } from '../lib/router'
import { setSetting, setState, toggleStop, useStore } from '../lib/store'
import { stopSpeak } from '../lib/speech'
import { compass, sunPos } from '../lib/sun'
import { cues, narration } from '../lib/tour'
import { zEpoch } from '../lib/time'
import { toast } from '../lib/bus'
import { defaultMode, retime, walkPlan, type Mode } from '../lib/walkPlan'
import { setFocusWalk } from '../components/ArrivalAgent'
import Activities from '../components/Activities'
import LeafMap, { type Line, type Pin } from '../components/LeafMap'
import SpotFacts from '../components/SpotFacts'
import StoryCard from '../components/StoryCard'
import WalkPlayer from '../components/WalkPlayer'
import { cx, Empty, Ext, Fold, img, Page, Row, Say, Sec, Seg, Stat, Toggle } from '../components/ui'

const MODES: { v: Mode; label: string; t: string }[] = [
  { v: 'easy', label: 'สบาย', t: 'จุดหลักและที่พัก เหมาะกับคุณแม่' }, { v: 'express', label: 'เร็ว', t: 'เฉพาะจุดห้ามพลาด' }, { v: 'classic', label: 'ตามแผน', t: 'ตามเวลาในแผน' }, { v: 'explorer', label: 'ครบ', t: 'รวมจุดเสริมทั้งหมด' },
]
const PEAK_AT: Record<string, string> = { gornergrat: 'gornergrat', riffelberg: 'gornergrat', 'kleine-scheidegg': 'scheidegg', murren: 'allmendhubel', allmendhubel: 'allmendhubel', oeschinensee: 'oeschinensee', rigi: 'rigi' }
const IMP: Record<Importance, string> = { must: 'ห้ามพลาด', should: 'ควรไป', optional: 'ถ้ามีเวลา' }

export default function WalkView({ id }: { id: string }) {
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
  const voice = useStore((s) => s.settings.voice)
  const [mode, setMode] = useState<Mode>(defaultMode(energy))
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null)
  const [sun, setSun] = useState(false)
  const now = useNow(60)
  const { fix } = useGeo()
  useEffect(() => { setFocusWalk(id); return () => { setFocusWalk(null); stopSpeak() } }, [id])
  const list = useMemo(() => (found ? walkPlan(found.walk, mode).list : []), [found, mode])
  const at = list.findIndex((x) => !stops[x.key])
  const pins = useMemo<Pin[]>(() => list.map((x, k) => ({ id: x.key, lat: x.s.lat, lng: x.s.lng, label: x.s.name, text: stops[x.key] ? '✓' : String(k + 1), tone: stops[x.key] ? 'done' : k === at ? 'glow' : x.s.imp === 'must' ? 'main' : 'opt', onClick: () => document.getElementById(`stop-${x.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) })), [list, stops, at])
  const legs = useMemo(() => (found ? legsOf(found.walk, list) : []), [found, list])
  const lines = useMemo<Line[]>(() => legs.filter((l) => l.m > 14 || l.kind === 'lift').map((l) => {
    const k = legs.indexOf(l)
    return { pts: l.pts, dash: l.kind !== 'path', tone: at < 0 || k < at - 1 ? 'done' : k === Math.max(0, at - 1) ? 'next' : 'todo' }
  }), [legs, at])
  const drive = useRef<{ move: (p: [number, number] | null) => void; frame: (pts: [number, number][]) => void } | null>(null)
  const [play, setPlay] = useState(false)
  useEffect(() => setPlay(false), [mode])
  const day = days.find((d) => d.cid === found?.day.n)
  const live = !!day && tripStatus(now).day?.n === day.n
  const next = at >= 0 ? list[at] : undefined
  const sunMs = day && next ? (live ? now : zEpoch(day.date, next.s.at, next.s.at < '04:00')) : 0
  const sp = next && sunMs ? sunPos(sunMs, next.s.lat, next.s.lng) : null
  const rays = useMemo<[number, number, number, string][] | undefined>(() => (sun && sp && sp.alt > -1 && next ? [[next.s.lat, next.s.lng, sp.az, '#ff9d2e']] : undefined), [sun, sp?.az, sp?.alt, next?.key])
  if (!found || !day) return <Page title="ไม่พบเส้นทาง" fallback="trip"><Empty icon={MapPin} title="ไม่พบเส้นทางเดินนี้" text="เลือกใหม่จากหน้าทริป" action={<button className="btn btn-main" onClick={() => go('trip')}>ไปหน้าทริป</button>} /></Page>
  const { walk } = found
  const plan = walkPlan(walk, mode)
  const done = list.length - list.filter((x) => !stops[x.key]).length
  const me = fix && Date.now() - fix.ts < 300_000 ? fix : null
  const reset = () => setState((s) => { const st = { ...s.stops }; list.forEach((x) => delete st[x.key]); return { ...s, stops: st } })
  return (
    <Page title={walk.title} sub={`วันที่ ${day.n} · ${walk.subtitle}`} fallback={`day/${day.n}--walk`}>
      <LeafMap pins={pins} lines={lines} drive={drive} sheets={[WALK_MAP[walk.id]]} fitKey={`${walk.id}:${mode}:${play ? 1 : 0}`} focus={focus} me={me} rays={rays} className="h-[38dvh] min-h-64 w-full rounded-card" />
      {play && <WalkPlayer walk={walk} list={list} legs={legs} drive={drive} onEnd={() => setPlay(false)} />}
      {play ? null : next ? <NextStop n={at + 1} total={list.length} x={next} leg={at > 0 ? legs[at - 1] : undefined} live={live} gps={gps} fix={fix} relaxed={mode === 'easy'} onFocus={() => setFocus({ lat: next.s.lat, lng: next.s.lng })} /> : <div className="mt-4 rounded-card bg-ok-bg p-5 text-center"><p className="t-head">ครบทุกจุดแล้ว</p><button className="btn btn-sm mt-3" onClick={() => back(`day/${day.n}`)}>กลับไปแผนวันนี้</button></div>}

      {!play && list.length > 2 && <button className="btn mt-3 w-full" onClick={() => { setPlay(true); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><Play size={18} className="text-glow-ink" /> เล่นเส้นทางให้ดูก่อน</button>}
      <div className="mt-3"><Seg<Mode> label="ความยาวเส้นทาง" value={mode} onChange={setMode} options={MODES} /></div>
      <p className="t-note mt-1.5 text-center text-mute">{MODES.find((m) => m.v === mode)!.t}</p>

      <dl className="card mt-3 grid grid-cols-4 gap-2 p-4"><Stat k="เริ่ม" v={walk.start} /><Stat k="ถึงแล้ว" v={`${done}/${list.length}`} /><Stat k="เดิน" v={fmtM(metres(legs))} /><Stat k="เวลาเดิน" v={`${plan.minutes} นาที`} /></dl>
      <div className="card rows mt-3">
        {sp && <Toggle label="แสดงทิศแดด" sub={sp.alt > -1 ? `ทิศ${compass(sp.az)} สูง ${Math.max(0, Math.round(sp.alt))}° ${live ? 'ตอนนี้' : `เวลา ${next!.s.at}`}` : 'ดวงอาทิตย์ลับแล้ว'} on={sun} onChange={setSun} />}
        {can.geo && <Toggle label="เช็กอินอัตโนมัติ" sub="ใช้ตำแหน่งขณะเปิดแอป ไม่ส่งไปไหน" on={gps} onChange={async (v) => { if (!v) return setSetting('gps', false); toast((await enableGps((x) => setSetting('gps', x))) ? 'เปิดตำแหน่งแล้ว' : 'ยังใช้ตำแหน่งไม่ได้ ตรวจสิทธิ์ในเบราว์เซอร์') }} />}
        {gps && <Toggle label="เล่าเรื่องเมื่อถึงจุด" on={voice} onChange={(v) => setSetting('voice', v)} />}
      </div>

      {PEAK_AT[walk.id] && <div className="card rows mt-3"><Row icon={Compass} tone="glow" title="ส่องยอดเขา" sub="ยกมือถือขึ้น อ่านชื่อยอดตรงหน้า ไม่ต้องใช้เน็ต" onClick={() => go('guide/finder')} /><Row icon={MountainSnow} title="พาโนรามาวาดพร้อมชื่อ" sub="ดูก่อนไป พร้อมทิศแดด" onClick={() => go(`guide/peaks/${PEAK_AT[walk.id]}`)} /></div>}

      {walk.marks.length > 0 && <Sec title="เวลาสำคัญ"><ol className="card rows">{walk.marks.map(([t, l]) => <li key={t + l} className="flex gap-4 px-4 py-2.5"><b className="num w-12">{t}</b><span className="t-body">{l}</span></li>)}</ol></Sec>}

      <Sec title="จุดแวะ" action={done > 0 ? <button className="btn btn-sm btn-text" onClick={() => { reset(); toast('เริ่มนับใหม่แล้ว') }}><RotateCcw size={16} /> เริ่มใหม่</button> : undefined}>
        <ol className="card rows">{list.map((x, k) => <StopRow key={x.key} k={x.key} n={k + 1} s={x.s} leg={k > 0 ? legs[k - 1] : undefined} done={!!stops[x.key]} next={k === at} onFocus={() => { setFocus({ lat: x.s.lat, lng: x.s.lng }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />)}</ol>
        <div className="card mt-3"><Fold title="เปิดทั้งเส้นใน Google Maps" sub="ใช้ตอนอยากดูล่วงหน้า ระหว่างเดินกดนำทางทีละจุดจะง่ายกว่า"><div className="flex flex-wrap gap-2">{previews(walk, list).map((u, i, a) => <Ext key={u} href={u} className="btn btn-sm">{a.length > 1 ? `ช่วงที่ ${i + 1}` : 'เปิดเส้นทาง'}</Ext>)}</div></Fold></div>
      </Sec>

      {walk.story && <Sec title={walk.story.title}><div className="card p-5"><p className="t-body whitespace-pre-line">{walk.story.text}</p>{walk.story.tip && <p className="t-body mt-3 rounded-xl bg-ice p-3">{walk.story.tip}</p>}<div className="mt-3 flex items-center gap-2"><Say text={`${walk.story.title}. ${walk.story.text}`} label="ฟังเรื่องเล่า" /><span className="t-note text-mute">ฟังเรื่องเล่า</span></div></div></Sec>}
      {observe[walk.id] && <Sec title="ลองสังเกต"><p className="t-body rounded-card bg-ice p-4">{observe[walk.id]}</p></Sec>}

      {ACTIVITIES[walk.id] && <Sec title={`กิจกรรมที่ ${walk.title}`}><Activities id={walk.id} /></Sec>}
      <Sec title="ใกล้ตรงนี้"><div className="grid grid-cols-3 gap-2">{[['ห้องน้ำ', 'toilet'], ['คาเฟ่', 'cafe'], ['ร้านขายยา', 'pharmacy']].map(([t, q]) => <Ext key={q} href={gNear(`${q} ${walk.area}`, next?.s)} className="btn">{t}</Ext>)}</div><p className="t-tiny mt-3 text-mute">เส้นทึบคือทางเดินจริงจาก OpenStreetMap{legs.some((l) => l.kind === 'guess' && l.m > 14) ? ' · เส้นประคือทิศคร่าว ๆ ให้เดินตามป้ายหน้างาน' : ''}{legs.some((l) => l.kind === 'lift') ? ' · เส้นประยาวคือกระเช้า' : ''} · หน้าหนาวบางช่วงอาจปิด · เผื่อเวลาไว้แล้ว {walk.totals.buffer} นาที</p></Sec>
    </Page>
  )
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
          <button className="mt-0.5 block border-0 bg-transparent p-0 text-left" onClick={onFocus}><h2 className="t-title">{x.s.name}</h2></button>
          <p className="num t-body mt-0.5 font-semibold text-[#ffb7a5]">{m != null && m < 5000 ? `เหลือ ${fmtDist(m)} · เดิน ${walkMinutes(m, relaxed)} นาที` : legText(leg, x.s)}</p>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2">
          <Ext href={x.s.liftUrl ?? gWalk({ ...x.s, q: spot?.q })} className="btn btn-main flex-1"><Navigation size={18} /> {lift ? 'รอบกระเช้า' : 'นำทาง'}</Ext>
          <button className="btn btn-glow flex-1" onClick={() => toggleStop(x.key)}><Check size={18} /> ถึงแล้ว</button>
          <Say text={narration(x.key, x.s)} />
        </div>
        <Ext href={gPlace({ ...x.s, q: spot?.q })} className="btn mt-2 w-full"><MapPin size={18} /> ดูสถานที่ใน Google Maps</Ext>
        <p className="t-body mt-4">{x.s.note}</p>
        <StoryCard k={x.key} className="mt-4" />
        <SpotFacts k={x.key} className="mt-4 border-0 border-t border-solid border-line pt-4" />
        {cues[id]?.[+i] && <p className="t-body mt-4 rounded-2xl bg-ice p-3">{cues[id][+i]}</p>}
      </div>
    </section>
  )
}

function StopRow({ k, n, s, leg, done, next, onFocus }: { k: string; n: number; s: Stop; leg?: Leg; done: boolean; next: boolean; onFocus: () => void }) {
  const [on, setOn] = useState(false)
  const [id, i] = k.split(':')
  const spot = SPOTS[k]
  return (
    <li id={`stop-${k}`} className="scroll-mt-24">
      <div className="flex items-start gap-3 px-4 py-3.5">
        <button role="checkbox" aria-checked={done} aria-label={`ถึง ${s.name} แล้ว`} onClick={() => toggleStop(k)} className={cx('num grid h-9 w-9 shrink-0 place-items-center rounded-full border-0 font-bold', done ? 'bg-ok text-surface' : next ? 'bg-glow text-[#2a0a02]' : s.imp === 'must' ? 'bg-brand text-white' : 'bg-surface-2')}>{done ? <Check size={18} strokeWidth={3} /> : n}</button>
        <button className="flex min-w-0 flex-1 items-start gap-3 border-0 bg-transparent p-0 text-left" aria-expanded={on} onClick={() => setOn(!on)}>
          <span className="min-w-0 flex-1">
            <span className={cx('t-item block', done && 'text-mute')}>{s.name}</span>
            <span className="num t-note block text-mute">{[s.at, legText(leg, s), s.stay ? `แวะ ${s.stay} นาที` : ''].filter(Boolean).join(' · ')}</span>
            {!on && <span className="t-note mt-0.5 line-clamp-1 block">{s.imp === 'must' ? s.note : `${IMP[s.imp]} · ${s.note}`}</span>}
          </span>
          {!on && spot?.photo && <img src={img(spot.photo)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />}
        </button>
        <ChevronRight size={18} className={cx('mt-2 shrink-0 text-mute transition-transform', on && 'rotate-90')} />
      </div>
      {on && (
        <div className="rise px-4 pb-5">
          {spot?.photo && <img src={img(spot.photo)} alt="" className="par mb-3 h-44 w-full rounded-2xl object-cover" />}
          <p className="t-body">{s.note}</p>
          <StoryCard k={k} className="mt-3" />
          <SpotFacts k={k} className="mt-3" />
          {cues[id]?.[+i] && <p className="t-body mt-3 rounded-2xl bg-ice p-3">{cues[id][+i]}</p>}
          {s.lens && <p className="t-note mt-2 text-mute">เลนส์ {s.lens}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2"><button className="btn btn-sm" onClick={onFocus}><LocateFixed size={16} /> ดูบนแผนที่</button><Ext href={gPlace({ ...s, q: spot?.q })} className="btn btn-sm"><MapPin size={16} /> Google Maps</Ext><Ext href={s.liftUrl ?? gWalk({ ...s, q: spot?.q })} className="btn btn-sm"><Footprints size={16} /> {s.liftUrl ? 'รอบกระเช้า' : 'นำทาง'}</Ext><Say text={narration(k, s)} /></div>
        </div>
      )}
    </li>
  )
}
