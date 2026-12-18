import { useEffect, useRef, useState } from 'react'
import type { ComponentRef } from 'react'
import { Keyboard, Platform, TextInput } from 'react-native'
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native'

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

/** Each open form's check, run when a box gets focus while the keyboard is already up (no new "keyboard shown" then). */
const checks = new Set<() => void>()
export const boxFocused = () => {
  if (Keyboard.isVisible()) setTimeout(() => checks.forEach((f) => f()), 60)
}

/**
 * Keeps the box you're typing in above the keyboard. Long forms put answer
 * boxes near the bottom, and iPhone otherwise leaves them under the keys.
 * Spread the result onto the form's ScrollView.
 */
export function useKeepInView() {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null)
  const at = useRef(0)
  useEffect(() => {
    type Box = { measureInWindow?: (f: (x: number, y: number, w: number, h: number) => void) => void }
    const check = (keys: number) => {
      const box = TextInput.State.currentlyFocusedInput() as unknown as Box | null
      const list = ref.current as unknown as (Box & { getNativeScrollRef?: () => Box | null }) | null
      const frame = list?.getNativeScrollRef?.() ?? list
      // Both measured the same way, so this works inside a sheet too, where "the window" starts lower down.
      frame?.measureInWindow?.((_a, top, _b, height) =>
        box?.measureInWindow?.((_x, y, _w, h) => {
          const room = top + height - keys - 24
          if (y + h > room) ref.current?.scrollTo({ y: at.current + y + h - room, animated: true })
        }),
      )
    }
    const show = Keyboard.addListener('keyboardDidShow', (e) => check(e.endCoordinates.height))
    const again = () => check(Keyboard.metrics()?.height ?? 0)
    checks.add(again)
    return () => (show.remove(), void checks.delete(again))
  }, [])
  return {
    ref,
    automaticallyAdjustKeyboardInsets: true,
    scrollEventThrottle: 16,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void (at.current = e.nativeEvent.contentOffset.y),
  }
}
