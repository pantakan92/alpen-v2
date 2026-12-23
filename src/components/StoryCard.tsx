import { BookOpen, Timer } from 'lucide-react'
import { STORIES } from '../data/stories'
import { Ext, Say, cx } from './ui'

/** The tale of a highlight stop, told aloud in Thai, with how to spend 15 or 45 minutes and where the facts come from. */
export default function StoryCard({ k, className }: { k: string; className?: string }) {
  const s = STORIES[k]
  if (!s) return null
  return (
    <section className={cx('rounded-2xl bg-ice p-4', className)} aria-label={`เรื่องเล่า ${s.title}`}>
      <div className="flex items-start gap-3"><BookOpen size={20} className="mt-1 shrink-0 text-link" /><h3 className="t-head min-w-0 flex-1">{s.title}</h3><Say text={`${s.title}. ${s.t}`} pid={`guide:stop:${k}`} label="ฟังเรื่องเล่า" className="!bg-surface" /></div>
      <p className="t-body mt-2">{s.t}</p>
      {(s.quick || s.long) && <dl className="mt-3 grid gap-2.5">
        {([['มี 15 นาที', s.quick], ['มี 45 นาที', s.long]] as const).filter(([, v]) => v).map(([k2, v]) => <div key={k2} className="grid grid-cols-[1.25rem_1fr] gap-x-2.5"><Timer size={17} className="mt-0.5 text-glow-ink" aria-hidden="true" /><div><dt className="t-tiny font-semibold">{k2}</dt><dd className="t-body">{v}</dd></div></div>)}
      </dl>}
      <p className="t-tiny mt-3 text-mute">ที่มา {s.src.map(([n, u], i) => <span key={u}>{i ? ' และ ' : ''}<Ext href={u} className="text-link underline">{n}</Ext></span>)}</p>
    </section>
  )
}
