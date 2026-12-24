import { useState, type ReactNode } from 'react'
import { Bus, CableCar, CarTaxiFront, Footprints, TrainFront, type LucideIcon } from 'lucide-react'
import type { Stop } from '../data'
import { lineTh, type ArrLeg, type Arrival } from '../lib/arrive'
import { walkMinutes } from '../lib/geo'
import { gWalk } from '../lib/links'
import { fmtM } from '../lib/path'
import { PassTag } from './PassTag'
import { cx, Ext, Plate } from './ui'

const ICON: Partial<Record<ArrLeg['kind'], LucideIcon>> = { bus: Bus, lift: CableCar, taxi: CarTaxiFront, train: TrainFront }
const COLOR: Partial<Record<ArrLeg['kind'], string>> = { bus: 'bg-way', lift: 'bg-way', taxi: 'bg-[#2a0a02]', train: 'bg-stop dark:bg-[#c8102e]' }
const mins = (a: string, b: string) => (a && b ? (Number(b.slice(0, 2)) - Number(a.slice(0, 2))) * 60 + Number(b.slice(3)) - Number(a.slice(3)) : 0)
const later = (t: string, by: number) => { const m = Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) + by; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
const bare = (s: string) => s.replace(/ \(gare\)$/, '').replace(/, gare$/, ' หน้าสถานี')

/** One node of the line that leads to stop 1. */
function Node({ mark, line, children }: { mark: ReactNode; line?: 'solid' | 'dots'; children: ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-3.5 last:pb-0">
      {line && <span aria-hidden="true" className={cx('absolute bottom-0 left-[1.0625rem] top-9 w-0', line === 'dots' ? 'border-l-[3px] border-dotted border-mute/60' : 'border-l-[3px] border-solid border-way dark:border-[#8f97ff]')} />}
      {mark}
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  )
}

/** The vehicles, the change between them, and the first stop: everything that happens before the walk on the map begins. */
export function ArriveSteps({ a, first, from = 0, flat, dep }: { a: Arrival; first: Stop; from?: number; /** without the note about walking up instead */ flat?: boolean; /** the bus we are really waiting for, when the planned one has gone */ dep?: string }) {
  const end = a.legs.length - 1
  const late = dep && a.legs[end]?.dep && dep !== a.legs[end].dep ? mins(a.legs[end].dep, dep) : 0
  const legs = a.legs.map((l, i) => (late && i === end ? { ...l, dep: later(l.dep, late), arr: later(l.arr, late) } : l)).slice(from)
  return (
    <ol className="relative">
      {(!a.legs.length || (a.hop?.by === 'lift' && !from)) && a.before && (
        <Node line="dots" mark={<Mark icon={Footprints} c="bg-surface-2 !text-link" />}>
          <p className="t-item">เดินต่อจาก {a.before.title}</p>
          <p className="t-note text-mute">{a.before.m < 60 ? a.hop ? 'จบเส้นนั้นที่สถานีล่างพอดี' : 'จบเส้นนั้นแล้วยืนอยู่ที่จุดที่ 1 พอดี' : `ห่างราว ${fmtM(a.before.m * 1.2)}`}</p>
        </Node>
      )}
      {legs.map((l, i) => {
        const next = legs[i + 1]
        const wait = next ? mins(l.arr, next.dep) : 0
        const hop = l.ev === a.legs[end].ev && i === legs.length - 1 && a.hop && a.hop.by !== 'walk' ? a.hop : undefined
        return (
          <Node key={l.ev + i} line="solid" mark={<Mark icon={ICON[l.kind] ?? TrainFront} c={COLOR[l.kind] ?? 'bg-way'} />}>
            <p className="t-item flex flex-wrap items-center gap-x-2 gap-y-1"><span>{lineTh(l)}{l.dep && <span className="num"> ออก {l.dep}</span>}</span><PassTag k={l.pass} /></p>
            <p className="t-note text-mute">
              {hop?.where && l.kind !== 'train' ? hop.where : <>ขึ้นที่ {bare(l.from)}{l.pl ? <> ชานชาลา <Plate pl={l.pl} small /></> : ''}</>}
              {l.note ? ` · ${l.note}` : ''}
            </p>
            <p className="t-note">{l.kind === 'bus' || l.kind === 'taxi' || l.to.startsWith('สถานี') ? 'ลงที่' : 'ลงสถานี'} <b className="font-semibold">{bare(l.to)}</b>{l.arr && <span className="num"> {l.arr}</span>}</p>
            {next && <p className={cx('num t-note mt-1.5 w-fit rounded-lg px-2.5 py-1', wait > 0 && wait <= 6 ? 'bg-warn-bg font-semibold' : 'bg-surface-2')}>{wait > 0 ? `เปลี่ยนรถ มีเวลา ${wait} นาที` : 'เปลี่ยนรถ'}</p>}
            {hop?.foot && !flat && <Ext href={gWalk(first)} className="num t-note mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold text-link underline"><Footprints size={16} className="shrink-0" /> หรือเดินขึ้นเนิน {fmtM(hop.foot)} ราว {walkMinutes(hop.foot / 1.3, true)} นาที</Ext>}
          </Node>
        )
      })}
      {a.tail && <Node line="dots" mark={<Mark icon={Footprints} c="bg-surface-2 !text-link" />}><p className="t-item">{a.tail.t}</p><p className="t-note text-mute">{a.tail.sub}</p></Node>}
      <Node mark={<span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-glow font-bold text-[#2a0a02]">1</span>}>
        <p className="t-item">{first.name}</p><p className="num t-note text-mute">เริ่มเดินตรงนี้ · ตามแผน {first.at}</p>
      </Node>
    </ol>
  )
}
const Mark = ({ icon: I, c }: { icon: LucideIcon; c: string }) => <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-full text-white', c)}><I size={18} /></span>

/** How many of the last vehicles tell the story: the train and the bus when the bus is only the last bit, else one. */
export const lastLegs = (a: Arrival) => Math.max(0, a.legs.length - (a.hop && a.hop.by === 'bus' ? 2 : 1))

/** The card above the map of a walk, until the first stop is reached. */
export default function Arrive({ a, first }: { a: Arrival; first: Stop }) {
  const cut = lastLegs(a)
  const [all, setAll] = useState(false)
  return (
    <section className="card mt-1 p-4" aria-label="มาถึงจุดที่ 1 ยังไง">
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 className="t-item">มาถึงจุดที่ 1 ยังไง</h2>
        {cut > 0 && <button className="btn btn-sm btn-text -my-1 -mr-2 shrink-0" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'ย่อ' : <span className="num">ดูตั้งแต่ {bare(a.legs[0].from)} {a.legs[0].dep}</span>}</button>}
      </div>
      <ArriveSteps a={a} first={first} from={all ? 0 : cut} />
    </section>
  )
}
