import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import type { FriendMessage, TableView } from '../shared/core'
import { newSince } from './count'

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

/** Friend chats keep their marks beside the tables', under a key of their own. */
export const friendKey = (person: string) => `friend:${person}`
/** A food friend wrote, or invited you, after you last opened the chat. An invite waiting for you stays marked until you answer. */
export const unreadFriend = (x: { person: { id: string }; last: FriendMessage | null }) =>
  loaded && !!x.last && x.last.from === x.person.id && (x.last.at > (marks[friendKey(x.person.id)] ?? 0) || x.last.invite?.state === 'waiting')

/** When `key` was last read on this phone, or 0. */
export const readAt = (key: string) => marks[key] ?? 0

/** Something stamped `at` came after the last time `key` was marked read (stickers you got, say). */
export const unseen = (key: string, at: number) => loaded && at > (marks[key] ?? 0)

/** Re-render whenever a chat is read anywhere in the app. */
export function useReadMarks() {
  const [, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((n) => n + 1)
    listeners.add(f)
    return () => void listeners.delete(f)
  }, [])
  return { ready: loaded, unread, unreadCount, unreadFriend }
}

/**
 * How many messages others wrote after you last opened the chat, or last wrote in it.
 * Your list of tables only carries the newest few (CHAT_TAIL), so this stops there.
 */
export const unreadCount = (x: TableView, me: string | undefined) => (loaded ? newSince(x.chat ?? [], me, marks[x.id] ?? 0) : 0)
export const unread = (x: TableView, me: string | undefined) => unreadCount(x, me) > 0
