import { walkById } from '../data'
import { ACTIVITIES } from '../data/activities'
import { GUIDE } from '../data/guide'
import { STORIES } from '../data/stories'
import { toast } from './bus'
import { fold } from './field'
import { can } from './env'
import { enableGps } from './geo'
import { canSpeak, speak } from './speech'
import { getState, setSetting } from './store'
import { narration } from './tour'

/**
 * The spoken guide. One switch (`settings.voice`): with a position it talks when we reach a stop by itself,
 * without one it talks when someone taps "ถึงแล้ว". Everything it says is also on the page.
 */
export const TOWN = 'guide:town:'
export const STOP = 'guide:stop:'

/** Thai voices read about 13 characters a second. */
export const listenTime = (text: string) => { const s = Math.max(10, Math.round(text.length / 13 / 10) * 10); return s < 60 ? `${s} วินาที` : `${Math.round(s / 30) / 2} นาที` }

export const townTalk = (id: string) => {
  const g = GUIDE[id]
  return g ? `${g.talk} ลองมองหา ${g.find.map((f) => f.t).join(' แล้วก็ ')}` : ''
}

/** What to say on reaching a stop: the town first when it is the first stop we tick off there. */
export function arrivalText(key: string, visited: Record<string, boolean>) {
  const [id, i] = key.split(':')
  const s = walkById(id)?.walk.stops[+i]
  if (!s) return ''
  const fresh = !Object.keys(visited).some((k) => k !== key && visited[k] && k.startsWith(`${id}:`))
  return fresh && GUIDE[id] ? `${GUIDE[id].talk} ตอนนี้อยู่ที่ ${narration(key, s)}` : `ถึง ${narration(key, s)}`
}

export const tellTown = (id: string) => speak(townTalk(id), 'th-TH', undefined, TOWN + id)
export const tellStop = (key: string) => speak(arrivalText(key, getState().stops), 'th-TH', undefined, STOP + key)

/** Name of what the guide is reading, for the bar at the bottom of the screen. */
export function guideTitle(playing: string | null): { t: string; to: string } | null {
  if (playing?.startsWith(TOWN)) { const id = playing.slice(TOWN.length); const w = walkById(id)?.walk; return w ? { t: w.title, to: `walk/${id}` } : null }
  if (playing?.startsWith(STOP)) { const k = playing.slice(STOP.length), [id, i] = k.split(':'); const s = walkById(id)?.walk.stops[+i]; return s ? { t: STORIES[k]?.title ?? s.name, to: `walk/${id}/walk/${i}` } : null }
  return null
}

export async function setGuide(on: boolean) {
  setSetting('voice', on)
  if (!on) return toast('ปิดไกด์เสียงแล้ว')
  // spoken inside the tap: phones only let a page talk later if it has talked once after a touch
  if (!canSpeak() || !speak('เปิดไกด์แล้ว ถึงจุดไหน เดี๋ยวเล่าเรื่องจุดนั้นให้ฟัง')) return toast('เครื่องนี้ไม่มีเสียงอ่าน แต่อ่านเรื่องบนจอได้ครบ')
  if (can.geo && !getState().settings.gps && !(await enableGps((v) => setSetting('gps', v)))) toast('ยังใช้ตำแหน่งไม่ได้ กด “ถึงแล้ว” ที่แต่ละจุด แล้วไกด์จะเล่าให้ฟัง')
}

/** Thai spellings people type for each place, beside the name on the map. */
const TH: Record<string, string[]> = {
 'bern-night': ['เบิร์น', 'เบิน'], gornergrat: ['กอร์เนอร์แกรท', 'กอร์เนอร์กราท'], riffelberg: ['ริฟเฟลแบร์ก'], 'zermatt-village-pm': ['เซอร์แมท', 'เซอร์แมต', 'เซอร์มัท', 'zermatt'],
  eguisheim: ['เอกิสไฮม์', 'เอกิไซม์'], colmar: ['กอลมาร์', 'โคลมาร์'], kandersteg: ['คันเดอร์สเตก'], oeschinensee: ['เออชิเนน', 'โอเอสชิเนน', 'oeschinen'], blausee: ['เบลาเซ', 'บลาวเซ'],
  grindelwald: ['กรินเดลวาลด์', 'กรินเดิลวัลด์', 'กรินเดลวัลด์'], 'kleine-scheidegg': ['ไคลเนอไชเดค', 'scheidegg'], wengen: ['เวงเงิน', 'เว็งเง็น'], interlaken: ['อินเทอร์ลาเคน', 'อินเตอร์ลาเคน'],
  lauterbrunnen: ['เลาเทอร์บรุนเนน', 'เลาเทอบรุนเนิน'], murren: ['มูร์เรน', 'มือเรน', 'murren'], allmendhubel: ['อัลเมนด์ฮูเบล'], 'bern-east': ['โรเซนการ์เทน', 'rosengarten'], gimmelwald: ['กิมเมลวาลด์', 'กิมเมลวัลด์', 'gimmelwald'], iseltwald: ['อิเซลท์วัลด์', 'อีเซลท์วาลด์', 'iseltwald'], sulwald: ['ซุลวัลด์', 'ซูลวาลด์', 'อิเซนฟลู', 'isenfluh', 'sulwald'], thun: ['ทูน เมือง', 'เมืองทูน', 'thun'], unterseen: ['อุนเทอร์เซน', 'unterseen'], 'luzern-town': ['ลูเซิร์น', 'ลูเซิน', 'lucerne', 'luzern'],
}
/** The place a question names, if any. */
export function townIn(q: string): string | undefined {
  const x = fold(q)
  return Object.keys(GUIDE).find((id) => id !== 'zermatt-transfer' && id !== 'riedweg' && [walkById(id)?.walk.title.split(' ')[0] ?? '', ...(TH[id] ?? [])].some((n) => n.length > 3 && n !== 'Kleine' && x.includes(fold(n))))
}

export const storiesOf = (id: string) => (walkById(id)?.walk.stops ?? []).map((s, i) => ({ s, i, key: `${id}:${i}`, story: STORIES[`${id}:${i}`] })).filter((x) => x.story)
export const thingsToDo = (id: string) => (GUIDE[id]?.do.length ?? 0) + (ACTIVITIES[id] ?? []).filter((a) => a.fit !== 'closed').length
