import type { Overlay } from './bus'
import type { Adjust } from './store'

/** A button under an answer. Plain data, so it survives in the saved chat. */
export interface Do { t: string; o?: NonNullable<Overlay>; to?: string; /** a change of today's plan: always asked for first */ adj?: { day: number; a: Adjust; say: string } }
/** An answer worked out inside the app: `text` in the card notation below, buttons, and what it was based on. */
export interface Reply { text: string; acts?: Do[]; used?: string[] }

/**
 * Answers are written in a tiny line notation that streams well and that any model can follow:
 *   # the answer in one line      @ 13:07 | a line with a time      > a question to ask next      anything else is text
 */
export interface Card { head: string; body: string[]; follow: string[] }
const strip = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1').trim()
export const timeRow = (line: string) => { const m = line.match(/^@\s*([^|]{1,18}?)\s*\|\s*(.+)$/); return m ? { k: m[1], v: m[2] } : null }
/** `lead`: an answer from the older rules has no mark on its first line; take a short one as the headline. */
export function parseCard(text: string, lead = false): Card {
  const out: Card = { head: '', body: [], follow: [] }
  for (const raw of text.split('\n')) {
    const line = strip(raw)
    if (!line || /^[-=|:\s]{3,}$/.test(line)) continue
    if (/^#+\s*\S/.test(line)) { const h = line.replace(/^#+\s*/, ''); if (!out.head && !out.body.length) out.head = h; else out.body.push(h) }
    else if (/^>\s*\S/.test(line)) { if (out.follow.length < 3) out.follow.push(line.replace(/^>\s*/, '')) }
    else out.body.push(line.replace(/^[-*]\s+/, '• '))
  }
  if (lead && !out.head && out.body.length > 1 && out.body[0].length <= 70 && !/^[•@]/.test(out.body[0])) out.head = out.body.shift()!.replace(/[:：]$/, '')
  return out
}
/** For reading aloud and for the model's memory of the talk: no marks, no suggestions. */
export const plain = (text: string) => { const c = parseCard(text); return [c.head, ...c.body.map((l) => { const r = timeRow(l); return r ? `${r.k} ${r.v}` : l })].filter(Boolean).join('\n') }
