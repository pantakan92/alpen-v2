import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, CircleAlert, CircleMinus, Loader2, RefreshCw } from 'lucide-react'
import { MAPS } from '../data/maps'
import { can, isPreview } from '../lib/env'
import { enableGps, useGeoWhen } from '../lib/geo'
import { isStandalone } from '../lib/pwa'
import { setSetting, useStore } from '../lib/store'
import { toast } from '../lib/bus'
import { go } from '../lib/router'
import { DAYS } from '../data'
import { legsOf } from '../lib/path'
import { keepStreets, wants } from '../lib/route'
import { defaultMode, walkPlan } from '../lib/walkPlan'
import { cx, Note, Page, Sec } from '../components/ui'

type S = 'wait' | 'ok' | 'fix' | 'opt'
interface R { s: S; t: string; act?: [string, () => void | Promise<void>] }
const WAIT: R = { s: 'wait', t: 'กำลังตรวจ' }
const ask = async (url: string, ms = 9000) => fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(ms) })
const age = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** Every saved map and the app itself, looked up in what the phone has really stored. */
async function offline(): Promise<R> {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return { s: 'fix', t: 'เบราว์เซอร์นี้เก็บไว้ใช้ออฟไลน์ไม่ได้ ลอง Safari หรือ Chrome' }
  const reg = await navigator.serviceWorker.getRegistration()
  const files = [...Object.values(MAPS).map((m) => `./maps/${m.file}.webp`), './maps/overview.webp', './img/zermatt-village.webp', './index.html']
  const have = (await Promise.all(files.map((f) => caches.match(new URL(f, location.href).href, { ignoreSearch: true })))).filter(Boolean).length
  if (reg?.active && have === files.length) return { s: 'ok', t: `แผน ตารางรถ รูป และแผนที่ ${Object.keys(MAPS).length} เมือง อยู่ในเครื่องแล้ว` }
  return { s: 'fix', t: `เก็บแล้ว ${have} จาก ${files.length} ส่วน ต่อเน็ตแล้วเปิดหน้านี้ทิ้งไว้สักครู่`, act: ['โหลดให้ครบ', async () => { await reg?.update().catch(() => {}); location.reload() }] }
}
async function version(): Promise<R> {
  const mine = `รุ่น ${__BUILD__.id} · ${age.format(__BUILD__.at)} น.`
  try {
    const v = (await (await ask('./version.json')).json()) as { id: string }
    if (v.id === __BUILD__.id) return { s: 'ok', t: `ล่าสุดแล้ว · ${mine}` }
    return { s: 'fix', t: `มีรุ่นใหม่กว่า · เครื่องนี้ใช้${mine}`, act: ['อัปเดต', async () => { toast('กำลังโหลดรุ่นใหม่ รอสักครู่'); navigator.serviceWorker?.addEventListener('controllerchange', () => location.reload(), { once: true }); await (await navigator.serviceWorker?.getRegistration())?.update().catch(() => {}); setTimeout(() => location.reload(), 30_000) }] }
  } catch { return { s: 'opt', t: `ออฟไลน์ เช็กไม่ได้ · ${mine}` } }
}
async function clock(): Promise<R> {
  try {
    const t0 = Date.now()
    const d = Date.parse((await ask('./version.json')).headers.get('date') ?? '')
    if (!d) return { s: 'opt', t: 'เช็กกับเซิร์ฟเวอร์ไม่ได้' }
    const off = Math.round((Date.now() - (Date.now() - t0) / 2 - d) / 1000)
    return Math.abs(off) < 60 ? { s: 'ok', t: 'ตรง เวลารถและการเตือนเชื่อได้' } : { s: 'fix', t: `คลาดเคลื่อน ${Math.round(Math.abs(off) / 60)} นาที เปิดตั้งเวลาอัตโนมัติในเครื่อง` }
  } catch { return { s: 'opt', t: 'ออฟไลน์ เช็กไม่ได้' } }
}
const live = async (url: string, good: string): Promise<R> => {
  try { return (await ask(url)).ok ? { s: 'ok', t: good } : { s: 'opt', t: 'บริการไม่ตอบ แอปใช้ข้อมูลที่บันทึกไว้แทน' } } catch { return { s: 'opt', t: 'ต่อไม่ได้ แอปใช้ข้อมูลที่บันทึกไว้แทน' } }
}

/** Street names and junctions for the lines of our walks that are not on the phone yet. */
const streets = (energy: Parameters<typeof defaultMode>[0]) => DAYS.flatMap((d) => d.walks.flatMap((w) => wants(w, legsOf(w, walkPlan(w, defaultMode(energy)).list)).map((l) => ({ w, l }))))

