import { useState } from 'react'
import { ArrowLeftRight, ChevronDown, ExternalLink, Footprints, LifeBuoy, RefreshCw, TrainFront, Video } from 'lucide-react'
import { FX_DATES } from '../data/forecast'
import { FRAME, REGIONS } from '../data/regions'
import { PLAN_B } from '../data/planb'
import { close, open, toast } from '../lib/bus'
import { nowMs } from '../lib/clock'
import { useDays } from '../lib/days'
import { can } from '../lib/env'
import { METEO, OPEN_METEO } from '../lib/links'
import { go } from '../lib/router'
import { bestPart, closed, hourNo, LIGHT, type Hour } from '../lib/daylight'
import { climbOf } from '../lib/heights'
import { HIT, WORTH } from '../data/skill'
import { STATIONS_OF } from '../data/heights'
import { Heights, LiveHeights } from './Heights'
import { Runs } from './Runs'
import { Spread } from './Spread'
import { Sightline } from './Sightline'
import { farShort } from '../lib/visibility'
import { ahead, FINE_DAYS, FIT_TH, fitOf, isTrend, optionsFor, RANGE, streak, PICK_DAYS, SURE_TH, sureOf, townSky, trendTh, trust, verdict, villageTh, when, type Option } from '../lib/skyplan'
import { stayHours } from '../lib/stay'
import { setSetting, useStore } from '../lib/store'
import { zParts } from '../lib/time'
import { AGREE_TH, ageTh, agreeTh, fxFor, isLoading, isOld, temps, tempTh, history, hourBad, hourScore, isDaylight, loadForecast, MODELS, modelViews, MOVE, nameOf, rate, scoreTone, sides, swapAdvice, swapOpen, trend, wmo, type Basis, type Board, type Views } from '../lib/weather'
import { PassLine, PassTag } from './PassTag'
import { cx, Ext, Fold, Note, Row, Sec, Seg, Sheet } from './ui'
import { FAR_NOTE, fxStamp, Move, OLD_BG, ScoreDot, slot, SkyIcon, TONE_BG, useBoard } from './WeatherBits'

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
  const basis = useStore((s) => s.settings.skyBy ?? 'stay')
  const reload = () => { setBusy(true); void loadForecast(true).then((b) => { setBusy(false); toast(b.error ?? 'พยากรณ์ล่าสุดแล้ว') }) }
  return (
    <Sheet title="ที่ไหนฟ้าดี" sub={fxStamp(board)} onClose={close} full>
      <div className="space-y-4 pt-1">
        <Seg<'day' | 'grid'> label="มุมมอง" value={mode} onChange={setMode} options={[{ v: 'day', label: 'เลือกวัน' }, { v: 'grid', label: 'ตารางทั้งทริป' }]} />
        <div>
          <p className="t-note mb-1.5 text-mute">คิดคะแนนจาก</p>
          <Seg<Basis> label="คิดคะแนนจาก" value={basis} onChange={(v) => setSetting('skyBy', v)} options={[{ v: 'stay', label: 'เวลาที่เราอยู่จริง' }, { v: 'day', label: 'ทั้งวัน 08–16 น.' }]} />
        </div>
        {mode === 'day'
          ? <DayPick board={board} date={date} setDate={(d) => { setDate(d); setOpenId(null) }} swap={swap} today={today} openId={openId} setOpenId={setOpenId} />
          : <Grid board={board} swap={swap} today={today} pick={(d, id) => { setDate(d); setOpenId(id); setMode('day') }} />}
        <Source board={board} />
        {can.net && <button className="btn w-full" disabled={busy} onClick={reload}><RefreshCw size={17} className={busy ? 'animate-spin' : ''} /> โหลดใหม่</button>}
        {swapOpen(today) && <button className="btn w-full" onClick={() => open({ kind: 'swap' })}><ArrowLeftRight size={18} /> เทียบก่อนสลับ 27 กับ 28</button>}
      </div>
    </Sheet>
  )
}

