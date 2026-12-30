import { useCallback, useEffect, useState } from 'react'
import { CableCar, ExternalLink, Phone, RefreshCw, Video } from 'lucide-react'
import type { Day } from '../data'
import { fetchLift, gustAt, lastLift, LIFT_CAM, LIFT_PAGE, LIFT_TEL, sayLift, type LiftState, type Mark } from '../lib/liftlive'
import { setPlanB, useStore } from '../lib/store'
import { fmtClock, zParts } from '../lib/time'
import { cx, Ext } from './ui'
import { useBoard } from './WeatherBits'

const FRESH = 3 * 60_000
const WORD: Record<Mark, string> = { open: 'เปิด', closed: 'ปิด', unknown: 'ไม่ทราบ' }
const dm = (t: number) => { const [, m, d] = zParts(t).date.split('-').map(Number); return `${d} ${['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][m - 1]} ${fmtClock(t)}` }

/** The cable car read live from its own site, again every three minutes while the screen is on. */
export function useLift() {
  const [s, setS] = useState<LiftState | null>(lastLift)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const ask = useCallback(async () => {
    setBusy(true)
    const r = await fetchLift()
    if (r) setS(r)
    setFailed(!r); setBusy(false)
  }, [])
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') void ask() }
    look()
    const id = setInterval(look, FRESH)
    document.addEventListener('visibilitychange', look)
    window.addEventListener('online', look)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', look); window.removeEventListener('online', look) }
  }, [ask])
  return { s, busy, failed, ask }
}

export default function LiftLive({ day, flat }: { day: Day; flat?: boolean }) {
  const { s, busy, failed, ask } = useLift()
  const { board } = useBoard()
  const pb = useStore((x) => x.planB[day.n])
  // a reading from another day says nothing about now
  const old = !!s && Date.now() - s.at > 60 * 60_000
  const say = sayLift(old && failed ? null : s, gustAt(board, day.date))
  return (
    <section className={cx('overflow-hidden', flat ? 'rounded-2xl border border-line' : 'card')} data-lift={say.tone} aria-label="สถานะกระเช้า Sulwald" aria-live="polite">
      <div className={cx('flex items-start gap-3 px-4 py-4', say.tone === 'ok' ? 'bg-ok-bg' : say.tone === 'warn' ? 'bg-warn-bg' : say.tone === 'stop' ? 'bg-stop-bg' : 'bg-surface-2')}>
        <CableCar size={22} className="mt-0.5 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1"><p className="t-note">สถานะกระเช้า {s && !(old && failed) ? `· อ่านเมื่อ ${fmtClock(s.at)}` : ''}</p><p className="t-item">{say.head}</p><p className="t-body mt-0.5">{say.sub}</p></div>
        <button className="icon-btn shrink-0 !bg-surface" aria-label="เช็กสถานะอีกครั้ง" disabled={busy} onClick={() => void ask()}><RefreshCw size={18} className={busy ? 'animate-spin' : ''} /></button>
      </div>
      {s && <dl className="grid grid-cols-3 gap-2 px-4 pt-3">
        {([['กระเช้า', s.cable], ['ร้าน Stübli', s.stubli], ['ทางเลื่อน', s.sledge]] as const).map(([k, m]) => <div key={k}><dt className="t-tiny text-mute">{k}</dt><dd className={cx('t-item', m === 'open' ? 'text-ok' : m === 'closed' ? 'text-stop' : 'text-mute')}>{WORD[m]}</dd></div>)}
      </dl>}
      {s?.notice && <p className="t-body mx-4 mt-3 rounded-xl bg-warn-bg px-3.5 py-2.5" lang="de"><b lang="th">ประกาศจากกระเช้า:</b> {s.notice}</p>}
      {say.tone === 'stop' && pb !== 'B2' && <div className="px-4 pt-3"><button className="btn btn-main w-full" onClick={() => setPlanB(day.n, 'B2')}>เปลี่ยนเป็นแผน Brienz</button></div>}
      <div className="grid grid-cols-3 gap-2 px-4 pt-3">
        <a className="btn btn-sm" href={`tel:${LIFT_TEL}`}><Phone size={16} /> โทร</a>
        <Ext href={LIFT_CAM} className="btn btn-sm"><Video size={16} /> กล้อง</Ext>
        <Ext href={LIFT_PAGE} className="btn btn-sm"><ExternalLink size={16} /> เว็บ</Ext>
      </div>
      <p className="t-tiny px-4 pb-4 pt-3 text-mute">{failed ? 'รอบล่าสุดอ่านเว็บไม่สำเร็จ · ' : ''}{s?.edited ? `กระเช้าแก้หน้าเว็บล่าสุด ${dm(s.edited)} · ` : ''}ถ้าหยุดกะทันหัน เว็บอาจยังไม่เปลี่ยน โทรถามชัวร์สุด</p>
    </section>
  )
}
