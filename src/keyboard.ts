import { useEffect, useState } from 'react'
import { Keyboard, Platform } from 'react-native'

/**
 * Whether the keyboard is up. Forms hide their bottom button while you type,
 * like Hinge, so it never sits on top of the answer you're writing.
 */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    // iOS tells us just before it moves, so the button goes as the keyboard rises.
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true))
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false))
    return () => (show.remove(), hide.remove())
  }, [])
  return open
}

/** Drag the form down to put the keyboard away. */
export const dismissMode = Platform.OS === 'ios' ? ('interactive' as const) : ('on-drag' as const)
