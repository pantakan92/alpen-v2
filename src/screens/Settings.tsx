import { useEffect, useRef, useState } from 'react'
import { Download, Eye, EyeOff, FlaskConical, HeartHandshake, MapPin, RotateCcw, Share2, Upload } from 'lucide-react'
import { PHOTO_CREDITS } from '../data/places'
import { TIMETABLE_CHECKED } from '../data/timetable'
import { can, isPreview } from '../lib/env'
import { saveFile } from '../lib/download'
import { enableGps, fmtDist, nearestPlace, useGeoWhen } from '../lib/geo'
import { fmtClock } from '../lib/time'
import { chime, notify } from '../lib/notify'
import { isStandalone } from '../lib/pwa'
import { shareText } from '../lib/share'
import { setGuide } from '../lib/guideMode'
import { exportData, importData, resetTripProgress, setSetting, useStore, type AiProvider, type Energy, type Theme } from '../lib/store'
import { confirmAsk, open, toast } from '../lib/bus'
import { Ext, Fold, Note, Page, Row, Sec, Seg, Toggle } from '../components/ui'

const MODELS = [{ id: 'deepseek/deepseek-v4.1-flash-1214', label: 'DeepSeek V4.1 Flash' }, { id: 'openrouter/auto', label: 'ให้เลือกเอง' }]

