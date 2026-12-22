import { Check, RotateCcw } from 'lucide-react'
import { LESSONS } from '../data/howto'
import { setState, toggleCheck, useStore } from '../lib/store'
import { LessonBody } from '../components/RideGuide'
import { Fold, Note, Page } from '../components/ui'

export default function HowToView() {
  const checks = useStore((s) => s.checks)
  const left = LESSONS.filter((l) => !checks[`how:${l.id}`]).length
  return (
    <Page title="มือใหม่เริ่มตรงนี้" sub={left ? `เหลืออีก ${left} เรื่อง` : 'อ่านครบแล้ว'} fallback="guide">
      <Note title="ไม่ต้องอ่านทั้งหมดตอนนี้">แต่ละเรื่องจะขึ้นในหน้าวันนี้เองก่อนต้องใช้ครั้งแรก</Note>
      <div className="mt-4 space-y-3">
        {LESSONS.map((l) => {
          const on = !!checks[`how:${l.id}`]
          return (
            <div key={l.id} className="card overflow-hidden">
              <Fold title={<span className="flex items-center gap-2">{l.title}{on && <Check size={17} strokeWidth={3} className="text-ok" aria-label="อ่านแล้ว" />}</span>} sub={l.when}>
                <LessonBody l={l} />
                <button className={on ? 'btn mt-4 w-full' : 'btn btn-main mt-4 w-full'} onClick={() => toggleCheck(`how:${l.id}`)}>{on ? 'แสดงอีกครั้งก่อนต้องใช้' : <><Check size={18} /> เข้าใจแล้ว</>}</button>
              </Fold>
            </div>
          )
        })}
      </div>
      {left < LESSONS.length && <button className="btn btn-text mt-4" onClick={() => setState((s) => ({ ...s, checks: Object.fromEntries(Object.entries(s.checks).filter(([k]) => !k.startsWith('how:'))) }))}><RotateCcw size={16} /> เริ่มใหม่ทั้งหมด</button>}
    </Page>
  )
}
