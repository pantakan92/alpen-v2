import { useState } from 'react'
import { BedDouble, Copy, FileCheck2, Navigation, Phone, Plane, Plus, Ticket, TrainFront } from 'lucide-react'
import { AIRPORT_PHRASE, AIRPORT_STEPS, APPS, CHECKOUT_LIST, COUNTDOWN, DOCUMENTS, LEADER_NOTES, MUSCAT, PACKING, PASS, type DocStatus } from '../data/reference'
import { FLIGHTS, STATIONS, STAYS } from '../data/places'
import { datesNow, nightKey, nightList, useDays } from '../lib/days'
import { useNow } from '../lib/clock'
import { fmtClock, thDate, zParts } from '../lib/time'
import { sources } from '../lib/guideSteps'
import { gWalk, gTransitHere, tel } from '../lib/links'
import { setState, toggleCheck, uid, useStore } from '../lib/store'
import { copy, open } from '../lib/bus'
import { CheckRow, CopyBtn, cx, Ext, Fold, Note, Page, Pills, Say, Sec, ShowBtn } from '../components/ui'
import { TaxiCard } from '../components/Onward'
import { PassTag } from '../components/PassTag'
import { DAY_PAY, PASS_CHECKED, PLACE_PASS } from '../data/pass'
import { eventPass, passNote } from '../lib/pass'
import type { Day } from '../data'
import { readiness } from './Today'

