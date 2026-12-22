import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Check, ChevronDown, ChevronRight, Copy, Info, Maximize2, Square, TriangleAlert, Volume2, X, type LucideIcon } from 'lucide-react'
import { back, go, pushLayer } from '../lib/router'
import { copy, open } from '../lib/bus'
import { canSpeak, speak, stopSpeak, usePlaying, type Lang } from '../lib/speech'
import { toast } from '../lib/bus'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
export const img = (f: string) => `./img/${f}.webp`

export function Ext({ href, className, children, label }: { href: string; className?: string; children: ReactNode; label?: string }) {
  const local = href.startsWith('tel:')
  return <a href={href} aria-label={label} className={className} {...(local ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>{children}</a>
}

/** Screen shell with a compact header that stays put. */
export function Page({ title, sub, fallback = 'today', action, children, wide }: { title: string; sub?: string; fallback?: string; action?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div>
      <header className="sticky top-0 z-30 bg-bg/95 pad-top backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-1 px-2 py-1.5">
          <button className="icon-btn" aria-label="ย้อนกลับ" onClick={() => back(fallback)}><ArrowLeft size={22} /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[1.0625rem] font-semibold leading-snug">{title}</h1>
            {sub && <p className="t-tiny truncate text-mute">{sub}</p>}
          </div>
          {action}
        </div>
      </header>
      <div className={cx('mx-auto px-4 pb-8 pt-2', wide ? 'max-w-3xl' : 'max-w-2xl')}>{children}</div>
    </div>
  )
}

export function Sec({ title, note, action, children, className }: { title: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mt-8', className)}>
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

export function Say({ text, lang = 'th-TH', label = 'ฟังเสียง', className }: { text: string; lang?: Lang; label?: string; className?: string }) {
  const id = useId()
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

/** Bottom sheet. Closes with the X, a tap outside, Escape, a downward swipe on the header, or the phone's Back button. */
export function Sheet({ title, sub, onClose, children, foot, full }: { title: string; sub?: ReactNode; onClose: () => void; children: ReactNode; foot?: ReactNode; full?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<number | null>(null)
  const [dy, setDy] = useState(0)
  const id = useId()
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.focus({ preventScroll: true })
    const release = pushLayer(() => close.current())
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current() }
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
      <button className="fade-in absolute inset-0 border-0 bg-[#04100f]/55" aria-label="ปิด" tabIndex={-1} onClick={onClose} />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} style={dy ? { transform: `translateY(${dy}px)` } : undefined} className={cx('sheet-in relative flex max-h-[92dvh] w-full max-w-xl flex-col rounded-t-[1.75rem] bg-bg outline-none sm:rounded-[1.75rem]', full && 'h-[92dvh]')}>
        <div
          className="touch-none px-4 pb-2 pt-2.5"
          onPointerDown={(e) => { if (!(e.target as HTMLElement).closest('button')) { drag.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) } }}
          onPointerMove={(e) => drag.current != null && setDy(Math.max(0, e.clientY - drag.current))}
          onPointerUp={() => { if (dy > 90) onClose(); drag.current = null; setDy(0) }}
          onPointerCancel={() => { drag.current = null; setDy(0) }}
        >
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-line sm:hidden" />
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1"><h2 id={id} className="t-head">{title}</h2>{sub && <div className="t-note text-mute">{sub}</div>}</div>
            <button className="icon-btn bg-surface-2" aria-label="ปิด" onClick={onClose}><X size={20} /></button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6">{children}</div>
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
