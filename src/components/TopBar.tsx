import type { ReactNode } from 'react'
import { Search } from 'lucide-react'
import { open } from '../lib/bus'
import { Trouble } from './ui'

/** Header of the four main screens: search and SOS are always in the same place. */
export default function TopBar({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return (
    <header className="top-bar sticky top-0 z-30 bg-bg/95 pad-top backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center gap-1 px-4 py-2">
        <div className="min-w-0 flex-1"><h1 className="t-head truncate leading-snug">{title}</h1>{sub && <p className="t-tiny truncate text-mute">{sub}</p>}</div>
        <button className="icon-btn" aria-label="ค้นหาทั้งแอป" onClick={() => open({ kind: 'search' })}><Search size={21} /></button>
        <Trouble />
        <button className="h-9 rounded-full border-0 bg-stop px-3.5 text-[0.875rem] font-bold text-white" aria-label="ฉุกเฉิน SOS" onClick={() => open({ kind: 'sos' })}>SOS</button>
      </div>
    </header>
  )
}
