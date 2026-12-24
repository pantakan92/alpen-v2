import { CalendarCheck, Clock3, MapPin, Phone, Ticket } from 'lucide-react'
import { ACTIVITIES, ACTIVITIES_CHECKED, FIT_TH, type Activity } from '../data/activities'
import { ACTIVITY_PASS } from '../data/pass'
import { gPlace, tel } from '../lib/links'
import { PassTag } from './PassTag'
import { cx, Ext, Fold, Sec } from './ui'

const TONE = { plan: 'bg-ok-bg text-ok', swap: 'bg-warn-bg text-warn', closed: 'bg-surface-2 text-mute' } as const

function Card({ a }: { a: Activity }) {
  const line = 'grid grid-cols-[1.5rem_1fr] gap-x-2'
  return (
    <Fold title={a.name} sub={<><span className={cx('chip mr-1.5', TONE[a.fit])}>{FIT_TH[a.fit]}</span>{ACTIVITY_PASS[a.name] && <PassTag k={ACTIVITY_PASS[a.name]} className="mr-1.5 align-middle" />}<span className="num">{a.min >= 90 ? `${Math.round((a.min / 60) * 2) / 2} ชม.` : `${a.min} นาที`}</span> · {a.price}</>}>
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

/** Everything in the town that needs a ticket or a decision, sorted by whether it fits our day. */
export default function Activities({ id }: { id: string }) {
  const all = ACTIVITIES[id] ?? []
  const of = (f: Activity['fit']) => all.filter((a) => a.fit === f)
  if (!all.length) return null
  return (
    <>
      {([['plan', 'เข้ากับแผน', 'แตะเพื่อดูราคา เวลา และการจอง'], ['swap', 'อยากทำ ต้องสลับกับอย่างอื่น', undefined]] as const).map(([f, title, note]) => of(f).length > 0 && <Sec key={f} title={title} note={note}><div className="card rows">{of(f).map((a) => <Card key={a.name} a={a} />)}</div></Sec>)}
      {of('closed').length > 0 && <div className="card mt-3"><Fold title="ปิดหรือไม่ทันช่วงเรา" sub={of('closed').map((a) => a.name).join(' · ')}><div className="rows -mx-4">{of('closed').map((a) => <Card key={a.name} a={a} />)}</div></Fold></div>}
      <p className="t-tiny mt-2 text-mute">ตรวจ {ACTIVITIES_CHECKED} · ราคาต่อผู้ใหญ่ ช่วงวันหยุดเปลี่ยนได้ ดูเว็บก่อนจ่าย</p>
    </>
  )
}
