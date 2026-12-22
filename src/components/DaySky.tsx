import { useMemo } from 'react'
import type { Day } from '../data'
import { altAt, altPath, highest } from '../lib/profile'
import { baseEvents } from '../lib/engine'
import { crossing, sunPos } from '../lib/sun'
import { fmtClock, zEpoch } from '../lib/time'
import { cx } from './ui'

const H = 3600000
type RGB = [number, number, number]
/** Sky colour by sun height in degrees: night, blue hour, alpenglow, low sun, day. */
const RAMP: [number, RGB][] = [[-12, [10, 32, 44]], [-7, [22, 58, 88]], [-4, [66, 100, 138]], [-1.5, [214, 128, 112]], [1, [250, 176, 132]], [5, [250, 218, 180]], [10, [205, 228, 236]], [20, [188, 220, 233]]]
export function skyColor(alt: number): string {
  if (alt <= RAMP[0][0]) return `rgb(${RAMP[0][1]})`
  for (let i = 1; i < RAMP.length; i++) {
    const [[a, ca], [b, cb]] = [RAMP[i - 1], RAMP[i]]
    if (alt <= b) return `rgb(${ca.map((v, k) => Math.round(v + ((cb[k] - v) * (alt - a)) / (b - a)))})`
  }
  return `rgb(${RAMP[RAMP.length - 1][1]})`
}

/**
 * The day in one picture: real daylight at the place we are, our altitude hour by hour as a ridge line,
 * and a marker for now.
 */
export default function DaySky({ day, now, tall, className, onPick }: { day: Day; now?: number; tall?: boolean; className?: string; onPick?: (id: string) => void }) {
  const m = useMemo(() => {
    const pts = altPath(day)
    const evs = baseEvents(day)
    const from = Math.floor((Math.min(evs[0].s, zEpoch(day.date, '07:00')) - 1) / H) * H
    const to = zEpoch(day.date, day.n === 6 ? '23:59' : '22:00')
    const x = (t: number) => ((t - from) / (to - from)) * 100
    const { lat, lng } = day.weather[0]
    const stops: string[] = []
    for (let i = 0; i <= 44; i++) {
      const t = from + ((to - from) * i) / 44
      stops.push(`${skyColor(sunPos(t, lat, lng).alt)} ${((i / 44) * 100).toFixed(1)}%`)
    }
    const top = highest(pts)
    // a flat day should look flat: the scale never zooms in below 700 m of range
    const lo = Math.min(...pts.map((p) => p.m))
    const span = Math.max(700, top.m - lo)
    const y = (alt: number) => 88 - ((alt - lo) / span) * 58
    const inside = pts.filter((p) => p.t >= from && p.t <= to)
    const line = inside.map((p) => `${x(p.t).toFixed(2)},${y(p.m).toFixed(2)}`)
    const first = `0,${y(altAt(pts, from)).toFixed(2)}`
    const last = `100,${y(altAt(pts, to)).toFixed(2)}`
    const noon = zEpoch(day.date, '12:00')
    const rise = crossing(noon - 8 * H, 8, lat, lng, -0.83, true)
    const set = crossing(noon, 8, lat, lng, -0.83, false)
    return { from, to, x, y, pts, sky: `linear-gradient(90deg, ${stops.join(',')})`, ridge: [first, ...line, last].join(' '), top, rise, set, legs: evs.filter((e) => e.depart), evs }
  }, [day])
  const inDay = now != null && now >= m.from && now <= m.to
  const nx = inDay ? m.x(now) : 0
  const tx = m.x(m.top.t)
  const h = tall ? 'h-40' : 'h-28'
  return (
    <figure className={cx('m-0', className)} aria-label={`แสงและความสูงของวัน จุดสูงสุด ${m.top.m.toLocaleString()} เมตร`}>
      <div className={cx('relative overflow-hidden rounded-card', h)} style={{ background: m.sky }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <polygon points={`0,100 ${m.ridge} 100,100`} fill="#0b3a3d" />
          {inDay && <><clipPath id={`past${day.n}`}><rect x="0" y="0" width={nx} height="100" /></clipPath><polygon points={`0,100 ${m.ridge} 100,100`} fill="#1c6a70" clipPath={`url(#past${day.n})`} /></>}
        </svg>
        {/* rides: solid ticks on the base line */}
        {m.legs.map((e) => <span key={e.id} className="absolute bottom-1.5 h-1 rounded-full bg-white/85" style={{ left: `${m.x(e.s)}%`, width: `${Math.max(1, m.x(e.e) - m.x(e.s))}%` }} />)}
        {m.top.m > 700 && (
          <span className="num absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full bg-[#0b2225]/80 px-2 py-0.5 text-[0.8125rem] font-semibold text-white" style={{ left: `${Math.min(84, Math.max(16, tx))}%`, top: `calc(${m.y(m.top.m)}% - 4px)` }}>{Math.round(m.top.m).toLocaleString()} ม.</span>
        )}
        {inDay && (
          <>
            <span className="absolute inset-y-0 w-0.5 bg-[#ff6b4a]" style={{ left: `${nx}%` }} />
            <span className="now-dot absolute h-3 w-3 -translate-x-[5px] -translate-y-1/2 rounded-full bg-[#ff6b4a] ring-2 ring-white" style={{ left: `${nx}%`, top: `${m.y(altAt(m.pts, now))}%` }} />
          </>
        )}
        {onPick && m.evs.map((e) => <button key={e.id} className="absolute inset-y-0 border-0 bg-transparent" style={{ left: `${Math.max(0, m.x(e.s))}%`, width: `${Math.max(2, m.x(Math.min(e.e, m.to)) - m.x(e.s))}%` }} aria-label={`${e.start} ${e.title}`} onClick={() => onPick(e.id)} tabIndex={-1} />)}
      </div>
      <figcaption className="num t-tiny relative mt-1 flex h-5 justify-between text-mute">
        <span>{fmtClock(m.from)}</span>
        {m.rise && <span className="absolute -translate-x-1/2" style={{ left: `max(5.9rem, ${m.x(m.rise)}%)` }}>แดดขึ้น {fmtClock(m.rise)}</span>}
        {m.set && <span className="absolute -translate-x-1/2" style={{ left: `min(100% - 5rem, ${m.x(m.set)}%)` }}>ตก {fmtClock(m.set)}</span>}
        <span>{fmtClock(m.to)}</span>
      </figcaption>
    </figure>
  )
}
