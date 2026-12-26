import { useDays } from '../lib/days'
import { go } from '../lib/router'
import { rate, temps, fxFor, VIEW_PLACE } from '../lib/weather'
import DayArt, { type Mood } from './DayArt'
import { art } from './ui'
import { SkyIcon, useBoard } from './WeatherBits'

/** The hour each day is remembered for. */
export const DAY_MOOD: Record<number, Mood> = { 1: 'day', 2: 'glow', 3: 'night', 4: 'day', 5: 'glow', 6: 'dusk', 7: 'day' }

/** Seven illustrated postcards in a row; each opens its day. */
export default function Postcards() {
  const days = useDays()
  const { board } = useBoard()
  return (
    <div className="scroll-x -mx-4 px-4 pb-1">
      {days.map((d) => {
        const c = d.cid ?? d.n
        const fx = fxFor(board, VIEW_PLACE[c], d.date)
        const r = fx && rate(VIEW_PLACE[c], fx)
        return (
          <button key={d.n} style={art(`day-${d.n}`)} className="relative h-60 w-44 overflow-hidden rounded-card border-0 p-0 text-left text-white" onClick={() => go(`day/${d.n}`)}>
            <DayArt cid={c} mood={DAY_MOOD[c]} sun={DAY_MOOD[c] === 'night' ? [250, 40] : [240, 66]} id={`p${d.n}`} className="absolute inset-0 h-full w-full" />
            <span className="absolute inset-x-0 top-0 block bg-gradient-to-b from-[#04181a]/80 via-[#04181a]/45 to-transparent p-3.5 pb-12">
              <span className="num t-tiny block font-semibold text-white/90">{d.dowShort} {d.dateTh}</span><span className="t-item mt-0.5 line-clamp-2 block">{d.title}</span>
            </span>
            {fx && <span className="num absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-[#04181a]/75 px-2.5 py-1 text-[0.8125rem] font-semibold"><SkyIcon code={fx.code} size={16} />{temps(fx).hi}°{r && ` · ${VIEW_PLACE[c].replace('Kleine ', '')} ${r.n}${r.mist ? ' หมอก' : ''}`}</span>}
          </button>
        )
      })}
    </div>
  )
}
