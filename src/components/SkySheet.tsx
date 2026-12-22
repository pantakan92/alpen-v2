import { useState } from 'react'
import { ArrowLeftRight, ChevronDown, ExternalLink, Footprints, RefreshCw, TrainFront, Video } from 'lucide-react'
import { FX_DATES } from '../data/forecast'
import { FRAME, REGIONS } from '../data/regions'
import { PLAN_B } from '../data/planb'
import { close, open, toast } from '../lib/bus'
import { nowMs } from '../lib/clock'
import { useDays } from '../lib/days'
import { can } from '../lib/env'
import { METEO, OPEN_METEO } from '../lib/links'
import { go } from '../lib/router'
import { clearest, FIT_TH, fitOf, optionsFor, trust, verdict, type Option } from '../lib/skyplan'
import { useStore } from '../lib/store'
import { zParts } from '../lib/time'
import { fxFor, loadForecast, rate, swapAdvice, wmo, type Board, type Hour } from '../lib/weather'
import { cx, Ext, Fold, Note, Row, Sec, Seg, Sheet } from './ui'
import { fxStamp, ScoreDot, SkyIcon, TONE_BG, useBoard } from './WeatherBits'

const dayNo = (date: string) => String(Number(date.slice(8)))
const DOW = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']
const dow = (date: string) => DOW[new Date(`${date}T12:00:00Z`).getUTCDay()]
const leave = (to: string) => { close(); go(to) }

