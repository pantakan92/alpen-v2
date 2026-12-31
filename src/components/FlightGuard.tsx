import { useEffect, useState } from 'react'
import { Plane, RefreshCw } from 'lucide-react'
import type { Day } from '../data'
import { FLIGHT_STATUS, RAIL_STATUS } from '../data/flight'
import { can } from '../lib/env'
import { flightGuard, guardFrom, type Run } from '../lib/flightguard'
import { fetchTrips, REASON_TH, type Reply, type Trip } from '../lib/sbb'
import { useStore } from '../lib/store'
import { fmtClock, fmtDur, zEpoch, zParts } from '../lib/time'
import { cx, Ext, Note, Pills } from './ui'

const PLACES = ['Interlaken Ost', 'Interlaken West', 'Luzern', 'Zürich HB']
const Line = ({ r, tag }: { r: Run; tag?: string }) => (
  <div className="flex items-center gap-3 px-4 py-3"><b className="num t-item w-28 shrink-0">{r.depHM} ถึง {r.arrHM}</b><span className="t-body min-w-0 flex-1">{r.how}{tag && <span className="t-tiny block text-mute">{tag}</span>}</span><span className={cx('num t-note shrink-0', r.spare < 30 ? 'text-warn' : 'text-mute')}>เผื่อ {r.spare} น.</span></div>
)

/** The last day watched from its end: how long until the plane, and which train is the last that is still safe. */
export default function FlightGuard({ day, now, live }: { day: Day; now: number; live: boolean }) {
  const st = useStore((s) => s)
  const auto = guardFrom(day, now, st)
  const [pick, setPick] = useState<string | null>(null)
  const from = pick ?? auto
  const g = flightGuard(day, live ? now : zEpoch(day.date, '08:00'), from, from === 'Luzern' ? undefined : from === 'Zürich HB' ? '17:04' : from === 'Interlaken West' ? '14:04' : '09:04')
  const [shown, setShown] = useState(!live)
  const [res, setRes] = useState<{ at: number; r: Reply<Trip[]> } | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { setRes(null) }, [from])
  const ask = async () => {
    setBusy(true)
    const start = Math.max(live ? now : 0, zEpoch(day.date, from === 'Zürich HB' ? '15:00' : from === 'Luzern' ? '14:00' : '09:00'))
    const r = await fetchTrips(from, 'Zürich Flughafen', day.date, fmtClock(start))
    setRes({ at: Date.now(), r }); setBusy(false)
  }
  const left = g.flight - now
  if (left <= 0) return null
  const today = zParts(now).date === day.date
  const lead = g.plan ?? g.next
  const more = shown || g.tone !== 'ok'
  if (st.board['d7-air'] === 'boarded' || st.done['d7-air']) return (
    <section className="card flex items-start gap-3 bg-ok-bg px-4 py-4" data-flight="on"><Plane size={22} className="mt-0.5 shrink-0" aria-hidden /><div><p className="t-item">อีก {fmtDur(Math.round(left / 60000))} เครื่องออก</p><p className="t-body">ขึ้นรถไปสนามบินแล้ว ถึงตามตาราง 16:44 ไปเคาน์เตอร์ Oman Air ก่อน 17:35</p></div></section>
  )
  const late = res?.r.ok ? res.r.data.filter((t) => (t.delay ?? 0) >= 5) : []
  return (
    <section className="card overflow-hidden" data-flight={g.tone} aria-label="ไปสนามบินให้ทัน">
      <div className={cx('flex items-start gap-3 px-4 py-4', g.tone === 'ok' ? 'bg-ok-bg' : g.tone === 'warn' ? 'bg-warn-bg' : 'bg-stop-bg')}>
        <Plane size={22} className="mt-0.5 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="t-note">ไปสนามบินให้ทัน · WY154 ออก 20:35</p>
          <p className="t-item">{today ? `อีก ${fmtDur(Math.round(left / 60000))} เครื่องออก` : 'ควรถึงสนามบินก่อน 17:00 อย่างช้า 17:35'}</p>
          <p className="t-body mt-1">{g.safe && (!live || g.safe.dep >= now) ? <>คันสุดท้ายที่ปลอดภัยจาก {from} คือ <b className="num">{g.safe.depHM}</b> ถึง <b className="num">{g.safe.arrHM}</b>{today && live ? ` · เหลือ ${fmtDur(Math.round((g.safe.dep - now) / 60000))}` : ''}</> : `ไม่มีรอบที่บันทึกไว้จาก ${from} ที่ถึงก่อน 17:35 แล้ว`}</p>
        </div>
      </div>
      {!more && <button className="btn m-3 !mr-0 btn-sm" aria-expanded={false} onClick={() => setShown(true)}>ดูรอบรถไปสนามบิน</button>}
      {more && <>
      <div className="px-4 pt-3"><Pills<string> label="ตอนนี้อยู่ที่" value={from} onChange={setPick} options={PLACES.map((p) => ({ v: p, label: p }))} /></div>
      <div className="rows mt-2">
        {lead && <Line r={lead} tag={g.plan ? 'ตามแผน' : 'คันถัดไปที่ทัน'} />}
        {[g.next, g.after].filter((r): r is Run => !!r && r.depHM !== lead?.depHM).map((r) => <Line key={r.depHM} r={r} />)}
        {g.safe && ![lead, g.next, g.after].some((r) => r?.depHM === g.safe!.depHM) && (!live || g.safe.dep >= now) && <Line r={g.safe} tag="คันสุดท้ายที่ปลอดภัย" />}
      </div>
      {g.bern.length > 0 && <p className="t-note px-4 pt-3"><b>สาย Luzern มีปัญหา</b> ไปทาง Bern แทน ออก {g.bern.map((r) => `${r.depHM} ถึง ${r.arrHM}`).join(' · ')}</p>}
      {g.tone === 'stop' && <div className="px-4 pt-3"><Note tone="stop" title="เลยรอบที่บันทึกไว้แล้ว">กดเช็กรถสด แล้วโทรหา Oman Air ทันที</Note></div>}
      <div className="space-y-2 px-4 pt-3" aria-live="polite">
        {res && (res.r.ok
          ? <><p className="t-note">{late.length ? <b>มีรถช้า {late.map((t) => `${t.depHM} ช้า ${t.delay} นาที`).join(' · ')}</b> : res.r.data.length ? 'ไม่เห็นรถที่แจ้งช้า' : 'ไม่พบรถในช่วงนี้'} · เช็กเมื่อ {fmtClock(res.at)}</p>
            <p className="num t-note text-mute">{res.r.data.slice(0, 4).map((t) => `${t.depHM} ถึง ${t.arrHM}${t.platform ? ` ช. ${t.platform}` : ''}`).join(' · ')}</p></>
          : <p className="t-note text-mute">{REASON_TH[res.r.reason]} ใช้ตารางที่บันทึกไว้ด้านบน</p>)}
      </div>
      <div className="flex flex-wrap gap-2 px-4 pb-4 pt-2">
        {can.net && <button className="btn btn-sm" disabled={busy} onClick={() => void ask()}><RefreshCw size={16} className={busy ? 'animate-spin' : ''} /> เช็กรถสด</button>}
        <Ext href={RAIL_STATUS} className="btn btn-sm">รถไฟขัดข้องไหม</Ext>
        <Ext href={FLIGHT_STATUS} className="btn btn-sm">สถานะเที่ยวบิน</Ext>
      </div>
      </>}
    </section>
  )
}
