import type { Day, LatLng } from '../data'
import { DAY_RIDES, LAST_RIDES } from '../data/lastrides'
import { TOWNS, type Town } from '../data/near'
import { stayById } from '../data/places'
import { servicesFor } from './days'
import { timedEvents } from './engine'
import { distance, walkMinutes } from './geo'
import type { State } from './store'
import { addDays, zEpoch } from './time'
import { townOf } from './near'

/** Where to catch the ride home from each town: the timetable's name for the stop, and what comes before it. */
const FROM: Record<string, { stop: string; pre?: string }> = {
  zrh: { stop: 'Zürich Flughafen' }, bern: { stop: 'Bern' }, zermatt: { stop: 'Zermatt' }, gornergrat: { stop: 'Gornergrat' }, riffelberg: { stop: 'Riffelberg' },
  zhb: { stop: 'Zürich HB' }, basel: { stop: 'Basel SBB' }, colmar: { stop: 'Colmar' }, eguisheim: { stop: 'Colmar', pre: 'เรียกแท็กซี่ไปสถานี Colmar ก่อน ราว 20 นาที' },
  spiez: { stop: 'Spiez' }, kandersteg: { stop: 'Kandersteg' }, oeschinensee: { stop: 'Kandersteg', pre: 'ลงกระเช้าก่อน รอบสุดท้ายราว 17:00 แล้วเดินไปสถานี Kandersteg เผื่อรวมราว 1 ชม.' }, blausee: { stop: 'Blausee BE' },
  west: { stop: 'Interlaken West' }, ost: { stop: 'Interlaken Ost' }, grindelwald: { stop: 'Grindelwald' }, scheidegg: { stop: 'Kleine Scheidegg' }, wengen: { stop: 'Wengen' }, lauterbrunnen: { stop: 'Lauterbrunnen' },
  murren: { stop: 'Mürren BLM' }, gimmelwald: { stop: 'Gimmelwald' }, isenfluh: { stop: 'Isenfluh, Dorf' }, thun: { stop: 'Thun' }, luzern: { stop: 'Luzern' }, iseltwald: { stop: 'Iseltwald, Dorfplatz' },
}
/** Minutes to allow from places that need a taxi or a gondola before the first stop. */
const LEAD: Record<string, number> = { eguisheim: 30, oeschinensee: 60 }
/** Stops that are not at the middle of their town. */
const STOP_AT: Record<string, LatLng> = { colmar: { lat: 48.07266, lng: 7.3465 }, murren: { lat: 46.56381, lng: 7.89727 }, blausee: { lat: 46.53431, lng: 7.66825 } }
export const stopOf = (t: Town) => FROM[t.id].stop

/** Bags wait somewhere on moving days: dropped at one step of the plan, collected at another. `tag` is how the place is written in our own list. */
const BAGS: Record<number, { town: string; tag: string; drop: string; pick: string; end?: boolean }[]> = {
  1: [{ town: 'bern', tag: 'bern', drop: 'd1-drop', pick: 'd1-home', end: true }],
  2: [{ town: 'zermatt', tag: 'zermatt', drop: 'd4-bags', pick: 'd2-meet' }], 7: [{ town: 'luzern', tag: 'luzern', drop: 'd7-lock', pick: 'd7-lug', end: true }, { town: 'zhb', tag: 'zürich', drop: 'd7-zlock', pick: 'd7-zlug', end: true }],
}
type Plan = Pick<State, 'done' | 'board' | 'planB' | 'adjust' | 'luggage'>
export interface BagStop { town: Town; stop: string; /** still before the planned pick-up, or written down as not collected */ sure: boolean; noted: boolean }
export function bagStop(day: Day, now: number, st: Plan): BagStop | null {
  const evs = timedEvents(day, st)
  // on the first day the bags are dropped twice: the last place we left them is the one that counts
  const b = (BAGS[day.cid ?? day.n] ?? []).filter((x) => { const d = evs.find((e) => e.id === x.drop); return d && evs.some((e) => e.id === x.pick) && now >= d.s }).at(-1)
  if (!b) return null
  const pick = evs.find((e) => e.id === b.pick)!
  const town = TOWNS.find((t) => t.id === b.town)!
  const pickAt = b.end ? pick.e : pick.s
  const mine = st.luggage.filter((l) => l.place.toLowerCase().includes(b.tag))
  const noted = mine.some((l) => !l.collected)
  if (mine.some((l) => l.collected) && !noted) return null
  return { town, stop: stopOf(town), sure: noted || now < pickAt, noted }
}

export interface Ride { dep: number; depHM: string; arr: number; arrHM: string; changes: number | null; line: string; to?: string }
const ms = (date: string, t: string) => zEpoch(t.endsWith('+') ? addDays(date, 1) : date, t.replace('+', ''))

