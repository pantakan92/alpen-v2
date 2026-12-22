import { useEffect, useMemo, useRef, useState } from 'react'
import { PEAKS, VIEWS, type View } from '../data/peaks'
import { distance } from '../lib/geo'
import { useDays } from '../lib/days'
import { compass, sunPos } from '../lib/sun'
import { zEpoch } from '../lib/time'
import { skyColor } from '../components/DaySky'
import { cx, Page, Pills, Sec } from '../components/ui'

const PX = 6.4 // pixels per degree
const H = 300
const R = 6371000

/** Direction, distance and height above the horizon (earth curvature and refraction included). */
function sight(v: View, name: string) {
  const [lat, lng, m] = PEAKS[name]
  const r = Math.PI / 180
  const d = distance(v, { lat, lng })
  const dl = (lng - v.lng) * r
  const y = Math.sin(dl) * Math.cos(lat * r)
  const x = Math.cos(v.lat * r) * Math.sin(lat * r) - Math.sin(v.lat * r) * Math.cos(lat * r) * Math.cos(dl)
  let az = (Math.atan2(y, x) / r + 360) % 360
  if (az < v.from - 5) az += 360
  const up = Math.atan2(m - v.m - (d * d * 0.87) / (2 * R), d) / r
  return { name, m, d, az, up }
}
const wobble = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + Math.sin(i * 4.1 + k * 3.7) * 0.5