export default function SettingsView() {
  const s = useStore((x) => x.settings)
  const sim = useStore((x) => x.sim.on)
  const file = useRef<HTMLInputElement>(null)
  const alerts = async (v: boolean) => {
    if (!v) return setSetting('notify', false)
    chime()
    if (can.notify) {
      const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
      if (p === 'granted') void notify('ALPEN พร้อมเตือน', 'จะเตือนก่อนถึงเวลาออก 30 และ 15 นาที', 'test')
      else toast('เบราว์เซอร์ไม่อนุญาต จะเตือนในแอปแทน')
    }
    setSetting('notify', true)
  }
  const restore = async (f?: File) => {
    if (!f) return
    try {
      const text = await f.text()
      JSON.parse(text)
      if (!(await confirmAsk('ข้อมูลในเครื่องนี้จะถูกแทนที่ด้วยไฟล์สำรอง', 'แทนที่'))) return
      importData(text)
      toast('กู้คืนแล้ว')
    } catch { toast('ไฟล์นี้ไม่ใช่ไฟล์สำรองของ ALPEN') }
  }
  return (
    <Page title="ตั้งค่า" fallback="guide">
      {isPreview && <Note title="นี่คือตัวอย่างใน Claude">ข้อมูลที่กรอกอยู่ในเครื่องนี้เท่านั้น ตำแหน่ง ตารางรถสด พยากรณ์ใหม่ และการแจ้งเตือนระบบ ใช้ได้เมื่อเปิดจากเว็บจริงของแอป</Note>}
      <Sec title="API key สำหรับถาม ALPEN" note={isPreview ? 'ใน Claude ถามได้เลยไม่ต้องใส่ รหัสนี้ใช้บนเว็บจริง' : 'ไม่ใส่รหัสก็ตอบจากแผนทริปได้'} className={isPreview ? undefined : '!mt-2'}>
        <div className="card space-y-4 p-4">
          <Seg<AiProvider> label="ผู้ให้บริการ" value={s.aiProvider} onChange={(v) => setSetting('aiProvider', v)} options={[{ v: 'openrouter', label: 'OpenRouter' }, { v: 'claude', label: 'Claude' }]} />
          {s.aiProvider === 'claude' ? <Key label="Claude API key" v={s.apiKey} set={(v) => setSetting('apiKey', v)} ph="sk-ant-…" /> : <><Key label="OpenRouter key" v={s.orKey} set={(v) => setSetting('orKey', v)} ph="sk-or-…" /><label className="block"><span className="t-note mb-1.5 block font-semibold">โมเดล</span><input className="field" value={s.orModel} onChange={(e) => setSetting('orModel', e.target.value.trim())} /></label><div className="flex flex-wrap gap-2">{MODELS.map((m) => <button key={m.id} className={`btn btn-sm ${s.orModel === m.id ? 'btn-main' : ''}`} onClick={() => setSetting('orModel', m.id)}>{m.label}</button>)}</div></>}
          <KeyTest provider={s.aiProvider} value={s.aiProvider === 'claude' ? s.apiKey : s.orKey} />
          <p className="t-note text-mute">{isPreview ? 'หน้านี้ใน Claude ต่อเน็ตภายนอกไม่ได้ จึงยังไม่ใช้รหัส และรหัสไม่ย้ายตามไปเว็บจริง ต้องใส่ที่นั่นอีกครั้ง' : 'รหัสเก็บในเครื่องนี้เท่านั้น คนที่คุณแชร์แอปให้จะไม่เห็น ไม่อยู่ในไฟล์สำรอง ค่าใช้งานคิดในบัญชีของคุณ'}</p>
        </div>
        <div className="card rows mt-3"><Toggle label="ค้นเว็บเมื่อจำเป็น" sub="เช่น เวลาเปิดล่าสุด" on={s.webSearch} onChange={(v) => setSetting('webSearch', v)} />{can.geo && <Toggle label="ส่งตำแหน่งไปกับคำถาม" sub="เฉพาะตอนถาม" on={s.aiLocation} onChange={(v) => setSetting('aiLocation', v)} />}</div>
      </Sec>
      <Where gps={s.gps} />
      <Sec title="จอคุณแม่" note="ตัวใหญ่ เห็นแค่ตอนนี้ ต่อไป และปุ่มขอความช่วยเหลือ" >
        <div className="card p-4"><label className="block"><span className="t-note mb-1.5 block font-semibold">เบอร์ลูก</span><input type="tel" className="field num" placeholder="+66 8x xxx xxxx" autoComplete="tel" value={s.sonPhone} onChange={(e) => setSetting('sonPhone', e.target.value)} /></label><div className="mt-3 grid grid-cols-2 gap-2"><button className="btn btn-main" onClick={() => setSetting('mom', true)}><HeartHandshake size={18} /> เปิดจอคุณแม่</button><button className="btn" onClick={() => open({ kind: 'family' })}>ดูการ์ดหลงทาง</button></div></div>
      </Sec>
      <Sec title="การแสดงผล">
        <div className="card rows"><div className="p-4"><p className="t-item mb-2">สี</p><Seg<Theme> label="สี" value={s.theme} onChange={(v) => setSetting('theme', v)} options={[{ v: 'auto', label: 'ตามเครื่อง' }, { v: 'light', label: 'สว่าง' }, { v: 'dark', label: 'มืด' }]} /></div><Toggle label="ตัวอักษรใหญ่" on={s.large} onChange={(v) => setSetting('large', v)} /><Toggle label="ประหยัดแบตและเน็ต" sub="ไม่โหลดพยากรณ์และแผนที่สด ใช้ที่บันทึกไว้" on={s.saver} onChange={(v) => setSetting('saver', v)} /></div>
      </Sec>
      <Sec title="การเที่ยว">
        <div className="card rows">
          <div className="p-4"><p className="t-item mb-2">จังหวะการเดิน</p><Seg<Energy> label="จังหวะการเดิน" value={s.energy} onChange={(v) => setSetting('energy', v)} options={[{ v: 'relax', label: 'สบาย' }, { v: 'standard', label: 'ตามแผน' }, { v: 'explorer', label: 'เต็มที่' }]} /></div>
          <div className="p-4"><p className="t-item mb-2">คำแนะนำในหน้าวันนี้</p><Seg<'guided' | 'normal' | 'independent'> label="คำแนะนำ" value={s.guidance ?? 'normal'} onChange={(v) => setSetting('guidance', v)} options={[{ v: 'guided', label: 'ทีละขั้น' }, { v: 'normal', label: 'ปกติ' }, { v: 'independent', label: 'น้อย' }]} /></div>
          <Toggle label="เตือนก่อนรถออก" sub="30 และ 15 นาทีก่อนเวลาออก ขณะเปิดแอป · ถ้าปิดแอปให้ใช้ปฏิทินในหน้าทริป" on={s.notify} onChange={(v) => void alerts(v)} />
          {s.notify && <Toggle label="เสียงเตือน" on={s.chime !== false} onChange={(v) => { setSetting('chime', v); if (v) chime() }} />}
          <Toggle label="เปิดไกด์เสียง" sub="ถึงจุดไหน เล่าเรื่องจุดนั้นให้ฟังเอง ต้องเปิดหน้าจอค้างไว้" on={s.voice} onChange={(v) => void setGuide(v)} />
        </div>
      </Sec>
      <Sec title="ข้อมูลของเรา">
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = '' }} />
        <div className="card rows">
          <Row icon={Download} title="สำรองข้อมูล" sub="รายจ่าย บันทึก เช็กลิสต์ ไม่รวมรูป เลขจอง และรหัส" onClick={() => void saveFile(`alpen-backup-${new Date().toISOString().slice(0, 10)}.json`, exportData(), 'application/json')} />
          <Row icon={Upload} title="กู้คืนหรือย้ายเครื่อง" sub="เลือกไฟล์สำรอง ข้อมูลเดิมจะถูกแทนที่" onClick={() => file.current?.click()} />
          <Row icon={FlaskConical} title={sim ? 'กำลังจำลองเวลา' : 'จำลองวันเดินทาง'} sub="ลองดูว่าแต่ละช่วงแอปจะบอกอะไร ไม่กระทบข้อมูลจริง" onClick={() => open({ kind: 'sim' })} />
          {!isPreview && <Row icon={Share2} title="ส่งลิงก์แอปให้คนในกลุ่ม" onClick={() => void shareText(`ALPEN แผนทริปสวิสของเรา ${location.href.split('#')[0]}`)} />}
          <Row icon={RotateCcw} title="ล้างความคืบหน้า" sub="จุดที่เช็กอิน รถที่ขึ้น แผนสำรอง · ไม่ลบรายจ่ายและบันทึก" onClick={() => void confirmAsk('ล้างความคืบหน้าของทริป?', 'ล้าง').then((ok) => { if (ok) { resetTripProgress(); toast('ล้างแล้ว') } })} />
        </div>
      </Sec>
      {!isPreview && !isStandalone() && <div className="mt-6"><Note title="ติดตั้งบนหน้าจอหลัก">iPhone: ปุ่มแชร์ แล้วเลือกเพิ่มไปยังหน้าจอโฮม · Android: เมนูสามจุด แล้วเลือกติดตั้งแอป</Note></div>}
      <Sec title="เกี่ยวกับข้อมูล"><div className="card rows">
        <Fold title="แหล่งข้อมูล"><p className="t-body">ตารางรถตรวจกับ transport.opendata.ch เมื่อ {TIMETABLE_CHECKED} · พยากรณ์จาก Open-Meteo · แผนที่บนเขาและภาพดาวเทียมสวิส © swisstopo · แผนที่เมืองสวิสและทางเดิน © OpenStreetMap contributors · แผนที่และภาพดาวเทียม Alsace © IGN · เวลาและราคาอื่นมาจากคู่มือทริป ตรวจกับหน้างานเสมอ</p></Fold>
        <Fold title="เครดิตภาพ"><ul className="t-note space-y-1.5">{PHOTO_CREDITS.map((p) => <li key={p.file}>{p.title} · {p.by} · {p.lic}</li>)}</ul><Ext href="https://commons.wikimedia.org/" className="btn btn-sm mt-3">Wikimedia Commons</Ext></Fold>
      </div></Sec>
    </Page>
  )
}
/** Asks the provider whether the key works, without spending anything on an answer. */
function KeyTest({ provider, value }: { provider: AiProvider; value: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'bad' | 'net'>('idle')
  useEffect(() => setState('idle'), [value, provider])
  const run = async () => {
    setState('busy')
    try {
      const r = provider === 'claude'
        ? await fetch('https://api.anthropic.com/v1/models?limit=1', { headers: { 'x-api-key': value, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } })
        : await fetch('https://openrouter.ai/api/v1/key', { headers: { Authorization: `Bearer ${value}` } })
      setState(r.ok ? 'ok' : r.status === 401 || r.status === 403 ? 'bad' : 'net')
    } catch { setState('net') }
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!isPreview && <button className="btn btn-main btn-sm" disabled={!value || state === 'busy'} onClick={() => void run()}>{state === 'busy' ? 'กำลังทดสอบ' : 'ทดสอบรหัส'}</button>}
      <Ext href={provider === 'claude' ? 'https://console.anthropic.com/settings/keys' : 'https://openrouter.ai/settings/keys'} className="btn btn-sm">ขอรหัส</Ext>
      {state !== 'idle' && state !== 'busy' && <span role="status" className={`t-note font-semibold ${state === 'ok' ? 'text-ok' : 'text-glow-ink'}`}>{state === 'ok' ? 'ใช้ได้' : state === 'bad' ? 'รหัสไม่ถูกต้อง' : 'ยังทดสอบไม่ได้ เช็กเน็ตแล้วลองใหม่'}</span>}
    </div>
  )
}