export default function ReadyView() {
  const set = useStore((s) => s.settings)
  const { fix, error } = useGeoWhen(set.gps)
  const [r, setR] = useState<Record<string, R>>({})
  const put = useCallback((k: string, v: R) => setR((x) => ({ ...x, [k]: v })), [])
  const run = useCallback(() => {
    setR({})
    void offline().then((v) => put('off', v))
    void version().then((v) => put('ver', v))
    void clock().then((v) => put('clock', v))
    void live('https://transport.opendata.ch/v1/connections?from=Bern&to=Spiez&limit=1', 'ต่อได้ จะเห็นชานชาลาและรถล่าช้า').then((v) => put('sbb', v))
    void live('https://api.open-meteo.com/v1/forecast?latitude=46.02&longitude=7.75&daily=weather_code&timezone=Europe%2FZurich&forecast_days=1', 'ต่อได้ พยากรณ์อัปเดตทุกชั่วโมงเมื่อเปิดแอป').then((v) => put('fx', v))
    void (async () => {
      if (!navigator.storage?.persisted) return put('keep', { s: 'opt', t: 'เบราว์เซอร์นี้ไม่บอกสถานะ สำรองข้อมูลไว้เป็นระยะ' })
      if (await navigator.storage.persisted()) return put('keep', { s: 'ok', t: 'เครื่องจะไม่ลบข้อมูลเองเมื่อพื้นที่ใกล้เต็ม' })
      put('keep', { s: 'opt', t: 'เครื่องอาจลบข้อมูลเองถ้าพื้นที่ใกล้เต็ม', act: ['ขอเก็บถาวร', async () => { const ok = await navigator.storage.persist(); put('keep', ok ? { s: 'ok', t: 'เก็บถาวรแล้ว' } : { s: 'opt', t: 'เครื่องยังไม่อนุญาต ติดตั้งแอปไว้หน้าจอโฮมก่อน แล้วสำรองข้อมูลไว้' }) }] })
    })()
  }, [put])
  useEffect(() => { if (!isPreview) run() }, [run])
  if (isPreview) return <Page title="เช็กความพร้อม" fallback="guide"><Note title="ใช้ได้ในเว็บจริง">หน้านี้ตรวจ GPS แผนที่ออฟไลน์ และข้อมูลสดของเครื่อง ซึ่งหน้าตัวอย่างใน Claude ไม่มี</Note></Page>

  const gps: R = !can.geo ? { s: 'fix', t: 'เบราว์เซอร์นี้ไม่รองรับ' }
    : !set.gps ? { s: 'opt', t: 'ยังปิดอยู่', act: ['เปิดและทดสอบ', async () => { toast((await enableGps((v) => setSetting('gps', v))) ? 'ใช้ได้' : 'ยังใช้ไม่ได้ ตรวจสิทธิ์ในเบราว์เซอร์') }] }
    : fix ? { s: 'ok', t: `ใช้ได้ คลาดเคลื่อนราว ${Math.round(fix.acc)} ม.` } : error ? { s: 'fix', t: error === 'denied' ? 'ถูกปิดสิทธิ์ เปิดในตั้งค่าเบราว์เซอร์' : 'หาสัญญาณไม่เจอ ลองที่โล่ง' } : WAIT
  const bell: R = !set.notify ? { s: 'opt', t: 'ยังไม่ได้เปิด', act: ['ไปตั้งค่า', () => go('settings')] }
    : can.notify && Notification.permission === 'granted' ? { s: 'ok', t: 'เปิดแล้ว ทำงานขณะเปิดแอป' } : { s: 'opt', t: 'เตือนในแอปเท่านั้น เพราะเครื่องไม่อนุญาตการแจ้งเตือน' }
  const home: R = isStandalone() ? { s: 'ok', t: 'เปิดจากหน้าจอโฮมอยู่' } : { s: 'opt', t: 'iPhone: แชร์ แล้วเพิ่มไปยังหน้าจอโฮม · Android: เมนูสามจุด แล้วติดตั้งแอป' }
  const [got, setGot] = useState<{ n: number; of: number } | null>(null)
  const lack = streets(set.energy)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const names: R = got ? { s: 'wait', t: `กำลังเก็บ ${got.n} จาก ${got.of} ช่วง เปิดหน้านี้ไว้` }
    : !lack.length ? { s: 'ok', t: 'เก็บครบทุกเส้นทางแล้ว แผนที่บอกชื่อถนนได้แม้ไม่มีเน็ต' }
    : { s: 'opt', t: `ยังไม่ได้เก็บ ${lack.length} ช่วง บอกเลี้ยวซ้ายขวาได้อยู่แล้ว แต่จะไม่มีชื่อถนนตอนไม่มีเน็ต`, act: ['เก็บไว้', async () => { setGot({ n: 0, of: lack.length }); const n = await keepStreets(lack, () => alive.current, (k) => setGot({ n: k, of: lack.length })); setGot(null); toast(n === lack.length ? 'เก็บชื่อถนนครบแล้ว' : `เก็บได้ ${n} จาก ${lack.length} ช่วง กดอีกครั้งเพื่อเก็บต่อ`) }] }
  const key = set.aiProvider === 'claude' ? set.apiKey : set.orKey
  const ai: R = key ? { s: 'ok', t: 'ใส่รหัสแล้ว' } : { s: 'opt', t: 'ยังไม่ใส่รหัส ตอบได้เฉพาะเรื่องในแผน', act: ['ใส่รหัส', () => go('settings')] }
  const groups: [string, [string, R][]][] = [
    ['ต้องพร้อมก่อนบิน', [['ใช้ได้ไม่ต้องมีเน็ต', r.off ?? WAIT], ['รุ่นของแอป', r.ver ?? WAIT], ['นาฬิกาของเครื่อง', r.clock ?? WAIT], ['ติดตั้งบนหน้าจอโฮม', home], ['การเก็บข้อมูล', r.keep ?? WAIT]]],
    ['ช่วยให้ใช้ดีขึ้น', [['ตำแหน่ง GPS', gps], ['ชื่อถนนในแผนที่เดินตาม', names], ['เวลารถสด', r.sbb ?? WAIT], ['พยากรณ์สด', r.fx ?? WAIT], ['เตือนก่อนรถออก', bell], ['ถาม ALPEN', ai]]],
  ]
  const all = groups.flatMap(([, x]) => x.map(([, v]) => v))
  const bad = all.filter((x) => x.s === 'fix').length
  const todo = groups[0][1].filter(([, v]) => v.s === 'opt').length
  const ok = all.filter((x) => x.s === 'ok').length
  const busy = all.some((x) => x.s === 'wait')
  return (
    <Page title="เช็กความพร้อม" sub="ตรวจเครื่องนี้ ทำทีละเครื่อง" fallback="guide">
      <section className={cx('rounded-card p-5', bad || todo ? 'bg-warn-bg' : 'bg-ok-bg')} role="status">
        <p className="t-title">{busy ? 'กำลังตรวจ' : bad ? `ต้องแก้ ${bad} เรื่อง` : todo ? `ใช้ได้แล้ว เหลือ ${todo} เรื่องที่ควรทำก่อนบิน` : 'เครื่องนี้พร้อมเดินทาง'}</p>
        <p className="t-body">ผ่าน {ok} จาก {all.length} ข้อ</p>
      </section>
      {groups.map(([t, rows]) => (
        <Sec key={t} title={t}>
          <ul className="card rows">{rows.map(([name, x]) => (
            <li key={name} className="flex items-start gap-3 px-4 py-3.5">
              <span className={cx('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full', x.s === 'ok' ? 'bg-ok-bg text-ok' : x.s === 'fix' ? 'bg-stop-bg text-stop dark:text-ink' : 'bg-surface-2 text-mute')}>{x.s === 'ok' ? <Check size={17} strokeWidth={3} aria-label="ผ่าน" /> : x.s === 'fix' ? <CircleAlert size={17} aria-label="ต้องแก้" /> : x.s === 'wait' ? <Loader2 size={16} className="animate-spin" aria-label="กำลังตรวจ" /> : <CircleMinus size={17} aria-label="ไม่บังคับ" />}</span>
              <div className="min-w-0 flex-1"><p className="t-item">{name}</p><p className="t-note text-mute">{x.t}</p>{x.act && <button className="btn btn-sm mt-2" onClick={() => void x.act![1]()}>{x.act[0]}</button>}</div>
            </li>
          ))}</ul>
        </Sec>
      ))}
      <button className="btn mt-5 w-full" onClick={run}><RefreshCw size={18} /> ตรวจใหม่</button>
      <p className="t-note mt-3 text-mute">วิธีลองจริง: ให้หน้านี้ผ่านก่อน แล้วเปิดโหมดเครื่องบิน ปิดแอป เปิดใหม่ แผนและแผนที่ต้องขึ้นครบ</p>
    </Page>
  )
}
