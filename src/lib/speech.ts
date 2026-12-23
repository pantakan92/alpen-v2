import { useSyncExternalStore } from 'react'

/**
 * Read-aloud with one voice at a time for the whole app.
 * Long texts are spoken sentence by sentence: Chrome silently stops a single utterance after about 15 seconds.
 */
export type Lang = 'th-TH' | 'de-CH' | 'de-DE' | 'fr-FR' | 'en-GB'

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let voices: SpeechSynthesisVoice[] = []
const readVoices = () => { voices = synth?.getVoices() ?? [] }
if (synth) {
  readVoices()
  synth.addEventListener?.('voiceschanged', readVoices)
}

let playing: string | null = null
let run = 0
/** Phones stay silent until the page has been touched once. What could not be read is kept, so one tap can start it. */
let held: { text: string; lang: Lang; id: string } | null = null
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export const canSpeak = () => !!synth
export const hasVoice = (lang: string) => voices.some((v) => v.lang.replace('_', '-').startsWith(lang.slice(0, 2)))

/** Split into pieces of a comfortable length at spaces and punctuation (Thai has few full stops). */
export function pieces(text: string, max = 140): string[] {
  const out: string[] = []
  let cur = ''
  for (const w of text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?·…])\s|\s/)) {
    if (cur && cur.length + w.length + 1 > max) {
      out.push(cur)
      cur = w
    } else cur = cur ? `${cur} ${w}` : w
  }
  if (cur) out.push(cur)
  return out
}

export function speak(text: string, lang: Lang = 'th-TH', onEnd?: () => void, id = 'say'): boolean {
  if (!synth || !text.trim()) return false
  const mine = ++run
  synth.cancel()
  held = null
  let begun = false
  const base = lang.slice(0, 2)
  const voice = voices.find((v) => v.lang.replace('_', '-') === lang) ?? voices.find((v) => v.lang.startsWith(base))
  const parts = pieces(text)
  playing = id
  emit()
  const finish = () => {
    if (mine !== run) return
    playing = null
    emit()
    onEnd?.()
  }
  const hold = () => {
    if (mine !== run || begun) return
    run++
    synth.cancel()
    playing = null
    held = { text, lang, id }
    emit()
  }
  const next = (i: number) => {
    if (mine !== run) return
    if (i >= parts.length) return finish()
    const u = new SpeechSynthesisUtterance(parts[i])
    u.lang = lang
    if (voice) u.voice = voice
    u.rate = base === 'th' ? 1 : 0.85
    u.onstart = () => { begun = true }
    u.onend = () => { begun = true; next(i + 1) }
    u.onerror = (e) => (e.error === 'not-allowed' ? hold() : finish())
    synth.speak(u)
  }
  next(0)
  setTimeout(hold, 4000)
  return true
}

export function stopSpeak() {
  run++
  synth?.cancel()
  if (playing || held) {
    playing = null
    held = null
    emit()
  }
}

/** Unlock speech for later: must run inside a touch. Silent, and never cuts what is being read. */
export function prime() {
  if (!synth || playing || synth.speaking) return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  synth.speak(u)
}
export const nowPlaying = () => playing
export const useHeld = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => held)
export const playHeld = () => { if (held) speak(held.text, held.lang, undefined, held.id) }

/** id of what is being read right now, so every button can show play or stop correctly. */
export function usePlaying(): string | null {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => playing)
}
