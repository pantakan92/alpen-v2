import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Camera, Copy, Loader2, Share2 } from 'lucide-react'
import qrcode from 'qrcode-generator'
import { copy, toast } from '../lib/bus'
import { isPreview } from '../lib/env'
import { go } from '../lib/router'
import { shareText } from '../lib/share'
import { getState, setSetting, useStore } from '../lib/store'
import { applyPacket, buildPacket, decode, encode, samePlan, type Packet } from '../lib/sync'
import { fmtClock, thDate, zParts } from '../lib/time'
import { Note, Page, Pills, Sec } from '../components/ui'

const QR_MAX = 1500 // characters a phone camera still reads from another phone's screen
const base = () => location.href.split('#')[0]

function Qr({ text }: { text: string }) {
  const q = qrcode(0, 'L')
  q.addData(text, 'Byte')
  q.make()
  const n = q.getModuleCount()
  let d = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
  return <svg viewBox={`-3 -3 ${n + 6} ${n + 6}`} className="block w-full rounded-2xl bg-white" shapeRendering="crispEdges" role="img" aria-label="QR สำหรับส่งแผน"><rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff" /><path d={d} fill="#000" /></svg>
}

/** Send: a QR for a phone next to us, a link for the family chat. */
function Send() {
  const who = useStore((s) => s.settings.leader)
  const s = useStore((x) => x)
  const [out, setOut] = useState<{ link: string; qr: string; planOnly: boolean } | null>(null)
  useEffect(() => {
    let live = true
    void (async () => {
      const link = `${base()}#sync--${await encode(buildPacket(who, true))}`
      const planOnly = link.length > QR_MAX
      const qr = planOnly ? `${base()}#sync--${await encode(buildPacket(who, false))}` : link
      if (live) setOut({ link, qr, planOnly })
    })()
    return () => { live = false }
  }, [s, who])
  if (!out) return <div className="grid h-60 place-items-center"><Loader2 className="animate-spin" aria-label="กำลังเตรียม" /></div>
  const fits = out.qr.length <= 2900
  return (
    <>
      <div className="card p-5">
        {fits ? <Qr text={out.qr} /> : <Note tone="warn" title="ข้อมูลเยอะเกินกว่าจะใส่ใน QR">ใช้ลิงก์ด้านล่างแทน</Note>}
        <p className="t-body mt-4">ให้อีกเครื่องเปิดหน้านี้ แล้วกด "รับ" และ "สแกน QR"{out.planOnly && fits ? ' · QR นี้ส่งเฉพาะแผนวันเดินทาง ค่าใช้จ่ายและเช็กลิสต์ส่งด้วยลิงก์' : ''}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="btn btn-main" onClick={() => void shareText(`แผน ALPEN ล่าสุด ${fmtClock(Date.now())} น. (เวลาสวิส)\n${out.link}`)}><Share2 size={18} /> ส่งลิงก์</button>
          <button className="btn" onClick={() => void copy(out.link, 'คัดลอกลิงก์แล้ว')}><Copy size={18} /> คัดลอก</button>
        </div>
      </div>
      <label className="card mt-3 block p-4"><span className="t-note mb-1.5 block font-semibold">ชื่อผู้ส่ง ให้อีกฝ่ายรู้ว่าใครปรับแผน</span><input className="field" maxLength={30} placeholder="เช่น ลูก" value={who} onChange={(e) => setSetting('leader', e.target.value)} /></label>
      <p className="t-note mt-3 text-mute">ส่งแผน รถที่ขึ้น จุดที่เช็กอิน ค่าใช้จ่าย เช็กลิสต์ และกระเป๋า · ไม่ส่งรูป บันทึก รหัสล็อกเกอร์ เลขจอง และ API key · ข้อมูลอยู่ในลิงก์ ไม่ผ่านเซิร์ฟเวอร์ของแอป คนที่ได้ลิงก์จะเปิดอ่านได้</p>
    </>
  )
}

/** Reads a QR from the camera. The reader is only downloaded when someone opens it. */
function Scanner({ onText }: { onText: (t: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [err, setErr] = useState('')
  const cb = useRef(onText)
  cb.current = onText
  useEffect(() => {
    let stream: MediaStream | undefined
    let live = true
    let timer = 0
    void (async () => {
      try {
        const [{ default: jsQR }, s] = await Promise.all([import('jsqr'), navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })])
        stream = s
        if (!live) return s.getTracks().forEach((t) => t.stop())
        const v = video.current!
        v.srcObject = s
        await v.play()
        const c = document.createElement('canvas')
        const g = c.getContext('2d', { willReadFrequently: true })!
        const look = () => {
          if (!live) return
          if (v.videoWidth) {
            const k = Math.min(1, 900 / Math.min(v.videoWidth, v.videoHeight))
            c.width = v.videoWidth * k
            c.height = v.videoHeight * k
            g.drawImage(v, 0, 0, c.width, c.height)
            const hit = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })
            if (hit?.data.includes('sync--')) return cb.current(hit.data)
          }
          timer = window.setTimeout(look, 180)
        }
        look()
      } catch (e) {
        if (live) setErr((e as Error)?.name === 'NotAllowedError' ? 'ยังไม่ได้อนุญาตกล้อง เปิดสิทธิ์ในตั้งค่าเบราว์เซอร์ หรือใช้ลิงก์แทน' : 'เปิดกล้องไม่ได้ ใช้ลิงก์แทน')
      }
    })()
    return () => { live = false; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()) }
  }, [])
  return err ? <Note tone="warn" title={err} /> : <video ref={video} playsInline muted className="aspect-square w-full rounded-2xl bg-black object-cover" aria-label="ภาพจากกล้อง" />
}

