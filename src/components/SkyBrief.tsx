import { Camera, CloudSun, Shirt, Video } from 'lucide-react'
import type { Day } from '../data'
import { open } from '../lib/bus'
import { nowMs } from '../lib/clock'
import { skyBrief } from '../lib/skybrief'
import { useStore } from '../lib/store'
import { zParts } from '../lib/time'
import { cx, Say } from './ui'
import { fxStamp, useBoard } from './WeatherBits'

/** The day in half a minute. `head` says which day it is about. */
export default function SkyBrief({ day, head, className }: { day: Day; head: string; className?: string }) {
  const { board } = useBoard()
  const swap = useStore((s) => s.swap23)
  const b = skyBrief(board, day, swap, zParts(nowMs()).date)
  if (!b) return null
  const rows = [[CloudSun, 'ฟ้า', b.sky], [Shirt, 'แต่งตัว', b.wear], [Camera, 'ถ่ายรูป', b.photo]] as const
  return (
    <section className={cx('card overflow-hidden', className)}>
      <div className={cx('flex items-start gap-3 px-4 py-3.5', b.tone === 'ok' ? 'bg-ok-bg' : b.tone === 'warn' ? 'bg-warn-bg' : 'bg-ice')}>
        <div className="min-w-0 flex-1"><p className="t-note text-mute">{head}</p><h2 className="t-item">{b.title}</h2></div>
        <Say text={b.say} label="ฟังสรุป" className="!bg-surface" />
      </div>
      <dl className="space-y-3 px-4 py-4">
        {rows.map(([I, k, t]) => <div key={k} className="flex gap-3"><I size={20} className="mt-0.5 shrink-0 text-link" aria-hidden /><div className="min-w-0 flex-1"><dt className="t-tiny text-mute">{k}</dt><dd className="t-body">{t}</dd></div></div>)}
      </dl>
      <div className="flex flex-wrap gap-2 px-4">
        <button className="btn btn-sm" onClick={() => open({ kind: 'fx', date: day.date })}>ดูละเอียด</button>
        {b.cam && <button className="btn btn-sm" onClick={() => open({ kind: 'webcams', ids: [b.cam!] })}><Video size={16} /> กล้องสด</button>}
      </div>
      <p className="t-tiny px-4 pb-4 pt-3 text-mute">{b.note} · {fxStamp(board)}</p>
    </section>
  )
}
