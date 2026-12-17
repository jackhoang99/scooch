import { Children, useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { Pressable, Animated as RNAnimated, StyleSheet, View } from 'react-native'
import type { PressableProps, StyleProp, ViewStyle } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming, withDelay, cancelAnimation } from 'react-native-reanimated'
import { c } from './theme'
import { useFrame } from './frame'

/**
 * Content rises into place, one piece after another, so a screen feels assembled rather than switched on.
 * Turned off when the phone asks for less motion.
 */
export function Rise({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Appear delay={Math.min(i, 8) * 55} style={style}>{children}</Appear>
}

/**
 * Fades in and rises a little. A plain animation rather than a Reanimated
 * `entering` one: those got stuck on iPhone (new architecture) and left whole
 * screens invisible until the app restarted. As a safety net, if the
 * animation hasn't finished soon after it should have, the content just shows.
 */
export function Appear({ delay = 0, rise = 14, skip, children, style }: { delay?: number; rise?: number; skip?: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion() || !!skip
  const v = useSharedValue(still ? 1 : 0)
  useEffect(() => {
    if (still) return
    v.value = withDelay(delay, withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) }))
    const id = setTimeout(() => (v.value = 1), delay + 900)
    return () => clearTimeout(id)
  }, [still, delay, v])
  const look = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * rise }] }))
  return <Animated.View style={[style, look]}>{children}</Animated.View>
}

const Springy = Animated.createAnimatedComponent(Pressable)

/** A button that gives under your thumb and springs back, instead of just dimming. */
export function Press({ style, depth = 0.95, onPressIn, onPressOut, children, ...rest }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; depth?: number; children?: ReactNode }) {
  const still = useReducedMotion()
  const k = useSharedValue(1)
  const look = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }))
  return (
    <Springy
      {...rest}
      onPressIn={(e) => {
        if (!still) k.value = withSpring(depth, { damping: 18, stiffness: 420 })
        onPressIn?.(e)
      }}
      onPressOut={(e) => {
        k.value = withSpring(1, { damping: 9, stiffness: 260 })
        onPressOut?.(e)
      }}
      style={[style, look]}
    >
      {children}
    </Springy>
  )
}

/**
 * A quick bounce whenever `when` changes to something truthy: a saved bookmark,
 * a follow, a reaction, a badge's new count. The Instagram-heart moment.
 */
export function Pop({ when, children, style, big = 1.35 }: { when: unknown; children: ReactNode; style?: StyleProp<ViewStyle>; big?: number }) {
  const still = useReducedMotion()
  const k = useSharedValue(1)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) return void (first.current = false)
    if (still || !when) return
    k.value = withSequence(withTiming(big, { duration: 110, easing: Easing.out(Easing.quad) }), withSpring(1, { damping: 6, stiffness: 240 }))
  }, [when]) // eslint-disable-line react-hooks/exhaustive-deps
  const look = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }))
  return <Animated.View style={[style, look]}>{children}</Animated.View>
}

/** A dot with a ring that keeps spreading out from it: something is happening right now. */
export function Pulse({ color, size = 8 }: { color: string; size?: number }) {
  const still = useReducedMotion()
  const t = useSharedValue(0)
  useEffect(() => {
    if (!still) t.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1)
  }, [still, t])
  const ring = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - t.value), transform: [{ scale: 1 + t.value * 1.8 }] }))
  return (
    <View style={{ width: size, height: size }}>
      {!still && <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, ring]} />}
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  )
}

/**
 * A slow, endless bob and tilt, so the 3D pictures feel alive. Each picture
 * starts at its own point in the loop (from `seed`), so a screen full of them
 * never moves in step. A plain repeating animation, cheap on the UI thread.
 */
export function Float({ seed = 0, size, children, style }: { seed?: number; size: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion()
  const v = useSharedValue(0)
  useEffect(() => {
    if (still) return
    const half = 1300 + (seed % 5) * 90
    const ease = { duration: half, easing: Easing.inOut(Easing.sin) }
    v.value = withDelay((seed * 211) % half, withRepeat(withSequence(withTiming(1, ease), withTiming(-1, ease)), -1))
    return () => cancelAnimation(v)
  }, [still, seed, v])
  const look = useAnimatedStyle(() => ({
    transform: [{ translateY: -v.value * size * 0.04 }, { rotate: `${v.value * 3}deg` }],
  }))
  return <Animated.View style={[style, look]}>{children}</Animated.View>
}

/** Each child rises in a beat after the one before. */
export const Stagger = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={style}>{Children.toArray(children).map((c, i) => <Rise key={i} i={i}>{c}</Rise>)}</View>
)

const pieces = 28
const tints = Object.values(c.stool)

/** A burst of stool-coloured paper for the big moments. Plays once each time `play` changes to a new value. */
export function Confetti({ play }: { play: unknown }) {
  const still = useReducedMotion()
  const { width, height } = useFrame()
  const t = useRef(new RNAnimated.Value(0)).current
  // Where each piece flies to, picked once.
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        x: (Math.random() - 0.5) * width * 1.1,
        up: height * (0.25 + Math.random() * 0.25),
        spin: (Math.random() - 0.5) * 900,
        w: 8 + Math.random() * 8,
        tint: tints[i % tints.length],
        round: i % 3 === 0,
      })),
    [width, height],
  )
  useEffect(() => {
    if (still || !play) return
    t.setValue(0)
    RNAnimated.timing(t, { toValue: 1, duration: 1700, useNativeDriver: true }).start()
  }, [play, still, t])
  if (still || !play) return null
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {bits.map((b, i) => {
        // Up and out fast, then a slower fall: a rough parabola.
        const y = t.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, -b.up, height * 0.35] })
        const x = t.interpolate({ inputRange: [0, 1], outputRange: [0, b.x] })
        const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${b.spin}deg`] })
        const opacity = t.interpolate({ inputRange: [0, 0.05, 0.8, 1], outputRange: [0, 1, 1, 0] })
        return (
          <RNAnimated.View
            key={i}
            style={{
              position: 'absolute',
              left: width / 2 - b.w / 2,
              top: height * 0.55,
              width: b.w,
              height: b.round ? b.w : b.w * 1.8,
              borderRadius: b.round ? b.w / 2 : 2,
              backgroundColor: b.tint,
              opacity,
              transform: [{ translateX: x }, { translateY: y }, { rotate }],
            }}
          />
        )
      })}
    </View>
  )
}

/** A soft pulsing block that holds a screen's shape while it loads. */
export function Bone({ style }: { style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion()
  const glow = useRef(new RNAnimated.Value(0.55)).current
  useEffect(() => {
    if (still) return
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(glow, { toValue: 1, duration: 650, useNativeDriver: true }),
        RNAnimated.timing(glow, { toValue: 0.55, duration: 650, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [glow, still])
  return <RNAnimated.View style={[{ backgroundColor: c.bone, borderRadius: 22, opacity: glow }, style]} />
}

/** A whole screen of bones: a title, then a few cards. */
export function Loading({ top = 0, tint }: { top?: number; tint?: string }) {
  return (
    <View style={{ flex: 1, padding: 18, paddingTop: top + 16, gap: 14, backgroundColor: tint }} accessibilityLabel="Loading" accessibilityRole="progressbar">
      <Bone style={{ width: '55%', height: 40, borderRadius: 14 }} />
      <Bone style={{ height: 170, borderRadius: 30 }} />
      <Bone style={{ height: 92 }} />
      <Bone style={{ height: 92 }} />
    </View>
  )
}
