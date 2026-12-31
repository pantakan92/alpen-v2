import { useMemo, useState } from 'react'
import { Banknote, BookOpen, CloudSun, Compass, GraduationCap, Radio, BookHeart, Camera, Check, ConciergeBell, FileText, Languages, ListChecks, Luggage, MapPin, MountainSnow, Phone, Plane, QrCode, Receipt, Search, Settings, ShieldCheck, ShieldPlus, Smartphone, Sparkles, Ticket, TrainFront, Utensils, type LucideIcon, House, Toilet } from 'lucide-react'
import { BINGO, FOOD, FUN_FACTS, HOLIDAYS, LAYERS, PHOTO_GUIDE, PHRASES, SAFETY, SIGNS, SOUVENIRS, SPECIAL_EVENTS, SUPERMARKETS } from '../data/reference'
import { PLAN_B, SKY_RULES, SWAPS } from '../data/planb'
import { useNow } from '../lib/clock'
import { useDays } from '../lib/days'
import { tripStatus } from '../lib/engine'
import { go } from '../lib/router'
import { compass, crossing, sunPos } from '../lib/sun'
import { fmtClock, zEpoch } from '../lib/time'
import { toggleCheck, setState, useStore } from '../lib/store'
import { fold } from '../lib/field'
import { gNear, gSearch } from '../lib/links'
import { open } from '../lib/bus'
import { skyColor } from '../components/DaySky'
import TopBar from '../components/TopBar'
import { cx, Ext, Fold, img, Page, Pills, Row, Say, Sec, Seg, ShowBtn } from '../components/ui'

/* ------------------------------------------------------------- hub */
type Item = [LucideIcon, string, string, string]
const TOP: Item[] = [[Ticket, 'พาส', '', 'guide/pass'], [Luggage, 'กระเป๋า', '', 'guide/bags'], [Receipt, 'ค่าใช้จ่าย', '', 'guide/expenses'], [Languages, 'ภาษา', '', 'guide/language']]
const GROUPS: { t: string; items: Item[] }[] = [
  { t: 'ใช้บ่อยตอนเที่ยว', items: [
    [Toilet, 'รอบตัวฉัน', 'ห้องน้ำ ที่อุ่น ของกิน ซูเปอร์ ตู้ฝาก เรียงตามระยะ', 'near'],
    [House, 'กลับที่พักเดี๋ยวนี้', 'รอบถัดไป รอบสุดท้าย และกระเป๋าที่ต้องรับ', 'home'],
    [Radio, 'ค้นรถสด', 'รถออกจากสถานีไหนก็ได้ หรือจากที่นี่ไปที่นั่น', 'guide/live'],
    [BookOpen, 'ไกด์ทุกเมือง', 'เรื่องของแต่ละที่ และสิ่งที่น่าทำ ฟังเป็นเสียงได้', 'guide/towns'],
    [CloudSun, 'ที่ไหนฟ้าดี', 'เลือกวัน แล้วดูว่าควรไปที่ไหน หรือควรสลับไหม', 'sky'],
    [Compass, 'ส่องยอดเขา', 'ยกมือถือขึ้น บอกชื่อและความสูงของยอดตรงหน้า', 'guide/finder'],
    [GraduationCap, 'มือใหม่เริ่มตรงนี้', 'ขึ้นรถไฟ กดกริ่งบัส ฝากกระเป๋า เจอคนตรวจตั๋ว', 'guide/howto'],
  ] },
  { t: 'ก่อนไปและระหว่างทาง', items: [
    [QrCode, 'ส่งแผนให้อีกเครื่อง', 'QR หรือลิงก์ ให้ทุกคนเห็นแผนเดียวกัน', 'sync'],
    [ShieldCheck, 'เช็กความพร้อมของเครื่อง', 'ออฟไลน์ GPS เวลารถสด รุ่นแอป', 'guide/ready'],
    [FileText, 'เอกสารและการจอง', 'ที่พัก เที่ยวบิน ตั๋ว เลขจอง', 'guide/wallet'],
    [ListChecks, 'เช็กลิสต์', 'ก่อนบิน แพ็กของ ก่อนนอน เช็กเอาต์', 'guide/checklists'],
    [TrainFront, 'สถานีใหญ่', 'ป้ายและทางเดินใน 10 สถานี', 'guide/stations'],
    [Plane, 'สนามบินและ Muscat', 'ต่อเครื่อง 16 ชั่วโมง', 'guide/airport'],
    [Banknote, 'แปลงเงินและราคา', 'ฟรังก์ ยูโร บาท', 'guide/money'],
  ] },
  { t: 'ในเมืองและบนเขา', items: [
    [MapPin, 'หมุดใน Google Maps', 'ทุกจุด กิจกรรม ร้าน ที่พัก แยกตามวัน', 'guide/pins'],
    [MountainSnow, 'ยอดเขาชื่ออะไร', 'พาโนรามาพร้อมชื่อยอดจาก 5 จุดชมวิว', 'guide/peaks'],
    [Camera, 'แสงและรูปถ่าย', 'ทิศแดดรายชั่วโมง รายการรูปที่ต้องได้', 'guide/light'],
    [Utensils, 'กินอะไรดี', 'จานประจำถิ่น ซูเปอร์ ของฝาก', 'guide/food'],
    [ConciergeBell, 'วันหยุดและงานพิเศษ', 'ร้านปิดวันไหน ตลาดถึงเมื่อไร', 'guide/events'],
    [ShieldPlus, 'หนาว หิมะ และความปลอดภัย', 'แต่งตัว ทางลื่น อากาศบาง', 'guide/safety'],
  ] },
  { t: 'ของเรา', items: [
    [BookHeart, 'บันทึกการเดินทาง', 'เรื่องและรูปรายวัน', 'guide/journal'],
    [Sparkles, 'เรื่องเล่าและบิงโก', 'เล่นด้วยกันระหว่างนั่งรถ', 'guide/fun'],
    [Smartphone, 'แอปที่ใช้คู่กัน', 'SBB, SNCF, MeteoSwiss', 'guide/apps'],
    [Settings, 'ตั้งค่า', 'ตัวอักษร จอคุณแม่ สำรองข้อมูล', 'settings'],
  ] },
]

