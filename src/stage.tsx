import { useIsFocused } from 'expo-router'
import type { ReactNode } from 'react'
import { Platform } from 'react-native'
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Awake } from './awake'
import { BusyPop } from './BusyPop'
import { Toast } from './Toast'
import { useUp } from './up'

/** Pages that slide up over the app as a card. */
const cards = ['terms', 'thanks/[id]', 'new', 'edit', 'bank', 'post/[id]']
/** Pages the phone draws above everything else, cards included. */
const above = [...cards, 'allow']

/**
 * Wraps every screen. It tells the screen whether it's the one being looked at,
 * so hidden ones stop animating and loading. Pages that slide up over the app
 * also need their own error message, since the app's usual one ends up behind them.
 */
export function Stage({ name, children }: { name: string; children: ReactNode }) {
  const on = useIsFocused()
  const insets = useSafeAreaInsets()
  const up = above.includes(name)
  useUp(up && on)
  // On iPhone a card starts below the clock, so it doesn't need to leave room for it.
  const inner = Platform.OS === 'ios' && cards.includes(name) ? { ...insets, top: 8 } : insets
  return (
    <Awake.Provider value={on}>
      <SafeAreaInsetsContext.Provider value={inner}>
        {children}
        {up && on && <Toast />}
        {/* The "one sec" card for slow taps, on whichever screen is in front. */}
        {on && <BusyPop />}
      </SafeAreaInsetsContext.Provider>
    </Awake.Provider>
  )
}