/** Does the app know where we are? Says so in plain words. */
function Where({ gps }: { gps: boolean }) {
  const { fix, error } = useGeoWhen(gps)
  const near = fix && nearestPlace(fix)
  const turn = async (v: boolean) => {
    if (!v) return setSetting('gps', false)
    toast((await enableGps((x) => setSetting('gps', x))) ? 'เปิดตำแหน่งแล้ว' : 'ยังใช้ตำแหน่งไม่ได้ ตรวจสิทธิ์ในเบราว์เซอร์')
  }
  return (
    <Sec title="ตอนนี้เราอยู่ที่ไหน">
      {!can.geo ? <Note title="ที่นี่ยังอ่าน GPS ไม่ได้">{isPreview ? 'หน้าที่เปิดใน Claude อ่านตำแหน่งไม่ได้ แอปจึงบอกจุดปัจจุบันจากเวลาในแผน เมื่อเปิดจากเว็บจริงจะมีสวิตช์ให้เปิดตรงนี้' : 'เบราว์เซอร์นี้ไม่รองรับตำแหน่ง แอปจะบอกจากเวลาในแผนแทน'}</Note> : (
        <div className="card rows">
          <Toggle label="ใช้ตำแหน่ง" sub="คำนวณเวลาเดินไปสถานี และเช็กอินจุดแวะ ขณะเปิดแอป" on={gps} onChange={(v) => void turn(v)} />
          {gps && <div className="flex items-center gap-3 px-4 py-3.5" role="status"><MapPin size={22} className="shrink-0 text-glow-ink" /><div className="min-w-0 flex-1"><p className="t-item">{fix ? (near && near.m < 30_000 ? `ใกล้ ${near.name}` : 'ยังอยู่นอกเส้นทางทริป') : error === 'denied' ? 'ยังไม่ได้รับอนุญาต' : error ? 'หาสัญญาณไม่เจอ' : 'กำลังหาตำแหน่ง'}</p><p className="num t-note text-mute">{fix ? `${near && near.m < 30_000 ? `ห่าง ${fmtDist(near.m)} · ` : ''}คลาดเคลื่อนราว ${Math.round(fix.acc)} ม. · ${fmtClock(fix.ts)} น. ที่สวิส` : error === 'denied' ? 'เปิดสิทธิ์ตำแหน่งของเว็บนี้ในตั้งค่าเบราว์เซอร์' : error ? 'ลองออกไปที่โล่ง' : 'ใช้เวลาไม่กี่วินาที'}</p></div></div>}
        </div>
      )}
    </Sec>
  )
}
function Key({ label, v, set, ph }: { label: string; v: string; set: (v: string) => void; ph: string }) {
  const [show, setShow] = useState(false)
  return <label className="block"><span className="t-note mb-1.5 block font-semibold">{label}</span><span className="flex gap-2"><input type={show ? 'text' : 'password'} className="field min-w-0 flex-1" placeholder={ph} autoComplete="off" spellCheck={false} value={v} onChange={(e) => set(e.target.value.trim())} /><button type="button" className="icon-btn bg-surface-2" aria-label={show ? 'ซ่อนรหัส' : 'แสดงรหัส'} onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
}
