import { CalendarCheck, Clock3, MapPin, Phone, Ticket } from 'lucide-react'
import { ACTIVITIES, ACTIVITIES_CHECKED, FIT_TH, type Activity } from '../data/activities'
import { gPlace, tel } from '../lib/links'
import { cx, Ext, Fold } from './ui'

const TONE = { plan: 'bg-ok-bg text-ok', swap: 'bg-warn-bg text-warn', closed: 'bg-surface-2 text-mute' } as const

function Card({ a }: { a: Activity }) {
  const line = 'grid grid-cols-[1.5rem_1fr] gap-x-2'
  return (
    <Fold title={a.name} sub={<><span className={cx('chip mr-1.5', TONE[a.fit])}>{FIT_TH[a.fit]}</span><span className="num">{a.min >= 90 ? `${Math.round((a.min / 60) * 2) / 2} ชม.` : `${a.min} นาที`}</span> · {a.price}</>}>
      <p className="t-body">{a.note}</p>
      <dl className="t-body mt-3 grid gap-2.5">
        <div className={line}><Ticket size={18} className="mt-1 text-link" aria-hidden="true" /><div><dt className="t-tiny text-mute">ราคา</dt><dd>{a.price}</dd></div></div>
        <div className={line}><CalendarCheck size={18} className="mt-1 text-link" aria-hidden="true" /><div><dt className="t-tiny text-mute">{a.ahead ? 'ต้องจองล่วงหน้า' : 'ไม่ต้องจองล่วงหน้า'}</dt><dd>{a.book}</dd></div></div>
        {a.hours && <div className={line}><Clock3 size={18} className="mt-1 text-link" aria-hidden="true" /><div><dt className="t-tiny text-mute">เวลา</dt><dd>{a.hours}</dd></div></div>}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Ext href={gPlace({ q: a.q })} className="btn btn-sm"><MapPin size={16} /> ดูใน Google Maps</Ext>
        <Ext href={a.url} className="btn btn-sm">{a.ahead ? 'เว็บและการจอง' : 'เว็บข้อมูล'}</Ext>
        {a.tel && <a href={tel(a.tel)} className="btn btn-sm"><Phone size={16} /> โทร</a>}
      </div>
    </Fold>
  )
}

export default function Activities({ id }: { id: string }) {
  const list = ACTIVITIES[id] ?? []
  if (!list.length) return null
  return <><div className="card rows">{list.map((a) => <Card key={a.name} a={a} />)}</div><p className="t-tiny mt-2 text-mute">ตรวจ {ACTIVITIES_CHECKED} · ราคาต่อผู้ใหญ่ ช่วงวันหยุดเปลี่ยนได้ ดูเว็บก่อนจ่าย</p></>
}
