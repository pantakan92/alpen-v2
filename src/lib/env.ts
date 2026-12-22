/** Where the app is running, and what that place allows. One source of truth so screens never offer a button that cannot work. */
export const inFrame = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()

interface ClaudeHost { use(name: string): Promise<unknown> }
const host = (): ClaudeHost | undefined => (globalThis as { claude?: ClaudeHost }).claude

/** Running as a preview inside Claude: no GPS, no outside network, no service worker. */
export const isPreview = typeof window !== 'undefined' && inFrame && !!host()

/** Resolves a platform capability, or null when this place does not offer it. */
export async function capability<T>(name: string): Promise<T | null> {
  try {
    return ((await host()?.use(name)) as T) ?? null
  } catch {
    return null
  }
}

export const can = {
  geo: !isPreview && typeof navigator !== 'undefined' && 'geolocation' in navigator,
  net: !isPreview,
  notify: !isPreview && typeof window !== 'undefined' && 'Notification' in window,
}