function DayPick({ board, date, setDate, swap, today, openId, setOpenId }: { board: Board; date: string; setDate: (d: string) => void; swap: boolean; today: string; openId: string | null; setOpenId: (id: string | null) => void }) {
  const list = optionsFor(board, date, swap)
  const old = isOld(board)
  const v = old ? { tone: 'warn' as const, title: isLoading() ? 'กำลังโหลดพยากรณ์ล่าสุด' : `พยากรณ์ชุดนี้เก่า ${ageTh(board)}`, text: isLoading() ? `ตัวเลขสีเทาคือชุดเก่า ${ageTh(board)} รอสักครู่ คะแนนอาจเปลี่ยนมาก` : 'ตัวเลขสีเทาคือชุดเก่า ต่อเน็ตแล้วกดโหลดใหม่ก่อนตัดสินใจ' } : verdict(list, swapAdvice(board, swap))
  const plan = list.find((o) => o.fit === 'plan')
  const part = plan && bestPart(board.hours?.[plan.r.fx]?.[date], plan.r.kind === 'town', hourBad(plan.r.fx))
  const sure = plan && sureOf(plan, today)
  const near = list.filter((o) => o.fit !== 'far')
  const far = list.filter((o) => o.fit === 'far')
  const day = useDays().find((d) => d.date === date)!
  const plans = PLAN_B.filter((p) => p.applies.includes(day.cid ?? day.n))
  const row = (o: Option) => <Place key={o.r.id} o={o} date={date} today={today} board={board} hours={board.hours?.[o.r.fx]?.[date]} on={openId === o.r.id} toggle={() => setOpenId(openId === o.r.id ? null : o.r.id)} />
  return (
    <>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="เลือกวันที่">
        {FX_DATES.map((d) => <button key={d} aria-pressed={d === date} onClick={() => setDate(d)} className={cx('flex min-h-14 flex-col items-center justify-center rounded-2xl px-0', isTrend(d, today) ? 'border-[1.5px] border-dashed border-mute/60' : 'border-0', d === date ? 'bg-brand text-white' : 'bg-surface')}><span className={cx('t-tiny', d !== date && 'text-mute')}>{dow(d)}</span><b className="num text-[1.0625rem]">{dayNo(d)}</b></button>)}
      </div>
      <div aria-live="polite"><Note tone={v.tone} title={v.title}>{v.text}{v.text && <br />}{!old && <>{plan && 'best' in v && v.best && v.best !== plan && <>แผนเดิม {plan.r.name}: </>}{plan?.sky && <>{plan.stay?.plan && basisLabel(plan, date)}{plan.sky.th}{` · ${plan.timing ?? part?.th ?? ''}`.replace(/ · $/, '')}<br /></>}{!plan?.sky && plan && (plan.timing ?? part?.th) && <>{basisLabel(plan, date)}{plan.timing ?? part?.th}<br /></>}{plan?.trend && <>{trendTh(plan.trend)}<br /></>}{plan?.views && <>{plan.views.agree === 'split' ? sides(plan.views, plan.r.kind === 'town') : agreeTh(plan.views)}{sure && ` · ${SURE_TH[sure]}`}<br /></>}</>}<span className="text-mute">{trust(date, today)}</span></Note></div>
      {!!board.missing && <p className="t-note text-mute">รอบนี้โหลดมาไม่ครบ {board.missing} ช่อง ช่องที่ขาดใช้พยากรณ์ชุดก่อน{board.oldAt ? ` (${when(board.oldAt)})` : ''}</p>}
      {board.error && board.source !== 'bundled' && !board.lost?.length && <p className="t-note text-warn">{board.error}</p>}
      {!!board.lost?.length && <p className="t-note text-warn">รอบนี้ข้อมูลจาก{board.lost.map(nameOf).join('และ')}โหลดไม่มา คะแนนคิดจากแหล่งที่เหลือ กดโหลดใหม่อีกครั้งได้</p>}
      {!board.lost?.length && board.models && !board.models.by.us && <p className="t-note text-mute">รอบนี้ไม่มีข้อมูลสหรัฐฯ คะแนนอาจต่างจากรอบก่อนเล็กน้อยเพราะเหตุนี้ ไม่ใช่เพราะอากาศเปลี่ยน</p>}
      {!isDaylight(board) && <p className="t-note text-mute">ชุดนี้คิดจากค่าทั้งวันทั้งคืน กดโหลดใหม่ตอนมีเน็ต แล้วคะแนนจะคิดเฉพาะเวลากลางวันและแยกชั้นเมฆให้</p>}
      {near.some((o) => o.r.kind === 'view' && !o.r.spare) ? <Sec title="วิวภูเขา" note={`เรียงจากฟ้าดีสุด ออกจาก ${FRAME[date].from}`} className="!mt-5"><div className="card rows">{near.filter((o) => o.r.kind === 'view' && !o.r.spare).map(row)}</div></Sec> : !near.some((o) => o.r.kind === 'view') && <p className="t-note text-mute">วันนี้ไม่มียอดเขาที่ไปกลับทัน</p>}
      {near.some((o) => o.r.kind === 'view' && o.r.spare) && <Sec title="ภูเขาสำรอง" note="ไม่อยู่ในแผน ไปแทนได้ แตะดูเวลารถและค่าขึ้น" className="!mt-5"><div className="card rows">{near.filter((o) => o.r.kind === 'view' && o.r.spare).map(row)}</div></Sec>}
      <Sec title="เดินเมือง" note="คะแนนดูฝน ลม และความหนาว ไม่ได้บอกว่าฟ้าใส ถ้าเสี่ยงหมอกจะเขียนบอกแยก" className="!mt-5"><div className="card rows">{near.filter((o) => o.r.kind === 'town' && !o.r.spare).map(row)}</div></Sec>
      {near.some((o) => o.r.spare && o.r.kind === 'town') && <Sec title="เมืองสำรอง" note="เมืองในแผนสำรอง ไปแทนได้เมื่อยอดเขาปิด" className="!mt-5"><div className="card rows">{near.filter((o) => o.r.spare && o.r.kind === 'town').map(row)}</div></Sec>}
      {plans.length > 0 && list.find((o) => o.fit === 'plan')?.s.tone !== 'go' && <Sec title="แผนสำรองที่จัดไว้แล้ว" className="!mt-5"><div className="card rows">{plans.map((p) => <Row key={p.id} title={p.title} sub={p.when} onClick={() => leave(`planb/${p.id}`)} />)}</div></Sec>}
      {far.length > 0 && <div className="card"><Fold title={`ไกลเกินไปสำหรับวันนี้ ${far.length} ที่`} sub={far.map((o) => o.r.name).join(', ')}><div className="rows">{far.map((o) => <div key={o.r.id} className="flex items-center gap-3 py-2.5"><ScoreDot n={o.s.n} th={o.s.th} /><span className="min-w-0 flex-1"><span className="t-item block">{o.r.name}</span><span className="t-note block text-mute">{o.ride}</span></span></div>)}</div></Fold></div>}
    </>
  )
}

