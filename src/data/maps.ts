/** Offline base maps shipped with the app: captured at build time and warped to Web Mercator.
 *  bounds = [[south, west], [north, east]]. Swiss sheets © swisstopo, Alsace sheets © OpenStreetMap contributors (ODbL). */
export interface OfflineMap { file: string; bounds: [[number, number], [number, number]]; credit: string }

export const MAPS: Record<string, OfflineMap> = {
  gruyeres: { file: 'gruyeres', bounds: [[46.581562, 7.077353], [46.585659, 7.086798]], credit: 'swisstopo' },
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
  murren: { file: 'murren', bounds: [[46.558887, 7.882401], [46.567081, 7.901272]], credit: 'swisstopo' },
  luzern: { file: 'luzern', bounds: [[47.046249, 8.298491], [47.054367, 8.31747]], credit: 'swisstopo' },
  rigi: { file: 'rigi', bounds: [[47.051945, 8.474793], [47.060036, 8.493745]], credit: 'swisstopo' },
  colmar: { file: 'colmar', bounds: [[48.071639, 7.345962], [48.079281, 7.359866]], credit: 'OpenStreetMap contributors' },
  eguisheim: { file: 'eguisheim', bounds: [[48.041289, 7.303306], [48.043993, 7.310494]], credit: 'OpenStreetMap contributors' },
}

export const OVERVIEW: OfflineMap = { file: 'overview', bounds: [[45.86, 6.935], [48.26, 8.735]], credit: 'swisstopo' }

/** walk id → base map */
export const WALK_MAP: Record<string, string> = {
  'gruyeres': 'gruyeres',
  'bern-night': 'bern',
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
  'luzern-nye': 'luzern',
  'rigi': 'rigi',
  'colmar': 'colmar',
  'eguisheim': 'eguisheim'
}
