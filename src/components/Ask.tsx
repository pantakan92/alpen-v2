import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Camera, CircleStop, Globe, Loader2, Mic, SendHorizontal, Trash2, X } from 'lucide-react'
import type { NearKind } from '../data/near'
import { actFor, aiError, askClaude, askOpenRouter, askPreview, offlineReply, previewError } from '../lib/ask'
import { close, confirmAsk, open, toast, type Overlay } from '../lib/bus'
import { nowMs, useNow } from '../lib/clock'
import { useDays } from '../lib/days'
import { canListen, listen } from '../lib/dictate'
import { tripStatus } from '../lib/engine'
import { isPreview } from '../lib/env'
import { unknown } from '../lib/faq'
import { viewedDay } from '../lib/here'
import { shrink } from '../lib/photos'
import { parseCard, plain, timeRow, type Do } from '../lib/reply'
import { go } from '../lib/router'
import { session } from '../lib/safe'
import { stopSpeak } from '../lib/speech'
import { addAdjust, getState, setSetting, setState, useStore, type ChatAct, type ChatMsg } from '../lib/store'
import { suggestions } from '../lib/suggest'
import { fmtClock, thDate, zParts } from '../lib/time'
import { cx, Ext, Note, Say, Sheet } from './ui'

const NEXT = (what: NearKind) => (day?: number): NonNullable<Overlay> => ({ kind: 'near', what, day })
const ACT: Record<ChatAct, [string, (day?: number) => NonNullable<Overlay>]> = { wc: ['ดูห้องน้ำใกล้ฉัน', NEXT('wc')], warm: ['ดูที่อุ่นใกล้ฉัน', NEXT('warm')], food: ['ดูของกินใกล้ฉัน', NEXT('food')], shop: ['ดูซูเปอร์ใกล้ฉัน', NEXT('shop')], locker: ['ดูตู้ฝากใกล้ฉัน', NEXT('locker')], home: ['ดูรอบรถกลับจริง', (day) => ({ kind: 'home', day })] }
/** Full photos of this session, for follow-up questions; only a thumbnail is saved. */
const photos = new Map<number, string>()
const dataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(b) })

/** When an answer was worked out, for which clock and which day: an old "in 27 minutes" must not pass for a new one. */
function Stamp({ m }: { m: ChatMsg }) {
  const at = m.at ?? m.ts
  const old = Date.now() - m.ts > 2 * 3600000
  return <>{m.sim ? 'จำลองเวลา' : 'ตอบเมื่อ'} {thDate(zParts(at).date)} {fmtClock(at)} สวิส{m.about ? ` · เรื่องวันที่ ${m.about}` : ''}{old && !m.sim ? <b> · คำตอบเก่า เวลาอาจเปลี่ยนแล้ว</b> : null}</>
}

/** Buttons only open things. The one that changes the plan asks first. */
async function press(d: Do) {
  if (d.adj) {
    if (!(await confirmAsk(d.adj.say, 'ปรับแผน'))) return
    addAdjust(d.adj.day, { ...d.adj.a, at: nowMs() })
    toast('จัดเวลาวันนี้ใหม่แล้ว')
    close()
    return go('today')
  }
  if (d.o) return open(d.o)
  if (d.to) { close(); go(d.to) }
}

function Body({ text, lead }: { text: string; lead?: boolean }) {
  const c = parseCard(text, lead)
  return (
    <>
      {c.head && <p className="text-[1.1875rem] font-semibold leading-snug [overflow-wrap:anywhere]">{c.head}</p>}
      {c.body.length > 0 && <div className={cx('t-body space-y-1.5 [overflow-wrap:anywhere]', c.head && 'mt-1.5')}>{c.body.map((l, i) => {
        const r = timeRow(l)
        if (r) return <p key={i} className="flex gap-3 border-t border-line pt-1.5"><b className="num w-[4.75rem] shrink-0">{r.k}</b><span className="min-w-0">{r.v}</span></p>
        return l.startsWith('• ') ? <p key={i} className="flex gap-2"><span aria-hidden="true">•</span><span className="min-w-0">{l.slice(2)}</span></p> : <p key={i}>{l}</p>
      })}</div>}
    </>
  )
}