/* ------------------------------------------------------------- wallet */
const DOC: Record<DocStatus, { t: string; c: string }> = { done: { t: 'พร้อม', c: 'bg-ok-bg text-ok' }, todo: { t: 'ยังไม่ซื้อ', c: 'bg-stop-bg text-stop dark:text-ink' }, onsite: { t: 'จ่ายที่โรงแรม', c: 'bg-surface-2' }, check: { t: 'รอยืนยัน', c: 'bg-warn-bg text-warn' } }
export function WalletView() {
  const checks = useStore((s) => s.checks)
  const refs = useStore((s) => s.bookingRefs)
  const taxi = useStore((s) => s.taxi)
  const taxiDay = useDays().find((d) => d.cid === 3)
  const setRef = (k: string, v: string) => setState((s) => ({ ...s, bookingRefs: { ...s.bookingRefs, [k]: v } }))
  return (
    <Page title="เอกสารและการจอง" sub="ตั๋ว ที่พัก และเที่ยวบิน" fallback="guide">
      <Sec title="ที่พัก" className="!mt-2">
        <div className="space-y-3">
          {STAYS.map((s) => (
            <article key={s.id} className="card p-5">
              <div className="flex items-start gap-3"><BedDouble size={22} className="mt-0.5 shrink-0 text-link" /><div className="min-w-0 flex-1"><h3 className="t-head">{s.name}</h3><p className="t-note text-mute">{s.city} · {s.nights}</p></div><CopyBtn text={`${s.name}\n${s.address}`} label="คัดลอกที่อยู่" /></div>
              <p className="t-body mt-2">{s.address}</p>
              <dl className="t-body mt-3 grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1.5"><dt className="text-mute">เช็กอิน</dt><dd>{s.checkIn}</dd><dt className="text-mute">เช็กเอาต์</dt><dd>{s.checkOut}</dd><dt className="text-mute">การจ่ายเงิน</dt><dd className={cx(!s.paid && 'font-semibold text-glow-ink')}>{s.payment}</dd><dt className="text-mute">จากสถานี</dt><dd>{s.fromStation}</dd></dl>
              <p className="t-note mt-2 text-mute">{s.notes}</p>
              <RefField k={`stay:${s.id}`} v={refs[`stay:${s.id}`] ?? ''} set={setRef} />
              <div className="mt-3 flex flex-wrap gap-2"><Ext href={gWalk(s)} className="btn btn-main btn-sm"><Navigation size={16} /> นำทาง</Ext><Ext href={tel(s.phone)} className="btn btn-sm num"><Phone size={16} /> {s.phone}</Ext><ShowBtn text={`${s.name}\n${s.address}`} title="Please take me here" /></div>
            </article>
          ))}
        </div>
      </Sec>
      <Sec title="เที่ยวบิน">
        {[{ k: 'out', t: 'ขาไป', f: FLIGHTS.out }, { k: 'back', t: 'ขากลับ', f: FLIGHTS.back }].map(({ k, t, f }) => (
          <article key={k} className="card mb-3 p-5">
            <h3 className="t-item flex items-center gap-2"><Plane size={18} className="text-link" /> {t} · {f.airline}</h3>
            {f.legs.map((l) => <div key={l.no} className="mt-3 flex items-center gap-3"><span className="linebox">{l.no}</span><span className="num t-body flex-1">{l.from} <b>{l.dep}</b> ไป {l.to} <b>{l.arr}</b><span className="t-note block text-mute">{l.date}</span></span></div>)}
            <p className="t-note mt-3 text-mute">{f.bags}</p>
            <RefField k={`flight:${k}`} v={refs[`flight:${k}`] ?? ''} set={setRef} />
          </article>
        ))}
        <p className="t-note text-mute">เวลาทั้งหมดเป็นเวลาท้องถิ่นของสนามบินนั้น · เลขจองเก็บในเครื่องนี้ ไม่อยู่ในไฟล์สำรอง</p>
      </Sec>
      <Sec title="แท็กซี่วัน Colmar"><div className="card"><Fold title={taxi.phone ? `${taxi.name || 'คนขับ'} ${taxi.phone}` : 'ยังไม่มีเบอร์คนขับ'} sub={taxi.phone ? 'แตะเพื่อโทร แก้เบอร์ หรือดูจุดนัด' : 'จองและใส่เบอร์ไว้ก่อนเดินทาง'}>{taxiDay && <TaxiCard id="d3-taxi1" day={taxiDay} flat />}</Fold></div></Sec>
      <Sec title="รายการเอกสาร">
        <div className="card rows">
          {DOCUMENTS.map((d, i) => {
            const open_ = d.status === 'todo' || d.status === 'check'
            const ok = !open_ || !!checks[`doc:${i}`]
            const body = <span className="flex items-start justify-between gap-2"><span className="min-w-0"><b className="font-semibold">{d.title}</b><span className="t-note block text-mute">{d.detail}</span></span><span className={cx('chip shrink-0', open_ && ok ? DOC.done.c : DOC[d.status].c)}>{open_ && ok ? 'เรียบร้อย' : DOC[d.status].t}</span></span>
            return open_ ? <CheckRow key={d.title} on={ok} onToggle={() => toggleCheck(`doc:${i}`)}>{body}</CheckRow> : <div key={d.title} className="flex gap-3 px-4 py-3"><FileCheck2 size={22} className="mt-0.5 shrink-0 text-ok" /><div className="t-body min-w-0 flex-1">{body}</div></div>
          })}
        </div>
      </Sec>
    </Page>
  )
}
function RefField({ k, v, set }: { k: string; v: string; set: (k: string, v: string) => void }) {
  return <div className="mt-3 flex items-center gap-2"><input aria-label="เลขการจอง" className="field num min-w-0 flex-1" placeholder="ใส่เลขการจอง" autoComplete="off" value={v} onChange={(e) => set(k, e.target.value)} />{v && <button className="icon-btn bg-surface-2" aria-label="คัดลอกเลขการจอง" onClick={() => void copy(v)}><Copy size={17} /></button>}</div>
}

