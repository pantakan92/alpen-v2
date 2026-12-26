/** A real forecast saved with the app (Open-Meteo, CC BY 4.0). Used until a fresher one can be downloaded. */
export interface DayFx {
  hi: number; lo: number; code: number; rain: number; wind: number; snow: number; sun: number; cloud: number
  /** fog over a lowland town in these hours: said beside the score, never part of it */
  mist?: 'fog' | 'risk'
  /**
   * Present when everything except hi and lo was worked out from daylight hours only (08–16, or the hours we are there). Percentages of cloud:
   * `shut` how blocked the view is, `at` where we stand, `up` at the peaks, `low`/`high` the cloud layers;
   * `open` the share of possible sunshine all models together expect, after weighing them by last winter's record;
   * `vis` how far one can see between the clouds, km, `see` how well the summit shows at that distance (0–100), `us` what the American model says itself;
   * `wet` and `fog` count hours out of `n`, `lit` is the share of possible sunshine (0–1).
   */
  day?: { n?: number; shut: number; wet: number; fog: number; lit?: number; at?: number; up?: number; low?: number; high?: number; open?: number; veil?: number; vis?: number; see?: number; us?: number; /** lowest and highest °C, and what it feels like, in the same hours */ t?: [number, number]; feel?: [number, number] }
}

export const FX_SAVED_AT = Date.UTC(2026, 11, 24, 2, 11)
export const FX_DATES = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']

/** name → [lat, lng, altitude] */
export const FX_PLACES: Record<string, [number, number, number]> = {
  'Bern': [46.949, 7.439, 540],
  'Zermatt': [46.0207, 7.7491, 1608],
  'Gornergrat': [45.9832, 7.7843, 3089],
  'Colmar': [48.0794, 7.3585, 194],
  'Oeschinensee': [46.4975, 7.714, 1578],
  'Interlaken': [46.6863, 7.8632, 568],
  'Kleine Scheidegg': [46.5851, 7.9609, 2061],
  'Grindelwald': [46.6245, 8.0325, 1034],
  'Mürren': [46.5598, 7.8925, 1638],
  'Luzern': [47.0502, 8.3093, 436],
  'Niederhorn': [46.7108, 7.7755, 1950],
  // mountains kept in reserve
  'Sulwald': [46.6234, 7.8881, 1520],
  'Männlichen': [46.6112, 7.9427, 2222],
  'First': [46.6599, 8.0538, 2166],
  'Schilthorn': [46.5573, 7.8353, 2970],
  // the towns kept in reserve
  'Thun': [46.7578, 7.6299, 560],
  'Spiez': [46.6885, 7.6806, 628],
  'Iseltwald': [46.7112, 7.9634, 566],
  'Brienz': [46.7545, 8.0386, 567],
  'Zürich Airport': [47.4504, 8.5624, 432],
  'Lauterbrunnen': [46.5936, 7.9091, 796],
}