function Answer({ m, last, ask }: { m: ChatMsg; last: boolean; ask: (q: string) => void }) {
  const acts: Do[] = m.acts?.length ? m.acts : m.act ? [{ t: ACT[m.act][0], o: ACT[m.act][1](m.about) }] : []
  // a plan change worked out a while ago no longer fits the clock
  const ok = acts.filter((d) => !d.adj || (last && Date.now() - m.ts < 20 * 60000))
  const follow = last ? parseCard(m.text).follow : []
  const from = m.used?.length ? m.used.join(' · ') : m.src === 'offline' || !m.src ? 'แผนที่บันทึกไว้' : ''
  return (
    <div>
      <div className="rounded-2xl rounded-bl-md bg-surface px-4 py-3.5">
        <Body text={m.text} lead={m.src === 'offline' || !m.src} />
        {ok.length > 0 && <div className="mt-3 grid gap-2">{ok.slice(0, 3).map((d) => <button key={d.t} className={cx('btn w-full', d.adj && 'btn-main')} onClick={() => void press(d)}>{d.t}</button>)}</div>}
        {m.sources?.length ? <p className="t-note mt-3 flex flex-col gap-1">{m.sources.map((x) => <Ext key={x.url} href={x.url} className="text-link underline [overflow-wrap:anywhere]">{x.title || new URL(x.url).hostname}</Ext>)}</p> : null}
      </div>
      <div className="mt-1 flex items-start gap-2 px-1 text-mute"><Say text={plain(m.text)} className="!h-9 !w-9 shrink-0" /><p className="t-tiny num min-w-0 pt-1">{from && <>ใช้ข้อมูล: {from}<br /></>}{m.src === 'openrouter' ? 'AI ผ่าน OpenRouter · ' : m.src === 'claude' || m.src === 'preview' ? 'Claude · ' : ''}<Stamp m={m} /></p></div>
      {follow.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{follow.map((x) => <button key={x} className="min-h-11 rounded-full border border-line bg-transparent px-4 text-left text-[0.9375rem] font-semibold" onClick={() => ask(x)}>{x}</button>)}</div>}
    </div>
  )
}

