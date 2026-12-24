import { CircleHelp, Ticket, TicketCheck, TicketPercent, TicketX, type LucideIcon } from 'lucide-react'
import { PASS_TH, type PassKind } from '../data/pass'
import { cx } from './ui'

const LOOK: Record<PassKind, { icon: LucideIcon; c: string }> = {
  free: { icon: TicketCheck, c: 'bg-ok-bg text-ok' },
  half: { icon: TicketPercent, c: 'bg-warn-bg text-warn' },
  quarter: { icon: TicketPercent, c: 'bg-warn-bg text-warn' },
  part: { icon: TicketPercent, c: 'bg-warn-bg text-warn' },
  none: { icon: TicketX, c: 'bg-stop-bg text-stop dark:text-ink' },
  open: { icon: Ticket, c: 'bg-surface-2 text-ink' },
  ask: { icon: CircleHelp, c: 'bg-surface-2 text-ink' },
}
/** What the Swiss Travel Pass does here, always as a sign with words: free, a discount, or pay in full. */
export function PassTag({ k, short, dark, className }: { k: PassKind; short?: boolean; dark?: boolean; className?: string }) {
  const { icon: I, c } = LOOK[k]
  return (
    <span className={cx('inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-px text-[0.8125rem] font-semibold leading-snug', dark ? 'bg-white/15 text-white' : c, className)}>
      <I size={short ? 14 : 15} aria-hidden="true" />{short ? <><span className="sr-only">Swiss Travel Pass </span>{PASS_TH[k].short}</> : PASS_TH[k].t}
    </span>
  )
}

/** The sign with one line about what is covered and what is left to pay. */
export function PassLine({ k, t, className }: { k: PassKind; t: string; className?: string }) {
  return (
    <p className={cx('t-note flex items-start gap-2.5', className)}><PassTag k={k} className="mt-px shrink-0" /><span className="min-w-0 flex-1">{t}</span></p>
  )
}