/** "10:53–13:15 " when the score is for our own time slot. */
const basisLabel = (o: Option, date: string) => { const t = slot(o.r.fx, date); return t === '08:00–16:00' ? '' : `${t} ` }

function Place({ o, date, today, board, hours, on, toggle }: { o: Option; date: string; today: string; board: Board; hours?: Hour[]; on: boolean; toggle: () => void }) {
  const { r, f, s, fit } = o
  const town = r.kind === 'town'
  const best = bestPart(hours, town, hourBad(r.fx))
  const d = f.day
  const from = FRAME[date].stop
  const sure = sureOf(o, today)
  const below = town ? null : villageTh(board, r.id, date)
  const past = on ? history(board, r.fx, date) : []
  const climb = on ? climbOf(board, r.fx, date, today) : null
  const mine = o.stay && slot(r.fx, date) !== '08:00–16:00' ? stayHours(o.stay) : null
  const gust = Math.max(0, ...(hours ?? []).filter((x) => hourNo(x) >= 8 && hourNo(x) < 17).map((x) => x.gust ?? 0))
  return (
    <div>
      <button className="flex w-full items-center gap-3 border-0 bg-transparent px-4 py-3 text-left" aria-expanded={on} onClick={toggle}>
        <span className="flex shrink-0 flex-col items-center gap-0.5"><ScoreDot n={s.n} th={s.th} mist={!!s.mist} /><Move t={o.trend} num /></span>
        <span className="min-w-0 flex-1">
          <span className="t-item block">{r.name}</span>
          <span className="t-note block text-mute">{town ? (s.mist ? s.th : townSky(f) ?? s.th) : o.sky?.th ?? s.th} · {fit === 'plan' ? <b className="text-link">{FIT_TH.plan}</b> : fit === 'swap' ? <b className="text-link">{FIT_TH.swap}</b> : o.ride}</span>
          <PassTag k={r.pass} className="mt-1" />
          {o.views?.agree === 'split' && <span className="t-tiny mt-1 inline-block rounded-full bg-warn-bg px-2 py-0.5 font-semibold text-warn">{AGREE_TH.split} <span className="num">{o.views.range.join('–')}</span></span>}
        </span>
        <span className="flex shrink-0 flex-col items-center"><SkyIcon code={f.code} size={20} className="text-link" /><span className="num t-tiny text-mute">{temps(f).hi}°</span></span>
        <ChevronDown size={18} className={cx('shrink-0 text-mute transition-transform', on && 'rotate-180')} />
      </button>
      {on && (
        <div className="rise space-y-3 px-4 pb-4">
          <p className="t-note"><b>{s.th}{o.sky && s.th !== o.sky.th ? ` · ${o.sky.th}` : ''}</b>{o.sky && !climb && <span className="block">{o.sky.more}</span>}{below && <span className="block">ข้างล่าง {below}</span>}{town && townSky(f) && <span className="block">{townSky(f)} คะแนนนี้ไม่ได้คิดแดด</span>}{o.trend && <span className="block text-mute">{trendTh(o.trend)}{o.trend.by >= MOVE && s.tone === 'stop' && ' แต่ยังอยู่ในระดับที่วิวน่าจะปิด'}</span>}</p>
          <p className="num t-body"><b>{tempTh(f)}</b>{temps(f).feel != null && <> · รู้สึกเหมือน <b>{temps(f).feel}°</b></>} <span className="t-note text-mute">{temps(f).own ? `ช่วง ${slot(r.fx, date)}` : 'ทั้งวันทั้งคืน'}</span></p>
          <dl className="t-note space-y-1.5">
            <div><dt className="t-tiny text-mute">ตัวเลขจากพยากรณ์ตรง ๆ</dt><dd className="num">{wmo(f.code).th} · โอกาสฝนหรือหิมะ {f.rain}% · เมฆรวม {f.cloud}% · ลม {f.wind} กม./ชม.{f.snow ? ` · หิมะใหม่ ${f.snow} ซม.` : ''}</dd></div>
            <div><dt className="t-tiny text-mute">แอปประเมินเอง</dt><dd className="num">{d?.open != null && <>แดดน่าจะออก {d.open}% ของเวลา · </>}{s.n} คะแนนคือน่าไปแค่ไหน ไม่ใช่เปอร์เซ็นต์ที่จะ{town ? 'แห้ง' : 'เห็นยอด'}{!town && s.n < 10 && ' เมฆยังอาจเปิดเป็นช่วงสั้น ๆ'}</dd></div>
          </dl>
          {on && date === today && STATIONS_OF[r.id] && <LiveHeights ids={STATIONS_OF[r.id]} className="!bg-surface-2" />}
          {climb ? <Heights c={climb} date={date} /> : d?.at != null && d.up != null && <Layers at={d.at} up={d.up} high={d.high} />}
          {d?.vis != null && <Sightline d={d} place={r.fx} date={date} today={today} />}
          {hours && hours.length > 5 && <Hours h={hours} fx={r.fx} town={town} mine={mine} />}
          {best && <p className="t-note"><b>{o.timing ?? best.th}</b> <span className="text-mute">{town ? 'แท่งสูงคือโอกาสแห้ง' : 'แท่งสูงคือวิวน่าจะเปิด'}{mine && ` เส้นใต้คือเวลาที่เราอยู่ ${o.stay!.from}–${o.stay!.to}${o.stay!.plan ? '' : ' (ถ้าออกจากที่พัก 07:30)'}`}</span></p>}
          {gust >= 50 && <p className="t-note font-semibold text-warn">ลมกระโชกถึง {gust} กม./ชม. เช็กก่อนว่ากระเช้าหรือรถไฟเขาเปิด</p>}
          <Spread place={r.fx} date={date} town={town} />
          <div className="divide-y divide-line rounded-2xl bg-surface-2">
            {o.views && <Fold title={agreeTh(o.views)} sub={`มีข้อมูล ${o.views.list.filter((x) => x.n != null).length} จาก 4 เจ้า${sure ? ` · ${SURE_TH[sure]}` : ''}`}><Models v={o.views} town={town} got={board.models?.by} /></Fold>}
            {hours && hours.some((x) => x.feel != null) && <Fold title="ดูรายชั่วโมง" sub="วิว เห็นไกลแค่ไหน ลมกระโชก และอุณหภูมิที่รู้สึกจริง"><Table h={hours} fx={r.fx} town={town} mine={mine} /></Fold>}
            {d && <Fold title="คะแนนเปลี่ยนไปแค่ไหน" sub={streak(past) || (past.length > 1 ? `เก็บไว้ ${past.length} รอบ` : 'เริ่มเก็บรอบแรกแล้ว')}><Past h={past} /></Fold>}
          </div>
          <PassLine k={r.pass} t={r.passNote} className="rounded-xl bg-surface-2 px-3 py-2.5" />
          <ul className="t-note space-y-1.5">
            {fit !== 'plan' && <li className="flex gap-2"><TrainFront size={17} className="mt-0.5 shrink-0 text-link" />{o.ride}{fit !== 'swap' && o.out > 0 ? ` · ${FIT_TH[fit]}` : ''}</li>}
            {o.effect.map((e) => <li key={e} className="flex gap-2"><span className="mx-1.5 mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-link" />{e}</li>)}
          </ul>
          <div className="flex flex-wrap gap-2">
            {fit === 'swap' && <button className="btn btn-main btn-sm" onClick={() => open({ kind: 'swap' })}><ArrowLeftRight size={16} /> ดูผลแล้วสลับ</button>}
            {fit !== 'plan' && fit !== 'swap' && o.out > 0 && <button className="btn btn-main btn-sm" onClick={() => leave(`guide/live/${encodeURIComponent(from)}/${encodeURIComponent(r.stop)}/${date}`)}><TrainFront size={16} /> ดูรอบรถ</button>}
            {r.walk && <button className="btn btn-sm" onClick={() => leave(`walk/${r.walk}`)}><Footprints size={16} /> ที่นั่นทำอะไร</button>}
            {r.spare && <button className="btn btn-sm" onClick={() => leave(`planb/${r.spare}`)}><LifeBuoy size={16} /> แผนสำรองที่จัดไว้</button>}
            {r.cams && <button className="btn btn-sm" onClick={() => open({ kind: 'webcams', ids: r.cams! })}><Video size={16} /> กล้องสด</button>}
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

/** The hours the score is made of: tall is an open view (or a dry hour in a town), short is closed. Our own hours are underlined. */
function Hours({ h, fx, town, mine }: { h: Hour[]; fx: string; town: boolean; mine: number[] | null }) {
  const [a, b] = [Math.min(LIGHT.from, ...(mine ?? [])), Math.max(LIGHT.to - 1, ...(mine ?? []))]
  const list = h.filter((x) => hourNo(x) >= a && hourNo(x) <= b)
  const bad = hourBad(fx) ?? ((x: Hour) => closed(x, town))
  const v = (x: Hour) => Math.round(bad(x) ?? x.cloud)
  return (
    <div className="grid grid-flow-col gap-1" style={{ gridAutoColumns: '1fr' }} role="img" aria-label={`${town ? 'โอกาสฝน' : 'วิวถูกบัง'}รายชั่วโมง ${list.map((x) => `${x.t} ${v(x)}%`).join(' ')}`}>
      {list.map((x) => <span key={x.t} className="flex min-w-0 flex-col items-center gap-1"><span className="flex h-12 w-full items-end overflow-hidden rounded-lg bg-surface-2"><span className={cx('block w-full', v(x) > 75 ? 'bg-mute/45' : v(x) > 45 ? 'bg-link/45' : 'bg-link')} style={{ height: `${Math.max(8, 100 - v(x))}%` }} /></span>{mine && <span className={cx('h-1 w-full rounded-full', mine.includes(hourNo(x)) && 'bg-glow')} />}<span className={cx('num t-tiny', mine?.includes(hourNo(x)) ? 'font-semibold' : 'text-mute')}>{hourNo(x)}</span></span>)}
    </div>
  )
}

/** The same place and hours as four weather services see it. */
function Models({ v, town, got }: { v: Views; town: boolean; got?: Partial<Record<string, unknown>> }) {
  return (
    <div className="space-y-2">
      <dl className="rows">{MODELS.map((m) => { const n = v.list.find((x) => x.id === m.id)!.n; return <div key={m.id} className="flex items-center gap-3 py-2"><dt className="min-w-0 flex-1"><b className="t-note block">{m.name}</b><span className="t-tiny block text-mute">{m.org}{!v.list.find((x) => x.id === m.id)!.vote && ' · ดูไว้เทียบ ไม่นับ'}</span></dt><dd>{n == null ? <span className="t-note text-mute">{got && !got[m.id] ? 'รอบนี้โหลดไม่มา' : 'ทำนายไม่ถึงวันนี้'}</span> : <ScoreDot n={n} th={`${m.org} ${n} คะแนน`} />}</dd></div> })}</dl>
      <p className="t-note text-mute">{v.agree === 'one' ? 'เจ้าอื่นที่แม่นในแถบนี้ยังทำนายไม่ถึงวันนี้ เทียบกันไม่ได้ ใช้ดูแนวโน้มเท่านั้น' : v.agree === 'split' ? `${sides(v, town)} อย่าเพิ่งเปลี่ยนตั๋วหรือจ่ายเงินที่คืนไม่ได้` : v.agree === 'near' ? 'ทิศทางใกล้กัน แต่ยังไม่ชัด ดูอีกครั้งคืนก่อนไป' : 'ทุกเจ้าไปทางเดียวกัน เชื่อได้มากขึ้น'}</p>
      <p className="t-tiny text-mute">{town ? 'คิดจากจำนวนชั่วโมงที่ฝนหรือหิมะตก จึงไม่เท่าคะแนนหลัก' : 'แต่ละเจ้าปรับเทียบกับแดดที่วัดได้จริงแล้ว สวิสไม่ให้เมฆแยกตามความสูง จึงใช้ชั้นเมฆกับความชื้นของสวิสเอง ไม่ยืมเจ้าอื่น คะแนนหลักรวมสวิส เยอรมนี ยุโรปตามความแม่น สหรัฐฯ แม่นน้อยสุดในแถบนี้จึงไม่นับ'}</p>
    </div>
  )
}

/** Hour by hour: how open the view is, the gusts, and what it feels like on the skin. */
function Table({ h, fx, town, mine }: { h: Hour[]; fx: string; town: boolean; mine: number[] | null }) {
  const list = h.filter((x) => hourNo(x) >= 8 && hourNo(x) <= (town ? 19 : 17))
  const far = list.some((x) => x.vis != null)
  const col = cx('grid items-center gap-2', far ? 'grid-cols-[2rem_1.25rem_2.25rem_repeat(3,minmax(0,1fr))]' : 'grid-cols-[2.75rem_1.5rem_2.5rem_repeat(2,minmax(0,1fr))]')
  return (
    <div role="table" aria-label="พยากรณ์รายชั่วโมง">
      <div role="row" className={cx(col, 't-tiny px-2 pb-1 text-mute')}><span role="columnheader">เวลา</span><span role="columnheader" aria-label="อากาศ" /><span role="columnheader">{town ? 'เดิน' : 'วิว'}</span>{far && <span role="columnheader" className="text-right">เห็นไกล</span>}<span role="columnheader" className="text-right">ลม</span><span role="columnheader" className="text-right">รู้สึก</span></div>
      {list.map((x) => { const n = hourScore(fx, x); return (
        <div key={x.t} role="row" className={cx(col, 'num t-note min-h-9 rounded-lg px-2', mine?.includes(hourNo(x)) && 'bg-surface font-semibold')}>
          <span role="cell">{far ? x.t.slice(0, 2) : x.t}</span><span role="cell"><SkyIcon code={x.code} size={18} className="text-link" /></span>
          <span role="cell" className={cx('rounded-md text-center font-bold', TONE_BG[scoreTone(n)])}>{n}</span>
          {far && <span role="cell" className={cx('text-right', x.vis != null && x.vis < 4 && 'font-semibold text-warn')}>{x.vis == null ? '–' : farShort(x.vis)}</span>}
          <span role="cell" className={cx('text-right', (x.gust ?? 0) >= 50 && 'font-semibold text-warn')}>{x.gust ?? '–'}</span><span role="cell" className="text-right">{x.feel ?? x.temp}°</span>
        </div>) })}
      <p className="t-tiny mt-2 text-mute">{far && 'เห็นไกลเป็นกิโลเมตร ถ้าไม่ได้อยู่ในเมฆ · '}ลมคือลมกระโชก กม./ชม.{mine ? ' แถวตัวหนาคือเวลาที่เราอยู่' : ''}</p>
    </div>
  )
}

/** Every forecast round we kept, as a line. */
function Past({ h }: { h: { at: number; n: number }[] }) {
  if (h.length < 2) return <p className="t-note text-mute">แอปเก็บคะแนนทุกครั้งที่โหลดห่างกันอย่างน้อย 3 ชั่วโมง กราฟจะขึ้นเมื่อมีสองรอบ</p>
  const list = h.slice(-12)
  const x = (i: number) => 14 + (i / (list.length - 1)) * 292
  const y = (n: number) => 78 - n * 0.62
  return (
    <div>
      <svg viewBox="0 0 320 88" className="w-full" role="img" aria-label={`คะแนนแต่ละรอบ ${list.map((p) => `${when(p.at)} ${p.n}`).join(', ')}`}>
        {[65, 40].map((n) => <line key={n} x1="0" x2="320" y1={y(n)} y2={y(n)} stroke="var(--line)" strokeDasharray="4 5" />)}
        <polyline points={list.map((p, i) => `${x(i)},${y(p.n)}`).join(' ')} fill="none" stroke="var(--link)" strokeWidth="2.5" strokeLinejoin="round" />
        {list.map((p, i) => <circle key={p.at} cx={x(i)} cy={y(p.n)} r={i === list.length - 1 ? 5 : 3.5} fill={i === list.length - 1 ? 'var(--glow)' : 'var(--link)'} />)}
      </svg>
      <div className="num t-tiny flex justify-between gap-3 text-mute"><span>{when(list[0].at)}<b className="block text-ink">{list[0].n}</b></span><span className="text-right">{when(list[list.length - 1].at)}<b className="block text-ink">{list[list.length - 1].n}</b></span></div>
      <p className="t-tiny mt-1 text-mute">เหนือเส้นประบนคือน่าไป ใต้เส้นล่างคือไม่น่าไป เวลาไทย</p>
    </div>
  )
}

/** Every place on every date. The ring marks the plan. */
function Grid({ board, swap, today, pick }: { board: Board; swap: boolean; today: string; pick: (date: string, id: string) => void }) {
  const cut = FX_DATES.findIndex((d) => isTrend(d, today))
  const later = FX_DATES.findIndex((d) => ahead(d, today) > PICK_DAYS)
  /** dates near enough to pick between */
  const pick2 = later < 0 ? FX_DATES.length : later
  /** a dashed rule down the table where the fine forecast ends */
  const edge = (i: number) => i === cut && i > 0 && 'relative before:absolute before:-inset-y-0.5 before:-left-[3px] before:border-l-2 before:border-dashed before:border-mute/70 before:content-[""]'
  const old = isOld(board)
  /** services with numbers for that date, the American one included */
  const reachOf = (d: string) => MODELS.filter((m) => board.models?.by[m.id]?.Gornergrat?.[d]?.day != null).length
  let moved = false
  let torn = false
  return (
    <div>
      {(['view', 'hill', 'town', 'spare'] as const).map((k) => (
        <div key={k} className="@container mb-4">
          <div className="grid grid-cols-7 items-center gap-1 @[21.5rem]:grid-cols-[minmax(0,1fr)_repeat(7,2rem)]">
            {k === 'view' && cut >= 0 && <>
              <span className="hidden @[21.5rem]:block" />
              {pick2 > 0 && <span className="t-tiny truncate border-b-2 border-link pb-0.5 text-center font-semibold text-link" style={{ gridColumn: `span ${pick2}` }}>{pick2 > 1 ? 'เลือกวันได้' : 'ใช้ได้'}</span>}
              {cut > pick2 && <span className="t-tiny truncate border-b-2 border-mute/70 pb-0.5 text-center font-semibold text-mute" style={{ gridColumn: `span ${cut - pick2}` }}>{cut - pick2 > 1 ? 'แผนคร่าว ๆ' : 'คร่าว ๆ'}</span>}
              <span className="t-tiny truncate border-b-2 border-dashed border-mute/70 pb-0.5 text-center text-mute" style={{ gridColumn: `span ${FX_DATES.length - cut}` }}>แค่แนวโน้ม</span>
            </>}
            <b className="t-note col-span-7 @[21.5rem]:col-span-1">{k === 'view' ? 'วิวภูเขา' : k === 'hill' ? 'ภูเขาสำรอง' : k === 'town' ? 'เดินเมือง' : 'เมืองสำรอง'}</b>
            {FX_DATES.map((d, i) => <span key={d} className={cx('num t-tiny text-center text-mute', edge(i))}>{dayNo(d)}</span>)}
            {k === 'view' && board.models && <><span className="t-tiny col-span-7 text-mute @[21.5rem]:col-span-1">มีข้อมูลกี่เจ้า</span>{FX_DATES.map((d, i) => <span key={d} className={cx('num t-tiny text-center text-mute', edge(i))}>{reachOf(d)}/4</span>)}</>}
            {REGIONS.filter((r) => (r.spare ? (r.kind === 'view' ? 'hill' : 'spare') : r.kind) === k).map((r) => (
              <div key={r.id} className="contents">
                <span className="t-tiny col-span-7 mt-1.5 flex items-center gap-2 font-semibold leading-tight @[21.5rem]:col-span-1 @[21.5rem]:mt-0 @[21.5rem]:block @[21.5rem]:py-0.5"><span className="@[21.5rem]:hidden">{r.name}</span><span className="hidden @[21.5rem]:block">{r.name.replace('Kleine', 'Kl.').split(' · ').map((x) => <span key={x} className="block truncate">{x}</span>)}</span><PassTag k={r.pass} short className="@[21.5rem]:mt-0.5" /></span>
                {FX_DATES.map((d, i) => {
                  const f = fxFor(board, r.fx, d)
                  if (!f) return <span key={d} />
                  const s = rate(r.fx, f)
                  const fit = fitOf(r, d, swap)
                  const t = trend(board, r.fx, d)
                  const mv = t && Math.abs(t.by) >= MOVE
                  if (mv) moved = true
                  const split = modelViews(board, r.fx, d)?.agree === 'split'
                  if (split) torn = true
                  return <span key={d} className={cx('block', edge(i))}><button onClick={() => pick(d, r.id)} aria-label={`${r.name} วันที่ ${dayNo(d)} ${s.th} ${s.n} คะแนน${mv ? ` ${t.by > 0 ? 'ดีขึ้น' : 'แย่ลง'} ${Math.abs(t.by)}` : ''} ${FIT_TH[fit]}${split ? ' โมเดลขัดกัน' : ''}${isTrend(d, today) ? ' เป็นแค่แนวโน้ม' : ''}`} className={cx('num relative flex h-11 w-full flex-col items-center justify-center rounded-xl p-0 text-[0.875rem] font-bold leading-none', old ? OLD_BG : cx('border-0', TONE_BG[s.mist && s.tone === 'go' ? 'wait' : s.tone]), fit === 'plan' && 'ring-[2.5px] ring-ink', fit === 'far' && 'opacity-45')}>{s.n}<Move t={t} size={12} />{split && <span className="absolute right-[3px] top-[3px] h-[7px] w-[7px] rounded-full border-2 border-current" />}</button></span>
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
      {old && <p className="t-note mb-2 font-semibold text-warn">ตัวเลขสีเทาคือพยากรณ์ชุดเก่า {ageTh(board)} ยังไม่ควรใช้ตัดสินใจ</p>}
      <p className="t-note text-mute">ป้ายใต้ชื่อคือ Swiss Travel Pass ใช้ได้แค่ไหนที่นั่น แตะช่องเพื่อดูว่าต้องจ่ายอะไรเพิ่ม</p>
      <p className="t-note mt-1.5 text-mute">สำรองคือที่ในแผนสำรอง ไปแทนที่เดิมได้</p>
      <p className="t-note mt-1.5 text-mute">คะแนนเมืองดูฝน ลม และความหนาว ฟ้าครึ้มแต่แห้งก็ได้คะแนนสูง แตะช่องเพื่อดูแดด</p>
      {board.models && <p className="t-note mt-1.5 text-mute">มีข้อมูลกี่เจ้า คือทำนายไปถึงวันนั้นกี่แหล่ง ไม่ได้แปลว่าเห็นตรงกัน</p>}
      <p className="t-note mt-1.5 text-mute">กรอบเข้มคือแผนของเรา สีจางคือไกลเกินไปจากที่พักคืนนั้น แตะช่องไหนก็ได้เพื่อดูวิธีไป</p>
      {cut >= 0 && <p className="t-note mt-1.5 text-mute">หลังเส้นประ{cut > 0 ? '' : ' (ทุกวัน)'} {FAR_NOTE} ยังไม่ควรเปลี่ยนตั๋วเพราะตัวเลขนี้</p>}
      {torn && <p className="t-note mt-1.5 text-mute">วงเล็กมุมขวาบนคือโมเดลขัดกัน แตะเพื่อดูว่าแต่ละเจ้าว่ายังไง</p>}
      <p className="t-note mt-1.5 text-mute">{moved ? 'ลูกศรคือคะแนนขึ้นหรือลงจากพยากรณ์ครั้งก่อน ไม่ได้แปลว่าฟ้ากำลังเปิด' : 'ถ้าคะแนนขึ้นหรือลงจากพยากรณ์ครั้งก่อน จะมีลูกศรใต้ตัวเลข'}</p>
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
      {board.source !== 'bundled' && <Runs />}
      <div className="border-t border-line"><Ext href={METEO} className="flex w-full items-center gap-3 px-4 py-3"><span className="min-w-0 flex-1"><span className="t-note block text-mute">เช็กซ้ำกับกรมอุตุฯ สวิส</span><span className="t-item block text-link">MeteoSwiss.admin.ch</span></span><ExternalLink size={18} className="shrink-0 text-mute" /></Ext></div>
      <div className="border-t border-line"><Fold title="ตัวเลขนี้เชื่อได้แค่ไหน">
        <div className="t-note space-y-2">
          <p>คะแนนยอดเขาเริ่มจากแดดน่าจะออกกี่เปอร์เซ็นต์ของเวลาที่เราอยู่ แอปรวมพยากรณ์ของสวิส เยอรมนี และยุโรป โดยให้น้ำหนักตามที่แต่ละเจ้าทายถูกจริงฤดูหนาวที่แล้วและเดือนนี้</p>
          <p>ถ้าเมฆอยู่สูงเหนือยอด ฟ้าขาวแต่ยังเห็นเขา คะแนนได้เพิ่ม แต่ไม่ทำให้ขึ้นสีเขียวจากเหตุนี้อย่างเดียว ถ้าเมฆบังจุดที่ยืนหรือทางมองไปยอด คะแนนถูกกดลงแม้มีแดด</p>
          <p>เทียบกับแดดที่ MeteoSwiss วัดได้ 9 สถานี 85 วัน ทายถูกว่าฟ้าเปิดหรือปิดกี่วันใน 100 (เดิมคือใช้เยอรมนีเจ้าเดียว)</p>
          <dl className="rows">{HIT.map((x) => <div key={x.days} className="flex items-baseline gap-3 py-1.5"><dt className="flex-1">ล่วงหน้า {x.days}</dt><dd className="num"><b>{x.now}</b> <span className="text-mute">เดิม {x.old}</span></dd></div>)}</dl>
          <p>ผลนี้มาจากการทดสอบที่ผู้ทำแอปทำเองครั้งเดียวเมื่อ 24 ธ.ค. ยังไม่มีคนอื่นตรวจซ้ำ และวัดว่าแดดออกไหม ไม่ได้วัดว่าเห็นยอดเขาไหม</p>
          <p>เปอร์เซ็นต์แดดที่แอปคาด แล้วแดดออกจริงเกินครึ่งเวลากี่วันใน 100 นับจาก 6 สถานีบนเขา ล่วงหน้า 1–3 วัน</p>
          <dl className="rows">{WORTH.map((x) => <div key={x.score} className="flex items-baseline gap-3 py-1.5"><dt className="num flex-1">{x.score}</dt><dd className="num"><b>{x.open}</b></dd></div>)}</dl>
          <p>ตัวเลขสูงมากหรือต่ำมากจึงเชื่อได้ ส่วน 40–64 คือโยนเหรียญ ต้องรอดูกล้องสด</p>
          <p>เลือกได้ว่าจะคิดจากเวลาที่เราอยู่จริงตามแผน หรือทั้งวัน 08:00–16:00 ที่ที่ไม่อยู่ในแผนวันนั้น คิดจากเวลาที่ไปถึงได้ถ้าออกจากที่พัก 07:30 จนถึง 16:00</p>
          <p>ความเสี่ยงอยู่ในเมฆคิดที่ความสูงจริงของแต่ละจุด จากเมฆรายระดับความสูงของสามเจ้า และความชื้นของแบบจำลองสวิส</p>
          <p><b className="text-ink">เห็นไกลแค่ไหน</b> แอปคิดเองจากหิมะหรือฝนที่ตกในชั่วโมงนั้นกับความชื้นของสวิส เยอรมนี และยุโรป เพราะตัวเลขทัศนวิสัยสำเร็จรูปในแถบแอลป์ตอนนี้เหลือแต่ของสหรัฐฯ ซึ่งหยาบเกินไป แอปโชว์ไว้เทียบเท่านั้น ถ้าหิมะตกจนมองไปไม่ถึงยอด คะแนนจะถูกกดลง ตัวเลขนี้ยังไม่ได้เทียบกับของจริง เพราะสถานีไม่ได้วัด</p>
          <p>ในเมืองคะแนนดูโอกาสฝน หิมะ ลม และความหนาว ไม่ได้ดูแดด</p>
          <p>หมอกและเมฆบนยอดเขาเปลี่ยนได้ในไม่กี่นาที ก่อนจ่ายค่าขึ้นเขาให้ดูกล้องสด</p>
        </div>
      </Fold></div>
      <div className="border-t border-line"><Fold title="แต่ละแหล่งทำนายได้ไกลกี่วัน">
        <div className="t-note space-y-2">
          <dl className="rows">{RANGE.map((x) => <div key={x.who} className="flex items-baseline gap-3 py-2"><dt className="min-w-0 flex-1"><b className="block">{x.who}</b><span className="text-mute">{x.what}</span></dt><dd className="num text-right"><b className="block">{x.days} วัน</b><span className="text-mute">{x.days >= 15 ? 'ครบทั้งทริป' : `ถึงราว ${until(board.at, x.days)}`}</span></dd></div>)}</dl>
          <p>วันที่แบบจำลองสวิสยังไปไม่ถึง แอปใช้เยอรมนีกับยุโรปแทน วันที่ไกลเกิน {FINE_DAYS} วันจึงเป็นแค่แนวโน้ม</p>
          <p>เว็บและแอป MeteoSwiss เองแสดงล่วงหน้า 8 วัน</p>
        </div>
      </Fold></div>
    </div>
  )
}