/** Where is the sky good on a date, what would going there take, and where the numbers come from. */
export default function SkySheet({ date: start }: { date?: string }) {
  const { board } = useBoard()
  const swap = useStore((s) => s.swap23)
  const today = zParts(nowMs()).date
  const [mode, setMode] = useState<'day' | 'grid'>('day')
  const [date, setDate] = useState(start ?? (FX_DATES.includes(today) ? today : FX_DATES[0]))
  const [openId, setOpenId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const reload = () => { setBusy(true); void loadForecast(true).then((b) => { setBusy(false); toast(b.error ?? 'พยากรณ์ล่าสุดแล้ว') }) }
  return (
    <Sheet title="ที่ไหนฟ้าดี" sub={fxStamp(board)} onClose={close} full>
      <div className="space-y-4 pt-1">
        <Seg<'day' | 'grid'> label="มุมมอง" value={mode} onChange={setMode} options={[{ v: 'day', label: 'เลือกวัน' }, { v: 'grid', label: 'ตารางทั้งทริป' }]} />
        {mode === 'day'
          ? <DayPick board={board} date={date} setDate={(d) => { setDate(d); setOpenId(null) }} swap={swap} today={today} openId={openId} setOpenId={setOpenId} />
          : <Grid board={board} swap={swap} pick={(d, id) => { setDate(d); setOpenId(id); setMode('day') }} />}
        <Source board={board} />
        {can.net && <button className="btn w-full" disabled={busy} onClick={reload}><RefreshCw size={17} className={busy ? 'animate-spin' : ''} /> โหลดใหม่</button>}
        <button className="btn w-full" onClick={() => open({ kind: 'swap' })}><ArrowLeftRight size={18} /> เทียบก่อนสลับ 27 กับ 28</button>
      </div>
    </Sheet>
  )
}

function DayPick({ board, date, setDate, swap, today, openId, setOpenId }: { board: Board; date: string; setDate: (d: string) => void; swap: boolean; today: string; openId: string | null; setOpenId: (id: string | null) => void }) {
  const list = optionsFor(board, date, swap)
  const v = verdict(list, swapAdvice(board, swap))
  const near = list.filter((o) => o.fit !== 'far')
  const far = list.filter((o) => o.fit === 'far')
  const day = useDays().find((d) => d.date === date)!
  const plans = PLAN_B.filter((p) => p.applies.includes(day.cid ?? day.n))
  const row = (o: Option) => <Place key={o.r.id} o={o} date={date} hours={board.hours?.[o.r.fx]?.[date]} on={openId === o.r.id} toggle={() => setOpenId(openId === o.r.id ? null : o.r.id)} />
  return (
    <>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="เลือกวันที่">
        {FX_DATES.map((d) => <button key={d} aria-pressed={d === date} onClick={() => setDate(d)} className={cx('flex min-h-14 flex-col items-center justify-center rounded-2xl border-0 px-0', d === date ? 'bg-brand text-white' : 'bg-surface')}><span className={cx('t-tiny', d !== date && 'text-mute')}>{dow(d)}</span><b className="num text-[1.0625rem]">{dayNo(d)}</b></button>)}
      </div>
      <div aria-live="polite"><Note tone={v.tone} title={v.title}>{v.text}{v.text && <br />}<span className="text-mute">{trust(date, today)}</span></Note></div>
      <Sec title="วิวภูเขา" note={`เรียงจากฟ้าดีสุด ออกจาก ${FRAME[date].from}`} className="!mt-5"><div className="card rows">{near.filter((o) => o.r.kind === 'view').map(row)}</div></Sec>
      <Sec title="เดินเมือง" note="เมฆมากก็ไปได้ ดูที่ฝนเป็นหลัก" className="!mt-5"><div className="card rows">{near.filter((o) => o.r.kind === 'town').map(row)}</div></Sec>
      {plans.length > 0 && list.find((o) => o.fit === 'plan')?.s.tone !== 'go' && <Sec title="แผนสำรองที่จัดไว้แล้ว" className="!mt-5"><div className="card rows">{plans.map((p) => <Row key={p.id} title={p.title} sub={p.when} onClick={() => leave(`planb/${p.id}`)} />)}</div></Sec>}
      {far.length > 0 && <div className="card"><Fold title={`ไกลเกินไปสำหรับวันนี้ ${far.length} ที่`} sub={far.map((o) => o.r.name).join(', ')}><div className="rows">{far.map((o) => <div key={o.r.id} className="flex items-center gap-3 py-2.5"><ScoreDot n={o.s.n} th={o.s.th} /><span className="min-w-0 flex-1"><span className="t-item block">{o.r.name}</span><span className="t-note block text-mute">{o.ride}</span></span></div>)}</div></Fold></div>}
    </>
  )
}

function Place({ o, date, hours, on, toggle }: { o: Option; date: string; hours?: Hour[]; on: boolean; toggle: () => void }) {
  const { r, f, s, fit } = o
  const best = clearest(hours)
  const from = FRAME[date].stop
  return (
    <div>
      <button className="flex w-full items-center gap-3 border-0 bg-transparent px-4 py-3 text-left" aria-expanded={on} onClick={toggle}>
        <ScoreDot n={s.n} th={s.th} />
        <span className="min-w-0 flex-1">
          <span className="t-item block">{r.name}</span>
          <span className="t-note block text-mute">{s.th} · {fit === 'plan' ? <b className="text-link">{FIT_TH.plan}</b> : fit === 'swap' ? <b className="text-link">{FIT_TH.swap}</b> : o.ride}</span>
        </span>
        <span className="flex shrink-0 flex-col items-center"><SkyIcon code={f.code} size={20} className="text-link" /><span className="num t-tiny text-mute">{f.hi}°</span></span>
        <ChevronDown size={18} className={cx('shrink-0 text-mute transition-transform', on && 'rotate-180')} />
      </button>
      {on && (
        <div className="rise space-y-3 px-4 pb-4">
          <p className="num t-note">{wmo(f.code).th} · แดด {f.sun} ชม. · เมฆ {f.cloud}% · โอกาสฝนหรือหิมะ {f.rain}% · ลม {f.wind} กม./ชม.{f.snow ? ` · หิมะใหม่ ${f.snow} ซม.` : ''} · {f.lo}° ถึง {f.hi}°</p>
          {hours && hours.length > 5 && <Hours h={hours} />}
          {best && <p className="t-note"><b>{best.cloud >= 85 ? 'เมฆมากทั้งวัน ไม่มีช่วงที่เปิดชัด' : `เมฆน้อยสุดช่วง ${best.from}–${best.to}`}</b> <span className="text-mute">แท่งสูงคือฟ้าโปร่ง</span></p>}
          <ul className="t-note space-y-1.5">
            {fit !== 'plan' && <li className="flex gap-2"><TrainFront size={17} className="mt-0.5 shrink-0 text-link" />{o.ride}{fit !== 'swap' && o.out > 0 ? ` · ${FIT_TH[fit]}` : ''}</li>}
            {o.effect.map((e) => <li key={e} className="flex gap-2"><span className="mx-1.5 mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-link" />{e}</li>)}
          </ul>
          <div className="flex flex-wrap gap-2">
            {fit === 'swap' && <button className="btn btn-main btn-sm" onClick={() => open({ kind: 'swap' })}><ArrowLeftRight size={16} /> ดูผลแล้วสลับ</button>}
            {fit !== 'plan' && fit !== 'swap' && o.out > 0 && <button className="btn btn-main btn-sm" onClick={() => leave(`guide/live/${encodeURIComponent(from)}/${encodeURIComponent(r.stop)}/${date}`)}><TrainFront size={16} /> ดูรอบรถ</button>}
            <button className="btn btn-sm" onClick={() => leave(`walk/${r.walk}`)}><Footprints size={16} /> ที่นั่นทำอะไร</button>
            {r.cam && <button className="btn btn-sm" onClick={() => open({ kind: 'webcams', ids: [r.cam!] })}><Video size={16} /> กล้องสด</button>}
          </div>
        </div>
      )}
    </div>
  )
}

/** Cloud through the day: tall and blue is open sky, short and grey is closed. */
function Hours({ h }: { h: Hour[] }) {
  const list = h.filter((x) => x.t >= '08:00' && x.t <= '17:00')
  return (
    <div className="grid grid-flow-col gap-1" style={{ gridAutoColumns: '1fr' }} role="img" aria-label={`เมฆรายชั่วโมง ${list.map((x) => `${x.t} ${x.cloud}%`).join(' ')}`}>
      {list.map((x) => {
        const fog = x.code === 45 || x.code === 48
        return <span key={x.t} className="flex flex-col items-center gap-1"><span className="flex h-12 w-full items-end overflow-hidden rounded-lg bg-surface-2"><span className={cx('block w-full', fog || x.cloud > 75 ? 'bg-mute/45' : x.cloud > 45 ? 'bg-link/45' : 'bg-link')} style={{ height: `${Math.max(10, 100 - (fog ? 100 : x.cloud))}%` }} /></span><span className="num t-tiny text-mute">{Number(x.t.slice(0, 2))}</span></span>
      })}
    </div>
  )
}

/** Every place on every date. The ring marks the plan. */
function Grid({ board, swap, pick }: { board: Board; swap: boolean; pick: (date: string, id: string) => void }) {
  return (
    <div>
      {(['view', 'town'] as const).map((k) => (
        <div key={k} className="@container mb-4">
          <div className="grid grid-cols-7 items-center gap-1 @[21.5rem]:grid-cols-[minmax(0,1fr)_repeat(7,2rem)]">
            <b className="t-note col-span-7 @[21.5rem]:col-span-1">{k === 'view' ? 'วิวภูเขา' : 'เดินเมือง'}</b>
            {FX_DATES.map((d) => <span key={d} className="num t-tiny text-center text-mute">{dayNo(d)}</span>)}
            {REGIONS.filter((r) => r.kind === k).map((r) => (
              <div key={r.id} className="contents">
                <span className="t-tiny col-span-7 mt-1.5 font-semibold leading-tight @[21.5rem]:col-span-1 @[21.5rem]:mt-0"><span className="@[21.5rem]:hidden">{r.name}</span><span className="hidden @[21.5rem]:block">{r.name.replace('Kleine', 'Kl.').split(' · ').map((x) => <span key={x} className="block truncate">{x}</span>)}</span></span>
                {FX_DATES.map((d) => {
                  const f = fxFor(board, r.fx, d)
                  if (!f) return <span key={d} />
                  const s = rate(r.fx, f)
                  const fit = fitOf(r, d, swap)
                  return <button key={d} onClick={() => pick(d, r.id)} aria-label={`${r.name} วันที่ ${dayNo(d)} ${s.th} ${s.n} คะแนน ${FIT_TH[fit]}`} className={cx('num grid h-11 place-items-center rounded-xl border-0 p-0 text-[0.875rem] font-bold', TONE_BG[s.tone], fit === 'plan' && 'ring-[2.5px] ring-ink', fit === 'far' && 'opacity-45')}>{s.n}</button>
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="t-note text-mute">กรอบเข้มคือแผนของเรา สีจางคือไกลเกินไปจากที่พักคืนนั้น แตะช่องไหนก็ได้เพื่อดูวิธีไป</p>
    </div>
  )
}

/** Who made the forecast, who made the score, and where to double-check. */
export function Source({ board }: { board: Board }) {
  return (
    <div className="card">
      <Ext href={OPEN_METEO} className="flex w-full items-center gap-3 px-4 py-3"><span className="min-w-0 flex-1"><span className="t-note block text-mute">พยากรณ์มาจากเว็บ</span><span className="t-item block text-link">Open-Meteo.com</span><span className="t-tiny block text-mute">{fxStamp(board, true)}</span></span><ExternalLink size={18} className="shrink-0 text-mute" /></Ext>
      <div className="border-t border-line"><Ext href={METEO} className="flex w-full items-center gap-3 px-4 py-3"><span className="min-w-0 flex-1"><span className="t-note block text-mute">เช็กซ้ำกับกรมอุตุฯ สวิส</span><span className="t-item block text-link">MeteoSwiss.admin.ch</span></span><ExternalLink size={18} className="shrink-0 text-mute" /></Ext></div>
      <div className="border-t border-line"><Fold title="ตัวเลขนี้เชื่อได้แค่ไหน">
        <div className="t-note space-y-2">
          <p>Open-Meteo เป็นเว็บรวมพยากรณ์จากกรมอุตุฯ หลายประเทศ รวมทั้ง MeteoSwiss ของสวิสและ DWD ของเยอรมนี แล้วเลือกตัวที่ละเอียดสุดให้แต่ละจุด</p>
          <p>คะแนน 0–100 แอปนี้คิดเอง ไม่ใช่ตัวเลขของกรมอุตุฯ ยอดเขาคิดจากเมฆ แดด หิมะ และลม ส่วนในเมืองคิดจากฝน หิมะ ลม และความหนาว ตั้งแต่ 65 ขึ้นไปคือน่าไป ต่ำกว่า 40 คือไม่น่าไป</p>
          <p>หมอกและเมฆบนยอดเขาเปลี่ยนได้ในไม่กี่นาที ก่อนจ่ายค่าขึ้นเขาให้ดูกล้องสด</p>
        </div>
      </Fold></div>
    </div>
  )
}
