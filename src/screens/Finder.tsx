import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Camera, CameraOff, Compass, Crosshair, MountainSnow, X } from 'lucide-react'
import { VIEWS } from '../data/peaks'
import { aim, DECLINATION, delta, marksAt, viewNear } from '../lib/aim'
import { can } from '../lib/env'
import { enableGps, useGeo } from '../lib/geo'
import { setSetting, useStore } from '../lib/store'
import { toast } from '../lib/bus'
import { go, pushLayer } from '../lib/router'
import { compass } from '../lib/sun'
import { cx, Page, Pills } from '../components/ui'

type Orient = DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number }
type Ask = { requestPermission?: () => Promise<'granted' | 'denied'> }
const FOV = 52 // degrees across the short side of the screen: a phone's main camera held upright

/**
 * Hold the phone up and read the names of the summits. Compass, tilt and position only, so it works with no signal.
 * Phone compasses are often ten degrees out: sliding the names sideways onto a summit you know fixes that for the rest.
 */
export default function FinderView() {
  const gps = useStore((s) => s.settings.gps)
  const { fix } = useGeo()
  const [pick, setPick] = useState<string>('gps')
  const [on, setOn] = useState(false)
  const [cam, setCam] = useState(false)
  const [sensor, setSensor] = useState<'wait' | 'ok' | 'none'>('wait')
  const [dir, setDir] = useState({ az: 180, up: 4 })
  const [shift, setShift] = useState(0)
  const [sel, setSel] = useState<string | null>(null)
  const [acc, setAcc] = useState<number | null>(null)
  const [w, setW] = useState(360)
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const drag = useRef<{ x: number; y: number; s: number; az: number; up: number; moved: boolean } | null>(null)
  const smooth = useRef<{ az: number; up: number } | null>(null)

  const live = gps && fix && Date.now() - fix.ts < 10 * 60_000 ? fix : null
  const near = live ? viewNear(live) : undefined
  const view = pick === 'gps' ? near : VIEWS.find((v) => v.id === pick)
  const at = pick === 'gps' ? (live ? { lat: live.lat, lng: live.lng, m: near?.m ?? live.alt ?? 900 } : null) : view!
  const marks = useMemo(() => (at ? marksAt(at, view) : []), [at?.lat, at?.lng, at?.m, view?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el); setW(el.clientWidth)
    return () => ro.disconnect()
  }, [on])

  /* ---- compass and tilt ---- */
  useEffect(() => {
    if (!on) return
    let off: number | null = null // what must be added to iOS's own angle to make it point north
    let seen = false
    let abs = false
    const read = (e: Orient) => {
      if (e.beta == null || e.gamma == null) return
      const ios = typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0
      if (e.type === 'deviceorientationabsolute') abs = true
      else if (!ios && (abs || !e.absolute)) return
      let alpha = e.alpha ?? 0
      if (ios) {
        const want = delta(360 - e.webkitCompassHeading!, alpha)
        // the compass reading is dependable while the phone is not yet upright; after that the gyroscope carries it
        if (off == null) off = want
        else if (Math.abs(e.beta) < 65) off += delta(want, off) * 0.12
        alpha += off
        if (e.webkitCompassAccuracy != null) setAcc(e.webkitCompassAccuracy)
      }
      const a = aim(alpha, e.beta, e.gamma)
      a.az = (a.az + DECLINATION + 360) % 360
      const s = smooth.current
      smooth.current = s ? { az: (s.az + delta(a.az, s.az) * 0.25 + 360) % 360, up: s.up + (a.up - s.up) * 0.25 } : a
      if (!seen) { seen = true; setSensor('ok') }
    }
    window.addEventListener('deviceorientationabsolute' as 'deviceorientation', read as EventListener)
    window.addEventListener('deviceorientation', read as EventListener)
    let raf = 0
    let last = 0
    const tick = (t: number) => { if (smooth.current && t - last > 30) { last = t; setDir({ ...smooth.current }) } raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    const t = setTimeout(() => { if (!seen) setSensor('none') }, 1800)
    return () => { cancelAnimationFrame(raf); clearTimeout(t); window.removeEventListener('deviceorientationabsolute' as 'deviceorientation', read as EventListener); window.removeEventListener('deviceorientation', read as EventListener) }
  }, [on])

  /* ---- camera behind the names ---- */
  const media = !!navigator.mediaDevices?.getUserMedia
  useEffect(() => {
    if (!cam || !on) return
    let dead = false
    let stream: MediaStream | null = null
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then((s) => {
      stream = s
      if (dead) return s.getTracks().forEach((t) => t.stop())
      if (video.current) { video.current.srcObject = s; void video.current.play().catch(() => {}) }
    }).catch(() => { setCam(false); toast('เปิดกล้องไม่ได้ ใช้แบบท้องฟ้าแทนได้') })
    return () => { dead = true; stream?.getTracks().forEach((t) => t.stop()) }
  }, [cam, on])

  const start = async () => {
    smooth.current = null
    setSensor('wait')
    try {
      const D = (globalThis as { DeviceOrientationEvent?: Ask }).DeviceOrientationEvent
      if (D?.requestPermission && (await D.requestPermission()) !== 'granted') { setSensor('none'); toast('ยังไม่ได้อนุญาตเข็มทิศ ลากด้วยนิ้วแทนได้') }
    } catch { setSensor('none') }
    if (pick === 'gps' && !live) {
      if (!(can.geo && (await enableGps((x) => setSetting('gps', x))))) { setPick(VIEWS[0].id); toast('ยังไม่รู้ตำแหน่ง เลือกจุดชมวิวเองได้') }
    }
    setOn(true)
  }
  // with no compass, begin by facing the summits instead of an empty sky
  useEffect(() => { if (on && sensor === 'none' && marks.length) { const m = marks[Math.floor(marks.length / 2)]; setDir({ az: m.az, up: 6 }) } }, [on, sensor, view?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.body.style.overflow = on ? 'hidden' : ''; return () => { document.body.style.overflow = '' } }, [on])

  // the phone's Back button leaves the finder, not the page
  useEffect(() => (on ? pushLayer(() => { setOn(false); setCam(false) }) : undefined), [on])

  const px = Math.min(w, box.current?.clientHeight ?? w) / FOV
  const az = (dir.az + shift + 360) % 360
  const down = useCallback((e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, s: shift, az: dir.az, up: dir.up, moved: false }; e.currentTarget.setPointerCapture(e.pointerId) }, [shift, dir])
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 5) d.moved = true
    if (sensor === 'ok') setShift(Math.max(-60, Math.min(60, d.s - dx / px)))
    else setDir({ az: (d.az - dx / px + 720) % 360, up: Math.max(-15, Math.min(35, d.up + (e.clientY - d.y) / px)) })
  }

  if (!on) return (
    <Page title="ส่องยอดเขา" sub="ยกมือถือขึ้นแล้วอ่านชื่อยอดตรงหน้า" fallback="guide">
      <section className="overflow-hidden rounded-card bg-[#0b3a3d] text-white">
        <svg viewBox="0 0 360 190" className="block w-full" aria-hidden="true">
          <defs><linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f6f8d" /><stop offset="1" stopColor="#f3c4a5" /></linearGradient></defs>
          <rect width="360" height="190" fill="url(#fsky)" />
          <path d="M0 150 48 98 76 118 132 52 170 104 204 78 250 126 296 90 360 140V190H0Z" fill="#eef6f8" /><path d="M132 52 150 104 138 96 128 122 116 92ZM204 78 216 108 206 104 198 118ZM296 90 306 116 296 112Z" fill="#7fa9b8" opacity=".7" /><path d="M0 172 70 150 150 168 230 146 360 170V190H0Z" fill="#0b3a3d" />
          <rect x="92" y="18" width="104" height="152" rx="15" fill="none" stroke="#fff" strokeWidth="4" /><path d="M132 52V38" stroke="#ff6b4a" strokeWidth="2.5" /><circle cx="132" cy="52" r="5" fill="#ff6b4a" /><rect x="102" y="24" width="62" height="17" rx="8.500" fill="#ff6b4a" /><path d="M110 32.500h46" stroke="#2a0a02" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <div className="p-5"><p className="t-body">ใช้เข็มทิศกับ GPS ในเครื่อง ไม่ต้องมีเน็ต ชื่อและความสูงมาจากข้อมูลยอดเขาในแอป</p><button className="btn btn-glow mt-4 w-full" onClick={() => void start()}><Compass size={19} /> เริ่มส่อง</button></div>
      </section>
      <h2 className="t-item mb-2 mt-6">เรายืนอยู่ที่</h2>
      <Pills<string> label="ตำแหน่ง" value={pick} onChange={setPick} options={[{ v: 'gps', label: near ? `GPS · ${near.name}` : 'ตาม GPS' }, ...VIEWS.map((v) => ({ v: v.id, label: v.name }))]} />
      <ol className="t-body mt-5 space-y-3">
        {['ถอยห่างจากราวเหล็กและรถไฟ แล้วหมุนมือถือเป็นเลขแปดสองสามรอบ เข็มทิศจะตรงขึ้น', 'ยกมือถือตั้งตรงเหมือนถ่ายรูป หันช้า ๆ', 'ชื่อไม่ตรงยอด ให้ใช้นิ้วเลื่อนชื่อไปทับยอดที่รู้จักหนึ่งลูก ที่เหลือจะตรงตาม'].map((t, i) => <li key={t} className="flex gap-3"><span className="num grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 font-bold">{i + 1}</span><span>{t}</span></li>)}
      </ol>
      <button className="btn mt-5 w-full" onClick={() => go('guide/peaks')}><MountainSnow size={18} /> ดูพาโนรามาวาดแทน</button>
    </Page>
  )

  const h = box.current?.clientHeight ?? 640
  const shown = marks.map((m) => ({ ...m, x: w / 2 + delta(m.az, az) * px, y: h / 2 - (m.up - dir.up) * px })).filter((m) => m.x > -60 && m.x < w + 60)
  // names in up to four rows so close summits stay readable
  const ends = [-999, -999, -999, -999]
  const placed = [...shown].sort((a, b) => a.x - b.x).map((m) => { const nw = m.name.length * 7.6 + 26; const r0 = ends.findIndex((e) => m.x - nw / 2 > e + 4); const r = r0 < 0 ? 3 : r0; ends[r] = m.x + nw / 2; return { ...m, r } })
  const mid = placed.length ? placed.reduce((a, b) => (Math.abs(b.x - w / 2) < Math.abs(a.x - w / 2) ? b : a)) : null
  const cur = marks.find((m) => m.name === sel) ?? (mid && Math.abs(mid.x - w / 2) < w * 0.22 ? mid : null)
  const nearest = marks.length ? marks.reduce((a, b) => (Math.abs(delta(b.az, az)) < Math.abs(delta(a.az, az)) ? b : a)) : null
  return (
    <div className="fixed inset-0 z-[65] overflow-hidden bg-[#0b2a38] text-white" role="dialog" aria-modal="true" aria-label="ส่องยอดเขา">
      <div ref={box} className="absolute inset-0 touch-none select-none" onPointerDown={down} onPointerMove={move} onPointerUp={() => { if (!drag.current?.moved) setSel(null); drag.current = null }} onPointerCancel={() => { drag.current = null }}>
        {cam ? <video ref={video} playsInline muted className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0" style={{ background: `linear-gradient(#17475f, #6fa3b8 ${Math.max(5, Math.min(95, (h / 2 + dir.up * px) / h * 100))}%, #123b3f ${Math.max(6, Math.min(96, (h / 2 + dir.up * px) / h * 100 + 0.6))}%)` }} />}
        <svg width={w} height={h} className="absolute inset-0" aria-hidden="true">
          {!cam && <Ridge marks={marks} az={az} px={px} w={w} h={h} up={dir.up} />}
          {placed.map((m) => { const y = Math.max(150 + m.r * 34, Math.min(h - 250, m.y)); const top = 112 + m.r * 34; return <g key={m.name}><path d={`M${m.x} ${top}V${y}`} stroke="#fff" strokeWidth={cur?.name === m.name ? 2.5 : 1.2} opacity={cur?.name === m.name ? 1 : 0.75} /><circle cx={m.x} cy={y} r={cur?.name === m.name ? 6 : 4} fill={cur?.name === m.name ? '#ff6b4a' : '#fff'} /></g> })}
        </svg>
        {placed.map((m) => <button key={m.name} onPointerDown={(e) => e.stopPropagation()} onClick={() => setSel(m.name)} className={cx('absolute flex h-8 -translate-x-1/2 items-center whitespace-nowrap rounded-full border-0 px-3 text-[0.875rem] font-semibold shadow', cur?.name === m.name ? 'z-10 bg-glow text-[#2a0a02]' : 'bg-white/92 text-[#0b2225]')} style={{ left: m.x, top: 84 + m.r * 34 }}>{m.name}</button>)}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-[#04181a]/80 to-transparent pb-8 pad-top">
        <div className="flex items-center gap-1 px-2 py-1.5"><button className="icon-btn pointer-events-auto bg-black/30" aria-label="ปิด" onClick={() => { setOn(false); setCam(false) }}><X size={22} /></button>
          <p className="min-w-0 flex-1 text-center"><b className="num text-[1.1875rem]">{compass(az)} {Math.round(az) % 360}°</b><span className="t-tiny block text-white/85">{view ? `จาก ${view.name}` : live ? `จากตำแหน่งเรา ${live.alt ? `${Math.round(live.alt).toLocaleString()} ม.` : ''}` : ''}</span></p>
          {media ? <button className="icon-btn pointer-events-auto bg-black/30" aria-label={cam ? 'ปิดกล้อง' : 'เปิดกล้อง'} aria-pressed={cam} onClick={() => setCam(!cam)}>{cam ? <CameraOff size={20} /> : <Camera size={20} />}</button> : <span className="w-11" />}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 px-3 pb-3 pad-bottom">
        <div className="mx-auto mb-2 max-w-md rounded-card bg-bg p-4 text-ink" aria-live="polite">
          {cur ? <><h2 className="t-title">{cur.name}</h2><p className="num t-body text-mute">{cur.m.toLocaleString()} ม. · ห่าง {(cur.d / 1000).toFixed(cur.d < 20000 ? 1 : 0)} กม. · ทิศ{compass(cur.az)}{at && cur.m > at.m ? ` · สูงกว่าเรา ${Math.round(cur.m - at.m).toLocaleString()} ม.` : ''}</p></>
            : nearest ? <><h2 className="t-head">หัน{delta(nearest.az, az) > 0 ? 'ขวา' : 'ซ้าย'}อีก {Math.abs(Math.round(delta(nearest.az, az)))}°</h2><p className="t-body text-mute">จะเจอ {nearest.name} {nearest.m.toLocaleString()} ม.</p></>
            : <><h2 className="t-head">แถวนี้ไม่มียอดที่แอปรู้จัก</h2><p className="t-body text-mute">ข้อมูลครอบคลุมแนว Alps ตามเส้นทางของเรา</p></>}
          <p className="t-tiny mt-2 text-mute">{sensor === 'none' ? 'เครื่องนี้ไม่ให้ใช้เข็มทิศ ลากซ้ายขวาเพื่อหันแทน' : `ชื่อไม่ตรงให้เลื่อนไปทับยอดที่รู้จัก${acc && acc > 15 ? ` · เข็มทิศคลาดได้ ${Math.round(acc)}° หมุนเครื่องเป็นเลขแปด` : ''}`}{!view && marks.length > 0 ? ' · นอกจุดชมวิว ยอดอาจถูกเขาใกล้บัง' : ''}</p>
          {Math.abs(shift) > 0.5 && <button className="btn btn-sm mt-2" onClick={() => setShift(0)}><Crosshair size={16} /> เลิกปรับ ({shift > 0 ? '+' : ''}{Math.round(shift)}°)</button>}
        </div>
      </div>
    </div>
  )
}

/** With the camera off, a simple skyline drawn from the same angles. */
function Ridge({ marks, az, px, w, h, up }: { marks: { name: string; az: number; up: number; d: number }[]; az: number; px: number; w: number; h: number; up: number }) {
  const pts: string[] = []
  for (let x = -20; x <= w + 20; x += 8) {
    const a = az + (x - w / 2) / px
    let top = 0.6 + 0.5 * Math.sin(a * 0.9) + 0.35 * Math.sin(a * 2.3)
    for (const m of marks) { const half = Math.min(15, Math.max(3.5, 55000 / m.d + 2)); const k = 1 - Math.abs(delta(a, m.az)) / half; if (k > 0) top = Math.max(top, m.up * Math.pow(k, 0.85)) }
    pts.push(`${x},${(h / 2 - (top - up) * px).toFixed(1)}`)
  }
  return <polygon points={`-20,${h * 3} ${pts.join(' ')} ${w + 20},${h * 3}`} fill="#e9f3f6" opacity=".9" />
}
