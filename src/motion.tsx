import { Children, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigation } from 'expo-router'
import { Platform, Pressable, Animated as RNAnimated, Easing as RNEasing, StyleSheet, View } from 'react-native'
import type { PressableProps, StyleProp, ViewStyle } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming, withDelay } from 'react-native-reanimated'
import { Awake } from './awake'
import { c } from './theme'
import { useFrame } from './frame'

/**
 * Content rises into place, one piece after another, so a screen feels assembled rather than switched on.
 * Turned off when the phone asks for less motion.
 */
/**
 * False while this screen is still sliding in, then true. Heavy things (a map)
 * wait for it, so the slide itself stays smooth. A timer covers screens that
 * never get a transition (the web, a cold start).
 */
export function useSettled(wait = 450) {
  const navigation = useNavigation()
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (settled) return
    const done = () => setSettled(true)
    const off = navigation.addListener('transitionEnd' as never, done)
    const timer = setTimeout(done, wait)
    return () => (off(), clearTimeout(timer))
  }, [navigation, settled, wait])
  return settled
}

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
 * a reaction, a badge's new count. The Instagram-heart moment.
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

/**
 * A clock that runs 0 to 1 over and over. The phone's own animation system
 * drives it, so it costs almost nothing and keeps going while the app is busy.
 * It rests while its screen is hidden.
 */
export function useLoop(duration: number, on = true) {
  const still = useReducedMotion()
  const awake = useContext(Awake)
  const t = useRef(new RNAnimated.Value(0)).current
  const run = on && awake && !still
  useEffect(() => {
    if (!run) return
    t.setValue(0)
    const loop = RNAnimated.loop(RNAnimated.timing(t, { toValue: 1, duration, easing: RNEasing.linear, useNativeDriver: Platform.OS !== 'web' }))
    loop.start()
    return () => loop.stop()
  }, [run, duration, t])
  return { t, still }
}

/** A dot with a ring that keeps spreading out from it: something is happening right now. */
export function Pulse({ color, size = 8 }: { color: string; size?: number }) {
  const { t, still } = useLoop(1600)
  const ring = { opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [1, 1.92, 2.51, 2.8] }) }] }
  return (
    <View style={{ width: size, height: size }}>
      {!still && <RNAnimated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, ring]} />}
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  )
}

const beats = Array.from({ length: 17 }, (_, i) => i / 16)

/** A picture's asset is a number on phones but an object on the web: turn either into a steady number. */
function toSeed(seed: unknown): number {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed
  const s = typeof seed === 'string' ? seed : JSON.stringify(seed) ?? ''
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/**
 * A slow, endless bob and tilt, so the 3D pictures feel alive. Each picture
 * starts at its own point in the loop (from `seed`), so a screen full of them
 * never moves in step.
 */
export function Float({ seed: rawSeed = 0, size, children, style }: { seed?: unknown; size: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const seed = toSeed(rawSeed)
  const { t, still } = useLoop(2600 + (seed % 5) * 180)
  const look = useMemo(() => {
    const wave = beats.map((b) => Math.sin(2 * Math.PI * (b + (seed * 0.23) % 1)))
    return {
      transform: [
        { translateY: t.interpolate({ inputRange: beats, outputRange: wave.map((w) => -w * size * 0.04) }) },
        { rotate: t.interpolate({ inputRange: beats, outputRange: wave.map((w) => `${w * 3}deg`) }) },
      ],
    }
  }, [t, seed, size])
  return <RNAnimated.View style={[style, !still && look]}>{children}</RNAnimated.View>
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

/** A background that blends into a new colour instead of jumping, as when the dish changes. Put it first inside a screen. */
export function Tint({ color }: { color: string }) {
  const still = useReducedMotion()
  const look = useAnimatedStyle(() => ({ backgroundColor: still ? color : withTiming(color, { duration: 380, easing: Easing.out(Easing.cubic) }) }))
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, look]} />
}

/** A number that counts up to its value the first time it shows, like the totals on a fitness app. Straight to the value when the phone asks for less motion. */
export function useCount(to: number, ms = 700) {
  const still = useReducedMotion()
  const [n, setN] = useState(still ? to : 0)
  useEffect(() => {
    if (still || to <= 0) return setN(to)
    let frame = 0
    const start = Date.now()
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / ms)
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to, ms, still])
  return n
}
