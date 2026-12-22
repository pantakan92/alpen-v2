import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import type { Day } from '../data'
import type { DayFx } from '../data/forecast'
import { sunPos } from '../lib/sun'
import { wmo, type Sky } from '../lib/weather'
import DayArt, { type Mood } from './DayArt'
import { art, cx } from './ui'

/** Light at a place and time, dulled when the sky is closed. */
export function moodAt(ms: number, lat: number, lng: number, sky?: Sky): Mood {
  const { alt } = sunPos(ms, lat, lng)
  if (alt < -7) return 'night'
  if (alt < -2.5) return 'dusk'
  const closed = sky && sky !== 'sun' && sky !== 'partly'
  if (alt < 6) return closed ? 'dusk' : 'glow'
  return closed ? 'grey' : 'day'
}

/** Snow, rain and fog drawn over the picture. Stops when it is off screen or motion is turned off. */
function Weather({ sky, night }: { sky: Sky; night: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    const g = c?.getContext('2d')
    if (!c || !g) return
    const snow = sky === 'snow'
    const n = snow ? 90 : 70
    const dpr = Math.min(2, devicePixelRatio || 1)
    const size = () => { c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(c)
    const drops = Array.from({ length: n }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, z: 0.35 + ((i * 37) % 65) / 100, s: (i * 1.7) % 6.28 }))
    let raf = 0
    let seen = true
    const paint = (t: number) => {
      g.clearRect(0, 0, c.width, c.height)
      g.fillStyle = night ? 'rgba(225,238,245,.85)' : 'rgba(255,255,255,.95)'
      g.strokeStyle = 'rgba(235,245,250,.55)'
      g.lineWidth = dpr
      for (const d of drops) {
        const sp = snow ? 0.045 * d.z : 0.75 * d.z
        const y = ((d.y + (t / 1000) * sp) % 1.08) * c.height
        const x = (((d.x + (snow ? Math.sin(t / 1600 + d.s) * 0.018 : -(t / 1000) * 0.04)) % 1) + 1) % 1 * c.width
        g.beginPath()
        if (snow) { g.arc(x, y, d.z * 2.9 * dpr, 0, 6.3); g.fill() } else { g.moveTo(x, y); g.lineTo(x - 2 * dpr, y + 13 * d.z * dpr); g.stroke() }
      }
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const loop = (t: number) => { paint(t); if (seen) raf = requestAnimationFrame(loop) }
    if (still) paint(4000)
    else raf = requestAnimationFrame(loop)
    const io = new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was && !still) raf = requestAnimationFrame(loop) })
    io.observe(c)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [sky, night])
  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
}

/** The day's landscape as it should look at `at`: real sun, forecast sky, and the train running. */
export default function Scene({ day, at, fx, live, bright, wide, className, children, id, vt }: { /** name shared with the same picture on another screen */ vt?: string; /** keep daylight colours even while it snows */ bright?: boolean; wide?: boolean; day: Day; at: number; fx?: DayFx; live?: boolean; className?: string; children?: ReactNode; id?: string }) {
  const { lat, lng } = day.weather[0]
  const sky = fx ? wmo(fx.code).icon : 'partly'
  const mood = moodAt(at, lat, lng, bright ? 'sun' : sky)
  const sun = useMemo<[number, number] | null>(() => {
    const { alt, az } = sunPos(at, lat, lng)
    // sunrise in the south-east is left, sunset in the south-west is right
    if (alt > -2) return [Math.max(24, Math.min(376, 200 + (az - 180) * 3)), 150 - Math.max(0, alt) * 5.2]
    return mood === 'night' ? [322, 46] : null
  }, [at, lat, lng, mood])
  const wet = sky === 'snow' || sky === 'rain' || sky === 'storm'
  return (
    <div className={cx('relative isolate overflow-hidden', className)} style={vt ? art(vt) : undefined}>
      <DayArt cid={day.cid ?? day.n} mood={mood} sun={sun} run={live} wide={wide} id={id} className="scene-art absolute inset-0 h-full w-full" />
      {(sky === 'fog' || sky === 'cloud') && mood !== 'night' && <><span className={cx('mist', sky === 'cloud' && 'high')} /><span className={cx('mist two', sky === 'cloud' && 'high')} /></>}
      {wet && live && <Weather sky={sky === 'snow' ? 'snow' : 'rain'} night={mood === 'night'} />}
      {children}
    </div>
  )
}
