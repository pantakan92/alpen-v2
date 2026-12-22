/** Browser storage that never throws (private mode and sandboxed frames can block it). */
function wrap(get: () => Storage) {
  return {
    get(k: string): string | null {
      try { return get().getItem(k) } catch { return null }
    },
    set(k: string, v: string): boolean {
      try { get().setItem(k, v); return true } catch { return false }
    },
    del(k: string) {
      try { get().removeItem(k) } catch { /* blocked */ }
    },
  }
}
export const local = wrap(() => localStorage)
export const session = wrap(() => sessionStorage)
