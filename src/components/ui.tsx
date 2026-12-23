import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, Check, ChevronDown, ChevronRight, Copy, Info, LifeBuoy, Maximize2, Square, TriangleAlert, Volume2, X, type LucideIcon } from 'lucide-react'
import { back, go, pushLayer } from '../lib/router'
import { copy, open } from '../lib/bus'
import { canSpeak, speak, stopSpeak, usePlaying, type Lang } from '../lib/speech'
import { toast } from '../lib/bus'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
/** Two screens that name the same picture let it travel from one to the other. A name may appear once per screen. */
export const art = (name: string) => ({ viewTransitionName: name, viewTransitionClass: 'art' }) as CSSProperties
export const img = (f: string) => `./img/${f}.webp`

/** "Something is wrong": opens the list of fixes from any screen. SOS stays for emergencies. */
export const Trouble = () => <button className="icon-btn trouble" aria-label="มีปัญหา" onClick={() => open({ kind: 'offplan' })}><LifeBuoy size={21} /><span className="trouble-word">มีปัญหา</span></button>

export function Ext({ href, className, children, label }: { href: string; className?: string; children: ReactNode; label?: string }) {
  const local = href.startsWith('tel:')
  return <a href={href} aria-label={label} className={className} {...(local ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{children}</a>
}

/**
 * Screen shell with a compact header that stays put.
 * With a hero picture the header starts clear on top of it and turns solid as the page scrolls.
 */
export function Page({ title, sub, fallback = 'today', action, children, wide, hero }: { title: string; sub?: string; fallback?: string; action?: ReactNode; children: ReactNode; wide?: boolean; hero?: ReactNode }) {
  return (
    <div className={cx(!!hero && 'has-hero')}>
      <header className="page-head sticky top-0 z-30 bg-bg/90 pad-top backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-1 px-2">
          <button className="icon-btn" aria-label="ย้อนกลับ" onClick={() => back(fallback)}><ArrowLeft size={22} /></button>
          <div className="head-text min-w-0 flex-1">
            <h1 className="truncate text-[1.0625rem] font-semibold leading-snug">{title}</h1>
            {sub && <p className="t-tiny truncate opacity-80">{sub}</p>}
          </div>
          {action}
          <Trouble />
        </div>
      </header>
      {hero && <div className="page-hero mx-auto max-w-2xl">{hero}</div>}
      <div className={cx('mx-auto px-4 pb-8 pt-2', wide ? 'max-w-3xl' : 'max-w-2xl')}>{children}</div>
    </div>
  )
}

export function Sec({ title, note, action, children, className }: { title: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('reveal mt-8', className)}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0"><h2 className="t-head">{title}</h2>{note && <p className="t-note text-mute">{note}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Row({ icon: I, title, sub, end, onClick, href, tone }: { icon?: LucideIcon; title: ReactNode; sub?: ReactNode; end?: ReactNode; onClick?: () => void; href?: string; tone?: 'stop' | 'glow' }) {
  const body = (
    <>
      {I && <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', tone === 'stop' ? 'bg-stop-bg text-stop dark:text-ink' : tone === 'glow' ? 'bg-warn-bg text-glow-ink' : 'bg-surface-2 text-link')}><I size={20} /></span>}
      <span className="min-w-0 flex-1"><span className="t-item block">{title}</span>{sub && <span className="t-note block text-mute">{sub}</span>}</span>
      {end ?? ((onClick || href) && <ChevronRight size={18} className="shrink-0 text-mute" />)}
    </>
  )
  const cls = 'flex w-full items-center gap-3 px-4 py-3 text-left'
  if (href) return <Ext href={href} className={cls}>{body}</Ext>
  if (onClick) return <button className={cx(cls, 'border-0 bg-transparent')} onClick={onClick}>{body}</button>
  return <div className={cls}>{body}</div>
}

export function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { v: T; label: string }[]; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}>{o.label}</button>)}
    </div>
  )
}