/* ------------------------------------------------------------- pass */
function PassDay({ day, open: on }: { day: Day; open: boolean }) {
  const rides = day.events.flatMap((e) => { const k = eventPass(e); return k ? [{ id: e.id, at: e.start, t: e.title, k, note: passNote(e.id, k) }] : [] })
  const gates = day.walks.flatMap((w) => (GATE.includes(w.id) ? [{ id: w.id, at: '', t: w.title, k: PLACE_PASS[w.id].k, note: PLACE_PASS[w.id].t }] : []))
  const pay = DAY_PAY[day.cid ?? day.n]
  return (
    <div className="border-b border-line last:border-0"><Fold title={`${day.dowShort} ${day.dateTh}`} sub={pay ? `จ่ายเพิ่ม: ${pay}` : 'ฟรีด้วยพาสทั้งวัน'} openAt={on}>
      <ul className="space-y-3">{[...rides, ...gates].map((x) => <li key={x.id} className="flex items-start gap-3"><span className="num t-note w-11 shrink-0 pt-0.5 text-mute">{x.at || 'ค่าเข้า'}</span><span className="min-w-0 flex-1"><span className="t-item block">{x.t}</span><PassTag k={x.k} className="mt-0.5" />{x.k !== 'free' && <span className="t-note mt-0.5 block text-mute">{x.note}</span>}</span></li>)}</ul>
    </Fold></div>
  )
}
/** Places where the gate, not the ride, asks for a ticket. */
const GATE = ['blausee', 'iseltwald']
export function PassView() {
  const days = useDays()
  const today = zParts(useNow(300)).date
  const live = today >= PASS.validFrom && today <= PASS.validTo
  const groups = [{ t: 'ขึ้นได้เลย', s: 'แสดงพาสกับพาสปอร์ต', l: PASS.free, c: 'bg-ok-bg text-ok', p: 'ฟรี' }, { t: 'ลดครึ่งราคา', s: 'ซื้อตั๋วก่อนขึ้น ยื่นพาสที่ช่องขายตั๋ว', l: PASS.half, c: 'bg-warn-bg text-warn', p: '50%' }, { t: 'ลดหนึ่งในสี่', s: 'ซื้อตั๋วก่อนขึ้น', l: PASS.quarter, c: 'bg-warn-bg text-warn', p: '25%' }, { t: 'ไม่รวม', s: 'จ่ายเต็ม', l: PASS.none, c: 'bg-stop-bg text-stop dark:text-ink', p: 'จ่าย' }]
  const say = 'Three Swiss Travel Pass holders. Return tickets to Gornergrat, please.'
  return (
    <Page title="Swiss Travel Pass" sub={PASS.valid} fallback="guide">
      <section className="rounded-card bg-[#0b3a3d] p-5 text-white dark:bg-[#0f464b]"><p className="t-note text-white/80">{live ? 'ใช้ได้วันนี้' : today < PASS.validFrom ? `เริ่มใช้ ${thDate(PASS.validFrom)}` : 'หมดอายุแล้ว'}</p><h2 className="t-title mt-1">{PASS.name}</h2><p className="t-body mt-2 text-white/90">{PASS.note}</p></section>
      <Sec title="ไล่ตามวัน" note={`ทุกเที่ยวและทุกที่ในแผน ตรวจ ${PASS_CHECKED}`}>
        <div className="card">{days.map((d) => <PassDay key={d.n} day={d} open={d.date === today} />)}</div>
      </Sec>
      <Sec title="สรุปทั้งทริป"><div className="space-y-3">{groups.map((g) => <section key={g.t} className="card p-5"><div className="flex items-center gap-3"><span className={cx('num rounded-lg px-2.5 py-1 font-bold', g.c)}>{g.p}</span><div><h3 className="t-item">{g.t}</h3><p className="t-note text-mute">{g.s}</p></div></div><ul className="t-body mt-3 space-y-1">{g.l.map((x) => <li key={x} className="border-l-2 border-line pl-3">{x}</li>)}</ul></section>)}</div></Sec>
      <Sec title="พูดที่ช่องขายตั๋ว"><div className="card flex items-center gap-2 p-4"><p className="t-body min-w-0 flex-1">{say}</p><Say text={say} lang="en-GB" /><ShowBtn text={say} /></div></Sec>
      <button className="btn mt-4 w-full" onClick={() => open({ kind: 'ask', q: 'พาสครอบคลุมอะไรบ้าง' })}><Ticket size={18} /> ถามเรื่องพาส</button>
    </Page>
  )
}

