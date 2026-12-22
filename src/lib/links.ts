import type { LatLng } from '../data'

const enc = encodeURIComponent

/** A place Google knows by name keeps its name in the directions; a bare point shows up as whichever shop is nearest. */
type Named = LatLng & { q?: string; address?: string }
const spot = (p: Named) => (p.q ?? p.address ? enc((p.q ?? p.address)!) : `${p.lat},${p.lng}`)
export const gWalk = (p: Named) => `https://www.google.com/maps/dir/?api=1&destination=${spot(p)}&travelmode=walking`
/** The place's own page on Google Maps: photos, reviews, opening hours. Never starts directions. */
export const gPlace = (p: Partial<LatLng> & { q?: string }) => `https://www.google.com/maps/search/?api=1&query=${p.q ? enc(p.q) : `${p.lat},${p.lng}`}`
export const gSearch = (q: string) => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`
export const gNear = (what: string, p?: LatLng) =>
  p ? `https://www.google.com/maps/search/${enc(what)}/@${p.lat},${p.lng},16z` : gSearch(what)
export const gTransit = (from: string, to: string) =>
  `https://www.google.com/maps/dir/?api=1&origin=${enc(from + ' station')}&destination=${enc(to + ' station')}&travelmode=transit`
export const gTransitHere = (to: string) => `https://www.google.com/maps/dir/?api=1&destination=${enc(to + ' station')}&travelmode=transit`
export const SBB = 'https://www.sbb.ch/en'
export const SNCF = 'https://www.sncf-connect.com/en-en/'
export const METEO = 'https://www.meteoswiss.admin.ch/'
export const OPEN_METEO = 'https://open-meteo.com/'
export const tel = (n: string) => `tel:${n.replace(/\s/g, '')}`

// Keep a shared endpoint between segments. Mobile browsers support three intermediate stops.
export function walkPreviews(points: Named[]) {
  const urls: string[] = []
  for (let i = 0; i < points.length - 1; i += 4) {
    const segment = points.slice(i, i + 5)
    const via = segment.slice(1, -1).map((p) => p.q ?? p.address ?? `${p.lat},${p.lng}`).join('|')
    urls.push(gWalk(segment.at(-1)!) + '&origin=' + spot(segment[0]) +
      (via ? '&waypoints=' + enc(via) : ''))
  }
  return urls
}
