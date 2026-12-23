/** A real forecast saved with the app (Open-Meteo, CC BY 4.0). Used until a fresher one can be downloaded. */
export interface DayFx {
  hi: number; lo: number; code: number; rain: number; wind: number; snow: number; sun: number; cloud: number
  /**
   * Present when everything except hi and lo was worked out from daylight hours only (08–16, or the hours we are there). Percentages of cloud:
   * `shut` how blocked the view is, `at` where we stand, `up` at the peaks, `low`/`high` the cloud layers;
   * `wet` and `fog` count hours out of `n`, `lit` is the share of possible sunshine (0–1).
   */
  day?: { n?: number; shut: number; wet: number; fog: number; lit?: number; at?: number; up?: number; low?: number; high?: number }
}

export const FX_SAVED_AT = Date.UTC(2026, 11, 22, 11, 17)
export const FX_DATES = ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']

/** name → [lat, lng, altitude] */
export const FX_PLACES: Record<string, [number, number, number]> = {
  'Bern': [46.949, 7.439, 540],
  'Gruyères': [46.584, 7.082, 830],
  'Zermatt': [46.0207, 7.7491, 1608],
  'Gornergrat': [45.9832, 7.7843, 3089],
  'Colmar': [48.0794, 7.3585, 194],
  'Oeschinensee': [46.4975, 7.714, 1578],
  'Interlaken': [46.6863, 7.8632, 568],
  'Kleine Scheidegg': [46.5851, 7.9609, 2061],
  'Grindelwald': [46.6245, 8.0325, 1034],
  'Mürren': [46.5598, 7.8925, 1638],
  'Luzern': [47.0502, 8.3093, 436],
  'Rigi Kulm': [47.0568, 8.4851, 1797],
}