/** Horizontal pills for longer option lists. */
export function Pills<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { v: T; label: string }[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (el && ref.current) ref.current.scrollTo({ left: el.offsetLeft - 48, behavior: 'smooth' })
  }, [value])
  return (
    <div ref={ref} className="scroll-x relative -mx-4 px-4 py-1" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)} className={cx('min-h-11 rounded-full border-0 px-4 text-[0.9375rem] font-semibold', o.v === value ? 'bg-brand text-white' : 'bg-surface-2')}>{o.label}</button>
      ))}
    </div>
  )
}

export function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub?: ReactNode }) {
  const id = useId()
  return (
    <div className="flex items-center gap-4 px-4 py-3">
      <label htmlFor={id} className="min-w-0 flex-1"><span className="t-item block">{label}</span>{sub && <span className="t-note block text-mute">{sub}</span>}</label>
      <button id={id} type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-8 w-13 shrink-0 rounded-full border-0 transition-colors', on ? 'bg-ok dark:bg-[#1f8a63]' : 'bg-line')}>
        <span className={cx('absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform', on && 'translate-x-5')} />
      </button>
    </div>
  )
}

export function CheckRow({ on, onToggle, children, onRemove }: { on: boolean; onToggle: () => void; children: ReactNode; onRemove?: () => void }) {
  return (
    <div className="flex items-stretch">
      <button type="button" role="checkbox" aria-checked={on} onClick={onToggle} className="flex min-h-12 w-full flex-1 items-start gap-3 border-0 bg-transparent px-4 py-3 text-left">
        <span className={cx('mt-px grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 transition-colors', on ? 'border-ok bg-ok text-surface' : 'border-mute/50')}>{on && <Check size={15} strokeWidth={3.2} />}</span>
        <span className={cx('t-body min-w-0 flex-1', on && 'text-mute line-through decoration-1')}>{children}</span>
      </button>
      {onRemove && <button className="icon-btn self-center text-mute" aria-label="ลบรายการ" onClick={onRemove}><X size={18} /></button>}
    </div>
  )
}

export function Note({ tone = 'info', title, children, action }: { tone?: 'info' | 'ok' | 'warn' | 'stop'; title?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  const I = tone === 'ok' ? Check : tone === 'info' ? Info : TriangleAlert
  return (
    <div className={cx('rounded-card p-4', tone === 'info' && 'bg-ice', tone === 'ok' && 'bg-ok-bg', tone === 'warn' && 'bg-warn-bg', tone === 'stop' && 'bg-stop-bg')}>
      <div className="flex gap-3">
        <I size={20} className={cx('mt-0.5 shrink-0', tone === 'info' && 'text-link', tone === 'ok' && 'text-ok', tone === 'warn' && 'text-warn', tone === 'stop' && 'text-stop dark:text-ink')} />
        <div className="min-w-0 flex-1">{title && <p className="t-item">{title}</p>}{children && <div className="t-body">{children}</div>}</div>
      </div>
      {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
    </div>
  )
}

export function Fold({ title, sub, children, openAt }: { title: ReactNode; sub?: ReactNode; children: ReactNode; openAt?: boolean }) {
  return (
    <details className="group" open={openAt}>
      <summary className="flex min-h-13 items-center gap-3 px-4 py-3">
        <span className="min-w-0 flex-1"><span className="t-item block">{title}</span>{sub && <span className="t-note block text-mute">{sub}</span>}</span>
        <ChevronDown size={18} className="shrink-0 text-mute transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  )
}

export function Empty({ icon: I, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="card px-6 py-9 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ice text-link"><I size={26} /></span>
      <p className="t-item mt-3">{title}</p>
      <p className="t-note mx-auto mt-1 max-w-xs text-mute">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Say({ text, lang = 'th-TH', label = 'ฟังเสียง', className, pid }: { text: string; lang?: Lang; label?: string; className?: string; pid?: string }) {
  const own = useId()
  const id = pid ?? own
  const on = usePlaying() === id
  if (!canSpeak()) return null
  return (
    <button className={cx('icon-btn bg-surface-2', className)} aria-label={on ? 'หยุดเสียง' : label} onClick={() => { if (on) stopSpeak(); else if (!speak(text, lang, undefined, id)) toast('เครื่องนี้ไม่รองรับเสียงอ่าน') }}>
      {on ? <Square size={17} fill="currentColor" /> : <Volume2 size={19} />}
    </button>
  )
}
export const ShowBtn = ({ text, title }: { text: string; title?: string }) => <button className="icon-btn bg-surface-2" aria-label="แสดงตัวใหญ่ให้เจ้าหน้าที่" onClick={() => open({ kind: 'show', text, title })}><Maximize2 size={18} /></button>
export const CopyBtn = ({ text, label = 'คัดลอก' }: { text: string; label?: string }) => <button className="icon-btn bg-surface-2" aria-label={label} onClick={() => void copy(text)}><Copy size={18} /></button>

export function Plate({ pl, small }: { pl: string; small?: boolean }) {
  return <span className={cx('plate', small && 'plate-sm')} aria-label={`ชานชาลา ${pl}`}>{pl}</span>
}

/**
 * Bottom sheet. Closes with the X, a tap outside, Escape or the phone's Back button, and follows the finger:
 * pull the top edge, or the content once it is scrolled to the top. A short pull springs back.
 */
export function Sheet({ title, sub, onClose, children, foot, full }: { title: string; sub?: ReactNode; onClose: () => void; children: ReactNode; foot?: ReactNode; full?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLButtonElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const id = useId()
  const close = useRef(onClose)
  close.current = onClose
  const leaving = useRef(false)
  /** Slide away, then tell the owner. */
  const leave = useRef(() => {
    if (leaving.current) return
    leaving.current = true
    const el = box.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return close.current()
    el.style.transition = 'transform 0.22s cubic-bezier(0.4, 0, 0.9, 0.4)'
    el.style.transform = 'translateY(105%)'
    if (veil.current) { veil.current.style.transition = 'opacity 0.22s'; veil.current.style.opacity = '0' }
    setTimeout(() => close.current(), 200)
  })
  useEffect(() => {
    const el = box.current!
    const scroller = body.current!
    let from: { x: number; y: number; head: boolean } | null = null
    let pull = 0
    let on = false
    let last = { y: 0, t: 0, v: 0 }
    const put = (y: number) => { pull = y; el.style.transition = 'none'; el.style.transform = `translateY(${y}px)`; if (veil.current) { veil.current.style.transition = 'none'; veil.current.style.opacity = String(Math.max(0.15, 1 - y / el.offsetHeight)) } }
    const start = (x: number, y: number, t: EventTarget | null) => {
      const n = t as HTMLElement
      if (n.closest('input,textarea,select,.leaflet-container,[data-nodrag]')) return
      from = { x, y, head: !scroller.contains(n) }; on = false; last = { y, t: performance.now(), v: 0 }
    }
    const move = (x: number, y: number) => {
      if (!from) return false
      const dy = y - from.y
      if (!on) {
        if (Math.abs(dy) < 7 && Math.abs(x - from.x) < 7) return false
        if (Math.abs(x - from.x) > Math.abs(dy) || (!from.head && (dy < 0 || scroller.scrollTop > 0))) { from = null; return false }
        on = true; from.y = y
        return true
      }
      const now = performance.now()
      last = { y, t: now, v: now > last.t ? 0.6 * ((y - last.y) / (now - last.t)) + 0.4 * last.v : last.v }
      put(dy > 0 ? dy : dy * 0.12)
      return true
    }
    const end = () => {
      if (on && (pull > el.offsetHeight * 0.33 || (last.v > 0.55 && pull > 24))) leave.current()
      else if (on) { el.style.transition = 'transform 0.55s var(--spring)'; el.style.transform = ''; if (veil.current) { veil.current.style.transition = 'opacity 0.3s'; veil.current.style.opacity = '' } }
      from = null; on = false; pull = 0
    }
    const ts = (e: TouchEvent) => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target) }
    const tm = (e: TouchEvent) => { if (move(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault() }
    const md = (e: MouseEvent) => { if (!scroller.contains(e.target as Node) && !(e.target as HTMLElement).closest('button')) start(e.clientX, e.clientY, e.target) }
    const mm = (e: MouseEvent) => { if (from) move(e.clientX, e.clientY) }
    el.addEventListener('touchstart', ts, { passive: true })
    el.addEventListener('touchmove', tm, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    el.addEventListener('mousedown', md)
    window.addEventListener('mousemove', mm)
    window.addEventListener('mouseup', end)
    return () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', end) }
  }, [])
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus({ preventScroll: true })
    const release = pushLayer(() => close.current())
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); leave.current() }
      if (e.key !== 'Tab' || !box.current) return
      const f = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,textarea,select,summary')].filter((x) => x.offsetParent)
      if (!f.length) return
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box.current)) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
    }
    window.addEventListener('keydown', key)
    const y = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', key)
      document.body.style.overflow = y
      release()
      before?.focus?.({ preventScroll: true })
    }
  }, [])
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <button ref={veil} className="fade-in absolute inset-0 border-0 bg-[#04100f]/55" aria-label="ปิด" tabIndex={-1} onClick={() => leave.current()} />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className={cx('sheet sheet-in relative flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-[1.75rem] bg-bg outline-none sm:rounded-[1.75rem]', full && 'h-[92dvh]')}>
        <div className="cursor-grab touch-none px-4 pb-2 pt-2.5">
          <div className="mx-auto mb-2 h-1.5 w-11 rounded-full bg-mute/35 sm:hidden" />
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1"><h2 id={id} className="t-head">{title}</h2>{sub && <div className="t-note text-mute">{sub}</div>}</div>
            <button className="icon-btn bg-surface-2" aria-label="ปิด" onClick={() => leave.current()}><X size={20} /></button>
          </div>
        </div>
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">{children}</div>
        {foot && <div className="border-t border-line bg-bg px-4 py-3 pad-bottom">{foot}</div>}
      </div>
    </div>
  )
}