/** name → one row per date: [hi °C, lo °C, WMO code, rain %, wind km/h, new snow cm, sunshine h, cloud %] */
const ROWS: Record<string, number[][]> = {
  'Bern': [[6, 2, 45, 0, 4, 0, 0.1, 88], [6, 2, 61, 50, 15, 0, 0.0, 81], [4, 0, 45, 3, 6, 0, 7.0, 53], [7, 0, 48, 5, 6, 0, 7.1, 48], [7, -1, 61, 59, 12, 0, 0.3, 94], [2, -1, 71, 76, 10, 1, 0.0, 99], [1, -3, 85, 64, 15, 1, 3.9, 99]],
  'Zermatt': [[9, 4, 2, 0, 6, 0, 7.7, 15], [8, -3, 71, 21, 14, 3, 0.0, 74], [3, 0, 3, 10, 8, 0, 7.7, 27], [1, -1, 2, 0, 10, 0, 7.7, 19], [1, -2, 73, 40, 12, 3, 6.1, 69], [0, -7, 73, 80, 7, 7, 0.0, 98], [-1, -14, 71, 61, 9, 1, 4.0, 91]],
  'Gornergrat': [[2, -2, 2, 0, 11, 0, 7.7, 19], [0, -11, 73, 21, 21, 7, 0.7, 67], [-4, -7, 71, 10, 18, 0, 7.7, 36], [-4, -9, 2, 1, 10, 0, 7.7, 28], [-7, -11, 71, 58, 16, 2, 5.9, 74], [-9, -15, 73, 75, 7, 6, 0.0, 98], [-11, -23, 85, 55, 10, 2, 2.5, 95]],
  'Colmar': [[10, 6, 45, 0, 7, 0, 3.6, 80], [7, 2, 61, 19, 12, 0, 3.1, 94], [7, 0, 3, 4, 10, 0, 6.7, 68], [9, 5, 3, 10, 18, 0, 3.3, 84], [9, 3, 61, 58, 24, 0, 0.0, 99], [5, 2, 53, 63, 10, 0, 0.0, 100], [4, 1, 51, 61, 9, 0, 0.0, 99]],
  'Oeschinensee': [[11, 4, 1, 0, 9, 0, 7.6, 6], [8, -5, 77, 61, 13, 10, 0.0, 73], [1, -5, 3, 6, 6, 0, 7.6, 27], [2, -3, 3, 3, 9, 0, 7.6, 24], [4, -3, 77, 50, 16, 7, 5.2, 78], [1, -5, 86, 79, 5, 9, 1.8, 98], [-2, -11, 85, 72, 5, 6, 0.2, 97]],
  'Interlaken': [[13, 5, 1, 2, 7, 0, 7.6, 2], [9, 2, 63, 60, 7, 0, 0.0, 63], [6, 1, 3, 6, 6, 0, 7.4, 33], [8, 4, 3, 1, 7, 0, 7.3, 43], [10, 3, 61, 60, 7, 0, 1.9, 81], [7, 3, 55, 78, 3, 0, 3.4, 95], [3, -1, 85, 64, 3, 1, 0.0, 96]],
  'Kleine Scheidegg': [[8, 3, 1, 0, 7, 0, 7.6, 5], [7, -7, 77, 61, 14, 10, 0.0, 72], [0, -4, 3, 8, 6, 0, 7.6, 29], [-2, -7, 3, 4, 16, 0, 7.7, 28], [-2, -5, 73, 59, 27, 5, 3.7, 87], [-1, -7, 86, 81, 7, 15, 4.5, 96], [-4, -13, 86, 75, 5, 12, 0.0, 98]],
  'Grindelwald': [[11, 4, 1, 2, 7, 0, 7.6, 1], [8, -2, 73, 63, 7, 2, 0.0, 72], [3, -3, 2, 9, 7, 0, 7.3, 41], [5, 1, 2, 3, 8, 0, 7.6, 25], [8, 2, 63, 50, 12, 0, 3.9, 83], [5, 1, 61, 82, 5, 0, 6.1, 98], [1, -5, 85, 71, 7, 6, 0.0, 100]],
  'Mürren': [[11, 4, 1, 0, 8, 0, 7.6, 3], [7, -6, 85, 61, 10, 9, 0.0, 75], [1, -6, 45, 6, 6, 0, 7.6, 25], [2, -4, 3, 3, 9, 0, 7.6, 24], [3, -3, 77, 51, 16, 7, 5.2, 78], [1, -4, 86, 82, 4, 12, 3.1, 98], [-2, -9, 85, 71, 2, 7, 0.0, 98]],
  'Luzern': [[8, 5, 45, 11, 4, 0, 0.2, 87], [6, 3, 61, 60, 11, 0, 0.0, 81], [6, 3, 61, 13, 4, 0, 5.3, 77], [8, 3, 3, 3, 6, 0, 7.3, 54], [7, 3, 61, 52, 9, 0, 7.0, 76], [4, 0, 53, 74, 5, 0, 6.9, 96], [2, -2, 85, 62, 8, 1, 0.0, 100]],
  'Thun': [[7, 4, 45, 3, 4, 0, 6.6, 50], [5, 1, 80, 60, 7, 0, 0.0, 83], [4, 0, 45, 8, 5, 0, 7.3, 43], [7, 1, 2, 1, 5, 0, 7.4, 45], [8, 3, 61, 60, 7, 0, 1.5, 81], [5, 1, 61, 78, 4, 0, 1.7, 98], [2, -3, 85, 64, 3, 1, 0.8, 98]],
  'Spiez': [[11, 7, 45, 5, 7, 0, 7.5, 10], [10, 2, 61, 59, 11, 0, 0.0, 67], [5, 2, 3, 5, 6, 0, 7.2, 51], [8, 3, 3, 1, 7, 0, 7.3, 43], [10, 3, 61, 60, 7, 0, 1.9, 81], [4, 1, 55, 78, 4, 0, 1.7, 98], [2, -3, 86, 64, 3, 5, 0.8, 98]],
  'Iseltwald': [[13, 5, 1, 2, 7, 0, 7.6, 3], [9, 2, 63, 60, 7, 0, 0.0, 63], [6, 1, 3, 6, 6, 0, 7.4, 33], [8, 4, 3, 3, 7, 0, 7.3, 43], [10, 3, 61, 62, 7, 0, 1.9, 81], [7, 3, 55, 82, 3, 0, 3.4, 95], [3, -1, 85, 71, 3, 1, 0.0, 96]],
  'Brienz': [[13, 8, 2, 2, 6, 0, 7.6, 3], [10, 2, 61, 60, 7, 0, 0.0, 70], [6, 1, 2, 8, 5, 0, 7.2, 31], [6, 2, 45, 4, 5, 0, 7.4, 52], [7, 2, 85, 55, 7, 0, 0.8, 90], [7, 1, 85, 82, 5, 0, 6.4, 96], [3, -4, 85, 71, 6, 1, 0.0, 100]],
}

/** The daily code is the worst hour of 24: fog before dawn on a sunny day. With hours of sunshine and no real snowfall, show the day instead. */
export const usual = (code: number, snow: number, sun: number, cloud: number) => (sun >= 4.5 && snow <= (sun >= 6 ? 4 : 0) && code >= 45 && code < 95 ? (cloud < 25 ? 0 : 2) : code)

export const FX_SAVED: Record<string, Record<string, DayFx>> = Object.fromEntries(
  Object.entries(ROWS).map(([place, rows]) => [
    place,
    Object.fromEntries(rows.map(([hi, lo, code, rain, wind, snow, sun, cloud], i) => [FX_DATES[i], { hi, lo, code: usual(code, snow, sun, cloud), rain, wind, snow, sun, cloud }])),
  ]),
)
