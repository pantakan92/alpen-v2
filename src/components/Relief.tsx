import { DAY_ROUTES, ROUTE_NODES } from '../data/places'
import { TrainFront } from 'lucide-react'
import { useTheme } from '../lib/theme'
import { cx } from './ui'

/** Relief of western and central Switzerland, drawn offline. Same projection as the picture (Web Mercator). */
const B = { w: 6.935, e: 8.735, s: 45.86, n: 48.26 }
const my = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
const [top, bottom] = [my(B.n), my(B.s)]
export const project = (lat: number, lng: number) => [((lng - B.w) / (B.e - B.w)) * 100, ((top - my(lat)) / (top - bottom)) * 100] as const

const BASES: Record<string, { th?: string; side: 'l' | 'r' | 't' | 'b' }> = { ZRH: { th: 'ZRH', side: 't' }, Bern: { side: 'l' }, Interlaken: { side: 'r' }, Luzern: { side: 't' }, Colmar: { side: 'r' }, Zermatt: { side: 'l' }, Gruyères: { side: 'r' }, 'Rigi Kulm': { th: 'Rigi', side: 'b' }, Mürren: { side: 'b' }, Oeschinensee: { side: 'r' }, Basel: { side: 'r' }, Eguisheim: { side: 'b' }, Gornergrat: { side: 'r' }, Kandersteg: { side: 'b' }, Blausee: { side: 'l' }, Lauterbrunnen: { side: 'l' }, Grindelwald: { side: 'r' }, 'Kleine Scheidegg': { side: 'r' }, Wengen: { side: 't' }, 'Arth-Goldau': { side: 't' }, Bulle: { side: 't' } }
const PLACE = { l: 'right-full mr-2 -translate-y-1/2 top-1/2', r: 'left-full ml-2 -translate-y-1/2 top-1/2', t: 'bottom-full mb-1 left-1/2 -translate-x-1/2', b: 'top-full mt-1 left-1/2 -translate-x-1/2' }

const ASPECT = 2584 / 1320
/** Place the picture inside a box of the given width/height ratio so that the route fills it. */
function frame(route: string[] | undefined, ratio: number) {
  if (!route) return { width: '100%', left: '0%', top: '0%', at: (x: number) => x }
  const pts = route.map((n) => project(...ROUTE_NODES[n])).map(([x, y]) => [x / 100, (y / 100) * ASPECT])
  const [x0, x1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0]))]
  const [y0, y1] = [Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))]
  const h = 1 / ratio
  let s = Math.max(1, Math.min(0.62 / Math.max(0.12, x1 - x0), (h * 0.7) / Math.max(0.12, y1 - y0)))
  let left = 0
  let top = 0
  // near the edge of the picture the view cannot be centred: zoom out until every stop and its name fits
  for (; ; s = Math.max(1, s * 0.95)) {
    left = Math.min(0, Math.max(1 - s, 0.5 - (s * (x0 + x1)) / 2))
    top = Math.min(0, Math.max(h - s * ASPECT, h / 2 - (s * (y0 + y1)) / 2))
    const ok = left + s * x0 > 0.14 && left + s * x1 < 0.86 && top + s * y0 > h * 0.07 && top + s * y1 < h * 0.94
    if (ok || s === 1) break
  }
  return { width: `${s * 100}%`, left: `${left * 100}%`, top: `${(top / h) * 100}%`, at: (x: number) => (left + (s * x) / 100) * 100 }
}

/** Whole-trip map: every route faint, the chosen plan bright. `ratio` (width/height) crops to the chosen day. */
export default function Relief({ cid, names, className, onPick, ratio: widest, dot }: { dot?: { lat: number; lng: number; ride: boolean }; cid?: number; names?: string[]; className?: string; onPick?: (node: string) => void; ratio?: number }) {
  const dark = useTheme()
  const route = cid ? DAY_ROUTES[cid] : undefined
  // a long north–south day gets a taller box, so no stop is cut off
  const ys = route?.map((n) => (project(...ROUTE_NODES[n])[1] / 100) * ASPECT) ?? [0]
  const ratio = widest && route ? Math.min(widest, 0.84 / Math.max(0.1, Math.max(...ys) - Math.min(...ys))) : undefined
  const { at, ...box } = frame(ratio ? route : undefined, ratio ?? 1)
  const show = names ?? (route ? [...new Set(route)] : ['ZRH', 'Bern', 'Interlaken', 'Luzern', 'Colmar', 'Zermatt', 'Gruyères', 'Rigi Kulm'])
  const path = (r: string[]) => r.map((n) => project(...ROUTE_NODES[n]).map((v) => v.toFixed(2)).join(',')).join(' ')
  return (
    <div className={cx('relative overflow-hidden', className)} style={{ aspectRatio: ratio ? String(ratio) : '1320 / 2584' }}>
     <div className="absolute" style={{ ...box, aspectRatio: '1320 / 2584' }}>
      <img src={dark ? './maps/overview-dark.webp' : './maps/overview.webp'} alt="แผนที่ภูมิประเทศสวิตเซอร์แลนด์ตะวันตกและตอนกลาง" className="absolute inset-0 h-full w-full object-fill" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {Object.entries(DAY_ROUTES).map(([k, r]) => <polyline key={k} points={path(r)} fill="none" stroke={dark ? '#8fd4d9' : '#0b3a3d'} strokeOpacity={cid ? 0.22 : 0.75} strokeWidth={cid ? 1.5 : 2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
        {route && <><polyline points={path(route)} fill="none" stroke={dark ? '#07171a' : '#fff'} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /><polyline points={path(route)} fill="none" stroke="#ff6b4a" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></>}
      </svg>
      {show.map((n) => {
        const [x, y] = project(...ROUTE_NODES[n])
        const p = BASES[n]
        const want = p?.side ?? (x > 60 ? 'l' : 'r')
        // keep the name inside the box when the stop is near an edge
        const side = want === 'l' && at(x) < 30 && ratio ? 'r' : want === 'r' && at(x) > 78 ? 'l' : want
        const inner = (
          <>
            <span className={cx('block rounded-full border-2', cid && route?.includes(n) ? 'h-3 w-3 border-white bg-[#ff6b4a]' : 'h-3 w-3 border-white bg-[#0b3a3d]')} />
            {(p || cid) && <span className={cx('t-tiny absolute whitespace-nowrap rounded-md bg-surface/85 px-1.5 py-px font-semibold leading-tight', PLACE[side])}>{p?.th ?? n}</span>}
          </>
        )
        return onPick
          ? <button key={n} className="absolute -translate-x-1/2 -translate-y-1/2 border-0 bg-transparent p-2" style={{ left: `${x}%`, top: `${y}%` }} onClick={() => onPick(n)} aria-label={n}><span className="relative block">{inner}</span></button>
          : <span key={n} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}><span className="relative block">{inner}</span></span>
      })}
      {dot && (() => { const [x, y] = project(dot.lat, dot.lng); return <span className="absolute z-10 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-white bg-[#ff6b4a] text-[#2a0a02] shadow-lg" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true">{dot.ride ? <TrainFront size={16} strokeWidth={2.4} /> : <span className="h-2.5 w-2.5 rounded-full bg-white" />}</span> })()}
     </div>
    </div>
  )
}
