import { useEffect, useRef, useState } from 'react'
import { ImageDown, Map as MapIcon, Pause, Play } from 'lucide-react'
import type { Day } from '../data'
import { altAt, altPath } from '../lib/profile'
import { savePoster } from '../lib/poster'
import { fmtClock, zEpoch } from '../lib/time'
import { fxFor, VIEW_PLACE, wmo } from '../lib/weather'
import { whereAt } from '../lib/where'
import DaySky from './DaySky'
import Relief from './Relief'
import Scene from './Scene'
import { cx } from './ui'
import { useBoard } from './WeatherBits'

/** The day as a small film: drag or play, and the light, the place on the map and the altitude follow. */
export default function DayStory({ day, now }: { day: Day; now?: number }) {
  const { board } = useBoard()
  const from = zEpoch(day.date, day.n === 1 ? '08:00' : '06:00')
  const to = zEpoch(day.date, day.n === 6 ? '23:59' : '22:00')
  const [t, setT] = useState(() => (now && now > from && now < to ? now : zEpoch(day.date, ({ 1: '14:40', 2: '11:20', 3: '16:50', 4: '11:40', 5: '11:30', 6: '08:50', 7: '10:58' } as Record<number, string>)[day.cid ?? day.n])))
  const [play, setPlay] = useState(false)
  const [map, setMap] = useState(false)
  const last = useRef(0)
  useEffect(() => {
    if (!play) return
    let raf = 0
    last.current = performance.now()
    const tick = (x: number) => {
      const step = Math.min(80, x - last.current)
      if (step > 32) { last.current = x; setT((v) => { const n = v + step * 1500; if (n >= to) { setPlay(false); return to } return n }) }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [play, to])
  const fx = fxFor(board, VIEW_PLACE[day.cid ?? day.n], day.date)
  const w = whereAt(day, t)
  const alt = Math.round(altAt(altPath(day), t) / 10) * 10
  return (
    <section>
      <Scene day={day} at={Math.round(t / 240000) * 240000} fx={fx} live id="story" vt={`day-${day.n}`} className="h-[23rem] rounded-b-[1.75rem] text-white">
        <div className="hero-top absolute inset-x-0 top-0 bg-gradient-to-b from-[#04181a]/80 via-[#04181a]/45 to-transparent p-5 pb-16">
          <p className="flex items-end justify-between gap-3"><span className="clock text-[3rem]">{fmtClock(t)}</span><span className="num t-note text-right font-semibold">{alt.toLocaleString()} ม.{fx ? <><br />{wmo(fx.code).th} {fx.lo}° ถึง {fx.hi}°</> : null}</span></p>
          <h2 className="t-head mt-1.5 line-clamp-2">{w.ev?.title}</h2>
        </div>
      </Scene>
      <div className="mt-3 flex items-center gap-3 px-4">
        <button className="btn btn-glow h-12 w-12 shrink-0 !rounded-full !p-0" aria-label={play ? 'หยุด' : 'เล่นทั้งวัน'} onClick={() => { if (!play && t >= to - 60000) setT(from); setPlay(!play) }}>{play ? <Pause size={20} /> : <Play size={20} />}</button>
        <input type="range" min={from} max={to} step={60000} value={t} onChange={(e) => { setPlay(false); setT(+e.target.value) }} className="h-12 min-w-0 flex-1 accent-[#ff6b4a]" aria-label="เลื่อนดูเวลาของวัน" aria-valuetext={`${fmtClock(t)} ${w.ev?.title ?? ''}`} />
        <button className={cx('icon-btn shrink-0', map ? 'bg-brand text-white' : 'bg-surface-2')} aria-label="ดูตำแหน่งบนแผนที่" aria-pressed={map} onClick={() => setMap(!map)}><MapIcon size={20} /></button>
        <button className="icon-btn shrink-0 bg-surface-2" aria-label="บันทึกเป็นโปสการ์ด" onClick={() => void savePoster(day)}><ImageDown size={20} /></button>
      </div>
      <div className="px-4"><DaySky day={day} now={t} className="mt-3" />
      {map && <Relief cid={day.cid} ratio={1.35} dot={w} className="rise mt-3 w-full rounded-card" />}</div>
    </section>
  )
}
