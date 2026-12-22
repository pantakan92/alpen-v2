import { useEffect, useRef, useState } from 'react'
import { ArrowDownUp, Bus, CableCar, ChevronDown, Footprints, Loader2, LocateFixed, RefreshCw, Search, Ship, TrainFront, WifiOff, X } from 'lucide-react'
import { nowMs, useNow } from '../lib/clock'
import { can } from '../lib/env'
import { currentFix, enableGps, freshFix } from '../lib/geo'
import { fetchBoard, fetchTrips, findStops, REASON_TH, stopsNear, type BoardRow, type Reply, type Trip } from '../lib/sbb'
import { setSetting, useStore } from '../lib/store'
import { toast } from '../lib/bus'
import { go } from '../lib/router'
import { fmtClock, fmtDur, thDate, zEpoch, zParts } from '../lib/time'
import { cx, Empty, Page, Plate, Seg } from '../components/ui'

const COMMON = ['Interlaken Ost', 'Interlaken West', 'Bern', 'Luzern', 'Lauterbrunnen', 'Grindelwald', 'Wengen', 'Mürren BLM', 'Zermatt', 'Visp', 'Spiez', 'Kandersteg', 'Blausee BE', 'Gruyères', 'Basel SBB', 'Colmar', 'Arth-Goldau', 'Rigi Kulm', 'Zürich Flughafen', 'Zürich HB', 'Thun', 'Brienz', 'Iseltwald, Dorfplatz']
const ICON = { train: TrainFront, bus: Bus, boat: Ship, lift: CableCar }

