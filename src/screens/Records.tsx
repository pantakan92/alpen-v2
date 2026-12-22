import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Camera, Check, Download, ImageOff, Luggage, NotebookPen, Pencil, Plus, Receipt, Trash2, X } from 'lucide-react'
import { MONEY_TIPS, PRICES } from '../data/reference'
import { useNow } from '../lib/clock'
import { useDays } from '../lib/days'
import { tripStatus } from '../lib/engine'
import { saveFile } from '../lib/download'
import { CATS, convert, money, parseAmount, PEOPLE, POOL, ratesOf, settle, toTHB, WHO, type Cur } from '../lib/money'
import { deletePhoto, loadPhoto, savePhoto } from '../lib/photos'
import { setState, uid, useStore, type Expense, type JournalEntry, type LuggageItem } from '../lib/store'
import { confirmAsk, copy, toast } from '../lib/bus'
import { cx, Empty, Page, Pills, Row, Sec, Seg, Sheet, Stat } from '../components/ui'

const Add = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button className="btn btn-main btn-sm mr-1" onClick={onClick}><Plus size={17} /> {children}</button>
const useDayN = () => tripStatus(useNow(300)).day?.n ?? 1
const cid = (n: number, swap: boolean) => (swap && (n === 2 || n === 3) ? 5 - n : n)

function Label({ t, children }: { t: string; children: ReactNode }) {
  return <label className="block"><span className="t-note mb-1.5 block font-semibold">{t}</span>{children}</label>
}
function Choose({ t, value, set, options }: { t: string; value: string; set: (v: string) => void; options: readonly string[] }) {
  return (
    <div role="group" aria-label={t}>
      <p className="t-note mb-1.5 font-semibold">{t}</p>
      <div className="flex flex-wrap gap-2">{options.map((o) => <button key={o} type="button" aria-pressed={o === value} onClick={() => set(o)} className={cx('min-h-11 rounded-full border-0 px-4 text-[0.9375rem] font-semibold', o === value ? 'bg-brand text-white' : 'bg-surface-2')}>{o}</button>)}</div>
    </div>
  )
}
function DayPick({ value, set }: { value: number; set: (n: number) => void }) {
  return <div role="group" aria-label="วันที่"><p className="t-note mb-1.5 font-semibold">วันที่</p><div className="grid grid-cols-7 gap-1.5">{[1, 2, 3, 4, 5, 6, 7].map((n) => <button key={n} type="button" aria-pressed={n === value} onClick={() => set(n)} className={cx('num min-h-11 rounded-xl border-0 font-semibold', n === value ? 'bg-brand text-white' : 'bg-surface-2')}>{n}</button>)}</div></div>
}

