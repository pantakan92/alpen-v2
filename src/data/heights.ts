/**
 * The heights that matter on each mountain day. Cloud is often a layer a few hundred metres thick: the valley can be white
 * while the summit is in the sun, or the other way round, so every place we stop at is judged at its own height.
 * Heights from the timetable stations and Wikidata, as in elevation.ts and peaks.ts.
 */
export interface Rung {
  id: string
  name: string
  lat: number
  lng: number
  /** metres above the sea */
  m: number
  /** the visit in the plan, whose hours count */
  ev: string
}
export interface Ladder {
  /** where the main view is */
  stand: number
  /** the summit everybody comes to see */
  top: { name: string; m: number }
  /** the forecast point below: fog there under a clear sky is a sea of fog */
  valley?: string
  /** our stops that day, highest first */
  rungs: Rung[]
}
export const LADDER: Record<string, Ladder> = {
  'Gornergrat': { stand: 3089, top: { name: 'Matterhorn', m: 4478 }, valley: 'Zermatt', rungs: [
    { id: 'gornergrat', name: 'Gornergrat', lat: 45.9832, lng: 7.7843, m: 3089, ev: 'd2-gornergrat' },
    { id: 'riffelberg', name: 'Riffelberg', lat: 45.9929, lng: 7.7551, m: 2582, ev: 'd2-riffelberg' },
    { id: 'zermatt', name: 'Zermatt', lat: 46.0207, lng: 7.7491, m: 1608, ev: 'd2-village' }] },
  'Oeschinensee': { stand: 1578, top: { name: 'Blüemlisalphorn', m: 3660 }, valley: 'Spiez', rungs: [
    { id: 'oeschinensee', name: 'Oeschinensee', lat: 46.4975, lng: 7.714, m: 1578, ev: 'd4-lake' },
    { id: 'kandersteg', name: 'Kandersteg', lat: 46.4947, lng: 7.6733, m: 1176, ev: 'd4-kandersteg' },
    { id: 'blausee', name: 'Blausee', lat: 46.5325, lng: 7.6647, m: 887, ev: 'd4-blausee' }] },
  'Kleine Scheidegg': { stand: 2061, top: { name: 'Jungfrau', m: 4158 }, valley: 'Grindelwald', rungs: [
    { id: 'scheidegg', name: 'Kleine Scheidegg', lat: 46.5851, lng: 7.9609, m: 2061, ev: 'd5-ks' },
    { id: 'wengen', name: 'Wengen', lat: 46.6055, lng: 7.9215, m: 1274, ev: 'd5-wengen' },
    { id: 'grindelwald', name: 'Grindelwald', lat: 46.6245, lng: 8.0325, m: 1034, ev: 'd5-grindelwald' }] },
  'Grindelwald': { stand: 1034, top: { name: 'Eiger', m: 3967 }, rungs: [] },
  'Zermatt': { stand: 1608, top: { name: 'Matterhorn', m: 4478 }, rungs: [] },
  'Mürren': { stand: 1638, top: { name: 'Jungfrau', m: 4158 }, valley: 'Interlaken', rungs: [
    { id: 'allmendhubel', name: 'Allmendhubel', lat: 46.5642, lng: 7.8891, m: 1907, ev: 'd1-allmendhubel' },
    { id: 'murren', name: 'Mürren', lat: 46.5598, lng: 7.8925, m: 1638, ev: 'd1-murren' },
    { id: 'lauterbrunnen', name: 'Lauterbrunnen', lat: 46.5936, lng: 7.9091, m: 796, ev: 'd1-lauterbrunnen' }] },
  'Niederhorn': { stand: 1950, top: { name: 'Jungfrau', m: 4158 }, valley: 'Interlaken', rungs: [] },
  'Sulwald': { stand: 1520, top: { name: 'Jungfrau', m: 4158 }, valley: 'Interlaken', rungs: [
    { id: 'sulwald', name: 'Sulwald', lat: 46.6234, lng: 7.8881, m: 1520, ev: 'd6-sulwald' },
    { id: 'isenfluh', name: 'Isenfluh', lat: 46.621, lng: 7.8955, m: 1081, ev: 'd6-isenfluh' }] },
  'Männlichen': { stand: 2222, top: { name: 'Jungfrau', m: 4158 }, valley: 'Grindelwald', rungs: [] },
  'First': { stand: 2166, top: { name: 'Eiger', m: 3967 }, valley: 'Grindelwald', rungs: [] },
  'Schilthorn': { stand: 2970, top: { name: 'Jungfrau', m: 4158 }, valley: 'Interlaken', rungs: [] },
}
/** every stop once, for the fine Swiss model */
export const RUNGS: Rung[] = Object.values(LADDER).flatMap((l) => l.rungs)

/** Stations of the Swiss weather service (SwissMetNet) near our stops: they measure, they do not forecast. */
export interface Station { id: string; name: string; m: number }
export const STATIONS: Record<string, Station> = {
  jun: { id: 'jun', name: 'Jungfraujoch', m: 3571 }, gor: { id: 'gor', name: 'Gornergrat', m: 3129 }, pil: { id: 'pil', name: 'Pilatus', m: 2105 }, mls: { id: 'mls', name: 'Moléson', m: 1974 },
  zer: { id: 'zer', name: 'Zermatt', m: 1638 }, abo: { id: 'abo', name: 'Adelboden', m: 1321 }, fru: { id: 'fru', name: 'Frutigen', m: 756 }, int: { id: 'int', name: 'Interlaken', m: 578 },
  thu: { id: 'thu', name: 'Thun', m: 570 }, brz: { id: 'brz', name: 'Brienz', m: 567 }, ber: { id: 'ber', name: 'Bern', m: 553 }, luz: { id: 'luz', name: 'Luzern', m: 454 },
}
/** by region id, highest first */
export const STATIONS_OF: Record<string, string[]> = {
  gornergrat: ['gor', 'zer'], oeschinen: ['jun', 'abo', 'fru'], jungfrau: ['jun', 'int'], murren: ['jun', 'int'], niederhorn: ['jun', 'int'], isenfluh: ['jun', 'int'], maennlichen: ['jun', 'int'], first: ['jun', 'int'], schilthorn: ['jun', 'int'],
  bern: ['ber'], interlaken: ['jun', 'int'], luzern: ['pil', 'luz'], thun: ['thu'], spiez: ['thu'], iseltwald: ['brz'], brienz: ['brz'],
}
