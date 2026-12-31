import { useMemo, useState } from 'react'
import { BedDouble, Footprints, LocateFixed, MapPin, Navigation, Toilet } from 'lucide-react'
import { DAYS } from '../data'
import { EXPLORE } from '../data/explore'
import { DAY_ROUTES, STATIONS, STAYS, stayById } from '../data/places'
import { MAPS, WALK_MAP } from '../data/maps'
import { useNow } from '../lib/clock'
import { datesNow, useDays } from '../lib/days'
import { todayView, tripStatus } from '../lib/engine'
import { can } from '../lib/env'
import { distance, enableGps, fmtDist, freshFix, useGeo, walkMinutes } from '../lib/geo'
import { legsOf } from '../lib/path'
import { gTransitHere } from '../lib/links'
import { setSetting, useStore } from '../lib/store'
import { go } from '../lib/router'
import { open, toast } from '../lib/bus'
import LeafMap, { type Line, type Pin } from '../components/LeafMap'
import Relief from '../components/Relief'
import TopBar from '../components/TopBar'
import { Pills, Row, Sec, Seg } from '../components/ui'

const NAMES: Record<string, string> = { luzern: 'Luzern', zurich: 'Zürich เมืองเก่า', bern: 'Bern เมืองเก่า', 'bern-east': 'Bern Rosengarten', zermatt: 'Zermatt', gornergrat: 'Gornergrat', riffelberg: 'Riffelberg', eguisheim: 'Eguisheim', colmar: 'Colmar', kandersteg: 'Kandersteg', oeschinensee: 'Oeschinensee', blausee: 'Blausee', grindelwald: 'Grindelwald', scheidegg: 'Kleine Scheidegg', wengen: 'Wengen', interlaken: 'Interlaken', lauterbrunnen: 'Lauterbrunnen', murren: 'Mürren', gimmelwald: 'Gimmelwald', iseltwald: 'Iseltwald', unterseen: 'Unterseen', sulwald: 'Sulwald', thun: 'Thun' }
const ORDER = Object.keys(NAMES)
const inside = (k: string, p: { lat: number; lng: number }) => { const [[s, w], [n, e]] = MAPS[k].bounds; return p.lat >= s && p.lat <= n && p.lng >= w && p.lng <= e }
const WALKS = [...DAYS.flatMap((d) => d.walks.map((w) => ({ w, cid: d.n }))), ...EXPLORE.map((x) => ({ w: x.walk, cid: x.day }))]
/** node on the relief map → street map */
const NODE: Record<string, string> = { Bern: 'bern', Interlaken: 'interlaken', Luzern: 'luzern', Colmar: 'colmar', Zermatt: 'zermatt', Gimmelwald: 'gimmelwald', Iseltwald: 'iseltwald', Mürren: 'murren', Gornergrat: 'gornergrat', Eguisheim: 'eguisheim', Kandersteg: 'kandersteg', Oeschinensee: 'oeschinensee', Blausee: 'blausee', Grindelwald: 'grindelwald', 'Kleine Scheidegg': 'scheidegg', Wengen: 'wengen', Lauterbrunnen: 'lauterbrunnen', Thun: 'thun', Sulwald: 'sulwald' }