export default function PeaksView({ id }: { id?: string }) {
  const [vid, setVid] = useState(VIEWS.find((v) => v.id === id)?.id ?? VIEWS[0].id)
  const v = VIEWS.find((x) => x.id === vid)!
  const days = useDays()
  const day = days.find((d) => (d.cid ?? d.n) === v.cid)!
  const [h, setH] = useState(0)
  const at = zEpoch(day.date, v.hour) + h * 3600000
  const box = useRef<HTMLDivElement>(null)
  const list = useMemo(() => v.peaks.map((n) => sight(v, n)).sort((a, b) => a.az - b.az), [v])
  const [sel, setSel] = useState(0)
  const w = (v.to - v.from) * PX
  const top = Math.max(6, ...list.map((p) => p.up))
  const X = (az: number) => (az - v.from) * PX
  const Y = (up: number) => 232 - (up / top) * 128
  const sun = sunPos(at, v.lat, v.lng)
  const sunAz = sun.az < v.from - 5 ? sun.az + 360 : sun.az

  const go = (i: number, smooth = true) => {
    setSel(i)
    const el = box.current
    if (el) el.scrollTo({ left: X(list[i].az) - el.clientWidth / 2, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
  }
  const star = ({ gornergrat: 'Matterhorn', scheidegg: 'Mönch', allmendhubel: 'Mönch', oeschinensee: 'Blüemlisalphorn', rigi: 'Titlis' } as Record<string, string>)[v.id]
  useEffect(() => { setH(0); go(Math.max(0, list.findIndex((p) => p.name === star)), false) // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vid])

  // ridge: every summit is a jagged triangle, near ones wider; the skyline is the highest of them at each step
  const line = useMemo(() => {
    const out: [number, number][] = []
    for (let x = -40; x <= w + 40; x += 5) {
      const az = v.from + x / PX
      let up = top * (0.27 + 0.05 * wobble(Math.round(x / 5), 1) + 0.09 * Math.sin(x / 47) + 0.06 * Math.sin(x / 19 + 2))
      for (const p of list) {
        const half = Math.min(17, Math.max(4.5, 62000 / p.d + 3)) * (0.72 + 0.28 * Math.abs(wobble(p.m, 2)))
        const k = 1 - Math.abs(az - p.az) / half
        if (k > 0) up = Math.max(up, p.up * Math.pow(k, 0.86) + (k < 0.93 ? wobble(Math.round(x / 5), p.m % 7) * 0.085 * top * (1.1 - k) : 0))
      }
      out.push([x, Y(up)])
    }
    for (const p of list) out.push([X(p.az), Y(p.up)])
    return out.sort((a, b) => a[0] - b[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v])
  const near = useMemo(() => Array.from({ length: Math.ceil(w / 24) + 4 }, (_, i) => `${i * 24 - 40},${(254 + wobble(i, 5) * 12).toFixed(1)}`).join(' '), [w])
  const cur = list[Math.min(sel, list.length - 1)]
  const rows = useMemo(() => { // stagger names so close summits stay readable
    const last = [-999, -999, -999]
    return list.map((p) => { const need = p.name.length * 7.4 + 14; const r = last.findIndex((e) => X(p.az) - need / 2 > e); const k = r < 0 ? 2 : r; last[k] = X(p.az) + need / 2; return k })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list])
  return (
    <Page title="ยอดเขาชื่ออะไร" sub="เลื่อนซ้ายขวาเหมือนหันมองรอบตัว" fallback="guide">
      <Pills<string> label="จุดชมวิว" value={vid} onChange={setVid} options={VIEWS.map((x) => ({ v: x.id, label: x.name }))} />
      <div className="relative -mx-4 mt-2">
        <div ref={box} className="overflow-x-auto overscroll-x-contain" style={{ scrollbarWidth: 'none' }} tabIndex={0} role="group" aria-label={`พาโนรามาจาก ${v.name}`}>
          <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} className="block">
            <defs>
              <linearGradient id="pk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={skyColor(sun.alt + 14)} /><stop offset=".8" stopColor={skyColor(sun.alt)} /></linearGradient>
              <linearGradient id="pk-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sun.alt < 5 && sun.alt > -3 ? '#ffb79a' : sun.alt <= -3 ? '#8fb0c2' : '#ffffff'} /><stop offset=".55" stopColor={sun.alt <= -3 ? '#48708a' : '#a9c8d4'} /><stop offset="1" stopColor="#5f8b9b" /></linearGradient>
            </defs>
            <rect width={w} height={H} fill="url(#pk-sky)" />
            {sun.alt > -2 && sunAz > v.from - 3 && sunAz < v.to + 3 && <g><circle cx={X(sunAz)} cy={Math.max(26, Y(sun.alt))} r="34" fill="#fff3cf" opacity=".35" /><circle cx={X(sunAz)} cy={Math.max(26, Y(sun.alt))} r="14" fill="#fff3cf" /></g>}
            <polygon points={`-40,${H} ${line.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')} ${w + 40},${H}`} fill="url(#pk-snow)" />
            {list.map((p) => { const x = X(p.az), y = Y(p.up), b = Math.min(236, y + 74), k = wobble(p.m, 3) * 6; return <polygon key={p.name} points={`${x},${y} ${x + 9},${y + 22} ${x + 6 + k},${y + 34} ${x + 20},${b - 12} ${x + 26},${b} ${x + 7},${b - 16} ${x - 3 + k / 2},${b - 26} ${x + 1},${y + 24}`} fill="#4d7a8c" opacity=".42" /> })}
            <polygon points={`-40,${H} ${near} ${w + 60},${H}`} fill="#0b3a3d" />
            {list.map((p, i) => {
              const y = 26 + rows[i] * 25
              const on = i === sel
              return (
                <g key={p.name} onClick={() => go(i)} style={{ cursor: 'pointer' }}>
                  <path d={`M${X(p.az)} ${y + 6}V${Y(p.up) - 4}`} stroke={on ? '#b8371a' : '#0b2225'} strokeWidth={on ? 2.2 : 1} opacity={on ? 1 : 0.5} />
                  <circle cx={X(p.az)} cy={Y(p.up) - 2} r={on ? 4.5 : 3} fill={on ? '#ff6b4a' : '#0b2225'} />
                  <rect x={X(p.az) - p.name.length * 3.7 - 8} y={y - 15} width={p.name.length * 7.4 + 16} height="22" rx="11" fill={on ? '#ff6b4a' : '#ffffff'} opacity={on ? 1 : 0.88} />
                  <text x={X(p.az)} y={y + 0.5} textAnchor="middle" fontSize="13" fontWeight="650" fill={on ? '#2a0a02' : '#0b2225'} style={{ fontStretch: '88%' }}>{p.name}</text>
                </g>
              )
            })}
            {Array.from({ length: 9 }, (_, i) => i * 45).filter((a) => a >= v.from && a <= v.to).map((a) => <g key={a}><path d={`M${X(a)} 268v8`} stroke="#fff" strokeWidth="1.5" /><text x={X(a)} y="291" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff">{compass(a)}</text></g>)}
          </svg>
        </div>
      </div>
      <section className="card mt-3 p-5">
        <h2 className="t-title">{cur.name}</h2>
        <p className="num t-body text-mute">{cur.m.toLocaleString()} ม. · ห่าง {(cur.d / 1000).toFixed(cur.d < 20000 ? 1 : 0)} กม. · ทิศ{compass(cur.az)} · สูงกว่าเรา {Math.max(0, cur.m - v.m).toLocaleString()} ม.</p>
        <label className="mt-4 block"><span className="t-note flex justify-between"><span>แดดตอน <b className="num">{new Intl.DateTimeFormat('th-TH', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at)}</b> วันที่ {day.dateTh}</span><span className="text-mute">{sun.alt > -0.8 ? `ทิศ${compass(sun.az)}` : 'ลับแล้ว'}</span></span>
          <input type="range" min={-4} max={6} step={0.25} value={h} onChange={(e) => setH(+e.target.value)} className="mt-1 h-11 w-full accent-[#ff6b4a]" aria-label="เลื่อนเวลาเพื่อดูตำแหน่งดวงอาทิตย์" /></label>
      </section>
      <p className="t-body mt-3 rounded-card bg-ice p-4">{v.tip}</p>
      <Sec title="จากซ้ายไปขวา"><ol className="card rows">{list.map((p, i) => <li key={p.name}><button className={cx('flex w-full items-center gap-3 border-0 bg-transparent px-4 py-3 text-left', i === sel && 'bg-surface-2')} onClick={() => { go(i); window.scrollTo({ top: 0, behavior: 'smooth' }) }}><span className="t-item flex-1">{p.name}</span><span className="num t-note text-mute">{p.m.toLocaleString()} ม. · {Math.round(p.d / 1000)} กม.</span></button></li>)}</ol></Sec>
      <p className="t-tiny mt-3 text-mute">ทิศและความสูงคำนวณจากพิกัดจริง (Wikidata) รูปทรงสันเขาวาดคร่าว ๆ ยอดไกลอาจถูกเขาใกล้บัง</p>
    </Page>
  )
}
