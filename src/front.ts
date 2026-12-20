import { useEffect, useId, useSyncExternalStore } from 'react'

/**
 * For something drawn over whatever is in front: a tab, a page that slides up, an open sheet.
 * Each of those mounts a copy, since each covers the last, but only the newest one draws it.
 */
export function makeFront() {
  let spots: string[] = []
  const heard = new Set<() => void>()
  const set = (next: string[]) => ((spots = next), heard.forEach((f) => f()))
  const listen = (f: () => void) => (heard.add(f), () => void heard.delete(f))
  return function useFront() {
    const id = useId()
    useEffect(() => {
      set([...spots, id])
      return () => set(spots.filter((x) => x !== id))
    }, [id])
    return useSyncExternalStore(listen, () => spots.at(-1) === id, () => false)
  }
}
