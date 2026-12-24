import { useEffect, useState } from 'react'
import { DECLINATION, delta } from './aim'

type Orient = DeviceOrientationEvent & { webkitCompassHeading?: number }
type Ask = { requestPermission?: () => Promise<'granted' | 'denied'> }

/** iPhones ask before giving the compass, and only inside a tap. Call it first thing in the tap handler. */
export function askCompass(): Promise<boolean> {
  const D = (globalThis as { DeviceOrientationEvent?: Ask }).DeviceOrientationEvent
  if (!D?.requestPermission) return Promise.resolve(true)
  return D.requestPermission().then((r) => r === 'granted', () => false)
}

/**
 * Where a phone held in the hand points, in degrees from north, lying flat or upright alike.
 * It adds the way the top edge points to the way the back camera points: one of the two is always level enough to trust.
 */
export function pointing(alpha: number, beta: number, gamma: number): number {
  const r = Math.PI / 180
  const [a, b, g] = [alpha * r, beta * r, gamma * r]
  const top = [-Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b)]
  const back = [-(Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g)), -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g))]
  return (Math.atan2(top[0] + back[0], top[1] + back[1]) / r + 360) % 360
}

/** The compass while `on`; null when the phone has none. Steps of three degrees, so the map is not redrawn for a tremble. */
export function useHeading(on: boolean): number | null {
  const [out, setOut] = useState<number | null>(null)
  useEffect(() => {
    if (!on) return
    let now: number | null = null
    let shown: number | null = null
    let abs = false
    let off: number | null = null
    let at = 0
    const read = (e: Orient) => {
      if (e.beta == null || e.gamma == null) return
      const ios = typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0
      if (e.type === 'deviceorientationabsolute') abs = true
      else if (!ios && (abs || !e.absolute)) return
      let alpha = e.alpha ?? 0
      if (ios) {
        const want = delta(360 - e.webkitCompassHeading!, alpha)
        if (off == null) off = want
        else if (Math.abs(e.beta) < 65) off += delta(want, off) * 0.12
        alpha += off
      }
      const h = (pointing(alpha, e.beta, e.gamma) + DECLINATION + (window.screen.orientation?.angle ?? 0) + 360) % 360
      now = now == null ? h : (now + delta(h, now) * 0.3 + 360) % 360
      const t = Date.now()
      if (shown == null || (t - at > 120 && Math.abs(delta(now, shown)) >= 3)) { shown = now; at = t; setOut(Math.round(now)) }
    }
    window.addEventListener('deviceorientationabsolute' as 'deviceorientation', read as EventListener)
    window.addEventListener('deviceorientation', read as EventListener)
    return () => { window.removeEventListener('deviceorientationabsolute' as 'deviceorientation', read as EventListener); window.removeEventListener('deviceorientation', read as EventListener) }
  }, [on])
  return on ? out : null
}
