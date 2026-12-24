import { useEffect, useRef, useState } from 'react'
import { BedDouble, Clock3, Footprints, Loader2, LocateFixed, Luggage, MapPin, Navigation, Phone, Plane, RefreshCw, ShoppingBasket, Sofa, Toilet, TrainFront, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import { LAST_CHECKED } from '../data/lastrides'
import { NEAR_CHECKED, NEAR_Q, NEAR_TH, TOWNS, type NearKind } from '../data/near'
import { stayById } from '../data/places'
import { close, toast } from '../lib/bus'
import { servicesFor } from '../lib/days'
import { can } from '../lib/env'
import { todayView } from '../lib/engine'
import { enableGps, fmtDist } from '../lib/geo'
import { AIRPORT_BY, AIRPORT_LAST, homePlan, type Ride } from '../lib/home'
import { pickTown, useHere } from '../lib/here'
import { gNear, gPlace, gTransitHere, gWalk, tel } from '../lib/links'
import { guests, nearby, pick as choose, townsFor, type NearHit } from '../lib/near'
import { go } from '../lib/router'
import { fetchTrips, REASON_TH, stopsNear, type Reply, type Trip } from '../lib/sbb'
import { setSetting } from '../lib/store'
import { fmtClock, fmtDur, thDate, zEpoch, zParts } from '../lib/time'
import { cx, Ext, Fold, Note, Pills, Row, Sec, Sheet } from './ui'
import { TripRow } from './Trips'

type H = ReturnType<typeof useHere>
const VIA = { gps: 'จาก GPS', pick: 'เลือกเอง', plan: 'ตามแผน' }

/** "You are here": where the answer is worked out from, and how to correct it. */
function PlaceBar({ h }: { h: H }) {
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const mine = townsFor(h.day)
  const list = [...mine, ...TOWNS.filter((t) => !mine.includes(t))]
  const cur = h.pick ?? list.find((t) => t.name === h.here?.name)?.id ?? ''
  const gps = async () => {
    pickTown(null, h.day.n)
    if (h.gps && h.here?.via === 'gps') return
    setBusy(true)
    const ok = await enableGps((v) => setSetting('gps', v))
    setBusy(false)
    if (!ok) { toast('หาตำแหน่งไม่ได้ เลือกเมืองแทนได้'); setOn(true) } else setOn(false)
  }
  return (
    <div className="card px-4 py-3">
      <div className="flex items-center gap-3">
        <MapPin size={20} className="shrink-0 text-link" />
        <p className="min-w-0 flex-1"><span className="t-item block">{h.here?.name ?? 'ยังไม่รู้ว่าอยู่ที่ไหน'}</span><span className="t-note block text-mute">{h.here ? VIA[h.here.via] : 'เลือกเมืองด้านล่าง'}{h.here?.acc && h.here.acc > 100 ? ` คลาดเคลื่อนราว ${Math.round(h.here.acc / 50) * 50} ม.` : ''}{!h.live ? ` · ดูล่วงหน้า วันที่ ${h.day.n} ตอน 14:00` : ''}</span></p>
        <button className="btn btn-sm" aria-expanded={on || !h.here} onClick={() => setOn(!on)}>เปลี่ยน</button>
      </div>
      {(on || !h.here) && <div className="mt-3 border-0 border-t border-solid border-line pt-3">
        {can.geo && <button className="btn btn-sm mb-2" disabled={busy} onClick={() => void gps()}>{busy ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />} ใช้ GPS</button>}
        <Pills<string> label="ตอนนี้อยู่ที่ไหน" value={cur} onChange={(id) => { pickTown(id, h.day.n); setOn(false) }} options={list.map((t) => ({ v: t.id, label: t.name }))} />
      </div>}
      {h.far && h.live && <p className="t-note mt-2 text-mute">GPS อยู่ไกลจากเส้นทาง จึงใช้ตำแหน่งตามแผน</p>}
      {h.gps && h.error === 'denied' && <p className="t-note mt-2 text-mute">ยังไม่ได้อนุญาตตำแหน่ง เปิดได้ในตั้งค่าเบราว์เซอร์</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ near me */
const KIND: [NearKind, LucideIcon][] = [['wc', Toilet], ['warm', Sofa], ['food', UtensilsCrossed], ['shop', ShoppingBasket], ['locker', Luggage]]
const openTh = (x: NearHit) => (x.state === 'open' ? `เปิดถึง ${x.until}` : x.state === 'soon' ? `เปิด ${x.until}` : x.state === 'shut' ? 'น่าจะปิดอยู่' : '')
const far = (x: NearHit) => (x.m < 40 ? (x.s.near ? 'ใกล้มาก ไม่ถึง 2 นาที' : 'อยู่ตรงนี้') : `เดิน ${x.min} นาที · ${fmtDist(x.m)} ทาง${x.dir}`)

export function NearSheet({ what, day }: { what?: NearKind; day?: number }) {
  const h = useHere(day)
  const [kind, setKind] = useState<NearKind>(what ?? 'wc')
  const relaxed = h.s.settings.energy === 'relax'
  const at = h.here?.at
  const list = at ? nearby(kind, at, h.now, { next: h.here!.next, relaxed, limit: 6 }) : []
  const best = choose(list, kind)
  const rest = list.filter((x) => x !== best)
  const target = h.live && h.here?.via !== 'pick' ? todayView(h.day, h.now, h.s).target : undefined
  const left = target ? Math.floor((target.leaveAt - h.now) / 60000) : null
  const cost = best ? (best.detour ?? best.min * 2) + 5 : 0
  return (
    <Sheet title="รอบตัวฉัน" sub={`ข้อมูลในเครื่อง ตรวจ ${NEAR_CHECKED}`} onClose={close} full>
      <div className="space-y-3 pt-1">
        <PlaceBar h={h} />
        <Pills<NearKind> label="หาอะไร" value={kind} onChange={setKind} options={KIND.map(([v]) => ({ v, label: NEAR_TH[v] }))} />
        {best && (
          <div className="rounded-card bg-[#0b3a3d] p-5 text-white" data-near="best">
            <p className="t-note text-white/85">{list[0] === best ? 'ใกล้สุด' : kind === 'wc' && guests(list[0].s) && !guests(best.s) ? 'แนะนำ เข้าได้โดยไม่ต้องซื้อของ' : 'แนะนำ เพราะอยู่ทางที่จะไปต่อ'}</p>
            <h2 className="t-title mt-0.5">{best.s.name}</h2>
            <p className="num t-item mt-1">{far(best)}{best.s.near && best.m >= 40 ? ' โดยประมาณ' : ''}</p>
            <p className="t-body mt-1 text-white/90">{best.s.note}</p>
            {openTh(best) && <p className="num t-note mt-1 text-white/85">{openTh(best)}</p>}
            {left != null && left >= 0 && left < 240 && <p className={cx('num t-note mt-3 rounded-xl px-3 py-2', left < cost ? 'bg-[#ffd9cf] font-semibold text-[#4a1204]' : 'bg-white/12')}>{target!.label} {fmtClock(target!.leaveAt)} เหลือ {fmtDur(left)} {left < cost ? 'อาจไปกลับไม่ทัน' : `ไปแล้วยังทัน ใช้ราว ${cost} นาที`}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2"><Ext href={gWalk(best.s)} className="btn bg-white !text-[#0b3a3d]"><Navigation size={18} /> นำทาง</Ext><Ext href={gPlace(best.s)} className="btn bg-white/15 !text-white"><MapPin size={18} /> ดูในแผนที่</Ext></div>
          </div>
        )}
        {rest.length > 0 && <div className="card rows">{rest.map((x) => { const I = KIND.find(([k]) => k === kind)![1]; return <Row key={x.s.id} icon={I} title={x.s.name} sub={<><span className="num block">{far(x)}{openTh(x) ? ` · ${openTh(x)}` : ''}</span>{x.s.note}</>} href={gPlace(x.s)} /> })}</div>}
        {at && !list.length && <Note title={`ไม่มี${NEAR_TH[kind]}ที่บันทึกไว้ในระยะเดิน`}>{kind === 'locker' ? 'ตู้ฝากอยู่ตามสถานีใหญ่ เช่น Luzern Bern Spiez และ Interlaken Ost' : 'เปิดดูรายการสดใน Google Maps ด้านล่าง หรือเปลี่ยนเมืองด้านบน'}</Note>}
        {at && <Ext href={gNear(NEAR_Q[kind], at)} className="btn w-full"><MapPin size={18} /> ดูรายการสดใน Google Maps</Ext>}
        <p className="t-note text-mute">{kind === 'wc' ? 'สถานีเมืองคิดราว CHF 1.50–2 จ่ายบัตรได้ ร้านอาหารส่วนใหญ่ให้เฉพาะลูกค้า บนบัสและกระเช้าไม่มีห้องน้ำ ' : ''}เวลาเปิดช่วงวันหยุดเปลี่ยนได้ ไม่มีเวลาเขียนไว้แปลว่ายังยืนยันไม่ได้</p>
      </div>
    </Sheet>
  )
}

/* ------------------------------------------------------------------ take me back now */
const same = (d: string, ms: number) => zParts(ms).date === d
const RideLine = ({ r }: { r: Ride }) => (
  <div className="flex items-center gap-3 px-4 py-3"><span className="clock w-16 shrink-0 text-[1.375rem]">{r.depHM}</span><span className="min-w-0 flex-1"><span className="num t-item block">ถึง{r.to ? ` ${r.to}` : ''} {r.arrHM} · {fmtDur((r.arr - r.dep) / 60000)}</span><span className="t-note block text-mute">{r.line}{r.changes != null ? ` · ${r.changes ? `เปลี่ยน ${r.changes} ครั้ง` : 'ไม่ต้องเปลี่ยน'}` : ''}</span></span></div>
)

export function HomeSheet({ day }: { day?: number }) {
  const h = useHere(day)
  const stay = stayById(h.day.stayId)
  const p = h.here ? homePlan(h.day, h.here.at, h.now, h.s) : null
  const [trips, setTrips] = useState<Reply<Trip[]> | null>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const seq = useRef(0)
  const airport = p?.goal === 'airport'
  // near enough that a ride makes no sense
  const onFoot = !!p?.walk?.best
  const need = p && !onFoot && p.from !== p.first
  const key = need ? `${p.from ?? `${h.here!.at.lat.toFixed(3)},${h.here!.at.lng.toFixed(3)}`}>${p.first}` : ''
  const load = async () => {
    if (!need) return
    const id = ++seq.current
    setBusy(true)
    const from = p.from ?? (await stopsNear(h.here!.at.lat, h.here!.at.lng))[0]
    const { date } = zParts(p.ready)
    const r: Reply<Trip[]> = from ? await fetchTrips(from, p.first, date, fmtClock(p.ready)) : { ok: false, reason: navigator.onLine === false ? 'offline' : 'network' }
    if (id !== seq.current) return
    setSrc(from ?? null)
    setTrips(r)
    setBusy(false)
  }
  // ask again when the place or the goal changes, and once a minute while it is open
  const again = useRef(load)
  again.current = load
  useEffect(() => { setTrips(null); void again.current(); const t = setInterval(() => { if (document.visibilityState === 'visible') void again.current() }, 60_000); return () => { clearInterval(t); seq.current++ } }, [key])
  const live = trips?.ok ? trips.data.filter((t) => t.dep + (t.delay ?? 0) * 60000 >= (p?.ready ?? 0) - 60000) : []
  const by = airport ? [zEpoch(h.day.date, AIRPORT_BY), zEpoch(h.day.date, AIRPORT_LAST)] : null
  const firstArr = live[0]?.arr ?? p?.saved[0]?.arr
  const last = p?.last[p.last.length - 1]
  const lastBag = p?.lastAfterBag[p.lastAfterBag.length - 1]
  const bagFirst = !!p?.bag?.sure && p.first === p.bag.stop && p.first !== p.to
  const atBag = !!p?.bag && p.town?.id === p.bag.town.id
  return (
    <Sheet title={airport ? 'ไปสนามบินเดี๋ยวนี้' : 'กลับที่พักเดี๋ยวนี้'} sub={airport ? 'WY154 ออก 20:35' : `${stay.name}, ${stay.city}`} onClose={close} full>
      <div className="space-y-3 pt-1">
        <PlaceBar h={h} />
        {p?.bag && <Note tone="warn" title={p.bag.sure ? `รับกระเป๋าที่ ${p.bag.stop} ก่อน` : `ถ้ายังไม่ได้รับกระเป๋าที่ ${p.bag.stop} แวะก่อน`} action={<button className="btn btn-sm" onClick={() => go('guide/bags')}><Luggage size={16} /> ดูเลขตู้</button>}>{atBag ? 'เปิดตู้รับกระเป๋าก่อนออกจากสถานี' : bagFirst ? `รอบรถด้านล่างพาไป ${p.bag.stop} ก่อน เผื่อเวลารับกระเป๋า 20 นาที แล้วต่อไป ${p.to}` : 'ลงรับแล้วค่อยไปต่อ'}</Note>}
        {p?.pre && need && <Note title={p.pre} />}

        {onFoot && !airport && <div className="rounded-card bg-[#0b3a3d] p-5 text-white"><p className="t-note text-white/85">อยู่ใกล้แล้ว เดินได้เลย</p><p className="clock mt-1 text-[2.5rem]">{p!.walk!.min} นาที</p><p className="t-body mt-1">{stay.name}, {stay.address}</p><Ext href={gWalk(stay)} className="btn mt-4 w-full bg-white !text-[#0b3a3d]"><Navigation size={18} /> นำทางเดินกลับ</Ext></div>}
        {airport && p?.from === p?.to && <Note tone="ok" title="ถึงสนามบินแล้ว">ไปเคาน์เตอร์ Oman Air ก่อน แล้วค่อยผ่านตรวจ</Note>}

        {need && <section aria-live="polite" aria-busy={busy}>
          <div className="mb-2 flex items-center justify-between gap-2 px-1"><p className="t-item min-w-0">{p.from ?? src ?? 'ป้ายใกล้สุด'} ไป {p.first}</p><button className="icon-btn -my-2" aria-label="โหลดรอบรถใหม่" disabled={busy} onClick={() => void load()}><RefreshCw size={18} className={busy ? 'animate-spin' : ''} /></button></div>
          {live.length > 0 ? <><ol className="card rows">{live.slice(0, 4).map((t, i) => <TripRow key={`${t.dep}${i}`} t={t} />)}</ol><p className="t-note mt-2 px-1 text-mute">ตารางจริง {h.live && same(zParts(Date.now()).date, h.now) ? 'ตอนนี้' : `${thDate(h.day.date)} จาก ${fmtClock(p.ready)}`} จาก transport.opendata.ch แตะเพื่อดูจุดเปลี่ยน</p></>
            : p.saved.length > 0 ? <><div className="card rows">{p.saved.slice(0, 4).map((r) => <RideLine key={r.depHM + r.line} r={r} />)}</div><p className="t-note mt-2 px-1 text-mute">{trips && !trips.ok ? `${REASON_TH[trips.reason].split(' · ')[0]} ` : busy ? 'กำลังถามตารางจริง ' : ''}ใช้ตารางที่บันทึกไว้ {LAST_CHECKED}{p.dense ? '' : ' ระหว่างนี้อาจมีรอบอื่น'} ดูจอสถานีก่อนขึ้น</p></>
            : busy || !trips ? <p className="card t-body flex items-center gap-2 px-4 py-5 text-mute"><Loader2 size={18} className="animate-spin" /> กำลังถามตารางรถ</p>
            : <Note tone="warn" title={trips.ok ? 'ไม่พบรถจากตรงนี้แล้วคืนนี้' : `${REASON_TH[trips.reason].split(' · ')[0]} และไม่มีรอบที่บันทึกไว้จากตรงนี้`} action={<Ext href={gTransitHere(p.first)} className="btn btn-sm"><TrainFront size={16} /> เปิด Google Maps</Ext>}>ถามเจ้าหน้าที่สถานี หรือให้โรงแรมใกล้ ๆ เรียกแท็กซี่</Note>}
          {by && firstArr != null && p.first === p.to && <div className="mt-3"><Note tone={firstArr <= by[0] ? 'ok' : firstArr <= by[1] ? 'warn' : 'stop'} title={firstArr <= by[0] ? `ถึงสนามบิน ${fmtClock(firstArr)} ทัน` : firstArr <= by[1] ? `ถึงสนามบิน ${fmtClock(firstArr)} กระชั้น` : `ถึงสนามบิน ${fmtClock(firstArr)} เสี่ยงตกเครื่อง`}>ควรถึงก่อน {AIRPORT_BY} อย่างช้า {AIRPORT_LAST}</Note></div>}
          {by && p.first !== p.to && <div className="mt-3"><Note title={`จาก ${p.first} ไปสนามบิน`}>รถออก {servicesFor('d7-t5').map((x) => x[0]).join(' ')} ขบวนตรงใช้ 2 ชม. 10 นาที ควรถึงก่อน {AIRPORT_BY} อย่างช้า {AIRPORT_LAST}</Note></div>}
        </section>}

        {need && !airport && last && <div className="card flex items-start gap-3 p-4" data-home="last"><Clock3 size={20} className="mt-0.5 shrink-0 text-link" /><div className="min-w-0 flex-1"><p className="num t-item">รอบสุดท้ายจาก {p.from} {last.depHM} ถึง {last.arrHM}{same(h.day.date, last.arr) ? '' : ' หลังเที่ยงคืน'}</p><p className="t-note text-mute">{last.line} · เปลี่ยน {last.changes} ครั้ง</p>{p.last.length > 1 && <p className="num t-note text-mute">ก่อนหน้านั้น {p.last.slice(0, -1).map((r) => r.depHM).join(' ')}</p>}{lastBag && <p className="num t-note mt-1 font-semibold">ถ้าแวะรับกระเป๋า รอบสุดท้ายจาก {p.bag!.stop} คือ {lastBag.depHM}</p>}<p className="t-note mt-1 text-mute">ตารางที่บันทึกไว้ {LAST_CHECKED}</p></div></div>}

        {!airport && <Sec title={`ถึง ${stay.station} แล้ว`} className="!mt-6"><div className="card rows">
          <Row icon={Footprints} title="เดินไปที่พัก" sub={stay.fromStation} href={gWalk(stay)} />
          <Row icon={BedDouble} title={stay.address} sub={`เช็กอิน ${stay.checkIn}`} />
          <Row icon={Phone} title={`โทรหาที่พัก${stay.phoneNote ? ` · ${stay.phoneNote}` : ''}`} sub="ถ้าจะถึงดึก หรือหาทางเข้าไม่เจอ" href={tel(stay.phone)} />
        </div></Sec>}
        {airport && <div className="card rows"><Row icon={Plane} title="ขั้นตอนที่สนามบิน" sub="เช็กอิน คืนภาษี และประตูขึ้นเครื่อง" onClick={() => go('guide/airport')} /></div>}
        {p?.walk && !onFoot && <div className="card"><Fold title={`หรือเดินราว ${p.walk.min} นาที`}><Ext href={gWalk(stay)} className="btn w-full"><Navigation size={18} /> นำทางเดินกลับ</Ext></Fold></div>}
      </div>
    </Sheet>
  )
}
