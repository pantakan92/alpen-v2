import { useEffect } from 'react'

interface Lock { release(): Promise<void> }
type Nav = { wakeLock?: { request(t: 'screen'): Promise<Lock> } }

/** Keep the screen lit while `on`. The phone drops the lock whenever the app goes to the background, so ask again on return. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on) return
    let lock: Lock | null = null
    let dead = false
    const ask = () => {
      if (document.visibilityState !== 'visible') return
      void (navigator as Navigator & Nav).wakeLock?.request('screen').then((l) => { if (dead) void l.release().catch(() => {}); else lock = l }).catch(() => {})
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => { dead = true; document.removeEventListener('visibilitychange', ask); void lock?.release().catch(() => {}) }
  }, [on])
}
