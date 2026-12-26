/** Where the people who run a mountain say which paths and sledge runs are open today. Read 25 Dec 2026. */
const JUNGFRAU = 'https://jungfrauregion.swiss/en/service/operating-status/status-of-systems/kleine-scheidegg-and-top-of-europe.html'
const MURREN = 'https://muerren.swiss/en/service/operational-status/winter-sports-report.html'
const ZERMATT = 'https://zermatt.swiss/en/activities/snowsports/winter-hiking-snowshoe-tours/winter-hiking-trails'
export const TRAILS: Record<string, string> = {
  oeschinensee: 'https://www.oeschinensee.ch/en/live', murren: MURREN, allmendhubel: MURREN, gimmelwald: MURREN,
  'kleine-scheidegg': JUNGFRAU, wengen: JUNGFRAU, gornergrat: ZERMATT, riffelberg: ZERMATT, riedweg: ZERMATT, sulwald: 'https://www.isenfluh.ch/',
}
/** Paths in the snow without streets: the way bends, it does not turn into one. */
export const HILLS = new Set(['oeschinensee', 'gornergrat', 'riffelberg', 'riedweg', 'allmendhubel', 'kleine-scheidegg', 'sulwald'])