export default function Ask({ q }: { q?: string }) {
  const days = useDays()
  const now = useNow(60)
  const [about, setAbout] = useState(() => viewedDay() ?? tripStatus(nowMs()).day?.n ?? 1)
  const chat = useStore((s) => s.chat)
  const ai = useStore((s) => s.settings)
  const [text, setText] = useState(() => session.get('ask') ?? '')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState('')
  const [step, setStep] = useState('')
  const [photo, setPhoto] = useState<{ full: string; thumb: string } | null>(null)
  const [ear, setEar] = useState(false)
  const stopEar = useRef<(() => void) | null>(null)
  const ctrl = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const pick = useRef<HTMLInputElement>(null)
  const ready = isPreview || (ai.aiProvider === 'openrouter' ? !!ai.orKey : !!ai.apiKey)
  const chips = useMemo(() => suggestions(now, about), [now, about])
  const push = (m: ChatMsg) => setState((s) => ({ ...s, chat: [...s.chat, m].slice(-40) }))
  const type = (v: string) => { setText(v); session.set('ask', v) }

  const send = async (raw: string) => {
    const pic = photo
    const question = raw.trim() || (pic ? 'ในรูปนี้เขียนว่าอะไร และเราควรทำอะไร' : '')
    if (!question || ctrl.current) return
    type('')
    setPhoto(null)
    const mine: ChatMsg = { role: 'user', text: question, ts: Date.now(), sim: getState().sim.on || undefined, img: pic?.thumb }
    if (pic) photos.set(mine.ts, pic.full)
    push(mine)
    const at = nowMs()
    const base = { at, sim: getState().sim.on || undefined, about }
    const offline = (why?: string): ChatMsg => {
      const r = pic ? unknown('', ready, true) : offlineReply(question, at, about, ready)
      return { role: 'assistant', text: why ? `${r.text}\n${why} จึงตอบจากข้อมูลในเครื่อง` : r.text, acts: r.acts, used: r.used, act: r.acts?.length ? undefined : actFor(question), ts: Date.now(), src: 'offline', ...base }
    }
    if (!ready || (!isPreview && navigator.onLine === false)) return push(offline())
    const c = new AbortController()
    ctrl.current = c
    setBusy(true)
    setLive('')
    setStep('')
    try {
      // answers from another time or from a rehearsal would mislead the assistant
      const h = [...chat.filter((m) => Date.now() - m.ts < 6 * 3600000 && !!m.sim === !!base.sim).slice(-12), mine]
      const opts = { about, web: ai.webSearch, onText: setLive, onStep: setStep, signal: c.signal, photos }
      const r = isPreview ? await askPreview(h, at, opts) : ai.aiProvider === 'openrouter' ? await askOpenRouter(h, ai.orKey, ai.orModel, at, opts) : await askClaude(h, ai.apiKey, at, opts)
      push(r.text ? { role: 'assistant', text: r.text, ts: Date.now(), src: isPreview ? 'preview' : ai.aiProvider, web: r.web, sources: r.sources, acts: r.acts, used: r.used, ...base } : offline('AI ไม่ได้ส่งคำตอบมา'))
    } catch (e) {
      if (!c.signal.aborted) push(offline(isPreview ? previewError(e) : aiError(e, ai.aiProvider)))
    } finally {
      ctrl.current = null
      setBusy(false)
      setLive('')
      setStep('')
    }
  }
  const first = useRef(false)
  useEffect(() => { if (q && !first.current) { first.current = true; void send(q) } }, [q])
  // a finished answer is read from its first line, so bring the question to the top rather than the end into view
  useEffect(() => {
    const box = end.current?.closest('[data-chat]')?.parentElement
    if (!box) return
    const asked = [...box.querySelectorAll<HTMLElement>('[data-q]')].at(-1)
    box.scrollTop = asked && !busy ? asked.offsetTop - 8 : box.scrollHeight
  }, [chat.length, live, step, busy])
  useEffect(() => () => { ctrl.current?.abort(); stopEar.current?.() }, [])

  const choose = async (f?: File) => {
    if (!f) return
    try { setPhoto({ full: await dataUrl(await shrink(f, 1400, 0.8)), thumb: await dataUrl(await shrink(f, 220, 0.6)) }) } catch { toast('เปิดรูปนี้ไม่ได้ ลองรูปอื่น') }
  }
  const talk = () => {
    if (ear) return stopEar.current?.()
    stopSpeak()
    const stop = listen({
      onText: setText,
      onEnd: (heard, err) => {
        setEar(false)
        stopEar.current = null
        if (heard) void send(heard)
        else if (err) toast(err)
      },
    })
    if (stop) { stopEar.current = stop; setEar(true) }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); if (ear) stopEar.current?.(); else void send(text) }
  const icon = 'icon-btn !h-12 !w-12 shrink-0'
  return (
    <Sheet title="ถาม ALPEN" sub={isPreview ? 'Claude ตอบโดยอ่านแผนทริปของเรา' : ready ? 'AI ตอบโดยดูแผน รถสด และพยากรณ์ในแอป' : 'ตอบจากข้อมูลในเครื่อง'} onClose={close} full foot={
      <>
        <div className="scroll-x -mx-4 mb-2 px-4">
          <select aria-label="ถามเรื่องวันไหน" className="day-pick !w-auto shrink-0" value={about} onChange={(e) => setAbout(Number(e.target.value))}>{days.map((d) => <option key={d.n} value={d.n}>วันที่ {d.n} · {thDate(d.date)}</option>)}</select>
          {ready && <button aria-pressed={ai.webSearch} className={cx('min-h-11 rounded-full border-0 px-3.5 text-[0.875rem] font-semibold', ai.webSearch ? 'bg-way text-white' : 'bg-surface-2')} onClick={() => setSetting('webSearch', !ai.webSearch)}><Globe size={15} className="mr-1 inline" />ค้นเว็บ{ai.webSearch ? 'ได้' : ''}</button>}
          {chips.map((x) => <button key={x} disabled={busy} className="min-h-11 rounded-full border-0 bg-surface-2 px-3.5 text-[0.875rem] font-semibold" onClick={() => void send(x)}>{x}</button>)}
        </div>
        {photo && <div className="mb-2 flex items-center gap-3"><img src={photo.thumb} alt="รูปที่จะถาม" className="h-16 w-16 rounded-xl object-cover" /><span className="t-note min-w-0 flex-1 text-mute">พิมพ์คำถาม หรือกดส่งเพื่อให้อ่านรูป</span><button type="button" className="icon-btn" aria-label="เอารูปออก" onClick={() => setPhoto(null)}><X size={20} /></button></div>}
        <form className="flex items-end gap-2" onSubmit={submit}>
          {!isPreview && <><input ref={pick} type="file" accept="image/*" hidden onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = '' }} /><button type="button" className={cx(icon, 'bg-surface-2')} aria-label="ถามจากรูปถ่าย" disabled={busy} onClick={() => (ready ? pick.current?.click() : (toast('อ่านรูปได้เมื่อใส่ OpenRouter key ในตั้งค่า')))}><Camera size={21} /></button></>}
          <textarea rows={1} aria-label="คำถาม" placeholder={ear ? 'กำลังฟัง พูดได้เลย' : 'ถามอะไรก็ได้'} value={text} onChange={(e) => type(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text) } }} className="field max-h-32 min-w-0 flex-1 resize-none !py-3" />
          {busy ? <button type="button" className={cx(icon, 'bg-surface-2')} aria-label="หยุด" onClick={() => ctrl.current?.abort()}><CircleStop size={21} /></button>
            : canListen && (ear || (!text.trim() && !photo)) ? <button type="button" aria-pressed={ear} className={cx(icon, ear ? 'mic-on bg-[#c8102e] text-white' : 'bg-brand text-white')} aria-label={ear ? 'หยุดฟังแล้วส่ง' : 'กดแล้วพูด'} onClick={talk}>{ear ? <CircleStop size={21} /> : <Mic size={21} />}</button>
              : <button className={cx(icon, 'bg-brand text-white')} disabled={!text.trim() && !photo} aria-label="ส่ง"><SendHorizontal size={20} /></button>}
        </form>
      </>
    }>
      <div data-chat className="relative space-y-4 pt-1">
        {!chat.length && <Note>ถามเรื่องแผน รถ เมฆหมอก ของหาย หรือให้ช่วยตัดสินใจก็ได้{ready ? ' ถ่ายรูปเมนู ป้าย หรือจอชานชาลามาถามได้ด้วย' : ' ตอนนี้ตอบจากข้อมูลในเครื่อง ถ้าอยากถามเรื่องทั่วไปหรือถามจากรูป ใส่ OpenRouter key ในตั้งค่า'}</Note>}
        {chat.map((m, i) => m.role === 'user'
          ? <div key={m.ts + 'q' + i} data-q className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-white">{m.img && <img src={m.img} alt="รูปที่ถาม" className="mb-2 max-h-40 rounded-lg" />}<p className="t-body whitespace-pre-line [overflow-wrap:anywhere]">{m.text}</p></div>
          : <Answer key={m.ts + 'a' + i} m={m} last={i === chat.length - 1 && !busy} ask={(x) => void send(x)} />)}
        {busy && <div className="rounded-2xl rounded-bl-md bg-surface px-4 py-3.5" aria-live="polite">{live ? <Body text={live} /> : <p className="t-body flex items-center gap-2 text-mute"><Loader2 size={17} className="animate-spin" /> {step || 'กำลังคิด'}</p>}</div>}
        {chat.length > 0 && !busy && <button className="btn btn-sm btn-text mx-auto flex" onClick={() => void confirmAsk('ล้างแชททั้งหมด?', 'ล้าง').then((ok) => ok && setState((s) => ({ ...s, chat: [] })))}><Trash2 size={15} /> ล้างแชท</button>}
        <div ref={end} />
      </div>
    </Sheet>
  )
}
