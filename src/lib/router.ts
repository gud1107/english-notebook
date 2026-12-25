import { useEffect, useSyncExternalStore } from 'react'

const subscribe = (l: () => void) => {
  window.addEventListener('hashchange', l)
  return () => window.removeEventListener('hashchange', l)
}

/** "#/unit/u01/learn" → ["unit", "u01", "learn"] */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would treat as a cleanup.
    window.scrollTo(0, 0)
  }, [hash])
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}
