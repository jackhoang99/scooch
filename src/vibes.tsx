import { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import type { Vibe } from '../shared/core'
import { useStore } from './store'
import { T } from './ui'
import { vibeName } from './words'

/**
 * How each vibe looks, so a table tells you at a glance whether it's for you:
 * its own colour on the card's rim and badge, a few things floating in the
 * background, and a dressed table top (candles for romantic, confetti for lively).
 */
export const vibeLook: Record<Vibe, { emoji: string; color: string; ink: string; float: string[]; top: string; inner: string; rim: string }> = {
  chill: { emoji: '🌿', color: '#3BB39A', ink: '#FFFFFF', float: ['🌿', '☁️', '🍃'], top: '#D9F0E8', inner: '#C3E6DA', rim: '#3BB39A' },
  deep: { emoji: '💬', color: '#5B5BD6', ink: '#FFFFFF', float: ['💬', '✨', '🌙'], top: '#E1E1F7', inner: '#CDCDF0', rim: '#5B5BD6' },
  romantic: { emoji: '🌹', color: '#E5486D', ink: '#FFFFFF', float: ['🌹', '💗', '🕯️'], top: '#F9DCE3', inner: '#F2C2CE', rim: '#E5486D' },
  lively: { emoji: '🎉', color: '#F08A24', ink: '#FFFFFF', float: ['🎉', '🍻', '🎶'], top: '#FCE6CF', inner: '#F8D3AC', rim: '#F08A24' },
  quiet: { emoji: '🍵', color: '#7C8B6F', ink: '#FFFFFF', float: ['🍵', '📖', '🕊️'], top: '#E7EBE2', inner: '#D7DECF', rim: '#7C8B6F' },
  foodie: { emoji: '🍜', color: '#C9721B', ink: '#FFFFFF', float: ['🍜', '🌶️', '🥢'], top: '#F6E5CF', inner: '#EED3AE', rim: '#C9721B' },
}

/** The vibe as a pill, in its own colour. */
export function VibeTag({ vibe, small, style }: { vibe: Vibe; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const { t } = useStore()
  const v = vibeLook[vibe]
  return (
    <View style={[s.tag, small && s.small, { backgroundColor: v.color }, style]}>
      <T kind="bold" color={v.ink} maxFontSizeMultiplier={1.15} style={{ fontSize: small ? 12.5 : 14, lineHeight: small ? 17 : 20 }}>{v.emoji} {t(...vibeName[vibe])}</T>
    </View>
  )
}

/** A few of the vibe's things drifting slowly behind a card. Decoration only. */
export function VibeFloat({ vibe, size = 30 }: { vibe: Vibe; size?: number }) {
  const v = vibeLook[vibe]
  const spots = [
    { left: '6%', top: '30%', d: 0 }, { right: '8%', top: '22%', d: 700 }, { left: '12%', bottom: '30%', d: 1400 }, { right: '5%', bottom: '38%', d: 2100 },
  ] as const
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {spots.map(({ d, ...at }, i) => <Drift key={i} delay={d} style={at}><T style={{ fontSize: size, lineHeight: size * 1.25, opacity: 0.55 }}>{v.float[i % v.float.length]}</T></Drift>)}
    </View>
  )
}

function Drift({ delay, style, children }: { delay: number; style: object; children: React.ReactNode }) {
  const a = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(a, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(a, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]))
    loop.start()
    return () => loop.stop()
  }, [a, delay])
  return (
    <Animated.View style={[{ position: 'absolute' }, style, {
      transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }, { rotate: a.interpolate({ inputRange: [0, 1], outputRange: ['-8deg', '8deg'] }) }],
    }]}>{children}</Animated.View>
  )
}

const s = StyleSheet.create({
  tag: { borderRadius: 11, paddingHorizontal: 11, paddingVertical: 5 },
  small: { borderRadius: 9, paddingHorizontal: 8, paddingVertical: 2 },
})
