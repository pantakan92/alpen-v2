import { can } from './env'
import { getState } from './store'

/** Two soft notes, generated on the fly so it works offline. Browsers allow sound only after the first tap. */
let ctx: AudioContext | null = null
export function chime() {
  if (getState().settings.chime === false) return
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    const t = ctx.currentTime
    ;[784, 1046].forEach((f, i) => {
      const o = ctx!.createOscillator()
      const g = ctx!.createGain()
      o.frequency.value = f
      o.type = 'sine'
      g.gain.setValueAtTime(0, t + i * 0.22)
      g.gain.linearRampToValueAtTime(0.18, t + i * 0.22 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.22 + 0.7)
      o.connect(g).connect(ctx!.destination)
      o.start(t + i * 0.22)
      o.stop(t + i * 0.22 + 0.75)
    })
  } catch { /* no audio */ }
}

/** System notification. Android Chrome refuses `new Notification()`, so the service worker shows it when there is one. */
export async function notify(title: string, body: string, tag: string): Promise<boolean> {
  if (!can.notify || Notification.permission !== 'granted') return false
  const opt = { body, tag, icon: './icons/icon-192.png', badge: './icons/icon-192.png', data: { url: './#today' } }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) {
      await reg.showNotification(title, opt)
      return true
    }
  } catch { /* fall through */ }
  try {
    const n = new Notification(title, opt)
    n.onclick = () => { window.focus(); n.close() }
    return true
  } catch {
    return false
  }
}
