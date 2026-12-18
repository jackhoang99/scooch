import { useEffect, useId, useState } from 'react'

/**
 * iPhones show one sheet at a time and quietly drop a second one. Everything
 * that covers the app signs in here, so surprises can wait for their turn.
 */
const open = new Set<string>()
const watchers = new Set<() => void>()
const tell = () => watchers.forEach((f) => f())

export function useUp(on: boolean) {
  const id = useId()
  useEffect(() => {
    if (!on) return
    open.add(id)
    tell()
    return () => {
      open.delete(id)
      tell()
    }
  }, [on, id])
}

/** True once nothing covers the app, and whatever did has finished sliding away. */
export function useClear() {
  const [clear, setClear] = useState(open.size === 0)
  useEffect(() => {
    let id: ReturnType<typeof setTimeout> | undefined
    const f = () => {
      clearTimeout(id)
      if (open.size) setClear(false)
      else id = setTimeout(() => setClear(true), 600)
    }
    f()
    watchers.add(f)
    return () => {
      clearTimeout(id)
      watchers.delete(f)
    }
  }, [])
  return clear
}
