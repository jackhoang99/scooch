import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import type { TableView } from '../shared/core'

/**
 * When each table's chat was last read on this phone, so Plans and the tab bar
 * can show which chats have something new. It stays on the device: nobody
 * learns whether you've read their message.
 */
const KEY = 'scooch-read'
let marks: Record<string, number> = {}
const listeners = new Set<() => void>()
let loaded = false
const load = AsyncStorage.getItem(KEY).then((s) => {
  try {
    marks = { ...JSON.parse(s ?? '{}'), ...marks }
  } catch {
    // Unreadable marks just mean everything looks read once.
  }
  loaded = true
  listeners.forEach((f) => f())
})

export const markRead = (table: string, at: number) => {
  if ((marks[table] ?? 0) >= at) return
  marks = { ...marks, [table]: at }
  // Old tables drop out of the list after a while, so keep only the newest hundred.
  const keep = Object.entries(marks).sort((a, b) => b[1] - a[1]).slice(0, 100)
  marks = Object.fromEntries(keep)
  void load.then(() => AsyncStorage.setItem(KEY, JSON.stringify(marks)))
  listeners.forEach((f) => f())
}

/** Re-render whenever a chat is read anywhere in the app. */
export function useReadMarks() {
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((n) => n + 1)
    listeners.add(f)
    return () => void listeners.delete(f)
  }, [])
  return { ready: loaded, unread: (x: TableView, me: string | undefined) => unread(x, me) }
}

/** Someone else wrote after you last opened the chat. */
export const unread = (x: TableView, me: string | undefined) => {
  const last = x.chat?.at(-1)
  return !!loaded && !!last && last.from !== me && last.at > (marks[x.id] ?? 0)
}