function Receive({ code }: { code?: string }) {
  const [scan, setScan] = useState(false)
  const [text, setText] = useState('')
  const [got, setGot] = useState<Packet | null>(null)
  const [bad, setBad] = useState(false)
  const open = async (t: string) => {
    setScan(false)
    setBad(false)
    try { setGot(await decode(t)) } catch { setGot(null); setBad(true) }
  }
  useEffect(() => { if (code) void open(`sync--${code}`) }, [code])
  if (got) {
    const cur = getState()
    const changed = Object.entries(got.plan.adjust).map(([n]) => `วันที่ ${n}`)
    const plans = Object.keys(got.plan.planB).map((n) => `วันที่ ${n}`)
    const fresh = got.more?.expenses.filter((e) => !cur.expenses.some((x) => x.id === e.id)).length ?? 0
    const old = Date.now() - got.at > 6 * 3600000
    return (
      <section className="card p-5">
        <h2 className="t-title">แผนจาก{got.from ? ` ${got.from}` : 'อีกเครื่อง'}</h2>
        <p className="t-body text-mute">ส่งเมื่อ {thDate(zParts(got.at).date)} {fmtClock(got.at)} น. เวลาสวิส</p>
        <ul className="t-body mt-4 space-y-1.5">
          <li>{samePlan(cur, got) ? 'แผนวันเดินทางตรงกับเครื่องนี้แล้ว' : 'แผนวันเดินทางจะเปลี่ยนตามที่ส่งมา'}</li>
          {got.plan.swap23 !== cur.swap23 && <li>{got.plan.swap23 ? 'สลับวัน Zermatt กับ Colmar' : 'กลับไปใช้ลำดับวันเดิม'}</li>}
          {changed.length > 0 && <li>ปรับเวลาใน {changed.join(', ')}</li>}
          {plans.length > 0 && <li>ใช้แผนสำรองใน {plans.join(', ')}</li>}
          {fresh > 0 && <li>ค่าใช้จ่ายใหม่ {fresh} รายการ</li>}
        </ul>
        {old && <div className="mt-4"><Note tone="warn" title="ลิงก์นี้ส่งมานานแล้ว">ถ้าเครื่องนี้ปรับแผนหลังจากนั้น แผนใหม่จะถูกทับ</Note></div>}
        <div className="mt-5 grid grid-cols-2 gap-2"><button className="btn btn-glow" onClick={() => { applyPacket(got); toast('ใช้แผนล่าสุดแล้ว'); go('today', true) }}><ArrowDownToLine size={18} /> ใช้แผนนี้</button><button className="btn" onClick={() => { setGot(null); go('today', true) }}>ไม่ใช้</button></div>
        <p className="t-note mt-3 text-mute">ค่าใช้จ่ายและรายการที่จดในเครื่องนี้ยังอยู่ครบ จะเพิ่มเฉพาะของใหม่</p>
      </section>
    )
  }
  return (
    <div className="space-y-3">
      {bad && <Note tone="stop" title="ลิงก์นี้เปิดไม่ได้">อาจคัดลอกมาไม่ครบ ขอให้ส่งใหม่อีกครั้ง</Note>}
      {scan ? <div className="card p-4"><Scanner onText={(t) => void open(t)} /><button className="btn mt-3 w-full" onClick={() => setScan(false)}>ปิดกล้อง</button></div>
        : <button className="btn btn-main w-full !min-h-14" disabled={!navigator.mediaDevices} onClick={() => setScan(true)}><Camera size={20} /> สแกน QR</button>}
      <div className="card p-4"><label className="block"><span className="t-note mb-1.5 block font-semibold">หรือวางลิงก์ที่ได้รับในแชท</span><textarea className="field min-h-24" value={text} onChange={(e) => setText(e.target.value)} placeholder="วางข้อความทั้งก้อนได้เลย" /></label><button className="btn mt-2 w-full" disabled={!text.trim()} onClick={() => void open(text)}>เปิด</button></div>
      <p className="t-note text-mute">iPhone ที่ติดตั้งแอปไว้หน้าจอโฮม ให้สแกนหรือวางลิงก์ในหน้านี้ ถ้าแตะลิงก์จากแชท มันจะเปิดใน Safari ซึ่งเก็บข้อมูลแยกกัน</p>
    </div>
  )
}

export default function SyncView({ code }: { code?: string }) {
  const [tab, setTab] = useState<'send' | 'get'>(code ? 'get' : 'send')
  const sim = useStore((s) => s.sim.on)
  return (
    <Page title="ส่งแผนให้อีกเครื่อง" sub="ให้ทุกคนเห็นแผนเดียวกัน" fallback="today">
      {isPreview ? <Note title="ใช้ได้ในเว็บจริง">หน้าตัวอย่างใน Claude ส่งข้อมูลข้ามเครื่องไม่ได้</Note>
        : sim ? <Note tone="warn" title="กำลังจำลองเวลาอยู่">ปิดการจำลองก่อน แล้วค่อยส่งหรือรับแผน</Note>
        : <>{!code && <Pills<'send' | 'get'> label="ส่งหรือรับ" value={tab} onChange={setTab} options={[{ v: 'send', label: 'ส่ง' }, { v: 'get', label: 'รับ' }]} />}
          <Sec title="" className="!mt-2">{tab === 'send' ? <Send /> : <Receive code={code} />}</Sec></>}
    </Page>
  )
}
