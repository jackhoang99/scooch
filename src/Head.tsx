import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { c } from './theme'
import { T } from './ui'

/** How far a screen has scrolled, for a header that reacts to it. Pass `onScroll` to an Animated.ScrollView or FlatList. */
export function useScrolled() {
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y
  })
  return { y, onScroll }
}

/**
 * The bar along the top of a long screen, like a listing on Airbnb: see-through at
 * first, then a solid colour and the screen's title fade in once the big title has
 * scrolled away, so nothing reads through the clock and the buttons stay in reach.
 */
export function Head({ y, title, color = c.paper, left, right, from = 90 }: { y: SharedValue<number>; title: string; color?: string; left?: ReactNode; right?: ReactNode; from?: number }) {
  const { top } = useSafeAreaInsets()
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, from * 0.6], [0, 1], 'clamp') }))
  const line = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [from, from + 30], [0, 1], 'clamp') }))
  const words = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [from, from + 40], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(y.value, [from, from + 40], [10, 0], 'clamp') }],
  }))
  return (
    <View pointerEvents="box-none" style={s.wrap}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color }, bar]} />
      <Animated.View pointerEvents="none" style={[s.line, line]} />
      <View pointerEvents="box-none" style={[s.row, { paddingTop: top + (left || right ? 4 : 0), minHeight: top + (left || right ? 60 : 44) }]}>
        {left}
        <Animated.View pointerEvents="none" style={[{ flex: 1 }, words]}>
          <T kind="bold" numberOfLines={1} style={{ fontSize: 17, textAlign: left && !right ? 'left' : 'center' }} accessible={false}>{title}</T>
        </Animated.View>
        {right}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 6 },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: '#0000001F' },
})
