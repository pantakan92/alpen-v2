import { Camera, Clock3, Eye, Footprints, Ticket, Toilet, type LucideIcon } from 'lucide-react'
import { SPOTS, SPOTS_CHECKED } from '../data/spots'
import { Ext, cx } from './ui'

const ROWS: [LucideIcon, string, 'see' | 'stand' | 'hours' | 'fee' | 'wc' | 'step'][] = [
  [Eye, 'รู้ได้ยังไงว่าถึงแล้ว', 'see'], [Camera, 'ยืนถ่ายตรงไหน', 'stand'], [Clock3, 'เปิดเมื่อไร', 'hours'],
  [Ticket, 'ค่าเข้า', 'fee'], [Toilet, 'ห้องน้ำ', 'wc'], [Footprints, 'ทางเดินและคุณแม่', 'step'],
]

/** Everything worth knowing at one stop, in the order people ask it on the spot. */
export default function SpotFacts({ k, className, only }: { k: string; className?: string; only?: string[] }) {
  const s = SPOTS[k]
  if (!s) return null
  const rows = ROWS.filter(([, , f]) => s[f] && (!only || only.includes(f)))
  if (!rows.length) return null
  return (
    <div className={className}>
      <dl className="grid gap-3">
        {rows.map(([I, t, f]) => (
          <div key={f} className="grid grid-cols-[1.5rem_1fr] gap-x-3">
            <I size={19} className={cx('mt-0.5', f === 'stand' ? 'text-glow-ink' : 'text-link')} aria-hidden="true" />
            <div><dt className="t-tiny text-mute">{t}</dt><dd className="t-body">{s[f]}</dd></div>
          </div>
        ))}
      </dl>
      {s.src && !only && <p className="t-tiny mt-3 text-mute">ตรวจ {SPOTS_CHECKED} จาก {s.src.map(([n, u], i) => <span key={u}>{i ? ' และ ' : ''}<Ext href={u} className="text-link underline">{n}</Ext></span>)} · เวลาวันหยุดเปลี่ยนได้</p>}
    </div>
  )
}