/* ------------------------------------------------------------- money */
export function MoneyView() {
  const custom = useStore((s) => s.rates)
  const r = ratesOf({ rates: custom })
  const [v, setV] = useState('100')
  const [cur, setCur] = useState<Cur>('CHF')
  const [edit, setEdit] = useState(false)
  const n = parseAmount(v)
  const others = (['THB', 'CHF', 'EUR'] as Cur[]).filter((c) => c !== cur)
  return (
    <Page title="แปลงเงิน" sub="ใช้ได้โดยไม่ต้องมีเน็ต" fallback="guide">
      <section className="card p-5">
        <Seg<Cur> label="สกุลเงิน" value={cur} onChange={setCur} options={[{ v: 'CHF', label: 'ฟรังก์' }, { v: 'EUR', label: 'ยูโร' }, { v: 'THB', label: 'บาท' }]} />
        <input aria-label="จำนวนเงิน" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value.replace(/[^\d.,]/g, ''))} onFocus={(e) => e.target.select()} className="field clock mt-4 !text-[2.75rem] !h-20 text-center" />
        <dl className="mt-4 grid grid-cols-2 gap-3">{others.map((c) => <div key={c} className="rounded-xl bg-surface-2 p-4"><dt className="t-note text-mute">{c === 'THB' ? 'บาท' : c}</dt><dd className="num text-[1.625rem] font-semibold leading-tight">{Number.isFinite(n) ? money(convert(n, cur, c, r), c === 'THB' ? 0 : 2) : '–'}</dd></div>)}</dl>
        <div className="mt-3 flex flex-wrap gap-2">{[5, 10, 20, 50, 100].map((x) => <button key={x} className="btn btn-sm num flex-1" onClick={() => setV(String(x))}>{x}</button>)}</div>
      </section>
      <Sec title="เรตที่ใช้" note={custom ? 'เรตที่คุณใส่เอง' : 'เรตจากคู่มือทริป แก้ให้ตรงกับที่แลกมาได้'} action={<button className="btn btn-sm" onClick={() => setEdit(true)}><Pencil size={16} /> แก้</button>}>
        <div className="card rows"><Row title="1 ฟรังก์สวิส" end={<b className="num">{r.chf} บาท</b>} /><Row title="1 ยูโร" end={<b className="num">{r.eur} บาท</b>} /></div>
      </Sec>
      <Sec title="ราคาคร่าว ๆ"><div className="card rows">{PRICES.map(([a, b]) => <Row key={a} title={<span className="font-normal">{a}</span>} end={<b className="num t-body text-right">{b}</b>} />)}</div></Sec>
      <Sec title="เรื่องเงินที่ควรรู้"><ul className="card space-y-2.5 p-4">{MONEY_TIPS.map((t) => <li key={t} className="t-body border-l-2 border-line pl-3">{t}</li>)}</ul></Sec>
      {edit && <RateSheet onClose={() => setEdit(false)} />}
    </Page>
  )
}
function RateSheet({ onClose }: { onClose: () => void }) {
  const r = ratesOf({ rates: useStore((s) => s.rates) })
  const [chf, setChf] = useState(String(r.chf))
  const [eur, setEur] = useState(String(r.eur))
  const save = () => {
    const [a, b] = [parseAmount(chf), parseAmount(eur)]
    if (!(a > 5 && a < 200) || !(b > 5 && b < 200)) return toast('เรตดูไม่ถูกต้อง ลองใส่ใหม่')
    setState((s) => ({ ...s, rates: { chf: a, eur: b } }))
    toast('ใช้เรตใหม่แล้ว')
    onClose()
  }
  return (
    <Sheet title="แก้เรต" sub="ใส่เรตที่แลกมาจริง หรือเรตบัตร" onClose={onClose} foot={<div className="grid grid-cols-2 gap-2"><button className="btn" onClick={() => { setState((s) => ({ ...s, rates: null })); onClose() }}>ใช้เรตคู่มือ</button><button className="btn btn-main" onClick={save}>บันทึก</button></div>}>
      <div className="grid grid-cols-2 gap-3 pt-2"><Label t="บาทต่อ 1 ฟรังก์"><input className="field num" inputMode="decimal" value={chf} onChange={(e) => setChf(e.target.value)} /></Label><Label t="บาทต่อ 1 ยูโร"><input className="field num" inputMode="decimal" value={eur} onChange={(e) => setEur(e.target.value)} /></Label></div>
    </Sheet>
  )
}