/* ------------------------------------------------------------- checklists */
type Tab = 'todo' | 'pack' | 'night' | 'out'
export function ChecklistsView() {
  const checks = useStore((s) => s.checks)
  const days = useDays()
  const today = zParts(useNow(300)).date
  const [tab, setTab] = useState<Tab>(today >= '2026-12-26' ? 'night' : 'todo')
  const r = readiness(checks)
  const nights = ['2026-12-25', ...days.map((d) => d.date)].filter((d) => nightList(d).length)
  return (
    <Page title="เช็กลิสต์" sub={`พร้อม ${r.pct}%`} fallback="guide">
      <Pills<Tab> label="เลือกเช็กลิสต์" value={tab} onChange={setTab} options={[{ v: 'todo', label: 'ก่อนบิน' }, { v: 'pack', label: `แพ็กของ ${r.pack}/${r.packAll}` }, { v: 'night', label: 'ก่อนนอน' }, { v: 'out', label: 'เช็กเอาต์' }]} />
      {tab === 'todo' && <><div className="card rows mt-4">{COUNTDOWN.map((c, i) => <CheckRow key={c.title} on={!!checks[`cd:${i}`]} onToggle={() => toggleCheck(`cd:${i}`)}><b className="font-semibold">{c.title}</b><span className="t-note block text-mute">{!checks[`cd:${i}`] && c.date <= today ? <b className="text-glow-ink">{c.date === today ? 'วันนี้' : `เลยกำหนด ${thDate(c.date)}`}</b> : `ภายใน ${thDate(c.date)}`} · {c.detail}</span></CheckRow>)}</div><Custom list="todo" /></>}
      {tab === 'pack' && PACKING.map((g) => <Sec key={g.group} title={g.group} note={`${g.items.filter((_, i) => checks[`pack:${g.group}:${i}`]).length} จาก ${g.items.length}`} className="!mt-6"><div className="card rows">{g.items.map((t, i) => <CheckRow key={t} on={!!checks[`pack:${g.group}:${i}`]} onToggle={() => toggleCheck(`pack:${g.group}:${i}`)}>{t}</CheckRow>)}</div></Sec>)}
      {tab === 'pack' && <Custom list="pack" />}
      {tab === 'night' && nights.map((d) => <Sec key={d} title={`คืน ${thDate(d)}`} note={d === today ? 'คืนนี้' : undefined} className="!mt-6"><div className="card rows">{nightList(d).map((t, i) => <CheckRow key={t} on={!!checks[nightKey(d, i)]} onToggle={() => toggleCheck(nightKey(d, i))}>{t}</CheckRow>)}</div></Sec>)}
      {tab === 'out' && STAYS.map((s) => <Sec key={s.id} title={s.name} note={s.checkOut} className="!mt-6"><div className="card rows">{CHECKOUT_LIST.map((t, i) => <CheckRow key={t} on={!!checks[`out:${s.id}:${i}`]} onToggle={() => toggleCheck(`out:${s.id}:${i}`)}>{t}</CheckRow>)}</div></Sec>)}
    </Page>
  )
}
function Custom({ list }: { list: string }) {
  const items = useStore((s) => s.custom).filter((c) => c.list === list)
  const checks = useStore((s) => s.checks)
  const [t, setT] = useState('')
  const add = () => {
    const text = t.trim()
    if (!text) return
    setState((s) => ({ ...s, custom: [...s.custom, { id: uid(), list, text }] }))
    setT('')
  }
  return (
    <Sec title="ของเราเอง" className="!mt-6">
      <div className="card rows">
        {items.map((c) => <CheckRow key={c.id} on={!!checks[`own:${c.id}`]} onToggle={() => toggleCheck(`own:${c.id}`)} onRemove={() => setState((s) => ({ ...s, custom: s.custom.filter((x) => x.id !== c.id) }))}>{c.text}</CheckRow>)}
        <form className="flex gap-2 p-3" onSubmit={(e) => { e.preventDefault(); add() }}><input className="field min-w-0 flex-1" aria-label="เพิ่มรายการ" placeholder={list === 'pack' ? 'เช่น ยาแม่' : 'เช่น แจ้งบัตรเครดิต'} value={t} onChange={(e) => setT(e.target.value)} /><button className="btn btn-main" aria-label="เพิ่ม"><Plus size={19} /></button></form>
      </div>
    </Sec>
  )
}