export default function Guide() {
  const left = useStore((s) => s.luggage).filter((l) => !l.collected).length
  return (
    <>
      <TopBar title="เครื่องมือ" sub="ใช้ได้โดยไม่ต้องมีเน็ต ยกเว้นค้นรถสด" />
      <div className="mx-auto max-w-2xl px-4">
        <button className="field flex items-center gap-3 !text-mute" onClick={() => open({ kind: 'search' })}><Search size={19} /> ค้นหา เช่น ล็อกเกอร์ ฟองดูว์ Visp</button>
        <div className="mt-4 grid grid-cols-4 gap-2">{TOP.map(([I, t, , to]) => <button key={to} className="card relative flex min-h-24 flex-col items-center justify-center gap-2 border-0 px-1" onClick={() => go(to)}><I size={24} className="text-link" /><span className="t-note font-semibold">{t}</span>{to === 'guide/bags' && left > 0 && <span className="num absolute right-2 top-2 grid h-5 min-w-5 place-items-center rounded-full bg-glow px-1 text-[0.8125rem] font-bold text-[#2a0a02]">{left}</span>}</button>)}</div>
        {GROUPS.map((g) => <Sec key={g.t} title={g.t}><div className="card rows">{g.items.map(([I, t, s, to]) => <Row key={to} icon={I} title={t} sub={s} onClick={() => (to === 'sky' ? open({ kind: 'fx' }) : to === 'near' || to === 'home' ? open({ kind: to }) : go(to))} />)}</div></Sec>)}
        <Sec title="ขอความช่วยเหลือ"><div className="card rows"><Row icon={Phone} tone="stop" title="ฉุกเฉิน" sub="เบอร์ สถานทูต ประโยคขอความช่วยเหลือ" onClick={() => open({ kind: 'sos' })} /></div></Sec>
      </div>
    </>
  )
}