export default function MapScreen() {
  const now = useNow(60)
  const days = useDays()
  const s = useStore((x) => x)
  const st = tripStatus(now)
  const cur = st.day ? todayView(st.day, now, s).current : undefined
  const here = cur?.walkId ? WALK_MAP[cur.walkId] : st.day ? { bern: 'bern', interlaken: 'interlaken' }[st.day.stayId] : undefined
  const [view, setView] = useState<'trip' | 'town'>(here ? 'town' : 'trip')
  const [cid, setCid] = useState(st.day?.cid ?? 0)
  const [town, setTown] = useState(here ?? 'bern')
  const { fix, error } = useGeo()
  const gps = s.settings.gps
  const me = gps && fix && Date.now() - fix.ts < 300_000 ? fix : null
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null)

  const walks = WALKS.filter(({ w }) => WALK_MAP[w.id] === town)
  const [wi, setWi] = useState(0)
  const walk = walks[Math.min(wi, walks.length - 1)]
  const pins = useMemo<Pin[]>(() => {
    const out: Pin[] = []
    walk?.w.stops.forEach((p, i) => out.push({ id: `${walk.w.id}:${i}`, lat: p.lat, lng: p.lng, label: `${i + 1}. ${p.name}`, text: s.stops[`${walk.w.id}:${i}`] ? '✓' : String(i + 1), tone: s.stops[`${walk.w.id}:${i}`] ? 'done' : p.imp === 'must' ? 'main' : 'opt' }))
    STATIONS.filter((x) => inside(town, x)).forEach((x) => out.push({ id: x.id, lat: x.lat, lng: x.lng, label: `สถานี ${x.name}`, text: 'S', tone: 'way' }))
    STAYS.filter((x) => inside(town, x)).forEach((x) => out.push({ id: x.id, lat: x.lat, lng: x.lng, label: `ที่พัก ${x.name}`, text: 'H', tone: 'home' }))
    return out
  }, [town, walk, s.stops])
  const lines = useMemo<Line[]>(() => (walk ? legsOf(walk.w, walk.w.stops.map((_, i) => ({ i }))).filter((l) => l.m > 14 || l.kind === 'lift').map((l) => ({ pts: l.pts, tone: 'todo' as const, dash: l.kind !== 'path' })) : []), [walk])
  const day = cid ? days.find((d) => d.cid === cid) : undefined
  const locate = async () => {
    if (!can.geo) return toast('ตัวอย่างนี้อ่านตำแหน่งไม่ได้ ใช้ได้ในแอปจริง')
    if (!gps && !(await enableGps((v) => setSetting('gps', v)))) return toast('ยังใช้ตำแหน่งไม่ได้ ตรวจสิทธิ์ในเบราว์เซอร์')
    if (fix) {
      const k = ORDER.find((x) => inside(x, fix))
      if (k) { setTown(k); setView('town') }
      setFocus({ lat: fix.lat, lng: fix.lng })
      if (!k) toast('ยังอยู่นอกแผนที่ที่บันทึกไว้')
    }
  }
  const stay = stayById((st.day ?? days[0]).stayId)
  const near = freshFix(fix) ? STATIONS.map((x) => ({ x, m: distance(fix, x) })).sort((a, b) => a.m - b.m)[0] : null
  return (
    <>
      <TopBar title="แผนที่" sub="18 เมืองบันทึกไว้แล้ว ใช้ได้ไม่ต้องมีเน็ต" />
      <div className="mx-auto max-w-2xl px-4">
        <Seg<'trip' | 'town'> label="มุมมอง" value={view} onChange={setView} options={[{ v: 'trip', label: 'ทั้งทริป' }, { v: 'town', label: 'ในเมือง' }]} />
        {view === 'trip' ? (
          <>
            <div className="mt-2"><Pills<number> label="เลือกวัน" value={cid} onChange={setCid} options={[{ v: 0, label: 'ทุกวัน' }, ...days.map((d) => ({ v: d.cid ?? d.n, label: `วัน ${d.n}` }))]} /></div>
            <Relief key={cid} cid={cid || undefined} ratio={cid ? 0.86 : undefined} className="fade-in mt-2 w-full rounded-card" onPick={(n) => { if (NODE[n]) { setTown(NODE[n]); setWi(0); setView('town'); window.scrollTo({ top: 0 }) } }} />
            <p className="t-tiny mt-1.5 text-mute">แตะชื่อเมืองเพื่อดูแผนที่ถนน · ภาพภูมิประเทศ © swisstopo · เส้นเชื่อมจุดแสดงลำดับ ไม่ใช่แนวราง</p>
            {day && <Sec title={day.title} note={DAY_ROUTES[cid].join(' → ')}><button className="btn btn-main w-full" onClick={() => go(`day/${day.n}`)}>ดูแผนวันที่ {day.n}</button></Sec>}
          </>
        ) : (
          <>
            <div className="mt-2"><Pills<string> label="เลือกเมือง" value={town} onChange={(v) => { setTown(v); setWi(0); setFocus(null) }} options={ORDER.map((k) => ({ v: k, label: NAMES[k] }))} /></div>
            <LeafMap pins={pins} lines={lines} sheets={[town]} me={me} focus={focus} fitKey={`${town}:${wi}`} className="mt-2 h-[52dvh] min-h-80 w-full rounded-card" />
            {walks.length > 1 && <div className="mt-2"><Pills<number> label="เลือกเส้นทางเดิน" value={wi} onChange={setWi} options={walks.map(({ w }, i) => ({ v: i, label: w.title }))} /></div>}
            <div className="card rows mt-3">
              {walk && <Row icon={Footprints} title={`เดิน ${walk.w.title}`} sub={walk.w.subtitle} onClick={() => go(`walk/${walk.w.id}`)} />}
              <Row icon={LocateFixed} title="ฉันอยู่ตรงไหน" sub={error === 'denied' ? 'ยังไม่ได้อนุญาตตำแหน่งในเบราว์เซอร์' : near ? `ใกล้สถานี ${near.x.name} ${fmtDist(near.m)} เดิน ${walkMinutes(near.m)} นาที` : can.geo ? 'ใช้ตำแหน่งขณะเปิดแอป' : 'ใช้ได้ในแอปจริง'} onClick={() => void locate()} />
            </div>
          </>
        )}
        <Sec title="ไปเร็ว ๆ"><div className="card rows">
          <Row icon={BedDouble} title={`กลับที่พัก ${stay.name}`} sub="รอบรถถัดไปและรอบสุดท้ายคืนนี้" onClick={() => open({ kind: 'home' })} />
          <Row icon={Toilet} title="รอบตัวฉัน" sub="ห้องน้ำ ที่อุ่น ของกิน ซูเปอร์ ใช้ได้ไม่มีเน็ต" onClick={() => open({ kind: 'near' })} />
          <Row icon={MapPin} title="กล้องสดบนเขา" sub="ดูฟ้าก่อนขึ้น" onClick={() => open({ kind: 'webcams', ids: [] })} />
        </div></Sec>
        <Sec title="สถานีใหญ่"><div className="card rows">{STATIONS.map((x) => <Row key={x.id} icon={Navigation} title={x.name} sub={datesNow(x.dates)} href={gTransitHere(x.name)} />)}</div></Sec>
      </div>
    </>
  )
}
