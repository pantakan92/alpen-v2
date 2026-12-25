import { useEffect, useState } from 'react'
import { Dices } from 'lucide-react'
import { can } from '../lib/env'
import { hoursFor, loadRuns, savedRuns, spreadOf } from '../lib/ensemble'
import { slot } from './WeatherBits'

const at = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** 51 runs of the European model for this place and date: how many of them come out fine. Asked for by hand. */
export function Spread({ place, date, town }: { place: string; date: string; town: boolean }) {
  const [runs, setRuns] = useState(() => savedRuns(place))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { setRuns(savedRuns(place)); setErr('') }, [place])
  const load = () => {
    setBusy(true); setErr('')
    loadRuns(place).then(setRuns).catch((e: Error) => setErr(e.message === 'limit' ? 'เน็ตนี้ขอพยากรณ์ครบโควตาแล้ว ลองสลับ Wi-Fi กับเน็ตมือถือ' : 'โหลดไม่สำเร็จ ลองอีกครั้ง')).finally(() => setBusy(false))
  }
  const s = runs && spreadOf(runs, date, hoursFor(place, date), town)
  const old = !runs || Date.now() - runs.at > 3 * 3600_000
  const bars = s && ([[s.good, town ? 'แห้งตลอด' : 'ฟ้าเปิดเกินครึ่ง', 'bg-link'], [s.mid, 'เมฆมาก', 'bg-glow'], [s.wet, town ? 'เปียกบางช่วง' : 'หิมะหรือฝนตก', 'bg-stop']] as const).filter(([n]) => n > 0)
  return (
    <section className="rounded-2xl bg-surface-2 p-3" aria-label="โอกาสจากการทำนายซ้ำราว 50 รอบ" data-spread={place}>
      <div className="flex items-start gap-2"><Dices size={18} className="mt-0.5 shrink-0 text-link" />
        <p className="t-note min-w-0 flex-1">{s ? <><b className="num">{s.good} จาก {s.n} รอบ {town ? 'แห้งตลอดช่วงที่อยู่' : 'ฟ้าเปิดเกินครึ่งช่วงที่อยู่'}</b></> : runs ? <b>ชุดนี้ยังไม่มีข้อมูลของวันนี้</b> : <><b>โอกาสจริงแค่ไหน</b><span className="block text-mute">โมเดลยุโรปทำนายซ้ำราว 50 รอบ นับว่ากี่รอบที่ออกมาดี</span></>}</p></div>
      {bars && <><div className="mt-2.5 flex h-2.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={bars.map(([n, th]) => `${th} ${n} รอบ`).join(' ')}>{bars.map(([n, th, bg]) => <span key={th} className={bg} style={{ flex: n }} />)}</div>
        <p className="num t-tiny mt-1.5 text-mute">{bars.map(([n, th]) => `${th} ${n}`).join(' · ')} · ช่วง {slot(place, date)}</p>
        <p className="t-tiny mt-1 text-mute">ดูทั้งบริเวณราว 25 กม. ไม่ใช่เฉพาะยอดเขา และไม่ได้เอาไปคิดคะแนน · โหลด {at.format(runs!.at)} (ไทย)</p></>}
      {err && <p className="t-tiny mt-1.5 text-warn">{err}</p>}
      {can.net && old && <button className="btn btn-sm mt-2.5 !bg-surface" disabled={busy} onClick={load}>{busy ? 'กำลังโหลด' : runs ? 'โหลดชุดใหม่' : 'นับให้ดู'}</button>}
    </section>
  )
}
