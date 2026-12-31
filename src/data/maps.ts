/** Offline base maps shipped with the app: captured at build time and warped to Web Mercator.
 *  bounds = [[south, west], [north, east]]. Swiss sheets © swisstopo, Alsace sheets © IGN (Plan IGN). */
export interface OfflineMap { file: string; bounds: [[number, number], [number, number]]; credit: string }

export const MAPS: Record<string, OfflineMap> = {
  bern: { file: 'bern', bounds: [[46.944069, 7.435213], [46.952332, 7.454287]], credit: 'swisstopo' },
  zermatt: { file: 'zermatt', bounds: [[46.017822, 7.740218], [46.026035, 7.758923]], credit: 'swisstopo' },
  gornergrat: { file: 'gornergrat', bounds: [[45.979187, 7.773996], [45.987392, 7.792683]], credit: 'swisstopo' },
  riffelberg: { file: 'riffelberg', bounds: [[45.988918, 7.745066], [45.997139, 7.763761]], credit: 'swisstopo' },
  kandersteg: { file: 'kandersteg', bounds: [[46.492313, 7.667406], [46.500538, 7.686286]], credit: 'swisstopo' },
  oeschinensee: { file: 'oeschinensee', bounds: [[46.488422, 7.668497], [46.508987, 7.715696]], credit: 'swisstopo' },
  blausee: { file: 'blausee', bounds: [[46.531349, 7.661263], [46.535461, 7.670709]], credit: 'swisstopo' },
  grindelwald: { file: 'grindelwald', bounds: [[46.620029, 8.027245], [46.628193, 8.046115]], credit: 'swisstopo' },
  scheidegg: { file: 'scheidegg', bounds: [[46.581154, 7.951571], [46.589333, 7.970438]], credit: 'swisstopo' },
  wengen: { file: 'wengen', bounds: [[46.601971, 7.910701], [46.610153, 7.929583]], credit: 'swisstopo' },
  interlaken: { file: 'interlaken', bounds: [[46.682957, 7.851573], [46.691151, 7.870493]], credit: 'swisstopo' },
  lauterbrunnen: { file: 'lauterbrunnen', bounds: [[46.59145, 7.89799], [46.599636, 7.916869]], credit: 'swisstopo' },
  murren: { file: 'murren', bounds: [[46.556469, 7.882798], [46.564663, 7.901668]], credit: 'swisstopo' },
  luzern: { file: 'luzern', bounds: [[47.0487, 8.298418], [47.0602, 8.320582]], credit: 'swisstopo' },
  zurich: { file: 'zurich', bounds: [[47.369046, 8.534164], [47.378354, 8.549436]], credit: 'swisstopo' },
  'bern-east': { file: 'bern-east', bounds: [[46.943314, 7.437311], [46.954998, 7.464284]], credit: 'swisstopo' },
  gimmelwald: { file: 'gimmelwald', bounds: [[46.545334, 7.887451], [46.549423, 7.896882]], credit: 'swisstopo' },
  iseltwald: { file: 'iseltwald', bounds: [[46.709942, 7.959144], [46.714031, 7.968598]], credit: 'swisstopo' },
  sulwald: { file: 'sulwald', bounds: [[46.617279, 7.880138], [46.625465, 7.899029]], credit: 'swisstopo' },
  thun: { file: 'thun', bounds: [[46.754448, 7.618408], [46.762688, 7.637388]], credit: 'swisstopo' },
  unterseen: { file: 'unterseen', bounds: [[46.681072, 7.844266], [46.689266, 7.863185]], credit: 'swisstopo' },
  'interlaken-west': { file: 'interlaken-west', bounds: [[46.680643, 7.848829], [46.686157, 7.858571]], credit: 'swisstopo' },
  colmar: { file: 'colmar', bounds: [[48.070996, 7.343854], [48.079903, 7.361946]], credit: 'IGN' },
  eguisheim: { file: 'eguisheim', bounds: [[48.040992, 7.302121], [48.044288, 7.311679]], credit: 'IGN' },
}

/** What is drawn on top when there is a connection: IGN in Alsace, the Swiss OpenStreetMap style in villages and towns
 *  (its houses are pale, so the route stands out), and swisstopo where the ground matters more than the streets. */
export type Base = 'ign' | 'town' | 'alps'
const ALPS = ['gornergrat', 'riffelberg', 'oeschinensee', 'scheidegg', 'sulwald']
export const baseOf = (sheet?: string): Base => (sheet === 'colmar' || sheet === 'eguisheim' ? 'ign' : !sheet || ALPS.includes(sheet) ? 'alps' : 'town')

export const OVERVIEW: OfflineMap = { file: 'overview', bounds: [[45.86, 6.935], [48.26, 8.735]], credit: 'swisstopo' }

/** walk id → base map */
export const WALK_MAP: Record<string, string> = {
  'bern-night': 'bern',
  'bern-east': 'bern-east',
  'gimmelwald': 'gimmelwald',
  'iseltwald': 'iseltwald',
  'unterseen': 'unterseen',
  'sulwald': 'sulwald',
  'thun': 'thun',
  'zermatt-transfer': 'zermatt',
  'zermatt-village-pm': 'zermatt',
  'riedweg': 'zermatt',
  'gornergrat': 'gornergrat',
  'riffelberg': 'riffelberg',
  'kandersteg': 'kandersteg',
  'oeschinensee': 'oeschinensee',
  'blausee': 'blausee',
  'grindelwald': 'grindelwald',
  'kleine-scheidegg': 'scheidegg',
  'wengen': 'wengen',
  'interlaken': 'interlaken',
  'lauterbrunnen': 'lauterbrunnen',
  'murren': 'murren',
  'allmendhubel': 'murren',
  'luzern-town': 'luzern',
  'zurich-old': 'zurich',
  'colmar': 'colmar',
  'eguisheim': 'eguisheim'
}