/* ------------------------------------------------------------- stations */
export function StationsView() {
  return (
    <Page title="สถานีใหญ่" sub="ป้ายที่ต้องมองหา และทางเดิน" fallback="guide">
      <div className="card rows">
        {STATIONS.map((s) => (
          <Fold key={s.id} title={s.name} sub={`${datesNow(s.dates)} · ${s.title}`}>
            <ol className="t-body list-decimal space-y-1.5 pl-5">{s.steps.map((x) => <li key={x}>{x}</li>)}</ol>
            <div className="mt-3 flex flex-wrap gap-1.5">{s.signs.map((x) => <span key={x} className="chip bg-way text-white">{x}</span>)}</div>
            <p className="t-note mt-3 rounded-xl bg-surface-2 p-3">{s.note}</p>
            <div className="mt-3 flex flex-wrap gap-2"><Ext href={gTransitHere(s.name)} className="btn btn-sm"><TrainFront size={16} /> เส้นทางมาที่นี่</Ext>{sources[s.name] && <Ext href={sources[s.name]} className="btn btn-sm">แผนผังทางการ</Ext>}</div>
          </Fold>
        ))}
      </div>
      <Sec title="อ่านจอและตู้รถ"><div className="card rows">{LEADER_NOTES.map((n) => <Fold key={n.title} title={n.title}><p className="t-body">{n.text}</p></Fold>)}</div></Sec>
    </Page>
  )
}

/* ------------------------------------------------------------- airport */
export function AirportView() {
  const now = useNow(60)
  const mct = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Muscat', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now)
  return (
    <Page title="สนามบินและ Muscat" sub={`สวิส ${fmtClock(now)} · มัสกัต ${mct}`} fallback="guide">
      <ol className="card rows">{AIRPORT_STEPS.map((a) => <li key={a.title} className="px-4 py-3.5"><p className="t-tiny text-mute">{a.when}</p><p className="t-item">{a.title}</p><p className="t-body text-mute">{a.text}</p></li>)}</ol>
      <div className="card mt-3 flex items-center gap-2 p-4"><p className="t-body min-w-0 flex-1">{AIRPORT_PHRASE}</p><Say text={AIRPORT_PHRASE} lang="en-GB" /><ShowBtn text={AIRPORT_PHRASE} /></div>
      <Sec title="2 ม.ค. ใน Muscat" note="รอ 16 ชั่วโมง จะพักหรือเข้าเมืองก็ได้"><ol className="card rows">{MUSCAT.map((m) => <li key={m.time} className="flex gap-4 px-4 py-3"><span className="num w-12 shrink-0 font-semibold">{m.time}</span><span className="min-w-0"><b className="t-item block">{m.title}</b><span className="t-body text-mute">{m.text}</span></span></li>)}</ol><div className="mt-3"><Note>ข้อมูลเข้าเมืองโอมานและเวลาเปิดมัสยิดเปลี่ยนได้ ตรวจกับ Oman Air และเว็บทางการก่อนบิน</Note></div></Sec>
    </Page>
  )
}

export function AppsView() {
  return (
    <Page title="แอปที่ใช้คู่กัน" fallback="guide">
      <div className="card rows">{APPS.map((a) => <Fold key={a.name} title={a.name} sub={a.use}><ul className="t-body space-y-1.5">{a.tips.map((t) => <li key={t} className="border-l-2 border-line pl-3">{t}</li>)}</ul><Ext href={a.url} className="btn btn-sm mt-3">เปิด {a.name}</Ext></Fold>)}</div>
    </Page>
  )
}
