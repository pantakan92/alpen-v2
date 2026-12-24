import { PLACE_PASS } from '../data/pass'
import { PassLine, PassTag } from './PassTag'
import { useEffect } from 'react'
import { AudioLines, BookOpen, Check, ChevronRight, Eye, Headphones, Play, Sparkles, Square, UtensilsCrossed, X } from 'lucide-react'
import { walkById } from '../data'
import { GUIDE, type Tiny } from '../data/guide'
import { photoFor } from '../data/townPhoto'
import { guideTitle, listenTime, setGuide, STOP, storiesOf, tellTown, thingsToDo, TOWN, townTalk } from '../lib/guideMode'
import { toast } from '../lib/bus'
import { go } from '../lib/router'
import { canSpeak, playHeld, prime, stopSpeak, useHeld, usePlaying } from '../lib/speech'
import { toggleCheck, useStore } from '../lib/store'
import { cx, Ext, img, Row, Say, Sec, Toggle } from './ui'

/** Tap once and the guide tells the town; tap again to stop. */
export function Listen({ id, className, short }: { id: string; className?: string; short?: boolean }) {
  const on = usePlaying() === TOWN + id
  if (!canSpeak()) return null
  return (
    <button className={cx('btn', className)} onClick={() => { if (on) stopSpeak(); else if (!tellTown(id)) toast('เครื่องนี้ไม่มีเสียงอ่าน อ่านบนจอได้') }}>
      {on ? <Square size={16} fill="currentColor" /> : short ? <Headphones size={18} /> : <Play size={18} fill="currentColor" />} {on ? 'หยุดฟัง' : short ? 'ฟังไกด์เล่า' : `ฟังไกด์เล่า ${listenTime(townTalk(id))}`}
    </button>
  )
}

/** The one switch that makes the app talk along the way. */
export function GuideSwitch({ className }: { className?: string }) {
  const { voice, gps } = useStore((s) => s.settings)
  return (
    <div className={cx('card', className)}>
      <Toggle label="เปิดไกด์เสียง" on={voice} onChange={(v) => void setGuide(v)} sub={!voice ? 'ถึงจุดไหน เล่าเรื่องจุดนั้นให้ฟังเอง' : gps ? 'ถึงจุดแล้วจะเล่าให้เอง เปิดหน้าจอค้างไว้' : 'กด “ถึงแล้ว” ที่แต่ละจุด แล้วไกด์จะเล่าให้ฟัง'} />
    </div>
  )
}

/** Things worth doing on the way, with where on the walk they are. */
export function TinyList({ id, list, onStop }: { id: string; list: Tiny[]; onStop?: (i: number) => void }) {
  const stops = walkById(id)?.walk.stops ?? []
  return (
    <ul className="card rows">
      {list.map((a) => {
        const at = a.stop != null ? stops[a.stop] : undefined
        return (
          <li key={a.t} className="px-4 py-3.5">
            <p className="flex items-baseline justify-between gap-3"><b className="t-item">{a.t}</b>{a.min > 0 && <span className="num t-note shrink-0 text-mute">{a.min} นาที</span>}</p>
            <p className="t-body mt-0.5">{a.how}</p>
            {at && (onStop ? <button className="-mb-2 mt-0.5 flex min-h-11 items-center gap-1 border-0 bg-transparent p-0 text-left text-link" onClick={() => onStop(a.stop!)}><span className="t-note font-semibold">ที่ {at.name}</span><ChevronRight size={16} className="shrink-0" /></button> : <p className="t-note mt-1 text-mute">ที่ {at.name}</p>)}
          </li>
        )
      })}
    </ul>
  )
}

/** A town in one row: picture, why it matters, how much there is to hear and do. */
export function TownCard({ id, note }: { id: string; note?: string }) {
  const w = walkById(id)?.walk
  const g = GUIDE[id]
  if (!w || !g) return null
  return (
    <button className="flex w-full items-start gap-3.5 border-0 bg-transparent p-4 text-left" onClick={() => go(`walk/${id}/know`)}>
      <img src={img(photoFor(id)!)} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
      <span className="min-w-0 flex-1">
        <span className="t-item block">{w.title}</span>
        <span className="t-note block">{g.hook}</span>
        <span className="num t-note mt-1 block text-mute">{[note, storiesOf(id).length > 0 && `${storiesOf(id).length} เรื่องเล่า`, `${thingsToDo(id)} อย่างที่น่าทำ`].filter(Boolean).join(' · ')}</span>
        {PLACE_PASS[id] && <PassTag k={PLACE_PASS[id].k} className="mt-1" />}
      </span>
      <ChevronRight size={18} className="mt-1 shrink-0 text-mute" />
    </button>
  )
}

