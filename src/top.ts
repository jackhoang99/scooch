import { useEffect, useRef } from 'react'

type Scrollable = {
  scrollTo?: (o: { y: number; animated: boolean }) => void
  scrollToOffset?: (o: { offset: number; animated: boolean }) => void
  getScrollResponder?: () => Scrollable | null | undefined
}

const tops = new Map<string, () => void>()

/**
 * Tapping the tab you're already on takes that screen back to the top, as in
 * every iPhone app. Give the returned ref to the screen's list or scroll view.
 */
export function useTop<X>(tab: string) {
  const ref = useRef<X>(null)
  useEffect(() => {
    tops.set(tab, () => {
      const r = ref.current as Scrollable | null
      if (!r) return
      if (r.scrollToOffset) return r.scrollToOffset({ offset: 0, animated: true })
      if (r.scrollTo) return r.scrollTo({ y: 0, animated: true })
      r.getScrollResponder?.()?.scrollTo?.({ y: 0, animated: true })
    })
    return () => void tops.delete(tab)
  }, [tab])
  return ref
}

/** Called by the tab bar when you tap the tab that's open. */
export const toTop = (tab: string) => tops.get(tab)?.()