/* ------------------------------------------------------------- expenses */
export function ExpensesView() {
  const list = useStore((s) => s.expenses)
  const custom = useStore((s) => s.rates)
  const r = ratesOf({ rates: custom })
  const day = useDayN()
  const [edit, setEdit] = useState<Expense | 'new' | null>(null)
  const [filter, setFilter] = useState(0)
  const shown = filter ? list.filter((e) => e.day === filter) : list
  const total = shown.reduce((a, e) => a + toTHB(e.amount, e.cur, r), 0)
  const byCat = useMemo(() => {
    const m = new Map<string, number>()
    shown.forEach((e) => m.set(e.cat, (m.get(e.cat) ?? 0) + toTHB(e.amount, e.cur, r)))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [shown, r.chf, r.eur])
  const debts = settle(list, r)
  const csv = () => {
    const rows = [['date', 'day', 'amount', 'currency', 'thb', 'category', 'who', 'note'], ...list.map((e) => [new Date(e.ts).toISOString(), e.day, e.amount, e.cur, Math.round(toTHB(e.amount, e.cur, r)), e.cat, e.who, e.note])]
    // a leading = + - @ would run as a formula in a spreadsheet
    const cell = (c: string | number) => { const x = String(c); return `"${(typeof c === 'string' && /^[=+\-@]/.test(x) ? `'${x}` : x).replace(/"/g, '""')}"` }
    void saveFile('alpen-expenses.csv', '\ufeff' + rows.map((x) => x.map(cell).join(',')).join('\n'), 'text/csv')
  }
  return (
    <Page title="ค่าใช้จ่าย" sub="เก็บในเครื่องนี้เท่านั้น" fallback="guide" action={<>{list.length > 0 && <button className="icon-btn" aria-label="บันทึกเป็นไฟล์ CSV" onClick={csv}><Download size={20} /></button>}<Add onClick={() => setEdit('new')}>จด</Add></>}>
      <section className="rounded-card bg-[#0b3a3d] p-5 text-white dark:bg-[#0f464b]">
        <p className="t-note text-white/80">{filter ? `วันที่ ${filter}` : 'ทั้งทริป'}</p>
        <p className="clock mt-1 text-[2.75rem]">฿{money(total, 0)}</p>
        <p className="num t-body mt-1 text-white/85">ราว {money(total / r.chf, 0)} ฟรังก์ · คนละ ฿{money(total / 3, 0)}</p>
      </section>
      {byCat.length > 0 && <ul className="card mt-3 space-y-3 p-4">{byCat.map(([c, v]) => <li key={c}><div className="t-body flex justify-between"><span>{c}</span><b className="num">฿{money(v, 0)}</b></div><div className="mt-1 h-1.5 rounded-full bg-surface-2"><div className="h-full rounded-full bg-link" style={{ width: `${(v / byCat[0][1]) * 100}%` }} /></div></li>)}</ul>}
      {debts.length > 0 && !filter && (
        <Sec title="เคลียร์เงินกัน" note={`หารเท่ากัน 3 คน ไม่นับที่จ่ายจาก${POOL}`} action={<button className="btn btn-sm" onClick={() => void copy(debts.map((d) => `${d.from} โอนให้ ${d.to} ${money(d.thb, 0)} บาท`).join('\n'))}>คัดลอก</button>}>
          <div className="card rows">{debts.map((d) => <div key={d.from + d.to} className="flex items-center gap-2 px-4 py-3"><b>{d.from}</b><ArrowRight size={17} className="text-mute" /><b className="flex-1">{d.to}</b><b className="num">฿{money(d.thb, 0)}</b></div>)}</div>
        </Sec>
      )}
      <Sec title="รายการ">
        <Pills<number> label="กรองวัน" value={filter} onChange={setFilter} options={[0, 1, 2, 3, 4, 5, 6, 7].map((v) => ({ v, label: v ? `วัน ${v}` : 'ทั้งหมด' }))} />
        <div className="mt-2">
          {shown.length ? (
            <div className="card rows">
              {[...shown].sort((a, b) => b.ts - a.ts).map((e) => (
                <button key={e.id} className="flex w-full items-center gap-3 border-0 bg-transparent px-4 py-3 text-left" onClick={() => setEdit(e)}>
                  <span className="min-w-0 flex-1"><span className="t-item block truncate">{e.note || e.cat}</span><span className="t-note block text-mute">วัน {e.day} · {e.cat} · {e.who}</span></span>
                  <span className="num text-right"><b className="block">{e.cur === 'THB' ? '฿' : `${e.cur} `}{money(e.amount)}</b>{e.cur !== 'THB' && <span className="t-tiny text-mute">฿{money(toTHB(e.amount, e.cur, r), 0)}</span>}</span>
                </button>
              ))}
            </div>
          ) : <Empty icon={Receipt} title="ยังไม่มีรายการ" text="จดครั้งละไม่กี่วินาที แล้วแอปหารให้ตอนจบทริป" action={<button className="btn btn-main" onClick={() => setEdit('new')}><Plus size={18} /> จดรายการแรก</button>} />}
        </div>
      </Sec>
      {edit && <ExpenseSheet e={edit === 'new' ? undefined : edit} day={day} onClose={() => setEdit(null)} />}
    </Page>
  )
}

function ExpenseSheet({ e, day, onClose }: { e?: Expense; day: number; onClose: () => void }) {
  const swap = useStore((s) => s.swap23)
  const last = useStore((s) => s.expenses[s.expenses.length - 1])
  const [amount, setAmount] = useState(e ? String(e.amount) : '')
  const [cur, setCur] = useState<Cur>(e?.cur ?? (cid(day, swap) === 3 ? 'EUR' : 'CHF'))
  const [cat, setCat] = useState(e?.cat ?? 'อาหาร')
  const [who, setWho] = useState(e?.who ?? last?.who ?? POOL)
  const [note, setNote] = useState(e?.note ?? '')
  const [d, setD] = useState(e?.day ?? day)
  const n = parseAmount(amount)
  const save = () => {
    if (!(n > 0)) return toast('ใส่จำนวนเงินก่อน')
    const x: Expense = { id: e?.id ?? uid(), ts: e?.ts ?? Date.now(), day: d, amount: n, cur, cat, note: note.trim(), who }
    setState((s) => ({ ...s, expenses: e ? s.expenses.map((y) => (y.id === e.id ? x : y)) : [...s.expenses, x] }))
    toast('บันทึกแล้ว')
    onClose()
  }
  const remove = async () => {
    if (!e || !(await confirmAsk('ลบรายการนี้?', 'ลบ'))) return
    setState((s) => ({ ...s, expenses: s.expenses.filter((x) => x.id !== e.id) }))
    onClose()
  }
  return (
    <Sheet title={e ? 'แก้รายการ' : 'จดค่าใช้จ่าย'} onClose={onClose} foot={<div className="flex gap-2">{e && <button className="btn" aria-label="ลบ" onClick={() => void remove()}><Trash2 size={18} /></button>}<button className="btn btn-main flex-1" onClick={save}><Check size={18} /> บันทึก</button></div>}>
      <div className="space-y-5 pt-1">
        <div>
          <input autoFocus aria-label="จำนวนเงิน" inputMode="decimal" placeholder="0" value={amount} onChange={(x) => setAmount(x.target.value.replace(/[^\d.,]/g, ''))} onKeyDown={(x) => x.key === 'Enter' && save()} className="field clock !h-20 !text-[2.75rem] text-center" />
          <p className="num t-note mt-1.5 text-center text-mute">{n > 0 && cur !== 'THB' ? `ราว ฿${money(toTHB(n, cur), 0)}` : '\u00a0'}</p>
          <Seg<Cur> label="สกุลเงิน" value={cur} onChange={setCur} options={[{ v: 'CHF', label: 'ฟรังก์' }, { v: 'EUR', label: 'ยูโร' }, { v: 'THB', label: 'บาท' }]} />
        </div>
        <Choose t="หมวด" value={cat} set={setCat} options={CATS} />
        <Choose t="ใครจ่าย" value={who} set={setWho} options={WHO} />
        <DayPick value={d} set={setD} />
        <Label t="บันทึก"><input className="field" placeholder="เช่น ฟองดูว์ที่ Gruyères" value={note} onChange={(x) => setNote(x.target.value)} /></Label>
        {who !== POOL && <p className="t-note text-mute">{who} จ่ายไปก่อน แอปจะหาร {PEOPLE.length} คนให้ตอนเคลียร์เงิน</p>}
      </div>
    </Sheet>
  )
}

/* ------------------------------------------------------------- photos */
export function StoredPhoto({ k, className }: { k?: string; className?: string }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    let u: string | null = null
    let alive = true
    if (!k) return
    loadPhoto(k).then((x) => { u = x; if (alive) setUrl(x); else if (x) URL.revokeObjectURL(x) }).catch(() => alive && setUrl(null))
    return () => { alive = false; if (u) URL.revokeObjectURL(u) }
  }, [k])
  if (!k) return null
  if (!url) return <div className={cx('grid place-items-center bg-surface-2 text-mute', className)}>{url === null && <ImageOff size={22} aria-label="ไม่พบรูป" />}</div>
  return <img src={url} alt="รูปที่บันทึกไว้" className={cx('object-cover', className)} />
}
/** Photos chosen in a form that is closed without saving are removed again. */
function useDraftPhoto(initial?: string) {
  const [photo, setPhoto] = useState(initial)
  const kept = useRef(false)
  const now = useRef(photo)
  now.current = photo
  useEffect(() => () => { if (!kept.current && now.current && now.current !== initial) void deletePhoto(now.current) }, [initial])
  const change = (k?: string) => { if (photo && photo !== initial) void deletePhoto(photo); setPhoto(k) }
  const keep = () => { kept.current = true; if (initial && initial !== photo) void deletePhoto(initial) }
  return { photo, change, keep }
}
function PhotoPicker({ value, onChange }: { value?: string; onChange: (k?: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  return (
    <div>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]
        if (!f) return
        setBusy(true)
        try { onChange(await savePhoto(f)) } catch { toast('เก็บรูปในเครื่องนี้ไม่ได้') }
        setBusy(false)
        if (ref.current) ref.current.value = ''
      }} />
      {value ? <div className="relative"><StoredPhoto k={value} className="h-48 w-full rounded-2xl" /><button className="icon-btn absolute right-2 top-2 bg-black/65 text-white" aria-label="เอารูปออก" onClick={() => onChange(undefined)}><X size={18} /></button></div>
        : <button className="flex h-24 w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-mute/40 bg-transparent font-semibold text-mute" onClick={() => ref.current?.click()}><Camera size={22} /> {busy ? 'กำลังเก็บรูป…' : 'ถ่ายหรือเลือกรูป'}</button>}
    </div>
  )
}

