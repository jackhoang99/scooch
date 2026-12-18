import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Draft, Kept } from './draft'

/** The table you were about to open, kept on this phone until it opens or you sign out. */
const KEY = 'scooch-draft'
let kept: unknown = null
let touched = false
let timer: ReturnType<typeof setTimeout> | undefined
void AsyncStorage.getItem(KEY).then((s) => {
  if (!touched) kept = JSON.parse(s ?? 'null')
}).catch(() => {
  // An unreadable draft just starts empty.
})

export const savedDraft = () => kept

/** Keep the latest answers. Typing writes to the phone once it pauses. */
export const keepDraft = (by: string, draft: Draft) => {
  touched = true
  const now: Kept = { by, at: Date.now(), draft }
  kept = now
  clearTimeout(timer)
  timer = setTimeout(() => void AsyncStorage.setItem(KEY, JSON.stringify(now)), 400)
}

export const dropDraft = () => {
  touched = true
  kept = null
  clearTimeout(timer)
  void AsyncStorage.removeItem(KEY)
}
