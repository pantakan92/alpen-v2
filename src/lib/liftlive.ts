import { can } from './env'
import { hourNo } from './daylight'
import type { Board } from './weather'

/**
 * Is the Isenfluh–Sulwald cable car running? The operator marks it on the front page of its site with a picture:
 * one file for open, another for closed. The page can be read through the site's own open interface.
 * It is edited by hand, so a sudden stop in a storm may not be there yet: the wind and a phone call stand beside it.
 */
export type Mark = 'open' | 'closed' | 'unknown'
export interface LiftState { cable: Mark; sledge: Mark; stubli: Mark; /** the operator's own words, in German, when it has put up a notice */ notice?: string; /** last edit of the page, epoch */ edited: number | null; /** when we read it */ at: number }
export const LIFT_PAGE = 'https://isenfluh.ch/'
export const LIFT_TEL = '+41338552249'
export const LIFT_CAM = 'https://player.castr.com/live_0b5aabc0a2e811f1869863dcd3e73cbf'
const API = 'https://isenfluh.ch/wp-json/wp/v2/pages/9?_fields=modified_gmt,content'
const KEY = 'alpen:lift'

const text = (s: string) => s.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;|\u00a0/g, ' ').replace(/&#8211;|–/g, '-').replace(/\s+/g, ' ').trim()
/** number in the picture's file name → what it shows (looked at one by one, 30 Dec 2026) */
const PIC: Record<string, Mark> = { '1': 'open', '2': 'closed', '3': 'open', '4': 'closed', '5': 'closed', '6': 'open' }

export function readLift(html: string, edited: string | undefined, at: number): LiftState {
  // sections that the site hides (last season's) are still in the page: leave them out
  const shown = html.split(/(?=<div class="elementor-element [^"]*\be-parent\b)/).filter((s) => !/^<div class="[^"]*elementor-hidden-mobile/.test(s))
  const boxes = shown.flatMap((s) => [...s.matchAll(/elementor-image-box-img">(?:<a[^>]*>)?<img[^>]*?\ssrc="([^"]+)"[\s\S]*?elementor-image-box-title">([\s\S]*?)<\/h3>/g)].map((m) => ({ pic: m[1].match(/\/(\d+)-scaled/)?.[1] ?? '', title: text(m[2]) })))
  const mark = (re: RegExp, pics: string[]): Mark => { const b = boxes.find((x) => re.test(x.title) && pics.includes(x.pic)); return b ? PIC[b.pic] : 'unknown' }
  const info = shown.find((s) => />\s*Betriebsinformation\s*</.test(s))
  const notice = info && [...info.matchAll(/elementor-heading-title[^>]*>([\s\S]*?)<\/h\d>/g)].map((m) => text(m[1])).filter((x) => x && x !== 'Betriebsinformation').join(' ')
  const ms = edited ? Date.parse(`${edited}Z`) : NaN
  return { cable: mark(/^Luftseilbahn/, ['5', '6']), sledge: mark(/^Sulwald - Isenfluh/, ['3', '4']), stubli: mark(/^Sulwald Stübli/, ['1', '2']), ...(notice ? { notice: notice.slice(0, 300) } : {}), edited: Number.isFinite(ms) ? ms : null, at }
}

export interface LiftSay { tone: 'ok' | 'warn' | 'stop' | 'none'; head: string; sub: string }
export const WINDY = 60
/** What to do with it. Open on the page and calm is "open"; open on the page in a gale is "ring first". */
export function sayLift(s: LiftState | null, gust: number | null): LiftSay {
  const wind = gust == null ? '' : `ลมกระโชกช่วงบ่ายราว ${gust} กม./ชม.`
  if (!s || s.cable === 'unknown') return { tone: gust != null && gust >= WINDY ? 'warn' : 'none', head: 'อ่านสถานะจากเว็บไม่ได้', sub: `${wind ? `${wind} · ` : ''}โทรถามก่อนขึ้นรถไปทางนั้น` }
  if (s.cable === 'closed') return { tone: 'stop', head: 'กระเช้า Sulwald ปิด', sub: 'อย่าเพิ่งขึ้นรถไป Isenfluh ใช้แผน Brienz แทน' }
  if (s.notice) return { tone: 'warn', head: 'กระเช้าเปิด แต่มีประกาศ', sub: 'อ่านประกาศด้านล่าง แล้วโทรถาม' }
  if (gust != null && gust >= WINDY) return { tone: 'warn', head: 'เว็บบอกว่าเปิด แต่ลมแรง', sub: `${wind} กระเช้าอาจหยุดกะทันหัน โทรถามก่อนไป` }
  return { tone: 'ok', head: 'กระเช้า Sulwald เปิด', sub: wind || 'ยังไม่มีพยากรณ์ลมชุดใหม่ โทรถามก่อนไป' }
}
/** strongest gust forecast at Sulwald while we would be up there */
export function gustAt(b: Board, date: string, now = Date.now()): number | null {
  // wind from an old download says nothing about a storm on its way
  if (b.source === 'bundled' || now - b.at > 12 * 3600_000) return null
  const g = (b.hours?.Sulwald?.[date] ?? []).filter((h) => hourNo(h) >= 12 && hourNo(h) <= 15).flatMap((h) => h.gust ?? [])
  return g.length ? Math.round(Math.max(...g)) : null
}

export function lastLift(): LiftState | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as LiftState | null } catch { return null }
}
/** Ask the site. Null when it does not answer; what was read before stays on screen with its time. */
export async function fetchLift(): Promise<LiftState | null> {
  if (!can.net || navigator.onLine === false) return null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12_000)
  try {
    const res = await fetch(`${API}&_=${Math.floor(Date.now() / 60_000)}`, { signal: ctrl.signal, cache: 'no-store' })
    if (!res.ok) return null
    const j = (await res.json()) as { modified_gmt?: string; content?: { rendered?: string } }
    const s = readLift(j.content?.rendered ?? '', j.modified_gmt, Date.now())
    try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode */ }
    return s
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