/** One stop name with suggestions as you type. */
function Stop({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [q, setQ] = useState(value)
  const [open, setOpen] = useState(false)
  const [found, setFound] = useState<string[]>([])
  const seq = useRef(0)
  useEffect(() => setQ(value), [value])
  useEffect(() => {
    if (!open || q.trim().length < 2 || q === value) return setFound([])
    const id = ++seq.current
    const t = setTimeout(() => void findStops(q.trim()).then((r) => { if (id === seq.current) setFound(r) }), 280)
    return () => clearTimeout(t)
  }, [q, open, value])
  const known = COMMON.filter((c) => q === value || c.toLowerCase().includes(q.trim().toLowerCase()))
  const list = [...new Set([...(q === value ? [] : found), ...known])].slice(0, 8)
  const pick = (v: string) => { onChange(v); setQ(v); setOpen(false); (document.activeElement as HTMLElement | null)?.blur() }
  return (
    <div className="relative">
      <label className="t-tiny mb-1 block text-mute">{label}</label>
      <input className="field pr-11" value={q} placeholder="พิมพ์ชื่อสถานีหรือป้าย" autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="search" aria-label={label}
        onFocus={(e) => { setOpen(true); e.target.select() }} onBlur={() => setTimeout(() => { setOpen(false); setQ((x) => (x.trim() ? x : value)) }, 180)} onChange={(e) => { setQ(e.target.value); setOpen(true) }}
        onKeyDown={(e) => { if (e.key === 'Enter' && q.trim()) pick(found[0] ?? known[0] ?? q.trim()) }} />
      {open && q && <button className="icon-btn absolute bottom-0.5 right-0.5 text-mute" aria-label="ล้าง" onPointerDown={(e) => { e.preventDefault(); setQ('') }}><X size={18} /></button>}
      {open && list.length > 0 && <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-2xl bg-surface shadow-xl ring-1 ring-line">{list.map((s) => <li key={s}><button className="min-h-11 w-full border-0 bg-transparent px-4 py-2 text-left" onPointerDown={(e) => e.preventDefault()} onClick={() => pick(s)}>{s}</button></li>)}</ul>}
    </div>
  )
}

/** Three different things: late, reported on time, and no live report at all. */
const Delay = ({ d }: { d: number | null }) => (d ? <b className="num text-stop dark:text-glow-ink">+{d} นาที</b> : <span className={cx('t-tiny block whitespace-nowrap', d === 0 ? 'font-semibold text-ok' : 'text-mute')}>{d === 0 ? 'ตรงเวลา' : 'ตามตาราง'}</span>)

function Row({ r, now }: { r: BoardRow; now: number }) {
  const I = ICON[r.kind]
  const left = Math.round((r.dep + (r.delay ?? 0) * 60000 - now) / 60000)
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span className="w-16 shrink-0"><span className="clock block text-[1.375rem]">{r.depHM}</span><Delay d={r.delay} /></span>
      <span className="min-w-0 flex-1"><span className="t-item flex items-center gap-1.5"><I size={16} className="shrink-0 text-link" /><span className="linebox">{r.line}</span><span className="min-w-0 truncate">{r.to}</span></span><span className="t-tiny block truncate text-mute">{left >= 0 && left < 60 ? `อีก ${left} นาที` : ''}{r.via ? `${left >= 0 && left < 60 ? ' · ' : ''}ผ่าน ${r.via}` : ''}</span></span>
      {r.platform && <Plate pl={r.platform} small />}
    </li>
  )
}

function TripRow({ t }: { t: Trip }) {
  const [on, setOn] = useState(false)
  return (
    <li>
      <button className="flex w-full items-center gap-3 border-0 bg-transparent px-4 py-3.5 text-left" aria-expanded={on} onClick={() => setOn(!on)}>
        <span className="w-16 shrink-0"><span className="clock block text-[1.375rem]">{t.depHM}</span><Delay d={t.delay} /></span>
        <span className="min-w-0 flex-1"><span className="num t-item block">ถึง {t.arrHM}{t.arr ? ` · ${fmtDur((t.arr - t.dep) / 60000)}` : ''}</span><span className="mt-1 flex flex-wrap items-center gap-1.5">{t.legs.filter((l) => !l.walk).map((l, i) => <span key={i} className="linebox">{l.line}</span>)}<span className="t-tiny text-mute">{t.changes ? `เปลี่ยน ${t.changes} ครั้ง` : 'ไม่ต้องเปลี่ยน'}</span></span></span>
        {t.platform && <Plate pl={t.platform} small />}<ChevronDown size={18} className={cx('shrink-0 text-mute transition-transform', on && 'rotate-180')} />
      </button>
      {on && <ol className="rise space-y-3 px-4 pb-4">{t.legs.map((l, i) => l.walk ? <li key={i} className="t-note flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2"><Footprints size={16} className="text-link" /> เดิน {l.walk} นาที ไป {l.to}</li> : <li key={i} className="grid grid-cols-[3rem_1fr_auto] items-baseline gap-x-3"><b className="num">{l.dep}</b><span className="t-item">{l.from}</span>{l.pl ? <Plate pl={l.pl} small /> : <span />}<span /><span className="t-note py-0.5"><span className="linebox">{l.line}</span></span><span /><b className="num">{l.arr}</b><span className="t-item">{l.to}</span><span /></li>)}</ol>}
    </li>
  )
}

export default function LiveView({ from: f0, to: t0, date }: { from?: string; to?: string; date?: string }) {
  const now = useNow(20)
  const sim = useStore((s) => s.sim.on)
  const [mode, setMode] = useState<'board' | 'trip'>(t0 ? 'trip' : 'board')
  const [from, setFrom] = useState(f0 || 'Interlaken Ost')
  const [to, setTo] = useState(t0 || 'Lauterbrunnen')
  const [when, setWhen] = useState<{ date: string; time: string } | null>(() => (date && /^\d{4}-\d\d-\d\d$/.test(date) && date !== zParts(nowMs()).date ? { date, time: '07:30' } : null))
  const [board, setBoard] = useState<Reply<{ name: string; rows: BoardRow[] }> | null>(null)
  const [trips, setTrips] = useState<Reply<Trip[]> | null>(null)
  const [busy, setBusy] = useState(false)
  const [at, setAt] = useState(0)
  const seq = useRef(0)
  const load = async () => {
    const id = ++seq.current
    setBusy(true)
    const ms = when ? zEpoch(when.date, when.time) : nowMs()
    const { date } = zParts(ms)
    const time = fmtClock(ms)
    if (mode === 'board') { const r = await fetchBoard(from, date, time); if (id === seq.current) setBoard(r) }
    else { const r = from === to ? ({ ok: true, data: [] } as Reply<Trip[]>) : await fetchTrips(from, to, date, time); if (id === seq.current) setTrips(r) }
    if (id === seq.current) { setBusy(false); setAt(Date.now()) }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); if (when) return; const t = setInterval(() => { if (document.visibilityState === 'visible') void load() }, 60_000); return () => clearInterval(t) }, [mode, from, to, when])
  const near = async () => {
    let f = currentFix()
    if (!freshFix(f) && (await enableGps((x) => setSetting('gps', x)))) f = currentFix()
    if (!f) return toast('ยังหาตำแหน่งไม่ได้ พิมพ์ชื่อสถานีแทนได้')
    const s = await stopsNear(f.lat, f.lng)
    if (s[0]) { setFrom(s[0]); toast(`ใกล้สุดคือ ${s[0]}`) } else toast('ไม่พบป้ายใกล้ตรงนี้')
  }
  const res = mode === 'board' ? board : trips
  const list = res?.ok ? (mode === 'board' ? board!.ok && board!.data.rows : trips!.ok && trips!.data) || [] : []
  return (
    <Page title="ค้นรถสด" sub="ทุกสถานีในสวิส และ Colmar" fallback="guide" action={<button className="icon-btn" aria-label="โหลดใหม่" disabled={busy} onClick={() => void load()}><RefreshCw size={20} className={busy ? 'animate-spin' : ''} /></button>}>
      <Seg<'board' | 'trip'> label="แบบการค้นหา" value={mode} onChange={setMode} options={[{ v: 'board', label: 'รถออกจากที่นี่' }, { v: 'trip', label: 'จากที่นี่ไปที่นั่น' }]} />
      <div className="card relative z-10 mt-3 space-y-3 p-4">
        <Stop label={mode === 'board' ? 'สถานีหรือป้าย' : 'จาก'} value={from} onChange={setFrom} />
        {mode === 'trip' && <><div className="relative"><Stop label="ไป" value={to} onChange={setTo} /><button className="icon-btn absolute -top-3 right-0 bg-surface-2" aria-label="สลับต้นทางกับปลายทาง" onClick={() => { setFrom(to); setTo(from) }}><ArrowDownUp size={18} /></button></div></>}
        <div className="flex flex-wrap items-center gap-2">
          {can.geo && <button className="btn btn-sm" onClick={() => void near()}><LocateFixed size={16} /> ใกล้ฉัน</button>}
          <button className={cx('btn btn-sm', !when && 'btn-main')} aria-pressed={!when} onClick={() => setWhen(null)}>ตอนนี้</button>
          <button className={cx('btn btn-sm', when && 'btn-main')} aria-pressed={!!when} onClick={() => when ?? setWhen({ date: zParts(nowMs()).date, time: fmtClock(nowMs()) })}>เลือกเวลา</button>
        </div>
        {when && <div className="grid grid-cols-2 gap-2"><input type="date" className="field min-w-0" aria-label="วันที่" value={when.date} onChange={(e) => e.target.value && setWhen({ ...when, date: e.target.value })} /><input type="time" className="field min-w-0" aria-label="เวลา" value={when.time} onChange={(e) => e.target.value && setWhen({ ...when, time: e.target.value })} /></div>}
      </div>
      <div className="mt-4" aria-live="polite" aria-busy={busy}>
        {!res ? <p className="t-body flex items-center justify-center gap-2 py-14 text-mute"><Loader2 size={18} className="animate-spin" /> กำลังถามตารางรถ</p>
          : !res.ok ? <Empty icon={WifiOff} title="ค้นรถสดไม่ได้ตอนนี้" text={`${REASON_TH[res.reason].split(' · ')[0]} เวลาของแผนเรายังดูได้ในหน้าทริป`} action={<span className="flex justify-center gap-2"><button className="btn btn-main" onClick={() => void load()}>ลองอีกครั้ง</button><button className="btn" onClick={() => go('trip')}>ดูแผน</button></span>} />
          : list.length === 0 ? <Empty icon={Search} title="ไม่พบเที่ยวรถ" text="ตรวจชื่อสถานี หรือเลือกเวลาอื่น รถหมดแล้วอาจต้องดูเช้าวันถัดไป" />
          : <>
              <p className="t-note mb-2 px-1 text-mute">{mode === 'board' && board?.ok ? board.data.name : `${from} ไป ${to}`} · {when ? `${thDate(when.date)} ${when.time}` : sim ? 'เวลาจำลอง' : 'ตอนนี้'} · เช็กเมื่อ {fmtClock(at)}</p>
              <ol className="card rows">{mode === 'board' ? (list as BoardRow[]).map((r, i) => <Row key={`${r.dep}${r.line}${i}`} r={r} now={now} />) : (list as Trip[]).map((t, i) => <TripRow key={`${t.dep}${i}`} t={t} />)}</ol>
              <p className="t-tiny mt-3 text-mute">ตัวเลขแดงคือช้ากี่นาที “ตามตาราง” คือสายนี้ยังไม่มีรายงานสด ให้เผื่อเวลาและดูจอที่ป้าย · ข้อมูลจาก transport.opendata.ch</p>
            </>}
      </div>
    </Page>
  )
}