/** The last services back to tonight's bed that were saved from the timetable. */
export function lastRides(date: string, stop: string): Ride[] {
  return (LAST_RIDES[date]?.[stop] ?? []).map(([d, a, c, l]) => ({ dep: ms(date, d), depHM: d.replace('+', ''), arr: ms(date, a), arrHM: a.replace('+', ''), changes: c, line: l }))
}
/** Daytime rides home saved from the timetable; `to` is told apart when the ride ends elsewhere than asked. */
function dayRides(date: string, stop: string, to: string): Ride[] {
  return (DAY_RIDES[date]?.[stop] ?? []).flatMap(([end, line, changes, times]) => times.split(' ').map((x): Ride => {
    const [d, a] = x.split('-')
    return { dep: zEpoch(date, d), depHM: d, arr: zEpoch(date, a), arrHM: a, changes, line, ...(end !== to ? { to: end } : {}) }
  }))
}
/** Rides already in the plan data that head home from here. */
const HOMEWARD: Record<number, string[]> = { 1: ['d1-home'], 2: ['d2-t6'], 3: ['d3-t3'], 4: ['d4-home'], 5: ['d5-t4'], 6: ['d6-b2', 'd6-t3'], 7: ['d7-air'] }
const SAME: Record<string, string> = { Blausee: 'Blausee BE', Mürren: 'Mürren BLM' }
function planRides(day: Day, stop: string, to: string): Ride[] {
  return (HOMEWARD[day.cid ?? day.n] ?? []).flatMap((id) => {
    const e = day.events.find((x) => x.id === id)
    if (!e || (SAME[e.from ?? ''] ?? e.from) !== stop) return []
    return servicesFor(id).map((s): Ride => ({ dep: zEpoch(day.date, s[0]), depHM: s[0], arr: zEpoch(day.date, s[1]), arrHM: s[1], changes: null, line: s[2], ...(e.to !== to ? { to: e.to } : {}) }))
  })
}

export interface HomePlan {
  goal: 'stay' | 'airport'
  /** the stop to ride to in the end */
  to: string
  town?: Town
  /** the stop to leave from, when we know the town */
  from?: string
  pre?: string
  /** earliest moment a ride can be caught, given the way to the stop */
  ready: number
  /** close enough to walk to the bed */
  walk?: { m: number; min: number; /** walking is the way to go */ best: boolean }
  bag?: BagStop
  /** first leg ends here: the bags, or the goal itself */
  first: string
  saved: Ride[]
  last: Ride[]
  /** the first saved ride really is the next one, not just the next one we wrote down */
  dense: boolean
  /** last services onward from the bags */
  lastAfterBag: Ride[]
}
/** At the airport by 17:00 is comfortable; after 17:35 the check-in is at risk. */
export const AIRPORT_BY = '17:00'
export const AIRPORT_LAST = '17:35'

export function homePlan(day: Day, at: LatLng, now: number, st: Plan): HomePlan {
  const cid = day.cid ?? day.n
  const stay = stayById(day.stayId)
  const goal = cid === 7 ? 'airport' : 'stay'
  const to = goal === 'airport' ? 'Zürich Flughafen' : stay.station
  const town = townOf(at)
  const from = town ? stopOf(town) : undefined
  // already in the town we sleep in: a locker far behind is worth a line only when it is still on our own list
  const arrived = !!from && from === to
  // still in Luzern when the plan has us in Zürich: the bags never got there
  const seen = bagStop(day, now, st), found = seen?.town.id === 'zhb' && town?.id === 'luzern' ? null : seen
  const here = !!found && town?.id === found.town.id
  const bag = !found || (arrived && !here && !found.noted) || (here && !found.sure) ? undefined : arrived && !here ? { ...found, sure: false } : found
  const first = bag?.sure && !here ? bag.stop : to
  const m = distance(at, stay)
  const walkHome = goal === 'stay' && (m < 900 || (arrived && m < 2500))
  const toStop = town ? walkMinutes(distance(at, STOP_AT[town.id] ?? town)) : 0
  const lead = town ? LEAD[town.id] ?? (toStop > 2 ? toStop : 0) : 0
  // opening the locker and getting to the platform takes a while
  const ready = now + (here && found?.sure ? Math.max(lead, 15) : lead) * 60000
  const pre = town && (FROM[town.id].pre ?? (toStop > 3 ? `เดินไป ${stopOf(town)} ราว ${toStop} นาที` : undefined))
  const saved = from && from !== first ? [...dayRides(day.date, from, first), ...planRides(day, from, first), ...lastRides(day.date, from).map((r) => (first === to ? r : { ...r, to }))].filter((r) => r.dep >= ready).sort((a, b) => a.dep - b.dep) : []
  const list = saved.filter((r, i) => saved.findIndex((x) => x.depHM === r.depHM) === i)
  return {
    dense: !!list[0] && list[0].dep - ready < 75 * 60000, saved: list,
    goal, to, town, from, first, ready, bag, ...(pre ? { pre } : {}),
    ...(goal === 'stay' && m < 2500 ? { walk: { m, min: walkMinutes(m), best: walkHome } } : {}),
    last: from ? lastRides(day.date, from).filter((r) => r.dep >= ready) : [],
    lastAfterBag: bag && !here && bag.stop !== to ? lastRides(day.date, bag.stop) : [],
  }
}