/* ------------------------------------------------------------- bags */
const PLACES = ['Bern สถานี', 'Spiez สถานี', 'Interlaken Ost', 'Happy Inn Lodge', 'Luzern สถานี']
export function LuggageView() {
  const list = useStore((s) => s.luggage)
  const [edit, setEdit] = useState<LuggageItem | 'new' | null>(null)
  const on = list.filter((l) => !l.collected)
  const old = list.filter((l) => l.collected)
  const flip = (l: LuggageItem) => setState((s) => ({ ...s, luggage: s.luggage.map((x) => (x.id === l.id ? { ...x, collected: !l.collected } : x)) }))
  return (
    <Page title="ฝากกระเป๋า" sub="เลขตู้ รหัส และรูปใบเสร็จ" fallback="guide" action={<Add onClick={() => setEdit('new')}>ฝาก</Add>}>
      {on.length === 0 && <Empty icon={Luggage} title="ไม่มีกระเป๋าฝากอยู่" text="แผนฝาก 4 ครั้ง: Bern วัน 1, Spiez วัน 4, Interlaken Ost วัน 6, Luzern วัน 7" action={<button className="btn btn-main" onClick={() => setEdit('new')}><Plus size={18} /> จดตู้ที่ฝาก</button>} />}
      <div className="space-y-3">
        {on.map((l) => (
          <section key={l.id} className="card overflow-hidden">
            {l.photo && <StoredPhoto k={l.photo} className="h-44 w-full" />}
            <div className="p-5">
              <div className="flex items-start justify-between gap-2"><div><h2 className="t-head">{l.place}</h2>{l.until && <p className="t-body text-glow-ink">รับก่อน {l.until}</p>}</div><button className="icon-btn bg-surface-2" aria-label="แก้" onClick={() => setEdit(l)}><Pencil size={17} /></button></div>
              <dl className="mt-3 grid grid-cols-2 gap-3"><div className="rounded-xl bg-surface-2 p-4"><dt className="t-note text-mute">เลขตู้</dt><dd className="clock mt-1 text-[2rem]">{l.locker || '–'}</dd></div><div className="rounded-xl bg-surface-2 p-4"><dt className="t-note text-mute">รหัส</dt><dd className="clock mt-1 break-all text-[2rem]">{l.code || '–'}</dd></div></dl>
              {l.note && <p className="t-body mt-3 text-mute">{l.note}</p>}
              <button className="btn btn-main mt-4 w-full" onClick={() => { flip(l); toast('รับกระเป๋าครบแล้ว') }}><Check size={18} /> รับกระเป๋าแล้ว</button>
            </div>
          </section>
        ))}
      </div>
      {old.length > 0 && <Sec title="รับคืนแล้ว"><div className="card rows">{old.map((l) => <Row key={l.id} title={l.place} sub={l.locker ? `ตู้ ${l.locker}` : undefined} end={<button className="btn btn-sm" onClick={() => flip(l)}>ยังไม่ได้รับ</button>} />)}</div></Sec>}
      {edit && <BagSheet l={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </Page>
  )
}
function BagSheet({ l, onClose }: { l?: LuggageItem; onClose: () => void }) {
  const day = useDayN()
  const guess = { 1: 'Bern สถานี', 4: 'Spiez สถานี', 6: 'Interlaken Ost', 7: 'Luzern สถานี' }[day] ?? ''
  const until = { 1: '18:00', 4: '19:06', 6: '15:50', 7: '14:00' }[day] ?? ''
  const [f, setF] = useState({ place: l?.place ?? guess, locker: l?.locker ?? '', code: l?.code ?? '', until: l?.until ?? until, note: l?.note ?? '' })
  const p = useDraftPhoto(l?.photo)
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value })) })
  const save = () => {
    if (!f.locker && !f.code && !p.photo && !f.place) return toast('ใส่สถานที่ เลขตู้ หรือรูปอย่างใดอย่างหนึ่ง')
    p.keep()
    const x: LuggageItem = { id: l?.id ?? uid(), ts: l?.ts ?? Date.now(), ...f, place: f.place || 'ตู้ล็อกเกอร์', photo: p.photo, collected: l?.collected ?? false }
    setState((s) => ({ ...s, luggage: l ? s.luggage.map((y) => (y.id === l.id ? x : y)) : [x, ...s.luggage] }))
    toast('บันทึกแล้ว จะเตือนในหน้าวันนี้จนกว่าจะรับคืน')
    onClose()
  }
  const remove = async () => {
    if (!l || !(await confirmAsk('ลบรายการนี้?', 'ลบ'))) return
    if (l.photo) void deletePhoto(l.photo)
    setState((s) => ({ ...s, luggage: s.luggage.filter((x) => x.id !== l.id) }))
    onClose()
  }
  return (
    <Sheet title={l ? 'แก้ข้อมูลตู้' : 'ฝากกระเป๋า'} onClose={onClose} foot={<div className="flex gap-2">{l && <button className="btn" aria-label="ลบ" onClick={() => void remove()}><Trash2 size={18} /></button>}<button className="btn btn-main flex-1" onClick={save}><Check size={18} /> บันทึก</button></div>}>
      <div className="space-y-4 pt-1">
        <Choose t="ฝากที่" value={f.place} set={(v) => setF((x) => ({ ...x, place: v }))} options={PLACES} />
        {!PLACES.includes(f.place) && <Label t="ที่อื่น"><input className="field" {...bind('place')} /></Label>}
        <div className="grid grid-cols-2 gap-3"><Label t="เลขตู้"><input className="field num" {...bind('locker')} /></Label><Label t="รหัส"><input className="field num" autoComplete="off" {...bind('code')} /></Label></div>
        <Label t="ต้องรับก่อนเวลา"><input className="field num" placeholder="15:50" {...bind('until')} /></Label>
        <PhotoPicker value={p.photo} onChange={p.change} />
        <Label t="หมายเหตุ"><input className="field" placeholder="เช่น ชั้นใต้ดินข้างบันได" {...bind('note')} /></Label>
      </div>
    </Sheet>
  )
}