/* ------------------------------------------------------------- language */
export function LanguageView() {
  const [tab, setTab] = useState<'say' | 'sign'>('say')
  const [lang, setLang] = useState<'de' | 'fr'>('de')
  const [q, setQ] = useState('')
  const hit = SIGNS.filter((s) => fold(`${s.de} ${s.fr} ${s.th}`).includes(fold(q)))
  return (
    <Page title="ภาษา" sub="เยอรมันทั้งทริป ฝรั่งเศสที่ Colmar และ Eguisheim" fallback="guide">
      <div className="space-y-3">
        <Seg<'say' | 'sign'> label="หมวด" value={tab} onChange={setTab} options={[{ v: 'say', label: 'ประโยคพูด' }, { v: 'sign', label: 'อ่านป้าย' }]} />
        <Seg<'de' | 'fr'> label="ภาษา" value={lang} onChange={setLang} options={[{ v: 'de', label: 'เยอรมัน' }, { v: 'fr', label: 'ฝรั่งเศส' }]} />
      </div>
      {tab === 'say' ? (
        <div className="card rows mt-4">
          {PHRASES.map((p) => (
            <div key={p.th} className="flex items-center gap-2 px-4 py-3">
              <div className="min-w-0 flex-1"><p className="t-note text-mute">{p.th}</p><p className="t-head">{p[lang]}</p><p className="t-body text-link">{lang === 'de' ? p.deSay : p.frSay}</p></div>
              <Say text={p[lang].replace('…', '')} lang={lang === 'de' ? 'de-CH' : 'fr-FR'} /><ShowBtn text={p[lang]} title={p.th} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <input className="field mt-4" aria-label="ค้นหาป้าย" placeholder="พิมพ์คำบนป้าย หรือความหมาย" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="card rows mt-3">{hit.map((s) => <div key={s.de} className="flex items-center gap-3 px-4 py-3"><span className={cx('min-w-0 flex-1 font-bold', s.alert && 'text-stop dark:text-glow-ink')}>{s[lang]}</span><span className="t-body flex-1 text-right">{s.th}</span></div>)}{!hit.length && <p className="t-body p-4 text-mute">ไม่พบคำนี้ ลองถามในปุ่มถามด้านล่าง</p>}</div>
        </>
      )}
    </Page>
  )
}

/* ------------------------------------------------------------- food */
export function FoodView() {
  const day = tripStatus(useNow(300)).day
  return (
    <Page title="กินอะไรดี" fallback="guide">
      {day && <section className="card p-5"><p className="t-note text-mute">วันนี้ที่ {day.title}</p><h2 className="t-head">{day.mustTry}</h2><button className="btn btn-sm mt-3" onClick={() => go(`day/${day.n}`)}>ดูร้านของวันนี้</button></section>}
      <Sec title="จานที่ควรลองสักครั้ง" className={day ? undefined : '!mt-2'}><div className="card rows">{FOOD.map((f) => <div key={f.name} className="px-4 py-3.5"><div className="flex items-baseline justify-between gap-3"><h3 className="t-item">{f.name}</h3><span className="num t-note shrink-0 text-mute">{f.price}</span></div><p className="t-body text-mute">{f.text}</p><p className="t-note text-link">{f.where}</p></div>)}</div></Sec>
      <Sec title="ซูเปอร์มาร์เก็ต" action={<Ext href={gNear('supermarket')} className="btn btn-sm">ใกล้ฉัน</Ext>}><div className="card rows">{SUPERMARKETS.map((s) => <Row key={s.name} title={s.name} sub={s.text} />)}</div></Sec>
      <Sec title="ของฝากจากซูเปอร์"><div className="card rows">{SOUVENIRS.map(([a, b]) => <Row key={a} title={<span className="font-normal">{a}</span>} end={<b className="num t-body">{b}</b>} />)}</div></Sec>
    </Page>
  )
}

/* ------------------------------------------------------------- events */
export function EventsView() {
  return (
    <Page title="วันหยุดและงานพิเศษ" fallback="guide">
      <div className="card rows">{HOLIDAYS.map((h) => <div key={h.date} className="flex gap-4 px-4 py-3.5"><span className={cx('clock grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[1.375rem]', h.warn ? 'bg-warn-bg text-warn' : 'bg-surface-2')}>{h.date}</span><span className="min-w-0"><b className="t-item block">{h.label}</b><span className="t-body text-mute">{h.text}</span></span></div>)}</div>
      <Sec title="งานที่ตรงกับทริป"><div className="card rows">{SPECIAL_EVENTS.map((e) => <div key={e.title} className="px-4 py-3.5"><p className="num t-note text-mute">{e.date} · {e.time}</p><h3 className="t-item">{e.title}</h3><p className="t-body text-mute">{e.text}</p></div>)}</div></Sec>
    </Page>
  )
}

/* ------------------------------------------------------------- safety */
export function SafetyView() {
  return (
    <Page title="หนาว หิมะ และความปลอดภัย" fallback="guide">
      <Sec title="แต่งตัวเป็นชั้น" className="!mt-2"><div className="card rows">{LAYERS.map((l) => <Row key={l.title} title={l.title} sub={l.text} />)}</div></Sec>
      <Sec title="ข้อควรระวัง"><div className="card rows">{SAFETY.map((l) => <Row key={l.title} title={l.title} sub={l.text} />)}</div></Sec>
      <Sec title="อ่านฟ้าจากกล้อง" action={<button className="btn btn-sm" onClick={() => open({ kind: 'webcams', ids: [] })}>กล้องสด</button>}><div className="card rows">{SKY_RULES.map((r) => <div key={r.sky} className="flex items-center gap-3 px-4 py-3"><span className={cx('h-3 w-3 shrink-0 rounded-full', r.tone === 'go' ? 'bg-ok' : r.tone === 'wait' ? 'bg-warn' : 'bg-stop')} /><span className="t-body flex-1">{r.sky}</span><b className="t-body text-right font-semibold">{r.action}</b></div>)}</div></Sec>
      <Sec title="สลับวันได้แค่ไหน"><div className="card rows">{SWAPS.map((s) => <Row key={s.title} title={s.title} sub={s.text} />)}</div></Sec>
    </Page>
  )
}

/* ------------------------------------------------------------- light and photos */
export function LightView() {
  const days = useDays()
  const now = useNow(60)
  const st = tripStatus(now)
  const [n, setN] = useState(st.day?.n ?? 1)
  const day = days[n - 1]
  const shots = useStore((s) => s.shots)
  const [pi, setPi] = useState(0)
  const place = day.weather[Math.min(pi, day.weather.length - 1)]
  const m = useMemo(() => {
    const noon = zEpoch(day.date, '12:00')
    const { lat, lng } = place
    const c = (alt: number, up: boolean) => (up ? crossing(noon - 8 * 3600000, 8, lat, lng, alt, true) : crossing(noon, 8, lat, lng, alt, false))
    const t = { blue1: c(-6, true), rise: c(-0.83, true), gold1: c(5, true), gold2: c(5, false), set: c(-0.83, false), blue2: c(-6, false) }
    const hours = Array.from({ length: 11 }, (_, i) => { const ms = zEpoch(day.date, `${String(8 + i).padStart(2, '0')}:00`); const p = sunPos(ms, lat, lng); return { h: 8 + i, ...p } })
    return { t, hours }
  }, [day, place])
  const span = (a: number | null, b: number | null) => (a && b ? `${fmtClock(a)}–${fmtClock(b)}` : '–')
  const total = days.reduce((a, d) => a + d.photos.length, 0)
  const got = Object.values(shots).filter(Boolean).length
  return (
    <Page title="แสงและรูปถ่าย" sub={`ได้รูปที่วางไว้แล้ว ${got} จาก ${total}`} fallback="guide">
      <Pills<number> label="เลือกวัน" value={n} onChange={(v) => { setN(v); setPi(0) }} options={days.map((d) => ({ v: d.n, label: `วัน ${d.n}` }))} />
      <p className="t-body mt-2 font-semibold">{day.title}</p>
      {day.weather.length > 1 && <div className="mt-2"><Pills<number> label="เลือกจุด" value={pi} onChange={setPi} options={day.weather.map((w, i) => ({ v: i, label: w.place }))} /></div>}
      <section className="card mt-3 overflow-hidden">
        <div className="flex h-16" aria-hidden="true">{m.hours.map((h) => <span key={h.h} className="flex-1" style={{ background: skyColor(h.alt) }} />)}</div>
        <dl className="t-body grid grid-cols-[1fr_auto] gap-y-2 p-5"><dt>ฟ้าสีน้ำเงินเช้า</dt><dd className="num font-semibold">{span(m.t.blue1, m.t.rise)}</dd><dt>แสงทองเช้า</dt><dd className="num font-semibold">{span(m.t.rise, m.t.gold1)}</dd><dt>แสงทองเย็น</dt><dd className="num font-semibold text-glow-ink">{span(m.t.gold2, m.t.set)}</dd><dt>ฟ้าสีน้ำเงินเย็น</dt><dd className="num font-semibold">{span(m.t.set, m.t.blue2)}</dd></dl>
        <p className="t-tiny px-5 pb-4 text-mute">คำนวณจากพื้นราบ ในหุบเขาแดดมาช้าและหายเร็วกว่านี้</p>
      </section>
      <Sec title="แดดอยู่ทางไหน" note="ยืนหันหลังให้ทิศนี้ถ้าอยากได้หน้าสว่าง หันเข้าหาถ้าอยากได้เงาและแฉกแสง">
        <div className="scroll-x -mx-4 px-4">{m.hours.filter((h) => h.alt > -1).map((h) => <div key={h.h} className="card flex w-24 flex-col items-center gap-1.5 p-3 text-center"><b className="num">{h.h}:00</b><span className="relative h-12 w-12 rounded-full border-2 border-line"><span className="absolute left-1/2 top-1/2 h-5 w-1 origin-top -translate-x-1/2 rounded-full bg-glow" style={{ transform: `translateX(-50%) rotate(${h.az + 180}deg)` }} /></span><span className="t-tiny leading-tight">{compass(h.az)}</span><span className="num t-tiny text-mute">สูง {Math.max(0, Math.round(h.alt))}°</span></div>)}</div>
        <p className="t-tiny mt-2 text-mute">วงกลมหันทิศเหนือขึ้นบน</p>
      </Sec>
      <Sec title="รูปที่ต้องได้วันนี้"><div className="card rows">{day.photos.map((p, i) => { const k = `${day.cid ?? day.n}:${i}`; const on = !!shots[k]; return <div key={k} className="flex items-start gap-3 px-4 py-3.5"><button role="checkbox" aria-checked={on} aria-label={`ได้รูป ${p.name}`} className={cx('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2', on ? 'border-ok bg-ok text-surface' : 'border-mute/50 bg-transparent')} onClick={() => setState((s) => ({ ...s, shots: { ...s.shots, [k]: !on } }))}>{on && <Check size={16} strokeWidth={3} />}</button><div className="min-w-0 flex-1"><h3 className="t-item">{p.name}</h3><p className="t-body">{p.shot}</p><p className="t-note text-mute">{p.where} · {p.time} · {p.lens}</p></div></div> })}</div><p className="t-body mt-3 rounded-xl bg-ice p-4">{day.cameraTip}</p></Sec>
      <Sec title="ตั้งกล้องในหิมะ"><ul className="card space-y-2.5 p-4">{[...PHOTO_GUIDE.settings, PHOTO_GUIDE.people, PHOTO_GUIDE.valley].map((t) => <li key={t} className="t-body border-l-2 border-line pl-3">{t}</li>)}</ul></Sec>
      <Sec title="ถ้าฟ้าปิด"><div className="card rows">{PHOTO_GUIDE.cloudy.map((c) => <Row key={c.title} title={c.title} sub={c.text} />)}</div></Sec>
    </Page>
  )
}

/* ------------------------------------------------------------- fun */
export function FunView() {
  const checks = useStore((s) => s.checks)
  const days = useDays()
  const on = BINGO.map((_, i) => !!checks[`bingo:${i}`] || i === 10)
  const lines = [...[0, 1, 2, 3].flatMap((k) => [[0, 1, 2, 3].map((j) => k * 4 + j), [0, 1, 2, 3].map((j) => j * 4 + k)]), [0, 5, 10, 15], [3, 6, 9, 12]].filter((l) => l.every((i) => on[i]))
  const win = new Set(lines.flat())
  return (
    <Page title="เรื่องเล่าและบิงโก" fallback="guide">
      <div className="mb-3 flex items-baseline justify-between"><h2 className="t-head">บิงโกของเรา</h2><span className="t-note text-mute">{lines.length ? `ครบ ${lines.length} แถวแล้ว` : `ได้ ${on.filter(Boolean).length} ช่อง`}</span></div>
      <div className="grid grid-cols-4 gap-1.5">{BINGO.map((b, i) => <button key={b} aria-pressed={on[i]} onClick={() => i !== 10 && toggleCheck(`bingo:${i}`)} className={cx('t-tiny min-h-24 rounded-xl border-0 p-1.5 font-semibold leading-snug', win.has(i) ? 'bg-glow text-[#2a0a02]' : on[i] ? 'bg-brand text-white' : 'bg-surface')}>{b}</button>)}</div>
      <Sec title="ภารกิจประจำวัน"><div className="card rows">{days.map((d) => <Row key={d.n} title={d.mission} sub={`วันที่ ${d.n} · ${d.title}`} />)}</div></Sec>
      <Sec title="รู้ไว้เล่าให้แม่ฟัง"><div className="card rows">{FUN_FACTS.map((f) => <Row key={f.title} title={f.title} sub={f.text} />)}{days.map((d) => <Fold key={d.n} title={`เกร็ดวันที่ ${d.n}`} sub={d.title}><p className="t-body">{d.didYouKnow}</p></Fold>)}</div></Sec>
    </Page>
  )
}

/* ------------------------------------------------------------- plan B detail */
export function PlanBPage({ id }: { id: string }) {
  const p = PLAN_B.find((x) => x.id === id) ?? PLAN_B[0]
  const days = useDays()
  const on = useStore((s) => s.planB)
  const photo = { B1: 'oeschinensee', B2: 'iseltwald', B3: 'bern-bundeshaus', B4: 'blausee', B5: 'unterseen', B6: 'murren', B7: 'lauterbrunnen', B8: 'jungfrau', B9: 'eiger-grindelwald', B10: 'murren', B11: 'iseltwald', B12: 'lauterbrunnen', B13: 'murren', B14: 'bern-zytglogge', B15: 'luzern-kapellbrucke', B16: 'zurich-grossmunster' }[p.id] ?? 'bern-bundeshaus'
  return (
    <Page title={p.title} sub={p.when} fallback="trip">
      <img src={img(photo)} alt="" className="h-44 w-full rounded-card object-cover" />
      {['B6', 'B7', 'B8', 'B9', 'B10', 'B11'].includes(p.id) && <p className="t-tiny mt-1 text-mute">ภาพจากบริเวณใกล้เคียง ไม่ใช่จุดนี้</p>}
      <dl className="t-body mt-4 grid grid-cols-[6rem_1fr] gap-x-3 gap-y-2"><dt className="text-mute">ใช้กับ</dt><dd>{p.days}</dd><dt className="text-mute">กระเป๋า</dt><dd>{p.bags}</dd><dt className="text-mute">ค่าใช้จ่าย</dt><dd>{p.cost}</dd><dt className="text-mute">ผลต่อทริป</dt><dd>{p.impact}</dd></dl>
      <Sec title="ลำดับ" note="เวลาโดยประมาณ ตรวจรถจริงก่อนออก"><ol className="card rows">{p.steps.map(([t, x], i) => <li key={i} className="flex gap-4 px-4 py-3"><b className="num w-16 shrink-0">{t}</b><span className="t-body">{x}</span></li>)}</ol></Sec>
      <div className="mt-4 flex flex-wrap gap-2">{p.links.map((l) => <Ext key={l.q} href={gSearch(l.q)} className="btn btn-sm">{l.label}</Ext>)}</div>
      <Sec title="ใช้แผนนี้แทน"><div className="card rows">{p.applies.map((cid) => { const d = days.find((x) => x.cid === cid)!; const active = on[d.n] === p.id; return <Row key={cid} title={`วันที่ ${d.n} · ${d.title}`} sub={active ? 'ใช้อยู่' : d.dateTh} end={<button className={cx('btn btn-sm', !active && 'btn-main')} onClick={() => setState((s) => { const planB = { ...s.planB }; const adjust = { ...s.adjust }; delete adjust[d.n]; if (active) delete planB[d.n]; else planB[d.n] = p.id; return { ...s, planB, adjust } })}>{active ? 'เลิกใช้' : 'ใช้แผนนี้'}</button>} /> })}</div></Sec>
    </Page>
  )
}
