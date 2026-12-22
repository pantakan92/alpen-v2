import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import { Pause, Play, X } from 'lucide-react'
import type { Walk } from '../data'
import { SPOTS } from '../data/spots'
import { along, fmtM, type Leg } from '../lib/path'
import { cx, img } from './ui'

type Drive = MutableRefObject<{ move: (p: [number, number] | null) => void; frame: (pts: [number, number][]) => void } | null>
const HOLD = 2600

/** Walks the whole route on the map ahead of time, pausing at every stop with its picture. */
export default function WalkPlayer({ walk, list, legs, drive, onEnd }: { walk: Walk; list: { i: number; key: string }[]; legs: Leg[]; drive: Drive; onEnd: () => void }) {
  const [at, setAt] = useState(0)
  const [on, setOn] = useState(true)
  const [moving, setMoving] = useState(false)
  const bar = useRef<HTMLSpanElement>(null)
  const pos = useRef(0)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => { pos.current = 0 }, [at])
  useEffect(() => {
    const s = walk.stops[list[at].i]
    if (pos.current === 0) { drive.current?.move([s.lat, s.lng]); drive.current?.frame(legs[at]?.pts ?? [[s.lat, s.lng], [s.lat + 0.0006, s.lng + 0.0006]]) }
    if (!on) return
    const leg = legs[at]
    const run = leg && !still ? Math.min(4200, Math.max(900, leg.m * 9)) : 0
    let raf = 0
    let last = performance.now()
    const tick = (t: number) => {
      pos.current += Math.min(60, t - last)
      last = t
      const go = pos.current - HOLD
      if (go > 0 && leg && run) { setMoving(true); drive.current?.move(along(leg.pts, go / run)) }
      if (bar.current) bar.current.style.transform = `scaleX(${(at + Math.min(1, pos.current / (HOLD + run))) / list.length})`
      if (go >= run) { setMoving(false); if (at < list.length - 1) setAt(at + 1); else onEnd(); return }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, on])
  useEffect(() => () => drive.current?.move(null), [drive])

  const s = walk.stops[list[at].i]
  const x = SPOTS[list[at].key]
  const leg = legs[at]
  return (
    <section className="mt-3 overflow-hidden rounded-card bg-[#0b3a3d] text-white dark:bg-[#0f464b]" aria-label="ดูเส้นทางล่วงหน้า">
      <div className="h-1 bg-white/20"><span ref={bar} className="block h-full origin-left scale-x-0 bg-[#ff6b4a]" /></div>
      <div key={at} className="rise flex gap-4 p-4">
        {x?.photo && <img src={img(x.photo)} alt="" className="h-24 w-24 shrink-0 rounded-2xl object-cover" />}
        <div className="min-w-0 flex-1">
          <p className="num t-tiny text-white/75">จุดที่ {at + 1} จาก {list.length} · {s.at}</p>
          <h2 className="t-head line-clamp-2">{s.name}</h2>
          <p className="t-note mt-0.5 line-clamp-2 text-white/85">{moving && leg ? `${leg.kind === 'lift' ? 'นั่งกระเช้า' : `เดิน ${fmtM(leg.m)}`} ไป ${walk.stops[leg.to].name}` : (x?.see ?? s.note)}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 px-4 pb-4">
        <button className="btn btn-sm flex-1 bg-white/15 text-white" onClick={() => setOn(!on)}>{on ? <Pause size={16} /> : <Play size={16} />} {on ? 'หยุดพัก' : 'เล่นต่อ'}</button>
        <button className="btn btn-sm bg-white/15 text-white" disabled={at === 0} onClick={() => setAt(at - 1)}>ก่อนหน้า</button>
        <button className={cx('btn btn-sm bg-white/15 text-white')} onClick={() => (at < list.length - 1 ? setAt(at + 1) : onEnd())}>ถัดไป</button>
        <button className="icon-btn" aria-label="ปิดการเล่น" onClick={onEnd}><X size={20} /></button>
      </div>
    </section>
  )
}
