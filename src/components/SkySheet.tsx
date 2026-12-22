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
import { bestPart, LIGHT, type Hour } from '../lib/daylight'
import { FINE_DAYS, FIT_TH, fitOf, isTrend, optionsFor, RANGE, trendTh, trust, verdict, type Option } from '../lib/skyplan'
import { useStore } from '../lib/store'
import { zParts } from '../lib/time'
import { fxFor, isDaylight, loadForecast, MOVE, rate, swapAdvice, trend, wmo, type Board } from '../lib/weather'
import { cx, Ext, Fold, Note, Row, Sec, Seg, Sheet } from './ui'
import { FAR_NOTE, fxStamp, Move, ScoreDot, SkyIcon, TONE_BG, useBoard } from './WeatherBits'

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
          : <Grid board={board} swap={swap} today={today} pick={(d, id) => { setDate(d); setOpenId(id); setMode('day') }} />}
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
  const plan = list.find((o) => o.fit === 'plan')
  const part = plan && bestPart(board.hours?.[plan.r.fx]?.[date], plan.r.kind === 'town')
  const near = list.filter((o) => o.fit !== 'far')
  const far = list.filter((o) => o.fit === 'far')
  const day = useDays().find((d) => d.date === date)!
  const plans = PLAN_B.filter((p) => p.applies.includes(day.cid ?? day.n))
  const row = (o: Option) => <Place key={o.r.id} o={o} date={date} hours={board.hours?.[o.r.fx]?.[date]} on={openId === o.r.id} toggle={() => setOpenId(openId === o.r.id ? null : o.r.id)} />
  return (
    <>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="เลือกวันที่">
        {FX_DATES.map((d) => <button key={d} aria-pressed={d === date} onClick={() => setDate(d)} className={cx('flex min-h-14 flex-col items-center justify-center rounded-2xl px-0', isTrend(d, today) ? 'border-[1.5px] border-dashed border-mute/60' : 'border-0', d === date ? 'bg-brand text-white' : 'bg-surface')}><span className={cx('t-tiny', d !== date && 'text-mute')}>{dow(d)}</span><b className="num text-[1.0625rem]">{dayNo(d)}</b></button>)}
      </div>
      <div aria-live="polite"><Note tone={v.tone} title={v.title}>{v.text}{v.text && <br />}{plan?.sky && <>{plan.sky.th}{part && ` · ${part.th}`}<br /></>}{!plan?.sky && part && <>{part.th}<br /></>}{plan?.trend && <>{trendTh(plan.trend)}<br /></>}<span className="text-mute">{trust(date, today)}</span></Note></div>
      {!isDaylight(board) && <p className="t-note text-mute">ชุดนี้คิดจากค่าทั้งวันทั้งคืน กดโหลดใหม่ตอนมีเน็ต แล้วคะแนนจะคิดเฉพาะ 08:00–16:00 และแยกชั้นเมฆให้</p>}
      <Sec title="วิวภูเขา" note={`เรียงจากฟ้าดีสุด ออกจาก ${FRAME[date].from}`} className="!mt-5"><div className="card rows">{near.filter((o) => o.r.kind === 'view').map(row)}</div></Sec>
      <Sec title="เดินเมือง" note="เมฆมากก็ไปได้ ดูที่ฝนเป็นหลัก" className="!mt-5"><div className="card rows">{near.filter((o) => o.r.kind === 'town').map(row)}</div></Sec>
      {plans.length > 0 && list.find((o) => o.fit === 'plan')?.s.tone !== 'go' && <Sec title="แผนสำรองที่จัดไว้แล้ว" className="!mt-5"><div className="card rows">{plans.map((p) => <Row key={p.id} title={p.title} sub={p.when} onClick={() => leave(`planb/${p.id}`)} />)}</div></Sec>}
      {far.length > 0 && <div className="card"><Fold title={`ไกลเกินไปสำหรับวันนี้ ${far.length} ที่`} sub={far.map((o) => o.r.name).join(', ')}><div className="rows">{far.map((o) => <div key={o.r.id} className="flex items-center gap-3 py-2.5"><ScoreDot n={o.s.n} th={o.s.th} /><span className="min-w-0 flex-1"><span className="t-item block">{o.r.name}</span><span className="t-note block text-mute">{o.ride}</span></span></div>)}</div></Fold></div>}
    </>
  )
}

