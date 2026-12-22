import { useEffect, useSyncExternalStore } from 'react'
import { useStore } from './store'

const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null
const root = typeof document !== 'undefined' ? document.documentElement : null

function subscribe(f: () => void) {
  mq?.addEventListener('change', f)
  // inside Claude the viewer's own light/dark switch is a data-theme attribute on the page
  const mo = root ? new MutationObserver(f) : null
  mo?.observe(root!, { attributes: true, attributeFilter: ['data-theme'] })
  return () => {
    mq?.removeEventListener('change', f)
    mo?.disconnect()
  }
}
const systemDark = () => {
  const host = root?.dataset.theme
  return host === 'dark' ? true : host === 'light' ? false : !!mq?.matches
}

/** true when the UI should render dark. */
export function useTheme(): boolean {
  const theme = useStore((s) => s.settings.theme)
  const sys = useSyncExternalStore(subscribe, systemDark)
  return theme === 'dark' || (theme === 'auto' && sys)
}

/** Applies theme + text-size classes on <html>. Call once in App. */
export function useApplyTheme() {
  const dark = useTheme()
  const large = useStore((s) => s.settings.large)
  useEffect(() => {
    root?.classList.toggle('dark', dark)
    root?.classList.toggle('large', large)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#07171A' : '#F3F7F7')
  }, [dark, large])
  return dark
}