/** Full-screen card (show to staff, family card). */
export function Cover({ onClose, children, label, tone = 'light' }: { onClose: () => void; children: ReactNode; label: string; tone?: 'light' | 'stop' }) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const release = pushLayer(() => close.current())
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close.current()
    window.addEventListener('keydown', k)
    let lock: { release(): Promise<void> } | null = null
    // keep the screen on while someone else is reading it
    void (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').then((l) => { lock = l }).catch(() => {})
    return () => { window.removeEventListener('keydown', k); void lock?.release().catch(() => {}); release() }
  }, [])
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className={cx('fade-in fixed inset-0 z-[70] overflow-y-auto pad-top', tone === 'stop' ? 'bg-[#c8102e] text-white' : 'bg-white text-[#0b2225]')}>
      <button onClick={onClose} className="sticky top-2 z-10 ml-auto mr-3 mt-2 flex h-12 items-center gap-2 rounded-full border-0 bg-black/10 px-5 text-[1rem] font-semibold"><X size={20} /> ปิด</button>
      <div className="mx-auto max-w-2xl px-5 pb-12">{children}</div>
    </div>
  )
}

export function Stat({ k, v }: { k: string; v: ReactNode }) {
  return <div className="min-w-0"><dt className="t-tiny text-mute">{k}</dt><dd className="num text-[1.0625rem] font-semibold leading-snug">{v}</dd></div>
}
export const More = ({ to, children }: { to: string; children: ReactNode }) => <button className="btn btn-sm btn-text shrink-0" onClick={() => go(to)}>{children}<ChevronRight size={16} /></button>
