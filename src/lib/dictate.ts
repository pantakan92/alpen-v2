/** Speak instead of typing: the phone's own speech recognition, in Thai. Used with gloves on, so silence sends the question. */
interface Rec { lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
const Kind = typeof window === 'undefined' ? undefined : ((window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => Rec) | undefined
export const canListen = !!Kind
const WHY: Record<string, string> = {
  'not-allowed': 'ยังไม่ได้อนุญาตไมค์ ใช้ปุ่มไมค์บนแป้นพิมพ์แทนได้', 'service-not-allowed': 'เครื่องนี้ไม่ให้ใช้ไมค์ในแอป ใช้ปุ่มไมค์บนแป้นพิมพ์แทนได้',
  network: 'ฟังไม่ได้เพราะไม่มีเน็ต พิมพ์แทนได้', 'no-speech': 'ไม่ได้ยินเสียง ลองพูดใหม่ใกล้ ๆ', 'audio-capture': 'ใช้ไมค์ไม่ได้ พิมพ์แทนได้',
}
/** Start listening. Returns a function that stops and keeps what was heard. */
export function listen(o: { onText: (t: string) => void; onEnd: (heard: string, err?: string) => void }): (() => void) | null {
  if (!Kind) return null
  const r = new Kind()
  let heard = '', err: string | undefined, over = false
  const finish = () => { if (over) return; over = true; clearTimeout(limit); o.onEnd(heard.trim(), heard.trim() ? undefined : err ?? WHY['no-speech']) }
  const limit = setTimeout(() => { try { r.stop() } catch { finish() } }, 20_000)
  r.lang = 'th-TH'
  r.interimResults = true
  r.continuous = false
  r.maxAlternatives = 1
  r.onresult = (e) => { heard = Array.from(e.results, (x) => x[0]?.transcript ?? '').join(''); o.onText(heard) }
  r.onerror = (e) => { err = WHY[e.error] ?? 'ฟังไม่ได้ พิมพ์แทนได้' }
  r.onend = finish
  try { r.start() } catch { clearTimeout(limit); return null }
  return () => { try { r.stop() } catch { finish() } }
}
