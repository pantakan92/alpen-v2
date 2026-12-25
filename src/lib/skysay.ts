import type { Day } from '../data'
import { REGIONS } from '../data/regions'
import { STATIONS_OF } from '../data/heights'
import { climbLine, climbOf, chanceTh } from './heights'
import { NOW_TH, nowOf, readStations } from './stations'
import type { Reply } from './reply'
import { getState } from './store'
import { fmtClock, zParts } from './time'
import { days } from './days'
import { ageTh, currentBoard, isOld, temps, tempTh, type Board } from './weather'
import { optionsFor, sureOf, SURE_TH, townSky, trust, villageTh } from './skyplan'
import { farTh, LOOK, showsTh } from './visibility'

const thaiAt = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
/** when the forecast behind an answer was fetched, with its date: yesterday's must not pass for today's */
const made = (b: Board) => `พยากรณ์ ${thaiAt.format(b.at)} (ไทย)`
const aged = (b: Board) => isOld(b) && `พยากรณ์ชุดนี้เก่า ${ageTh(b)} ต่อเน็ตแล้วโหลดใหม่ก่อนตัดสินใจ`
export const regionOf = (day: Day) => REGIONS.find((r) => r.cid === (day.cid ?? day.n))
const camsOf = (id: string) => REGIONS.find((r) => r.id === id)?.cams ?? []

/** Will we see anything there that day? Score, cloud at every height we stand at, and how sure we can be. */
export function skyAt(date: string, regionId: string, now: number): Reply | null {
  const board = currentBoard(), today = zParts(now).date
  const o = optionsFor(board, date, getState().swap23).find((x) => x.r.id === regionId)
  if (!o) return null
  const town = o.r.kind === 'town', c = town ? null : climbOf(board, o.r.fx, date, today)
  const sure = sureOf(o, today)
  const d = days().find((x) => x.date === date)
  return {
    text: [
      `# ${o.s.th} ${o.s.n} คะแนน`,
      aged(board),
      `${o.r.name} ${d?.dateTh ?? ''}${o.stay?.plan ? ` ช่วง ${o.stay.from}–${o.stay.to}` : ''}${c || o.sky ? `: ${c ? climbLine(c) : o.sky!.th}` : ''}`,
      ...(c?.steps ?? []).map((x) => `@ ${x.g.m.toLocaleString()} ม. | ${x.g.name} ${chanceTh(x.p)} เสี่ยงอยู่ในเมฆ ${x.p}%`),
      o.f.day?.vis != null && `เห็นไกล${farTh(o.f.day.vis)}ถ้าไม่ได้อยู่ในเมฆ${LOOK[o.r.fx] && o.f.day.see != null ? ` ${LOOK[o.r.fx].name} ห่าง ${Math.round(LOOK[o.r.fx].km)} กม. ${showsTh(o.f.day.see)}` : ''}`,
      town ? townSky(o.f) : villageTh(board, o.r.id, date) && `ข้างล่าง ${villageTh(board, o.r.id, date)}`,
      temps(o.f).own && `อุณหภูมิช่วงนั้น ${tempTh(o.f)}${temps(o.f).feel != null ? ` รู้สึกเหมือน ${temps(o.f).feel}°` : ''}`,
      'คะแนนบอกว่าน่าไปแค่ไหน ไม่ใช่เปอร์เซ็นต์ที่จะเห็นยอด',
      [sure && SURE_TH[sure], trust(date, today)].filter(Boolean).join(' · '),
      '> วันไหนฟ้าดีสุดในทริป', town ? '> ใส่เสื้อกี่ชั้นดี' : '> ถ้าฟ้าปิดทำไงดี',
    ].filter(Boolean).join('\n'),
    acts: [...(camsOf(regionId).length ? [{ t: 'ดูกล้องสด', o: { kind: 'webcams' as const, ids: camsOf(regionId) } }] : []), { t: 'ดูพยากรณ์ละเอียด', o: { kind: 'fx' as const, date } }],
    used: [made(board)],
  }
}
export function bestDays(now: number): Reply {
  const board = currentBoard(), today = zParts(now).date, swap = getState().swap23
  const list = days().filter((d) => d.date >= today).flatMap((d) => { const o = optionsFor(board, d.date, swap).find((x) => x.fit === 'plan'); return o ? [{ d, o }] : [] })
  const view = list.filter((x) => x.o.r.kind === 'view').sort((a, b) => b.o.s.n - a.o.s.n)
  if (!list.length) return { text: '# ยังไม่มีพยากรณ์ของทริป' }
  const top = view[0] ?? list[0]
  return {
    text: [`# วันที่ ${top.d.dateTh} ที่ ${top.o.r.name}`, ...(aged(board) ? [aged(board)] : []), 'คะแนนตามแผน ยอดเขาดูฟ้าเปิด เมืองดูฝน', ...list.map(({ d, o }) => `@ ${d.dateTh} | ${o.r.name} ${o.s.n} ${o.s.th}`), 'ไกลเกิน 5 วันเป็นแค่แนวโน้ม', '> ควรสลับวันไหม'].join('\n'),
    acts: [{ t: 'ดูตารางทั้งทริป', o: { kind: 'fx' } }], used: [made(board)],
  }
}
/** What the mountain stations measure right now. */
export async function measured(regionId: string): Promise<string> {
  const list = await readStations(STATIONS_OF[regionId] ?? [])
  return list.length ? list.map((r) => `${r.st.name} ${r.st.m} m: ${NOW_TH[nowOf(r)]}, ${r.temp ?? '?'}°C, humidity ${r.rh ?? '?'}%, sun ${r.sun ?? '?'} of last 10 min, gust ${r.gust ?? '?'} km/h, measured ${fmtClock(r.at)} Swiss time`).join('\n') : 'No station answered.'
}
