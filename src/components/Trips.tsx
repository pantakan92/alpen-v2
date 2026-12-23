import { useState } from 'react'
import { ChevronDown, Footprints } from 'lucide-react'
import type { Trip } from '../lib/sbb'
import { fmtDur } from '../lib/time'
import { cx, Plate } from './ui'

/** Three different things: late, reported on time, and no live report at all. */
export const Delay = ({ d }: { d: number | null }) => (d ? <b className="num text-stop dark:text-glow-ink">+{d} นาที</b> : <span className={cx('t-tiny block whitespace-nowrap', d === 0 ? 'font-semibold text-ok' : 'text-mute')}>{d === 0 ? 'ตรงเวลา' : 'ตามตาราง'}</span>)

/** One journey; opens to show every change. */
export function TripRow({ t }: { t: Trip }) {
  const [on, setOn] = useState(false)
  return (
    <li>
      <button className="flex w-full items-center gap-3 border-0 bg-transparent px-4 py-3.5 text-left" aria-expanded={on} onClick={() => setOn(!on)}>
        <span className="w-16 shrink-0"><span className="clock block text-[1.375rem]">{t.depHM}</span><Delay d={t.delay} /></span>
        <span className="min-w-0 flex-1"><span className="num t-item block">ถึง {t.arrHM}{t.arr ? ` · ${fmtDur((t.arr - t.dep) / 60000)}` : ''}</span><span className="mt-1 flex flex-wrap items-center gap-1.5">{t.legs.filter((l) => !l.walk).map((l, i) => <span key={i} className="linebox">{l.line}</span>)}<span className="t-tiny text-mute">{t.changes ? `เปลี่ยน ${t.changes} ครั้ง` : 'ไม่ต้องเปลี่ยน'}</span></span></span>
        {t.platform && <Plate pl={t.platform} small />}<ChevronDown size={18} className={cx('shrink-0 text-mute transition-transform', on && 'rotate-180')} />
      </button>
      {on && <ol className="rise space-y-3 px-4 pb-4">{t.legs.map((l, i) => l.walk ? <li key={i} className="t-note flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2"><Footprints size={16} className="text-link" /> เดิน {l.walk} นาที ไป {l.to}</li> : <li key={i} className="grid grid-cols-[3rem_1fr_auto] items-baseline gap-x-3"><b className="num">{l.dep}</b><span className="t-item">{l.from}</span>{l.pl ? <Plate pl={l.pl} small /> : <span />}<span /><span className="t-note py-0.5"><span className="linebox">{l.line}</span></span><span /><b className="num">{l.arr}</b><span className="t-item">{l.to}</span><span /></li>)}</ol>}
    </li>
  )
}