/** name → one row per date: [hi °C, lo °C, WMO code, rain %, wind km/h, new snow cm, sunshine h, cloud %] */
const ROWS: Record<string, number[][]> = {
  'Bern': [[8, 0, 45, 11, 4, 0, 7.1, 37], [5, 0, 45, 43, 6, 0, 7.0, 81], [7, 1, 45, 34, 5, 0, 6.9, 80], [6, 0, 45, 14, 5, 0, 4.8, 79], [4, 0, 51, 55, 2, 0, 0.0, 100], [3, 1, 71, 63, 15, 0, 0.0, 98], [1, -2, 45, 51, 16, 0, 0.9, 100]],
  'Gruyères': [[10, 1, 1, 10, 5, 0, 7.5, 8], [4, 1, 45, 43, 9, 0, 6.3, 73], [8, 2, 3, 36, 5, 0, 7.3, 74], [6, -2, 3, 12, 5, 0, 4.9, 65], [3, -2, 71, 59, 3, 0, 0.0, 99], [2, 0, 71, 73, 9, 0, 0.0, 100], [2, -7, 45, 61, 6, 0, 7.7, 53]],
  'Zermatt': [[8, 6, 1, 0, 6, 0, 7.7, 5], [6, -1, 3, 11, 15, 0, 7.1, 67], [4, 0, 3, 8, 11, 0, 7.7, 56], [5, -5, 3, 11, 6, 0, 7.5, 44], [-1, -6, 71, 54, 4, 1, 0.7, 85], [-1, -7, 71, 65, 4, 1, 6.5, 86], [-1, -8, 71, 63, 6, 1, 0.0, 91]],
  'Gornergrat': [[0, -2, 3, 0, 9, 0, 7.7, 11], [-2, -9, 3, 25, 28, 0, 7.5, 62], [-2, -7, 3, 19, 18, 0, 7.7, 51], [-4, -15, 3, 8, 7, 0, 7.7, 40], [-10, -16, 71, 54, 6, 1, 1.0, 82], [-11, -17, 71, 67, 2, 2, 6.8, 99], [-10, -18, 45, 59, 4, 0, 3.5, 92]],
  'Colmar': [[7, 1, 45, 11, 6, 0, 2.9, 77], [7, 0, 61, 33, 12, 0, 7.0, 78], [10, 3, 3, 23, 12, 0, 3.8, 89], [6, 1, 3, 28, 8, 0, 4.0, 95], [5, 1, 51, 56, 8, 0, 0.0, 100], [4, 1, 51, 57, 11, 0, 1.3, 95], [3, -2, 2, 41, 11, 0, 7.5, 35]],
  'Oeschinensee': [[10, 6, 0, 3, 9, 0, 7.6, 1], [6, -3, 77, 44, 8, 1, 3.6, 69], [4, -1, 3, 39, 6, 0, 7.4, 68], [4, -4, 3, 13, 5, 0, 4.8, 60], [1, -4, 73, 57, 2, 4, 0.7, 97], [-1, -7, 85, 65, 4, 10, 0.0, 100], [0, -8, 71, 63, 3, 0, 7.7, 30]],
  'Interlaken': [[14, 4, 0, 4, 7, 0, 7.6, 0], [7, 3, 45, 49, 6, 0, 3.2, 70], [10, 5, 61, 41, 5, 0, 7.2, 76], [10, 4, 3, 13, 4, 0, 4.8, 60], [5, 4, 51, 54, 3, 0, 0.3, 95], [4, 2, 53, 69, 3, 0, 0.0, 96], [4, 1, 45, 65, 4, 0, 7.6, 64]],
  'Kleine Scheidegg': [[7, 4, 1, 1, 7, 0, 7.6, 6], [4, -6, 77, 41, 16, 1, 6.6, 70], [2, -5, 77, 34, 6, 1, 7.6, 70], [2, -6, 3, 15, 4, 0, 4.8, 59], [-2, -6, 73, 61, 1, 5, 3.8, 93], [-4, -8, 73, 69, 4, 6, 0.0, 99], [-1, -8, 45, 65, 1, 0, 7.5, 19]],
  'Grindelwald': [[9, 5, 0, 5, 5, 0, 7.6, 0], [6, 0, 77, 46, 8, 0, 5.2, 68], [8, 2, 61, 41, 10, 0, 7.4, 70], [6, 1, 3, 15, 5, 0, 4.8, 61], [4, 1, 53, 56, 2, 0, 3.9, 99], [2, -1, 85, 69, 5, 0, 0.0, 100], [4, -2, 71, 69, 5, 0, 7.6, 93]],
  'Mürren': [[11, 5, 0, 1, 8, 0, 7.6, 0], [5, -4, 77, 44, 8, 1, 3.6, 68], [4, -1, 3, 39, 6, 0, 7.4, 68], [4, -3, 3, 15, 5, 0, 4.8, 58], [0, -3, 73, 56, 1, 7, 0.6, 98], [-2, -4, 85, 69, 4, 10, 0.0, 100], [-1, -5, 71, 69, 4, 0, 7.5, 62]],
  'Luzern': [[6, 3, 45, 11, 4, 0, 6.2, 76], [6, 3, 45, 52, 6, 0, 6.7, 74], [8, 4, 3, 51, 5, 0, 7.0, 75], [6, 2, 45, 13, 5, 0, 4.8, 71], [4, 2, 53, 51, 3, 0, 1.0, 98], [3, 1, 53, 64, 6, 0, 0.0, 99], [2, 0, 45, 61, 7, 0, 1.4, 100]],
  'Rigi Kulm': [[2, -2, 0, 15, 5, 0, 6.7, 1], [0, -5, 85, 50, 11, 2, 6.5, 67], [3, -4, 71, 46, 9, 0, 7.4, 73], [1, -6, 45, 13, 6, 0, 4.8, 71], [-4, -7, 71, 53, 2, 0, 4.1, 90], [-6, -7, 73, 70, 5, 3, 0.0, 100], [-7, -10, 45, 67, 5, 0, 4.2, 99]],
}

/** The daily code is the worst hour of 24: fog before dawn on a sunny day. With hours of sunshine and no real snowfall, show the day instead. */
export const usual = (code: number, snow: number, sun: number, cloud: number) => (sun >= 4.5 && snow <= (sun >= 6 ? 2 : 0) && code >= 45 && code < 95 ? (cloud < 25 ? 0 : 2) : code)

export const FX_SAVED: Record<string, Record<string, DayFx>> = Object.fromEntries(
  Object.entries(ROWS).map(([place, rows]) => [
    place,
    Object.fromEntries(rows.map(([hi, lo, code, rain, wind, snow, sun, cloud], i) => [FX_DATES[i], { hi, lo, code: usual(code, snow, sun, cloud), rain, wind, snow, sun, cloud }])),
  ]),
)
