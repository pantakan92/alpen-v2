import { useSyncExternalStore } from 'react'

/** Hash routes use '--' between segments (e.g. #day--2, #kit--expenses): plain ASCII names that
 *  survive hosts which only pass simple #names. Legacy '#/day/2' links are still understood. */
function current() {
  let h = location.hash.replace(/^#\/?/, '')
  try {
    h = decodeURIComponent(h)
  } catch {
    h = ''
  }
  return h || 'today'
}
function subscribe(f: () => void) {
  window.addEventListener('hashchange', f)
  return () => window.removeEventListener('hashchange', f)
}
export function useRoute(): string[] {
  const r = useSyncExternalStore(subscribe, current)
  return r.split(/--|\//).filter(Boolean)
}
export const toHash = (path: string) => '#' + path.split('/').filter(Boolean).join('--')

/** How many in-app screens deep we are, so "back" never leaves the app. */
let depth = 0
/** Scroll position of each screen, restored when coming back to it. */
const scrolls = new Map<string, number>()
let restore = false

interface Mark { alpen?: number; layer?: number }
/** History writes throw in some embedded frames: fall back to plain hash links there. */
function write(kind: 'push' | 'replace', state: Mark, hash?: string) {
  try {
    history[kind === 'push' ? 'pushState' : 'replaceState'](state, '', hash)
    return true
  } catch {
    if (hash && hash !== location.hash) location.hash = hash
    return false
  }
}
const mark = () => (history.state ?? {}) as Mark

export function go(path: string, replace = false) {
  const h = toHash(path)
  scrolls.set(current(), window.scrollY)
  // an open sheet owns the newest history entry: put the new screen in its place
  const over = mark().layer != null
  stay()
  // whatever sheet is open closes with the move
  for (const l of layers.splice(0)) l.close()
  if (!replace && !over) depth++
  if (h === location.hash) {
    if (over) history.back()
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  const state: Mark = { alpen: depth }
  if (replace || over) {
    if (over && !replace) depth++
    write('replace', { alpen: depth }, h)
  } else write('push', state, h)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  window.scrollTo({ top: 0 })
}

export function back(fallback = 'today') {
  if (depth > 0 && mark().alpen) {
    restore = true
    history.back()
  } else go(fallback, true)
}

/* ---------- layers: sheets and full-screen cards close with the phone's Back button ---------- */
let layerSeq = 0
/** A closed layer's history entry is dropped a moment later, so a sheet that opens in its place can take it over. */
let leaving = 0
const stay = () => { if (!leaving) return false; window.clearTimeout(leaving); leaving = 0; return true }
const layers: { id: number; close: () => void }[] = []

/** Call when a sheet opens; the returned function must be called when it closes for any reason. */
export function pushLayer(close: () => void): () => void {
  const id = ++layerSeq
  layers.push({ id, close })
  write(stay() ? 'replace' : 'push', { ...mark(), layer: id })
  return () => {
    const i = layers.findIndex((l) => l.id === id)
    if (i < 0) return
    layers.splice(i, 1)
    if (mark().layer === id) leaving = window.setTimeout(() => { leaving = 0; history.back() }, 0)
  }
}

if (typeof window !== 'undefined' && typeof history !== 'undefined') {
  window.addEventListener('popstate', () => {
    const here = mark().layer ?? 0
    while (layers.length && layers[layers.length - 1].id > here) layers.pop()!.close()
    // the entry of a sheet that is no longer open: step over it
    if (here && !layers.some((l) => l.id === here)) return history.back()
    const d = mark().alpen ?? 0
    if (d < depth) restore = true
    depth = d
    if (restore) {
      restore = false
      const y = scrolls.get(current()) ?? 0
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: y })))
    }
  })
}
