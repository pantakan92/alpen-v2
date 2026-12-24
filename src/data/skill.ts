/**
 * How the weather models are weighed, learned from what really happened.
 *
 * Checked on 24 Dec 2026 against the sunshine that MeteoSwiss measured at nine stations (Gornergrat, Jungfraujoch, Pilatus, Moléson,
 * Zermatt, Adelboden, Interlaken, Bern, Luzern) on 85 winter days (1 Jan–12 Feb and 12 Nov–23 Dec 2026), 10:00–16:00.
 * Forecasts as issued 1, 2, 3 and 5 days ahead come from the Previous Runs API of Open-Meteo, the measurements from data.geo.admin.ch.
 * The weights are a ridge regression on the share of possible sunshine; the scores below are from weeks the fit had not seen.
 *
 * Inputs, 0–1 each: c = 1 − cloud cover, s = share of the hour with sunshine, h = dryness of the air at the height of the place,
 * (100 − humidity) / 30, which is 0 inside a cloud.
 */
export type ModelId = 'ch' | 'de' | 'eu' | 'us'
type Key = `${ModelId}.${'c' | 's' | 'h'}`
export interface Mix { b: number; w: Partial<Record<Key, number>> }
/** key: the models at hand; value: from how many days ahead each set of weights applies */
export const MIX: { need: ModelId[]; by: [from: number, mix: Mix][] }[] = [
  { need: ['ch', 'de', 'eu'], by: [
    // today the sunshine of the Swiss model beats everything else
    [0, { b: -0.08, w: { 'ch.s': 0.55, 'ch.h': 0.12, 'de.c': 0.18, 'de.s': 0.09, 'eu.c': 0.1 } }],
    [1, { b: -0.12, w: { 'ch.s': 0.275, 'ch.c': 0.06, 'ch.h': 0.15, 'de.c': 0.24, 'de.s': 0.15, 'eu.c': 0.11, 'eu.s': 0.055, 'eu.h': 0.045 } }],
    [2, { b: -0.16, w: { 'ch.c': 0.12, 'ch.h': 0.18, 'de.c': 0.3, 'de.s': 0.21, 'eu.c': 0.12, 'eu.s': 0.11, 'eu.h': 0.09 } }],
    [3, { b: -0.16, w: { 'ch.c': 0.22, 'ch.h': 0.17, 'de.c': 0.05, 'de.s': 0.24, 'eu.c': 0.15, 'eu.s': 0.14, 'eu.h': 0.11 } }]] },
  { need: ['de', 'eu'], by: [
    [0, { b: -0.15, w: { 'de.c': 0.37, 'de.s': 0.23, 'de.h': 0.11, 'eu.c': 0.16, 'eu.s': 0.11, 'eu.h': 0.13 } }],
    [3, { b: -0.17, w: { 'de.c': 0.13, 'de.s': 0.26, 'de.h': 0.1, 'eu.c': 0.25, 'eu.s': 0.15, 'eu.h': 0.19 } }],
    [4, { b: -0.08, w: { 'de.c': 0.17, 'de.s': 0.14, 'de.h': 0.14, 'eu.c': 0.35, 'eu.s': 0.16, 'eu.h': 0.09 } }]] },
  { need: ['ch', 'eu'], by: [
    [0, { b: -0.17, w: { 'ch.c': 0.38, 'ch.h': 0.24, 'eu.c': 0.18, 'eu.s': 0.22, 'eu.h': 0.1 } }],
    [3, { b: -0.17, w: { 'ch.c': 0.3, 'ch.h': 0.22, 'eu.c': 0.19, 'eu.s': 0.23, 'eu.h': 0.13 } }]] },
  { need: ['ch'], by: [[0, { b: -0.02, w: { 'ch.c': 0.6, 'ch.h': 0.32 } }], [3, { b: 0.01, w: { 'ch.c': 0.53, 'ch.h': 0.33 } }]] },
  { need: ['de'], by: [[0, { b: -0.06, w: { 'de.c': 0.49, 'de.s': 0.35, 'de.h': 0.13 } }], [3, { b: 0.01, w: { 'de.c': 0.3, 'de.s': 0.39, 'de.h': 0.15 } }], [4, { b: 0.04, w: { 'de.c': 0.39, 'de.s': 0.19, 'de.h': 0.23 } }]] },
  { need: ['eu'], by: [[0, { b: -0.14, w: { 'eu.c': 0.45, 'eu.s': 0.29, 'eu.h': 0.27 } }], [3, { b: -0.16, w: { 'eu.c': 0.39, 'eu.s': 0.28, 'eu.h': 0.32 } }], [4, { b: 0.03, w: { 'eu.c': 0.54, 'eu.s': 0.22, 'eu.h': 0.12 } }]] },
  { need: ['us'], by: [[0, { b: -0.08, w: { 'us.c': 0.52, 'us.s': 0.36, 'us.h': 0.07 } }], [4, { b: 0.07, w: { 'us.c': 0.45, 'us.s': 0.33 } }]] },
]

/**
 * How often a mountain station really stood in cloud, by the number the app works out for that height
 * (half the cloud three models put there, half the humidity of the Swiss model): 3,558 daylight hours at seven stations, same-day forecasts.
 */
export const CHANCE: [n: number, really: number][] = [[0, 1], [10, 4], [20, 7], [30, 12], [40, 23], [50, 34], [60, 49], [70, 71], [80, 84], [100, 88]]

/** Shown to the user: right about "open or shut" out of 100 station days, before and after this weighing. */
export const HIT: { days: string; old: number; now: number }[] = [
  { days: '1–2 วัน', old: 73, now: 83 },
  { days: '3 วัน', old: 74, now: 79 },
  { days: '5 วัน', old: 68, now: 75 },
]
/** …and what a score was worth at the six mountain stations, 1–3 days ahead: days out of 100 with sun for at least half the time */
export const WORTH: { score: string; open: number }[] = [
  { score: '80 ขึ้นไป', open: 96 },
  { score: '65–79', open: 84 },
  { score: '40–64', open: 56 },
  { score: '20–39', open: 25 },
  { score: 'ต่ำกว่า 20', open: 2 },
]
