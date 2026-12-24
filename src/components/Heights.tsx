import { useEffect, useState } from 'react'
import { STATIONS, STATIONS_OF } from '../data/heights'
import { GRID, hourNo } from '../lib/daylight'
import { chanceTh, chanceTone, climbLine, type Climb } from '../lib/heights'
import { useDays } from '../lib/days'
import { altPath } from '../lib/profile'
import { atTh, NOW_TH, nowOf, readStations, type Now, type Reading } from '../lib/stations'
import { zEpoch } from '../lib/time'
import { cx } from './ui'
import { TONE_BG } from './WeatherBits'

const LOW = 400
const HIGH = 4600
const y = (m: number) => ((HIGH - Math.max(LOW, Math.min(HIGH, m))) / (HIGH - LOW)) * 100
const m = (n: number) => n.toLocaleString('en-US')

/**
 * A slice through the sky above the place: hours left to right, metres above the sea bottom to top, white where the models put cloud.
 * The orange line is where we are, so you can see whether our way runs through the cloud, under it or over it.
 */
export function Heights({ c, date }: { c: Climb; date: string }) {
  const day = useDays().find((d) => d.date === date)
  const ours = c.steps.some((s) => s.time)
  const [a, b] = [hourNo(c.hours[0]), hourNo(c.hours[c.hours.length - 1]) + 1]
  const x = (h: number) => ((h - a) / (b - a)) * 100
  const cells = c.hours.flatMap((h) => h.z!.map((v, i) => {
    const lo = i ? (GRID[i - 1] + GRID[i]) / 2 : LOW
    const hi = i < GRID.length - 1 ? (GRID[i] + GRID[i + 1]) / 2 : HIGH
    return { k: `${h.t}${i}`, x: x(hourNo(h)), y: y(hi), h: y(lo) - y(hi), v }
  }))
  const pts = ours && day ? altPath(day).map((p) => [(p.t - zEpoch(day.date, '00:00')) / 3_600_000, p.m]).filter(([h]) => h >= a && h <= b) : []
  return (
    <section aria-label="เมฆแต่ละความสูง">
      <p className="t-note"><b>{climbLine(c)}</b></p>
      <div className="mt-2 flex gap-2">
        <div className="relative w-9 shrink-0" aria-hidden="true">{[4000, 3000, 2000, 1000].map((v) => <span key={v} className="num t-tiny absolute right-0 -translate-y-1/2 text-mute" style={{ top: `${y(v)}%` }}>{m(v)}</span>)}</div>
        <div className="sky-cut relative h-48 min-w-0 flex-1 overflow-hidden rounded-xl" role="img" aria-label={`เมฆรายชั่วโมงที่ความสูง 400 ถึง 4,600 เมตร ${climbLine(c)}`}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="sky-cut-clouds absolute inset-0 h-full w-full">{cells.map((q) => <rect key={q.k} x={q.x} y={q.y} width={100 / (b - a)} height={q.h} fill="#fff" opacity={Math.round((q.v / 100) ** 1.3 * 96) / 100} />)}</svg>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            {[1000, 2000, 3000, 4000].map((v) => <line key={v} x1="0" x2="100" y1={y(v)} y2={y(v)} stroke="#0b2225" strokeOpacity="0.14" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            <line x1="0" x2="100" y1={y(c.top.m)} y2={y(c.top.m)} stroke="#0b2225" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
            {pts.length > 1
              ? <><polyline points={pts.map(([h, v]) => `${x(h)},${y(v)}`).join(' ')} fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /><polyline points={pts.map(([h, v]) => `${x(h)},${y(v)}`).join(' ')} fill="none" stroke="#e2431f" strokeWidth="3.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></>
              : c.steps.map((s) => <line key={s.g.id} x1="0" x2="100" y1={y(s.g.m)} y2={y(s.g.m)} stroke="#e2431f" strokeWidth="3" vectorEffect="non-scaling-stroke" />)}
          </svg>
          <span className="t-tiny absolute left-1.5 rounded bg-white/85 px-1.5 font-semibold text-[#0b2225]" style={{ top: `calc(${y(c.top.m)}% + 3px)` }}>{c.top.name}</span>
        </div>
      </div>
      <div className="relative ml-11 mt-1 h-5" aria-hidden="true">{c.hours.filter((_, i) => i % 2 === 0).map((h) => <span key={h.t} className="num t-tiny absolute -translate-x-1/2 text-mute" style={{ left: `${Math.max(3, x(hourNo(h)))}%` }}>{hourNo(h)}</span>)}</div>
      <p className="t-tiny mt-1 text-mute"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm border border-mute/50 bg-white align-middle" />ขาวคือเมฆ <span className="ml-2 mr-1 inline-block h-1 w-4 rounded-full bg-[#e2431f] align-middle" />{pts.length > 1 ? 'เส้นทางของเราวันนั้น' : 'ความสูงที่เราจะยืน'}</p>
      <dl className="mt-2 divide-y divide-line rounded-2xl bg-surface-2 px-3">
        <div className="flex items-center gap-3 py-2.5"><dt className="min-w-0 flex-1"><b className="t-note block">ทางมองไปยอด {c.top.name}</b><span className="num t-tiny block text-mute">{m(c.stand)}–{m(c.top.m)} ม.</span></dt><dd className={cx('num t-note shrink-0 rounded-full px-2.5 py-0.5 font-semibold', TONE_BG[c.up < 35 ? 'go' : c.up < 65 ? 'wait' : 'stop'])}>เมฆ {c.up}%</dd></div>
        {c.steps.map((s) => <div key={s.g.id} className="flex items-center gap-3 py-2.5"><dt className="min-w-0 flex-1"><b className="t-note block">{s.g.name}</b><span className="num t-tiny block text-mute">{m(s.g.m)} ม.{s.time && ` · ${s.time}`}</span></dt><dd className="shrink-0 text-right"><span className={cx('t-note rounded-full px-2.5 py-0.5 font-semibold', TONE_BG[chanceTone(s.p)])}>{chanceTh(s.p)}</span><span className="num t-tiny mt-0.5 block text-mute">เสี่ยงอยู่ในเมฆ {s.p}%</span></dd></div>)}
      </dl>
    </section>
  )
}

const NOW_TONE: Record<Now, 'go' | 'wait' | 'stop'> = { sun: 'go', clear: 'go', maybe: 'wait', cloud: 'stop' }
/** What the stations on the mountain measure right now, highest first. Shows nothing until one of them answers. */
export function LiveHeights({ ids, className }: { ids: string[]; className?: string }) {
  const [list, setList] = useState<Reading[] | null>(null)
  const key = ids.join()
  useEffect(() => {
    let on = true
    const load = () => void readStations(key.split(',').filter(Boolean)).then((r) => { if (on) setList(r) })
    load()
    const t = setInterval(load, 5 * 60_000)
    return () => { on = false; clearInterval(t) }
  }, [key])
  // a reading older than two hours says nothing about now
  const fresh = list?.filter((r) => Date.now() - r.at < 2 * 3_600_000) ?? []
  if (!fresh.length) return null
  return (
    <section className={cx('card px-4 py-3', className)} aria-label="สถานีวัดจริงตอนนี้">
      <p className="t-item">วัดได้จริงตอนนี้</p>
      <dl className="rows mt-1">
        {fresh.map((r) => { const n = nowOf(r); return (
          <div key={r.st.id} className="flex items-center gap-3 py-2.5">
            <dt className="min-w-0 flex-1"><b className="t-note block">{r.st.name} <span className="num font-normal text-mute">{m(r.st.m)} ม.</span></b><span className="num t-tiny block text-mute">{r.temp != null && `${Math.round(r.temp)}° · `}ชื้น {r.rh == null ? '–' : Math.round(r.rh)}%{r.gust != null && ` · กระโชก ${Math.round(r.gust)} กม./ชม.`}{r.sunHour > 0 && ` · แดด ${Math.round(r.sunHour)} นาทีใน 1 ชม.`}</span></dt>
            <dd className={cx('t-note shrink-0 rounded-full px-2.5 py-0.5 font-semibold', TONE_BG[NOW_TONE[n]])}>{NOW_TH[n]}</dd>
          </div>) })}
      </dl>
      <p className="t-tiny mt-1 text-mute">สถานี MeteoSwiss วัดทุก 10 นาที · ล่าสุด {atTh(fresh[0])} เวลาสวิส</p>
    </section>
  )
}
export const stationsNear = (regions: string[]) => [...new Set(regions.flatMap((r) => STATIONS_OF[r] ?? []))].filter((s) => STATIONS[s]).sort((p, q) => STATIONS[q].m - STATIONS[p].m)
