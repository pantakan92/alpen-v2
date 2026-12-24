import type { Day } from '../data'
import { REGIONS } from '../data/regions'
import type { NearKind } from '../data/near'
import { days, servicesFor } from './days'
import { tripStatus } from './engine'
import { hereNow, homeAnswer, nearAnswer } from './ask'
import { plain, type Do } from './reply'
import { fetchTrips, REASON_TH } from './sbb'
import { measured, regionOf, skyAt } from './skysay'
import { getState } from './store'
import { fmtClock, zParts } from './time'
import { toTHB } from './money'
import { whatIf } from './whatif'

/**
 * What the assistant can look up or work out inside the app while it answers. Same list for every provider.
 * Nothing here changes the plan: a tool may only prepare a button, and the person presses it.
 */
interface Tool { name: string; description: string; parameters: { type: 'object'; properties: Record<string, unknown>; required?: string[] } }
const DAY = { type: 'integer', minimum: 1, maximum: 7, description: 'trip day 1-7; leave out for the day being discussed' }
export const TOOLS: Tool[] = [
  { name: 'live_trains', description: 'Real departures and changes between any two stops in Switzerland (trains, buses, boats, cable cars), with platforms and delays. Also for a trip that is not in the plan.', parameters: { type: 'object', properties: { from: { type: 'string', description: 'stop name in the local language, e.g. Zermatt, Mürren BLM' }, to: { type: 'string' }, date: { type: 'string', description: 'YYYY-MM-DD, default today' }, time: { type: 'string', description: 'HH:MM Swiss time, default now' } }, required: ['from', 'to'] } },
  { name: 'sky', description: 'Forecast for a viewpoint or town on a trip day: score, chance of standing in cloud at each height we visit, visibility (how far one can see, and whether the summit shows at that distance), how sure it is. Use for any question about fog, visibility, cloud, view or which place is clear.', parameters: { type: 'object', properties: { day: DAY, region: { type: 'string', enum: REGIONS.map((r) => r.id), description: 'leave out for the place planned that day' } } } },
  { name: 'measured_now', description: 'What the MeteoSwiss mountain stations near a place measure right now: in cloud or not, sun, temperature, gusts. Only for "now".', parameters: { type: 'object', properties: { region: { type: 'string', enum: REGIONS.map((r) => r.id) } }, required: ['region'] } },
  { name: 'nearby', description: 'Saved toilets, warm seats, food, supermarkets or lockers, nearest first with walking time.', parameters: { type: 'object', properties: { kind: { type: 'string', enum: ['wc', 'warm', 'food', 'shop', 'locker'] }, town: { type: 'string', description: 'town name if not where we are now' }, day: DAY }, required: ['kind'] } },
  { name: 'if_late', description: 'Recalculate the rest of a day if the group stays longer or runs late at a stop: which departures change, what is shortened. ALWAYS use this for "can we still make it" or "can we stay longer"; never work it out yourself.', parameters: { type: 'object', properties: { minutes: { type: 'integer' }, stop: { type: 'string', description: 'stop where the time is lost, e.g. Gornergrat; leave out for where we are now' }, day: DAY }, required: ['minutes'] } },
  { name: 'way_home', description: "The way back to tonight's bed from here: next rides and the last one.", parameters: { type: 'object', properties: { day: DAY } } },
  { name: 'spending', description: 'Expenses the group has written down, per day and in total.', parameters: { type: 'object', properties: {} } },
]
export const WEB_TOOL: Tool = { name: 'search_web', description: 'Search the web for things that change or are not in the trip data: opening hours today, closures, events, news, general facts you are unsure of.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } }

/** Shown while a tool works, and under the answer as what it was based on. */
export const TOOL_TH: Record<string, [string, string]> = {
  live_trains: ['กำลังดูรถสด', 'รถสด SBB'], sky: ['กำลังดูเมฆแต่ละความสูง', 'พยากรณ์'], measured_now: ['กำลังดูค่าวัดจากสถานี', 'สถานีวัด MeteoSwiss'], nearby: ['กำลังหาที่ใกล้สุด', 'สถานที่ที่บันทึกไว้'],
  if_late: ['กำลังคำนวณแผนใหม่', 'แผนและตารางรถที่บันทึกไว้'], way_home: ['กำลังหาทางกลับ', 'ตารางรถที่บันทึกไว้'], spending: ['กำลังดูรายจ่าย', 'รายจ่ายที่จดไว้'], search_web: ['กำลังค้นเว็บ', 'ค้นเว็บ'],
}

/** What one answer collected on its way. */
export interface Trail { acts: Do[]; used: string[]; sources: { url: string; title: string }[] }
export const newTrail = (): Trail => ({ acts: [], used: [], sources: [] })
const addAct = (t: Trail, ...a: Do[]) => { for (const x of a) if (!t.acts.some((y) => y.t === x.t)) t.acts.push(x) }

export async function runTool(name: string, raw: unknown, ctx: { now: number; about?: number; web?: (q: string, t: Trail) => Promise<string> }, trail: Trail): Promise<string> {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const str = (k: string) => (typeof a[k] === 'string' ? (a[k] as string).trim().slice(0, 80) : '')
  const st = tripStatus(ctx.now), all = days(), today = st.day
  const n = Number(a.day)
  const day: Day = all[(n >= 1 && n <= 7 ? Math.round(n) : ctx.about ?? today?.n ?? 1) - 1]
  const region = REGIONS.find((r) => r.id === str('region'))
  const mark = () => { const u = TOOL_TH[name]?.[1]; if (u && !trail.used.includes(u)) trail.used.push(u) }
  try {
    switch (name) {
      case 'live_trains': {
        const [from, to] = [str('from'), str('to')]
        if (!from || !to) return 'Need both from and to.'
        const z = zParts(ctx.now)
        const date = /^\d{4}-\d\d-\d\d$/.test(str('date')) ? str('date') : z.date
        const time = /^\d\d:\d\d$/.test(str('time')) ? str('time') : fmtClock(ctx.now)
        addAct(trail, { t: 'ค้นรถสด', to: 'guide/live' })
        const r = await fetchTrips(from, to, date, time)
        if (r.ok && r.data.length) { mark(); return `Live timetable ${from} → ${to}, ${date} from ${time}:\n${r.data.slice(0, 5).map((c) => `${c.depHM}${c.delay ? ` (+${c.delay} min)` : ''}${c.platform ? ` platform ${c.platform}` : ''} arrives ${c.arrHM ?? '?'}, ${c.legs.map((l) => (l.line === 'เดิน' ? 'walk' : `${l.line} ${l.from} ${l.dep}→${l.to} ${l.arr}${l.pl ? ` pl.${l.pl}` : ''}`)).join('; ')}`).join('\n')}` }
        // no live answer: the saved timetable of that date, if the leg is one of ours
        const low = (x: string) => x.toLowerCase()
        const ev = all.filter((d) => d.date === date).flatMap((d) => d.events).find((e) => e.depart && e.from && e.to && low(from).startsWith(low(e.from).slice(0, 6)) && low(to).startsWith(low(e.to).slice(0, 6)))
        const saved = ev ? servicesFor(ev.id).filter((x) => x[0] >= time).slice(0, 5) : []
        const why = r.ok ? 'no connection found' : REASON_TH[r.reason]
        if (saved.length) { trail.used.push('ตารางรถที่บันทึกไว้'); return `LIVE DATA NOT AVAILABLE (${why}). Saved timetable, say that it is not live: ${saved.map((x) => `${x[0]}→${x[1]} ${x[2]}`).join(', ')}` }
        return `Not available (${why}). Tell the user to check the SBB app; do not guess times.`
      }
      case 'sky': {
        const r = region ?? regionOf(day)
        const x = r && skyAt(day.date, r.id, ctx.now)
        if (!x) return 'No forecast for that.'
        mark(); addAct(trail, ...(x.acts ?? []))
        return `${plain(x.text)}\n(65+ = good chance, 40-64 = coin toss, below 40 = probably closed. This is a forecast, not an observation.)`
      }
      case 'measured_now': {
        const r = region ?? regionOf(day)
        if (!r) return 'Unknown place.'
        const x = await measured(r.id)
        if (!/^No/.test(x)) mark()
        if (r.cams?.length) addAct(trail, { t: 'ดูกล้องสด', o: { kind: 'webcams', ids: r.cams } })
        return x
      }
      case 'nearby': {
        const kind = str('kind') as NearKind
        if (!['wc', 'warm', 'food', 'shop', 'locker'].includes(kind)) return 'Unknown kind.'
        mark(); addAct(trail, { t: 'ดูรอบตัวฉัน', o: { kind: 'near', what: kind, day: day.n } })
        return nearAnswer(kind, str('town').toLowerCase(), day, today, ctx.now, getState().settings.aiLocation)
      }
      case 'if_late': {
        const min = Number(a.minutes)
        if (!Number.isFinite(min) || min <= 0) return 'minutes must be a positive number.'
        const x = whatIf(day, ctx.now, min, str('stop'))
        mark(); addAct(trail, ...(x.acts ?? []))
        return `${plain(x.text)}\nThe plan is NOT changed. ${x.acts?.some((y) => y.adj) ? 'A button to apply this is shown under your answer.' : ''}`
      }
      case 'way_home': { mark(); addAct(trail, { t: 'ดูรอบรถกลับจริง', o: { kind: 'home', day: day.n } }); return homeAnswer(day, today, ctx.now, getState().settings.aiLocation) }
      case 'spending': {
        const list = getState().expenses
        mark(); addAct(trail, { t: 'เปิดค่าใช้จ่าย', to: 'guide/expenses' })
        return list.length ? `${all.map((d) => { const x = list.filter((e) => e.day === d.n); return x.length ? `Day ${d.n}: ${Math.round(x.reduce((s, e) => s + toTHB(e.amount, e.cur), 0))} THB (${x.map((e) => `${e.note || e.cat} ${e.amount} ${e.cur}`).join(', ')})` : '' }).filter(Boolean).join('\n')}\nTotal ${Math.round(list.reduce((s, e) => s + toTHB(e.amount, e.cur), 0))} THB` : 'Nothing written down yet.'
      }
      case 'search_web': { const q = str('query'); if (!q || !ctx.web) return 'Web search is off.'; const x = await ctx.web(q, trail); mark(); return x }
      default: return `Unknown tool ${name}.`
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e
    return 'The lookup failed. Say that it could not be checked.'
  }
}
export { hereNow }
