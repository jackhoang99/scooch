import * as Haptics from 'expo-haptics'
import { play } from './sound'
import { useEffect, useImperativeHandle, useRef } from 'react'
import type { ReactNode, Ref } from 'react'
import { Settled } from './TableArt'
import { StyleSheet } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { interpolate, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import type { SharedValue } from 'react-native-reanimated'
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets'
import { c, display, sheet } from './theme'

export type DeckHandle = {
  /** Throws the top card off to one side, as if it had been swiped. */
  swipe: (dir: 1 | -1) => void
  /** The next card to reach the top comes back in from the left. */
  rewind: () => void
}

type Props<T> = {
  items: T[]
  keyOf: (x: T) => string
  render: (x: T) => ReactNode
  /** Right is 1, left is -1. The parent takes the card off the top. */
  onSwipe: (x: T, dir: 1 | -1) => void
  width: number
  height: number
  yes: string
  no: string
  ref?: Ref<DeckHandle>
}

const tick = () => void Haptics.selectionAsync().catch(() => {})
const thud = (dir: number) => {
  void Haptics.impactAsync(dir === 1 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {})
  play('swipe')
}
const BACK = { damping: 16, stiffness: 180 }
// A rewound card glides into place without swinging past it.
const RETURN = { damping: 26, stiffness: 180 }

/**
 * One card at a time, swiped right or left, with the next one waiting underneath.
 * Everything moves on the phone's animation thread, so a busy moment in the app
 * (a sound starting, the next card being drawn) can't make a swipe stutter. Each
 * card keeps its own position, so the one underneath steps up without a jump.
 */
export function Deck<T>({ items, keyOf, render, onSwipe, width, height, yes, no, ref }: Props<T>) {
  // How far the top card has gone, 0 to 1: the card underneath grows into place as it does.
  const gone = useSharedValue(0)
  const fling = useRef<((dir: 1 | -1) => void) | null>(null)
  const back = useRef(false)
  useImperativeHandle(ref, () => ({ swipe: (dir) => fling.current?.(dir), rewind: () => void (back.current = true) }))
  const shown = items.slice(0, 2)
  return (
    <Animated.View style={{ width, height }}>
      {shown
        .map((x, i) => (
          <Card
            key={keyOf(x)}
            top={i === 0}
            gone={gone}
            width={width}
            yes={yes}
            no={no}
            fromLeft={i === 0 && back.current ? ((back.current = false), true) : false}
            onGone={(dir) => onSwipe(x, dir)}
            flingRef={i === 0 ? fling : undefined}
          >
            {render(x)}
          </Card>
        ))
        .reverse()}
    </Animated.View>
  )
}

function Card({ top, gone, width, yes, no, fromLeft, onGone, flingRef, children }: {
  top: boolean
  gone: SharedValue<number>
  width: number
  yes: string
  no: string
  fromLeft: boolean
  onGone: (dir: 1 | -1) => void
  flingRef?: React.RefObject<((dir: 1 | -1) => void) | null>
  children: ReactNode
}) {
  const x = useSharedValue(fromLeft ? -width * 1.3 : 0)
  const y = useSharedValue(fromLeft ? 40 : 0)
  const busy = useSharedValue(false)
  const past = useSharedValue(false)
  // The stamps are for a card you're moving yourself, so a card coming back in shows neither until it's touched.
  const stamps = useSharedValue(fromLeft ? 0 : 1)
  // Remembered from when this card mounted: later renders pass fromLeft false.
  const backAgain = useRef(fromLeft).current
  const far = width * 0.28
  const latest = useRef(onGone)
  latest.current = onGone

  // Stepping up to the top: this card now drives how far "gone" is, starting from here.
  useEffect(() => {
    if (!top) return
    gone.value = 0
    if (fromLeft) {
      x.value = withSpring(0, RETURN)
      y.value = withSpring(0, RETURN)
    }
  }, [top, fromLeft, gone, x, y])

  // The parent normally takes a swiped card away. If it kept it, the card comes back.
  const done = (dir: 1 | -1) => {
    latest.current(dir)
    setTimeout(() => {
      if (!busy.value) return
      busy.value = false
      x.value = withSpring(0, BACK)
      y.value = withSpring(0, BACK)
    }, 160)
  }

  const fly = (dir: 1 | -1, vy = 0) => {
    'worklet'
    if (busy.value) return
    busy.value = true
    stamps.value = 1
    scheduleOnRN(thud, dir)
    y.value = withTiming(vy * 0.12, { duration: 230 })
    x.value = withTiming(dir * width * 1.5, { duration: 230 }, (ok) => {
      if (ok) scheduleOnRN(done, dir)
    })
  }
  useEffect(() => {
    if (!flingRef) return
    flingRef.current = (dir) => scheduleOnUI(fly, dir, 0)
  })

  const pan = Gesture.Pan()
    .enabled(top)
    .activeOffsetX([-8, 8])
    .failOffsetY([-14, 14])
    .onStart(() => {
      past.value = false
      stamps.value = 1
    })
    .onUpdate((g) => {
      if (busy.value) return
      x.value = g.translationX
      y.value = g.translationY * 0.35
      const over = Math.abs(g.translationX) > far
      if (over !== past.value) {
        past.value = over
        scheduleOnRN(tick)
      }
    })
    .onEnd((g) => {
      if (busy.value) return
      if (Math.abs(g.translationX) > far || Math.abs(g.velocityX) > 800) fly(g.translationX > 0 ? 1 : -1, g.velocityY)
      else {
        x.value = withSpring(0, BACK)
        y.value = withSpring(0, BACK)
      }
    })

  useAnimatedReaction(
    () => x.value,
    (v) => {
      if (top) gone.value = Math.min(1, Math.abs(v) / width)
    },
  )
  const look = useAnimatedStyle(() => {
    if (top) {
      // Every property the card underneath sets is set here too, or it would keep the old value after stepping up.
      return { opacity: 1, transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${interpolate(x.value, [-width, 0, width], [-11, 0, 11])}deg` }, { scale: 1 }] }
    }
    // Underneath: smaller and lower, growing into place as the top card leaves.
    return { opacity: interpolate(gone.value, [0, 1], [0.96, 1], 'clamp'), transform: [{ translateX: 0 }, { translateY: interpolate(gone.value, [0, 1], [18, 0], 'clamp') }, { rotate: '0deg' }, { scale: interpolate(gone.value, [0, 1], [0.93, 1], 'clamp') }] }
  })
  const yesOn = useAnimatedStyle(() => ({ opacity: stamps.value * interpolate(x.value, [16, far], [0, 1], 'clamp') }))
  const noOn = useAnimatedStyle(() => ({ opacity: stamps.value * interpolate(x.value, [-far, -16], [1, 0], 'clamp') }))

  return (
    <GestureDetector gesture={pan}>
      <Animated.View pointerEvents={top ? 'auto' : 'none'} style={[s.card, top && s.lifted, look]}>
        <Settled.Provider value={backAgain}>{children}</Settled.Provider>
        {top && (
          <>
            <Animated.View pointerEvents="none" style={[s.stamp, s.yes, yesOn]}>
              <Animated.Text style={[s.word, { color: '#0E8A57' }]}>{yes}</Animated.Text>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[s.stamp, s.no, noOn]}>
              <Animated.Text style={[s.word, { color: '#D42A1A' }]}>{no}</Animated.Text>
            </Animated.View>
          </>
        )}
      </Animated.View>
    </GestureDetector>
  )
}

const s = sheet(() => ({
  card: { ...StyleSheet.absoluteFill },
  lifted: { borderRadius: 34, boxShadow: `0 18px 40px ${c.shade}2E` },
  stamp: { position: 'absolute', top: 22, paddingHorizontal: 14, paddingVertical: 4, borderWidth: 5, borderRadius: 14, backgroundColor: '#FFFFFFD9' },
  yes: { left: 22, borderColor: '#0E8A57', transform: [{ rotate: '-14deg' }] },
  no: { right: 22, borderColor: '#D42A1A', transform: [{ rotate: '14deg' }] },
  word: { fontFamily: display, fontSize: 30, lineHeight: 42, letterSpacing: 1 },
}))