/** Meet the town before walking it. */
export function Know({ id, onStop, onMore, onStart }: { id: string; onStop: (i: number) => void; onMore: () => void; onStart: () => void }) {
  const g = GUIDE[id]
  const w = walkById(id)!.walk
  const checks = useStore((s) => s.checks)
  const tales = storiesOf(id)
  if (!g) return null
  return (
    <>
      <section className="card mt-3 overflow-hidden">
        <div className="relative text-white"><img src={img(photoFor(id)!)} alt="" className="par h-60 w-full object-cover" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04181a] via-[#04181a]/75 to-transparent p-5 pt-20"><h2 className="t-title">{g.hook}</h2></div></div>
        <div className="p-5">
          <Listen id={id} className="btn-main w-full" />
          {PLACE_PASS[id] && <PassLine k={PLACE_PASS[id].k} t={PLACE_PASS[id].t} className="mt-4 rounded-xl bg-surface-2 px-3 py-2.5" />}
          <p className="t-body mt-4">{g.talk}</p>
          {w.story?.tip && <p className="t-body mt-3 rounded-2xl bg-ice p-3.5"><b className="font-semibold">เคล็ดลับ</b> {w.story.tip}</p>}
        </div>
      </section>
      <GuideSwitch className="mt-3" />

      <Sec title="ลองมองหา" note="แตะเมื่อเจอ">
        <ul className="card rows">
          {g.find.map((f, i) => {
            const k = `find:${id}:${i}`, on = !!checks[k]
            return (
              <li key={f.t}><button type="button" role="checkbox" aria-checked={on} className="flex w-full items-start gap-3.5 border-0 bg-transparent px-4 py-3.5 text-left" onClick={() => toggleCheck(k)}>
                <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full', on ? 'bg-ok text-surface' : 'bg-surface-2 text-link')}>{on ? <Check size={20} strokeWidth={3} /> : <Eye size={20} />}</span>
                <span className="min-w-0 flex-1"><b className="t-item block">{f.t}</b><span className="t-body block text-mute">{f.why}</span></span>
              </button></li>
            )
          })}
        </ul>
      </Sec>

      <Sec title="น่าทำที่นี่" action={<button className="btn btn-sm btn-text shrink-0" onClick={onMore}>ทั้งหมด {thingsToDo(id)}<ChevronRight size={16} /></button>}><TinyList id={id} list={g.do.slice(0, 3)} onStop={onStop} /></Sec>

      {tales.length > 0 && <Sec title="เรื่องเล่าระหว่างทาง" note="อ่านก่อนไป หรือให้ไกด์เล่าตอนถึง"><ol className="card rows">{tales.map(({ s, i, key, story }) => (
        <li key={key} className="flex items-center gap-2 pr-3"><button className="flex min-w-0 flex-1 items-start gap-3 border-0 bg-transparent py-3.5 pl-4 text-left" onClick={() => onStop(i)}><BookOpen size={20} className="mt-0.5 shrink-0 text-link" /><span className="min-w-0 flex-1"><span className="t-item block">{story.title}</span><span className="t-note block text-mute">{s.name}</span></span></button><Say text={`${story.title}. ${story.t}`} pid={STOP + key} label={`ฟัง ${story.title}`} /></li>
      ))}</ol></Sec>}

      {g.taste && <div className="card rows mt-3"><Row icon={UtensilsCrossed} title={`ลองชิม ${g.taste[0]}`} sub={g.taste[1]} /></div>}
      <button className="btn btn-glow mt-5 w-full" onClick={onStart}><Sparkles size={18} /> เริ่มเดิน</button>
      <p className="t-tiny mt-3 text-mute">เรื่องในหน้านี้สรุปจากเรื่องเล่าของแต่ละจุด ซึ่งบอกที่มาไว้ท้ายเรื่อง{g.src && <> และ {g.src.map(([n, u]) => <Ext key={u} href={u} className="text-link underline">{n}</Ext>)}</>}</p>
    </>
  )
}

/** Shows what the guide is reading on any page, with a stop button. */
export function GuideBar() {
  const playing = usePlaying()
  const voice = useStore((s) => s.settings.voice)
  // a page may only speak by itself after it has made a sound inside a touch: do that quietly on the first tap
  useEffect(() => {
    if (!voice) return
    const f = () => prime()
    window.addEventListener('pointerup', f, { once: true })
    return () => window.removeEventListener('pointerup', f)
  }, [voice])
  const held = useHeld()
  const g = guideTitle(playing ?? held?.id ?? null)
  if (!g) return null
  const wait = !playing
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--bar)+env(safe-area-inset-bottom)+0.5rem)] z-[41] flex justify-center px-3 lg:bottom-4" role="status">
      <div className="rise pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-[#0b3a3d] py-2 pl-4 pr-2 text-white shadow-lg ring-1 ring-white/15">
        {wait ? <button className="icon-btn -ml-1.5 bg-glow text-[#2a0a02]" aria-label="ฟังไกด์เล่าต่อ" onClick={playHeld}><Play size={18} fill="currentColor" /></button> : <AudioLines size={22} className="talking shrink-0 text-[#ffb7a5]" aria-hidden="true" />}
        <button className="min-w-0 flex-1 border-0 bg-transparent p-0 text-left text-white" onClick={() => (wait ? playHeld() : go(g.to))}><span className="t-tiny block text-white/80">{wait ? 'แตะเพื่อให้ไกด์เล่า' : 'ไกด์กำลังเล่า'}</span><span className="t-item block truncate">{g.t}</span></button>
        <button className="icon-btn bg-white/15 text-white" aria-label={wait ? 'ปิด' : 'หยุดเล่า'} onClick={stopSpeak}>{wait ? <X size={18} /> : <Square size={16} fill="currentColor" />}</button>
      </div>
    </div>
  )
}
