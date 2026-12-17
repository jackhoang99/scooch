import * as Haptics from 'expo-haptics'
import { play } from './sound'
import { useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import type { ReactNode, Ref } from 'react'
import { Animated, PanResponder, StyleSheet, View } from 'react-native'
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

/** One card at a time, swiped right or left, with the next one waiting underneath. */
export function Deck<T>({ items, keyOf, render, onSwipe, width, height, yes, no, ref }: Props<T>) {
  const pos = useRef(new Animated.ValueXY()).current
  const busy = useRef(false)
  const back = useRef(false)
  const past = useRef(false)
  const top = items[0]
  const topKey = top ? keyOf(top) : ''
  const far = width * 0.28

  // A new card on top starts in the middle, or slides back in after a rewind.
  useLayoutEffect(() => {
    busy.current = false
    if (back.current) {
      back.current = false
      pos.setValue({ x: -width * 1.3, y: 40 })
      Animated.spring(pos, { toValue: { x: 0, y: 0 }, friction: 7, tension: 50, useNativeDriver: false }).start()
    } else pos.setValue({ x: 0, y: 0 })
  }, [topKey, pos, width])

  const settle = () => Animated.spring(pos, { toValue: { x: 0, y: 0 }, friction: 6, tension: 60, useNativeDriver: false }).start()

  const fly = (dir: 1 | -1, vy = 0) => {
    if (!top || busy.current) return
    busy.current = true
    void Haptics.impactAsync(dir === 1 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {})
    play('swipe')
    Animated.timing(pos, { toValue: { x: dir * width * 1.5, y: vy * 120 }, duration: 240, useNativeDriver: false }).start(() => {
      onSwipe(top, dir)
      // If the parent kept the card, it comes back rather than staying off screen.
      setTimeout(() => {
        if (busy.current) {
          busy.current = false
          settle()
        }
      }, 120)
    })
  }

  useImperativeHandle(ref, () => ({ swipe: fly, rewind: () => void (back.current = true) }))
  // The drag handlers are made once, so they reach the current card and callbacks through this.
  const latest = useRef(fly)
  useLayoutEffect(() => {
    latest.current = fly
  })

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => void (past.current = false),
        onPanResponderMove: (_, g) => {
          pos.setValue({ x: g.dx, y: g.dy * 0.35 })
          const over = Math.abs(g.dx) > far
          if (over !== past.current) {
            past.current = over
            tick()
          }
        },
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) > far || Math.abs(g.vx) > 0.8) latest.current(g.dx > 0 ? 1 : -1, g.vy)
          else settle()
        },
        onPanResponderTerminate: () => void Animated.spring(pos, { toValue: { x: 0, y: 0 }, friction: 6, tension: 60, useNativeDriver: false }).start(),
      }),
    [pos, far],
  )

  const rotate = pos.x.interpolate({ inputRange: [-width, 0, width], outputRange: ['-11deg', '0deg', '11deg'] })
  const yesOn = pos.x.interpolate({ inputRange: [16, far], outputRange: [0, 1], extrapolate: 'clamp' })
  const noOn = pos.x.interpolate({ inputRange: [-far, -16], outputRange: [1, 0], extrapolate: 'clamp' })
  const rise = pos.x.interpolate({ inputRange: [-width, 0, width], outputRange: [1, 0.93, 1], extrapolate: 'clamp' })
  const lift = pos.x.interpolate({ inputRange: [-width, 0, width], outputRange: [0, 18, 0], extrapolate: 'clamp' })

  return (
    <View style={{ width, height }}>
      {items[1] && (
        <Animated.View key={keyOf(items[1])} pointerEvents="none" style={[s.card, { opacity: 0.96, transform: [{ translateY: lift }, { scale: rise }] }]}>
          {render(items[1])}
        </Animated.View>
      )}
      {top && (
        <Animated.View key={topKey} {...pan.panHandlers} style={[s.card, s.lifted, { transform: [{ translateX: pos.x }, { translateY: pos.y }, { rotate }] }]}>
          {render(top)}
          <Animated.View pointerEvents="none" style={[s.stamp, s.yes, { opacity: yesOn }]}>
            <Animated.Text style={[s.word, { color: '#0E8A57' }]}>{yes}</Animated.Text>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[s.stamp, s.no, { opacity: noOn }]}>
            <Animated.Text style={[s.word, { color: '#D42A1A' }]}>{no}</Animated.Text>
          </Animated.View>
        </Animated.View>
      )}
    </View>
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