/* ------------------------------------------------------------- journal */
const MOODS = ['เหนื่อยมาก', 'เฉย ๆ', 'ดี', 'ดีมาก', 'ที่สุดของทริป']
export function JournalView() {
  const list = useStore((s) => s.journal)
  const days = useDays()
  const day = useDayN()
  const [edit, setEdit] = useState<JournalEntry | 'new' | null>(null)
  const text = () => [...list].sort((a, b) => a.day - b.day || a.ts - b.ts).map((j) => `วันที่ ${j.day} · ${days[j.day - 1]?.title ?? ''} (${MOODS[j.mood] ?? ''})\n${j.text}`).join('\n\n')
  return (
    <Page title="บันทึกการเดินทาง" sub="เก็บในเครื่องนี้ ไม่ส่งไปไหน" fallback="guide" action={<>{list.length > 0 && <button className="icon-btn" aria-label="บันทึกเป็นไฟล์" onClick={() => void saveFile('alpen-journal.txt', text(), 'text/plain')}><Download size={20} /></button>}<Add onClick={() => setEdit('new')}>เขียน</Add></>}>
      {list.length === 0 ? <Empty icon={NotebookPen} title="ยังไม่มีบันทึก" text="เขียนสั้น ๆ ก่อนนอนว่าวันนี้ชอบอะไรที่สุด" action={<button className="btn btn-main" onClick={() => setEdit('new')}><Plus size={18} /> เขียนเรื่องแรก</button>} /> : (
        <div className="space-y-4">
          {[...list].sort((a, b) => b.day - a.day || b.ts - a.ts).map((j) => (
            <article key={j.id} className="card overflow-hidden">
              {j.photo && <StoredPhoto k={j.photo} className="h-60 w-full" />}
              <div className="p-4"><div className="flex items-start justify-between gap-2"><dl><Stat k={`วันที่ ${j.day} · ${MOODS[j.mood] ?? ''}`} v={days[j.day - 1]?.title ?? ''} /></dl><button className="icon-btn bg-surface-2" aria-label="แก้" onClick={() => setEdit(j)}><Pencil size={17} /></button></div><p className="t-body mt-2 whitespace-pre-line">{j.text}</p></div>
            </article>
          ))}
        </div>
      )}
      {edit && <JournalSheet j={edit === 'new' ? undefined : edit} day={day} onClose={() => setEdit(null)} />}
    </Page>
  )
}
function JournalSheet({ j, day, onClose }: { j?: JournalEntry; day: number; onClose: () => void }) {
  const [text, setText] = useState(j?.text ?? '')
  const [mood, setMood] = useState(MOODS[j?.mood ?? 3])
  const [d, setD] = useState(j?.day ?? day)
  const p = useDraftPhoto(j?.photo)
  const save = () => {
    if (!text.trim() && !p.photo) return toast('เขียนสักประโยค หรือแนบรูป')
    p.keep()
    const x: JournalEntry = { id: j?.id ?? uid(), ts: j?.ts ?? Date.now(), day: d, text: text.trim(), mood: MOODS.indexOf(mood), photo: p.photo }
    setState((s) => ({ ...s, journal: j ? s.journal.map((y) => (y.id === j.id ? x : y)) : [...s.journal, x] }))
    toast('บันทึกแล้ว')
    onClose()
  }
  const remove = async () => {
    if (!j || !(await confirmAsk('ลบบันทึกนี้?', 'ลบ'))) return
    if (j.photo) void deletePhoto(j.photo)
    setState((s) => ({ ...s, journal: s.journal.filter((x) => x.id !== j.id) }))
    onClose()
  }
  return (
    <Sheet title={j ? 'แก้บันทึก' : 'บันทึกวันนี้'} onClose={onClose} foot={<div className="flex gap-2">{j && <button className="btn" aria-label="ลบ" onClick={() => void remove()}><Trash2 size={18} /></button>}<button className="btn btn-main flex-1" onClick={save}><Check size={18} /> บันทึก</button></div>}>
      <div className="space-y-5 pt-1">
        <DayPick value={d} set={setD} />
        <Choose t="วันนี้เป็นอย่างไร" value={mood} set={setMood} options={MOODS} />
        <Label t="เล่าสั้น ๆ"><textarea rows={5} className="field !h-auto py-3" placeholder="ชอบอะไรที่สุด ใครทำอะไรตลก กินอะไรอร่อย" value={text} onChange={(e) => setText(e.target.value)} /></Label>
        <PhotoPicker value={p.photo} onChange={p.change} />
      </div>
    </Sheet>
  )
}
