import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'

/**
 * Tables put aside to decide on later, like a heart on Airbnb or Luma.
 * They stay on this phone: a host never learns who saved their table.
 */
const KEY = 'scooch-saved'
let saved: string[] = []
const listeners = new Set<() => void>()
const load = AsyncStorage.getItem(KEY).then((s) => {
  try {
    const old: unknown = JSON.parse(s ?? '[]')
    if (Array.isArray(old)) saved = [...new Set([...old.filter((x): x is string => typeof x === 'string'), ...saved])]
  } catch {
    // An unreadable list just starts empty.
  }
  listeners.forEach((f) => f())
})

/** Save a table, or take it off the list. Tables come and go, so only the newest fifty are kept. */
export const toggleSaved = (id: string) => {
  saved = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id].slice(-50)
  void load.then(() => AsyncStorage.setItem(KEY, JSON.stringify(saved)))
  listeners.forEach((f) => f())
}

/** Saved table ids, re-rendering whenever one is saved anywhere in the app. */
export function useSaved() {
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((n) => n + 1)
    listeners.add(f)
    return () => void listeners.delete(f)
  }, [])
  return { saved, isSaved: (id: string) => saved.includes(id), toggle: toggleSaved }
}
