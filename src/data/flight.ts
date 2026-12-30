/**
 * The last day has one hard end: the plane at 20:35. Every way to the airport that was looked up for 1 Jan 2027,
 * by the station we could be at. [departure, arrival at Zürich Flughafen, how]. transport.opendata.ch, 26 Dec 2026.
 */
export const TO_AIRPORT: Record<string, [dep: string, arr: string, how: string][]> = {
  'Interlaken Ost': [
    ['09:04', '16:44', 'ผ่าน Luzern เที่ยวเมืองแล้วต่อ 15:35'], ['10:04', '16:44', 'ผ่าน Luzern แล้วต่อ 15:35'], ['11:04', '16:44', 'ผ่าน Luzern แล้วต่อ 15:35'],
    ['11:59', '14:14', 'ผ่าน Bern ขบวนตรง'], ['12:04', '16:44', 'ผ่าน Luzern เดินเมืองแล้วต่อ 15:35'], ['12:29', '14:41', 'ผ่าน Bern'], ['12:59', '15:11', 'ผ่าน Bern'],
    ['13:04', '16:44', 'ผ่าน Luzern ต่อ 15:35'], ['13:29', '15:49', 'ผ่าน Bern'], ['13:59', '16:14', 'ผ่าน Bern ขบวนตรง'], ['14:04', '17:11', 'ผ่าน Luzern ต่อ 16:09'], ['14:29', '16:41', 'ผ่าน Bern'], ['14:59', '17:14', 'ผ่าน Bern'],
  ],
  'Interlaken West': [['12:04', '14:14', 'ขบวนตรง'], ['13:04', '15:14', 'ผ่าน Bern'], ['13:32', '15:49', 'ผ่าน Bern'], ['14:04', '16:14', 'ขบวนตรง'], ['14:34', '16:41', 'ผ่าน Bern'], ['15:04', '17:14', 'ผ่าน Bern']],
  Luzern: [['14:09', '15:21', 'ต่อรถ'], ['14:35', '15:44', 'ขบวนตรง'], ['15:09', '16:21', 'ต่อรถ'], ['15:35', '16:44', 'ขบวนตรง'], ['16:09', '17:11', 'เปลี่ยน 1 ครั้ง'], ['16:35', '17:44', 'ขบวนตรง']],
}
export const toAirport = (stop: string) => TO_AIRPORT[stop] ?? []
/** where the operators say what is not running */
export const RAIL_STATUS = 'https://www.sbb.ch/en/travel-information/rail-traffic-information.html'
export const FLIGHT_STATUS = 'https://www.flughafen-zuerich.ch/en/passengers/fly/flight-information/departures'