function Place({ o, date, hours, on, toggle }: { o: Option; date: string; hours?: Hour[]; on: boolean; toggle: () => void }) {
  const { r, f, s, fit } = o
  const town = r.kind === 'town'
  const best = bestPart(hours, town)
  const d = f.day
  const from = FRAME[date].stop
  return (
    <div>
      <button className="flex w-full items-center gap-3 border-0 bg-transparent px-4 py-3 text-left" aria-expanded={on} onClick={toggle}>
        <span className="flex shrink-0 flex-col items-center gap-0.5"><ScoreDot n={s.n} th={s.th} /><Move t={o.trend} num /></span>
        <span className="min-w-0 flex-1">
          <span className="t-item block">{r.name}</span>
          <span className="t-note block text-mute">{o.sky?.th ?? s.th} · {fit === 'plan' ? <b className="text-link">{FIT_TH.plan}</b> : fit === 'swap' ? <b className="text-link">{FIT_TH.swap}</b> : o.ride}</span>
        </span>
        <span className="flex shrink-0 flex-col items-center"><SkyIcon code={f.code} size={20} className="text-link" /><span className="num t-tiny text-mute">{f.hi}°</span></span>
        <ChevronDown size={18} className={cx('shrink-0 text-mute transition-transform', on && 'rotate-180')} />
      </button>
      {on && (
        <div className="rise space-y-3 px-4 pb-4">
          <p className="t-note"><b>{s.th}{o.sky && s.th !== o.sky.th ? ` · ${o.sky.th}` : ''}</b>{o.sky && <span className="block">{o.sky.more}</span>}{o.trend && <span className="block text-mute">{trendTh(o.trend)}</span>}</p>
          <p className="num t-note">{d ? '08:00–16:00 ' : 'ทั้งวันทั้งคืน '}{wmo(f.code).th} · แดด {f.sun} ชม. · เมฆ {f.cloud}% · โอกาสฝนหรือหิมะ {f.rain}% · ลม {f.wind} กม./ชม.{f.snow ? ` · หิมะใหม่ ${f.snow} ซม.` : ''} · {f.lo}° ถึง {f.hi}°</p>
          {d?.at != null && d.up != null && <Layers at={d.at} up={d.up} high={d.high} />}
          {hours && hours.length > 5 && <Hours h={hours} town={town} />}
          {best && <p className="t-note"><b>{best.th}</b> <span className="text-mute">{town ? 'แท่งสูงคือโอกาสแห้ง' : 'แท่งสูงคือวิวน่าจะเปิด'}</span></p>}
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

/** Cloud at three heights, highest on top, so it reads like the mountain. */
function Layers({ at, up, high }: { at: number; up: number; high?: number }) {
  const rows: [string, number][] = [...(high != null ? [['เหนือยอดเขา', high] as [string, number]] : []), ['ระดับยอดเขา', up], ['ระดับที่ยืน', at]]
  return (
    <dl className="space-y-1.5" aria-label="เมฆแยกตามความสูง">
      {rows.map(([th, v], i) => (
        <div key={th} className="flex items-center gap-2.5">
          <dt className="t-tiny w-[5.5rem] shrink-0 text-mute">{th}</dt>
          <dd className="flex min-w-0 flex-1 items-center gap-2.5"><span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-2"><span className={cx('block h-full rounded-full', high != null && i === 0 ? 'bg-mute/40' : v >= 60 ? 'bg-stop' : v >= 40 ? 'bg-glow' : 'bg-link')} style={{ width: `${Math.max(3, v)}%` }} /></span><span className="num t-tiny w-[5.25rem] shrink-0 whitespace-nowrap">เมฆ {v}%</span></dd>
        </div>
      ))}
    </dl>
  )
}

/** The hours the score is made of: tall is an open view (or a dry hour in a town), short is closed. */
function Hours({ h, town }: { h: Hour[]; town: boolean }) {
  const list = h.filter((x) => { const n = Number(x.t.slice(0, 2)); return n >= LIGHT.from && n < LIGHT.to })
  const v = (x: Hour) => Math.round((town ? x.pop : x.shut) ?? x.cloud)
  return (
    <div className="grid grid-flow-col gap-1" style={{ gridAutoColumns: '1fr' }} role="img" aria-label={`${town ? 'โอกาสฝน' : 'วิวถูกบัง'}รายชั่วโมง ${list.map((x) => `${x.t} ${v(x)}%`).join(' ')}`}>
      {list.map((x) => <span key={x.t} className="flex flex-col items-center gap-1"><span className="flex h-12 w-full items-end overflow-hidden rounded-lg bg-surface-2"><span className={cx('block w-full', v(x) > 75 ? 'bg-mute/45' : v(x) > 45 ? 'bg-link/45' : 'bg-link')} style={{ height: `${Math.max(8, 100 - v(x))}%` }} /></span><span className="num t-tiny text-mute">{Number(x.t.slice(0, 2))}</span></span>)}
    </div>
  )
}

/** Every place on every date. The ring marks the plan. */
function Grid({ board, swap, today, pick }: { board: Board; swap: boolean; today: string; pick: (date: string, id: string) => void }) {
  const cut = FX_DATES.findIndex((d) => isTrend(d, today))
  /** a dashed rule down the table where the fine forecast ends */
  const edge = (i: number) => i === cut && i > 0 && 'relative before:absolute before:-inset-y-0.5 before:-left-[3px] before:border-l-2 before:border-dashed before:border-mute/70 before:content-[""]'
  let moved = false
  return (
    <div>
      {(['view', 'town'] as const).map((k) => (
        <div key={k} className="@container mb-4">
          <div className="grid grid-cols-7 items-center gap-1 @[21.5rem]:grid-cols-[minmax(0,1fr)_repeat(7,2rem)]">
            {k === 'view' && cut >= 0 && <>
              <span className="hidden @[21.5rem]:block" />
              {cut > 0 && <span className="t-tiny truncate border-b-2 border-link pb-0.5 text-center font-semibold text-link" style={{ gridColumn: `span ${cut}` }}>{cut > 1 ? 'วางแผนได้' : 'ใช้ได้'}</span>}
              <span className="t-tiny truncate border-b-2 border-dashed border-mute/70 pb-0.5 text-center text-mute" style={{ gridColumn: `span ${FX_DATES.length - cut}` }}>แค่แนวโน้ม</span>
            </>}
            <b className="t-note col-span-7 @[21.5rem]:col-span-1">{k === 'view' ? 'วิวภูเขา' : 'เดินเมือง'}</b>
            {FX_DATES.map((d, i) => <span key={d} className={cx('num t-tiny text-center text-mute', edge(i))}>{dayNo(d)}</span>)}
            {REGIONS.filter((r) => r.kind === k).map((r) => (
              <div key={r.id} className="contents">
                <span className="t-tiny col-span-7 mt-1.5 font-semibold leading-tight @[21.5rem]:col-span-1 @[21.5rem]:mt-0"><span className="@[21.5rem]:hidden">{r.name}</span><span className="hidden @[21.5rem]:block">{r.name.replace('Kleine', 'Kl.').split(' · ').map((x) => <span key={x} className="block truncate">{x}</span>)}</span></span>
                {FX_DATES.map((d, i) => {
                  const f = fxFor(board, r.fx, d)
                  if (!f) return <span key={d} />
                  const s = rate(r.fx, f)
                  const fit = fitOf(r, d, swap)
                  const t = trend(board, r.fx, d)
                  const mv = t && Math.abs(t.by) >= MOVE
                  if (mv) moved = true
                  return <span key={d} className={cx('block', edge(i))}><button onClick={() => pick(d, r.id)} aria-label={`${r.name} วันที่ ${dayNo(d)} ${s.th} ${s.n} คะแนน${mv ? ` ${t.by > 0 ? 'ดีขึ้น' : 'แย่ลง'} ${Math.abs(t.by)}` : ''} ${FIT_TH[fit]}${isTrend(d, today) ? ' เป็นแค่แนวโน้ม' : ''}`} className={cx('num flex h-11 w-full flex-col items-center justify-center rounded-xl border-0 p-0 text-[0.875rem] font-bold leading-none', TONE_BG[s.tone], fit === 'plan' && 'ring-[2.5px] ring-ink', fit === 'far' && 'opacity-45')}>{s.n}<Move t={t} size={12} /></button></span>
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="t-note text-mute">กรอบเข้มคือแผนของเรา สีจางคือไกลเกินไปจากที่พักคืนนั้น แตะช่องไหนก็ได้เพื่อดูวิธีไป</p>
      {cut >= 0 && <p className="t-note mt-1.5 text-mute">หลังเส้นประ{cut > 0 ? '' : ' (ทุกวัน)'} {FAR_NOTE} ยังไม่ควรเปลี่ยนตั๋วเพราะตัวเลขนี้</p>}
      <p className="t-note mt-1.5 text-mute">{moved ? 'ลูกศรคือคะแนนขึ้นหรือลงจากพยากรณ์ครั้งก่อน' : 'ถ้าคะแนนขึ้นหรือลงจากพยากรณ์ครั้งก่อน จะมีลูกศรใต้ตัวเลข'}</p>
    </div>
  )
}

const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
const until = (at: number, days: number) => { const z = zParts(at + days * 86400000).date; return `${dayNo(z)} ${MON[Number(z.slice(5, 7)) - 1]}` }

/** Who made the forecast, who made the score, and where to double-check. */
export function Source({ board }: { board: Board }) {
  return (
    <div className="card">
      <Ext href={OPEN_METEO} className="flex w-full items-center gap-3 px-4 py-3"><span className="min-w-0 flex-1"><span className="t-note block text-mute">พยากรณ์มาจากเว็บ</span><span className="t-item block text-link">Open-Meteo.com</span><span className="t-tiny block text-mute">{fxStamp(board, true)}</span></span><ExternalLink size={18} className="shrink-0 text-mute" /></Ext>
      <div className="border-t border-line"><Ext href={METEO} className="flex w-full items-center gap-3 px-4 py-3"><span className="min-w-0 flex-1"><span className="t-note block text-mute">เช็กซ้ำกับกรมอุตุฯ สวิส</span><span className="t-item block text-link">MeteoSwiss.admin.ch</span></span><ExternalLink size={18} className="shrink-0 text-mute" /></Ext></div>
      <div className="border-t border-line"><Fold title="ตัวเลขนี้เชื่อได้แค่ไหน">
        <div className="t-note space-y-2">
          <p>Open-Meteo เป็นเว็บรวมพยากรณ์จากกรมอุตุฯ หลายประเทศ รวมทั้ง MeteoSwiss ของสวิสและ DWD ของเยอรมนี แล้วเลือกตัวที่ละเอียดสุดให้แต่ละจุด</p>
          <p>คะแนน 0–100 แอปนี้คิดเอง ไม่ใช่ตัวเลขของกรมอุตุฯ และไม่ใช่เปอร์เซ็นต์โอกาส ตั้งแต่ 65 ขึ้นไปคือน่าไป ต่ำกว่า 40 คือไม่น่าไป</p>
          <p>คิดเฉพาะ 08:00–16:00 ที่มีแสง ยอดเขาดูเมฆที่ระดับจุดยืนและระดับยอดเขาเป็นหลัก ตามด้วยแดด หิมะที่กำลังตก และลม ส่วนในเมืองดูโอกาสฝน หิมะ ลม และความหนาว</p>
          <p>เมฆแต่ละระดับเป็นค่าประมาณจากความชื้น ใช้บอกความเสี่ยงได้ แต่บอกไม่ได้แน่ว่าตอนนี้บนยอดขาวหรือใส</p>
          <p>หมอกและเมฆบนยอดเขาเปลี่ยนได้ในไม่กี่นาที ก่อนจ่ายค่าขึ้นเขาให้ดูกล้องสด</p>
        </div>
      </Fold></div>
      <div className="border-t border-line"><Fold title="แต่ละแหล่งทำนายได้ไกลกี่วัน">
        <div className="t-note space-y-2">
          <dl className="rows">{RANGE.map((x) => <div key={x.who} className="flex items-baseline gap-3 py-2"><dt className="min-w-0 flex-1"><b className="block">{x.who}</b><span className="text-mute">{x.what}</span></dt><dd className="num text-right"><b className="block">{x.days} วัน</b><span className="text-mute">{x.days >= 15 ? 'ครบทั้งทริป' : `ถึงราว ${until(board.at, x.days)}`}</span></dd></div>)}</dl>
          <p>Open-Meteo ใช้ตัวละเอียดก่อน พอเกินระยะก็ต่อด้วยตัวที่หยาบกว่า วันที่ไกลเกิน {FINE_DAYS} วันจึงเป็นแค่แนวโน้ม แอปไม่รู้ว่าช่องไหนใช้ตัวไหน</p>
          <p>เว็บและแอป MeteoSwiss เองแสดงล่วงหน้า 8 วัน</p>
        </div>
      </Fold></div>
    </div>
  )
}
