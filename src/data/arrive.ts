import type { LatLng } from './types'
import { WAYS } from './onward'

/**
 * The last short hop before the first stop of a walk, when the train does not stop there itself.
 * Stops and times from the Swiss timetable (transport.opendata.ch), roads and paths from OpenStreetMap (FOSSGIS), 24 Dec 2026.
 */
export interface HopData {
  by: 'bus' | 'lift' | 'walk'
  /** where we get off the train, or where the lift starts */
  name: string
  icon: 'train' | 'lift'
  at: LatLng
  /** the line on the map; straight when there is none */
  enc?: string
  m: number
  /** departures of the hop around our time */
  times?: string[]
  where?: string
  ride?: string
  /** metres on foot, when walking is a real choice */
  foot?: number
}
export const HOPS: Record<string, HopData> = {
  'bern-night': { by: 'walk', name: 'สถานี Bern', icon: 'train', at: WAYS.bern.a, enc: WAYS.bern.enc, m: WAYS.bern.m },
  allmendhubel: { by: 'lift', name: 'สถานีล่าง Allmendhubel', icon: 'lift', at: { lat: 46.56053, lng: 7.89296 }, m: 390, where: 'สถานีรถรางกลางหมู่บ้าน', ride: 'ราว 4 นาที' },
}

/** A step on foot, or an errand, between the last vehicle and the first stop. */
export const TAIL: Record<string, { t: string; sub: string }> = {
  'bern-night': { t: 'เดินเข้าที่พัก 340 ม.', sub: 'รับกระเป๋าจากตู้ที่สถานีก่อน แล้ววางของที่ห้อง' },
}
