/**
 * How far we can see.
 *
 * Open-Meteo has a variable called `visibility`, but for the Alps only the American model (13 km grid) still fills it: the German feed
 * dropped it after 30 Nov 2026 and the Swiss, French and European ones do not offer it. So we work it out from what the good
 * models do publish, by adding up everything that dims the view and turning the sum into a distance (Koschmieder: V = 3.912 / β).
 *   snow  β = 10.4 · C^0.78, rain β = 1.1 · C^0.75   (Stoelinga & Warner 1999; C = g of water per m³ of air)
 *   haze  β grows with humidity, from clean winter air: 0.02 per km on the mountains, 0.08 in the valleys
 * Inside a cloud nobody sees 200 m; that risk is told apart, as a chance, because a forecast cannot place a cloud edge.
 * Not checked against last winter: the stations we compare with do not measure visibility.
 */
export const FAR = 60
/** mm of water in an hour → g/m³, given how fast the flakes or drops fall (m/s) */
const load = (mm: number, fall: number) => mm / (3.6 * fall)
export function reach({ rh, mm, snow, m }: { rh: number; mm: number; snow: boolean; m: number }): number {
  const dry = Math.max(0.01, 1 - Math.min(100, Math.max(0, rh)) / 100)
  const base = m >= 1500 ? 0.02 : m <= 700 ? 0.08 : 0.08 - (0.06 * (m - 700)) / 800
  const haze = base * dry ** -0.6
  const fall = mm <= 0 ? 0 : snow ? 10.4 * load(mm, 1) ** 0.78 : 1.1 * load(mm, 4.5) ** 0.75
  const km = 3.912 / (haze + fall)
  return Math.min(FAR, km < 10 ? Math.round(km * 10) / 10 : Math.round(km))
}
/** The summit people come to see, and how far away it is, km (from PEAKS; a test checks the distances). */
export const LOOK: Record<string, { name: string; km: number }> = {
  Gornergrat: { name: 'Matterhorn', km: 9.8 }, Zermatt: { name: 'Matterhorn', km: 8.6 }, Oeschinensee: { name: 'Blüemlisalphorn', km: 4.6 },
  'Kleine Scheidegg': { name: 'Jungfrau', km: 5.4 }, Grindelwald: { name: 'Eiger', km: 5.6 }, Mürren: { name: 'Jungfrau', km: 5.9 }, Niederhorn: { name: 'Jungfrau', km: 24 },
  Sulwald: { name: 'Jungfrau', km: 11.2 }, Männlichen: { name: 'Jungfrau', km: 8.4 }, First: { name: 'Eiger', km: 9.9 }, Schilthorn: { name: 'Jungfrau', km: 10 },
}
/** How well a summit shows at that distance, 0–100: gone when it is as far as we can see, plain from about two and a half times that. */
export const shows = (v: number, km: number) => Math.round(Math.max(0, Math.min(1, (v / km - 1) / 1.4)) * 100)

/** Do our figure and the American one lead to opposite answers about the summit? A big gap that changes nothing is no reason to doubt. */
export const clash = (place: string, d?: { vis?: number; us?: number }) => { const k = LOOK[place]?.km; return !!k && d?.vis != null && d.us != null && Math.abs(shows(d.vis, k) - shows(d.us, k)) >= 60 }

export const farTh = (v: number) => (v < 0.2 ? 'ไม่ถึง 200 ม.' : v < 1 ? 'ไม่ถึง 1 กม.' : v < 4 ? 'ราว 1–4 กม.' : v < 10 ? 'ราว 4–10 กม.' : v < 30 ? 'ราว 10–30 กม.' : 'เกิน 30 กม.')
/** for a narrow column, km */
export const farShort = (v: number) => (v < 1 ? '<1' : v < 10 ? String(Math.round(v)) : v < 30 ? '10+' : '30+')
export const showsTh = (n: number) => (n >= 70 ? 'เห็นชัด' : n >= 25 ? 'เห็นลาง ๆ' : 'มองไม่ถึง')
