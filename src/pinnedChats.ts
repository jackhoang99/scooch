import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'

/**
 * Chats kept at the top of Messages, for each person who signs in on this phone.
 * Like read marks, they stay on the device: nobody learns that you pinned them.
 */
const KEY = 'scooch-pinned-chats'
let pinned: Record<string, string[]> = {}
const listeners = new Set<() => void>()
const load = AsyncStorage.getItem(KEY).then((s) => {
  try {
    pinned = { ...JSON.parse(s ?? '{}'), ...pinned }
  } catch {
    // Unreadable pins just mean nothing is pinned.
  }
  listeners.forEach((f) => f())
})

/** The chats someone has pinned, and a way to pin one or take it down. */
export function usePinnedChats(me: string | undefined) {
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((n) => n + 1)
    listeners.add(f)
    return () => void listeners.delete(f)
  }, [])
  const mine = (me && pinned[me]) || []
  const flip = (key: string) =>
    void load.then(() => {
      if (!me) return
      const was = pinned[me] ?? []
      // Old tables leave the list by themselves, so keep only the newest hundred.
      pinned = { ...pinned, [me]: was.includes(key) ? was.filter((x) => x !== key) : [key, ...was].slice(0, 100) }
      listeners.forEach((f) => f())
      return AsyncStorage.setItem(KEY, JSON.stringify(pinned))
    })
  return { isPinned: (key: string) => mine.includes(key), flip }
}
