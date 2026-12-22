/** Sun position (NOAA approximation, good to a fraction of a degree) for light planning. */
const rad = Math.PI / 180

export function sunPos(ms: number, lat: number, lng: number): { alt: number; az: number } {
  const d = ms / 86400000 - 10957.5 // days since J2000
  const g = (357.529 + 0.98560028 * d) * rad
  const q = 280.459 + 0.98564736 * d
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
  const e = (23.439 - 0.00000036 * d) * rad
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))
  const dec = Math.asin(Math.sin(e) * Math.sin(L))
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24
  const ha = (gmst * 15 + lng) * rad - ra
  const p = lat * rad
  const alt = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha))
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(p) - Math.sin(p) * Math.cos(ha))
  return { alt: alt / rad, az: (az / rad + 360) % 360 }
}

export type Light = 'night' | 'blue' | 'golden' | 'day'
export function lightAt(ms: number, lat: number, lng: number): Light {
  const { alt } = sunPos(ms, lat, lng)
  return alt < -6 ? 'night' : alt < -0.8 ? 'blue' : alt < 5 ? 'golden' : 'day'
}

const DIRS = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ']
export const compass = (az: number) => DIRS[Math.round(az / 45) % 8]

/** First time after `from` (within `span` hours) when the sun crosses `alt`, going up or down. */
export function crossing(from: number, span: number, lat: number, lng: number, alt: number, up: boolean): number | null {
  let prev = sunPos(from, lat, lng).alt
  for (let t = from + 60000; t <= from + span * 3600000; t += 60000) {
    const a = sunPos(t, lat, lng).alt
    if (up ? prev < alt && a >= alt : prev > alt && a <= alt) return t
    prev = a
  }
  return null
}
