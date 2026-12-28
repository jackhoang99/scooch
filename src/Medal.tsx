import { memo, useEffect } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import Svg, { G, Path } from 'react-native-svg'
import type { BadgeId } from '../shared/badges'
import { INK, stickers } from './badgeArt'
import type { Sticker } from './badgeArt'
import { Float } from './motion'
import { c } from './theme'

/** Stickers are stuck on by hand, so never quite straight. */
export const tilt = (i: number) => `${[-5, 3, -2, 5, -3, 2, 4][i % 7]}deg`
/** A sticker's border by tier: none yet, white paper, silver foil, gold foil. */
export const metal = ['transparent', '#FFFFFF', '#B9C8E6', '#FFC928'] as const

/**
 * A number of its own for every drawing, to key it by. On iPhones a picture that turns into another one keeps
 * bits of the first: shapes left where the old ones stood. With a key, the new one is drawn from scratch.
 */
const numbers = new WeakMap<Sticker, number>()
let last = 0
const numberOf = (x: Sticker) => numbers.get(x) ?? (numbers.set(x, ++last), last)

/**
 * One of the drawings as a die-cut sticker. Not earned yet, it's the empty place in the album: its outline,
 * with the drawing faint inside. `live` makes it bob.
 */
export const Decal = memo(function Decal({ of, tier, size = 60, live, blank, seed = 0 }: { of: Sticker; tier: number; size?: number; live?: boolean; /** Not earned: only its grey shape, so it can't be taken for one you have. */ blank?: boolean; seed?: string | number }) {
  const { cut, on } = of
  /** Every piece again, all in one colour and that much fatter: drawn behind, it's a border round the whole thing. */
  const around = (color: string, w: number) => <G fill={color} stroke={color} strokeWidth={w} strokeLinejoin="round">{cut.map(([d, , transform], i) => <Path key={i} d={d} transform={transform} />)}</G>
  const art = <G>{cut.map(([d, fill, transform], i) => <Path key={i} d={d} fill={fill} transform={transform} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />)}{on}</G>
  const face = (
    <Svg key={`${numberOf(of)}${tier}${!!blank}`} width={size} height={size} viewBox="-60 -60 120 120">
      {tier ? (
        <>
          {around(INK, 17)}
          {around(metal[tier], 13)}
          {/* Foil has a white line inside it, so the drawing still sits on paper. */}
          {tier > 1 && around('#FFFFFF', 6)}
          {art}
        </>
      ) : blank ? (
        <>
          {around(c.soft, 10)}
          {around(c.line, 6)}
          <G opacity={0.14}>{art}</G>
        </>
      ) : (
        <>
          {around(c.soft, 9)}
          {around(c.well, 4)}
          <G opacity={0.5}>{art}</G>
        </>
      )}
    </Svg>
  )
  return live ? <Float seed={seed} size={size}>{face}</Float> : face
})

/** A badge's sticker, or a covered dish for one that's still a secret. */
export const Medal = ({ id, ...rest }: { id: BadgeId | null; tier: number; size?: number; live?: boolean; blank?: boolean }) => <Decal of={stickers[id ?? 'secret']} seed={id ?? 0} {...rest} />

/** A sticker that lands face down and turns over. If the animation never runs, the front simply shows. */
export function FlipMedal({ delay = 0, id, tier, size }: { id: BadgeId; tier: number; size?: number; delay?: number }) {
  const still = useReducedMotion()
  const v = useSharedValue(still ? 1 : 0)
  useEffect(() => {
    if (still) return
    v.value = withDelay(delay, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }))
    const wait = setTimeout(() => (v.value = 1), delay + 1300)
    return () => clearTimeout(wait)
  }, [still, delay, v])
  const front = useAnimatedStyle(() => ({ opacity: v.value > 0.5 ? 1 : 0, transform: [{ perspective: 600 }, { rotateY: `${(1 - v.value) * 180}deg` }] }))
  const back = useAnimatedStyle(() => ({ opacity: v.value > 0.5 ? 0 : 1, transform: [{ perspective: 600 }, { rotateY: `${v.value * 180}deg` }] }))
  return (
    <View>
      <Animated.View style={[{ position: 'absolute' }, back]}><Medal id={null} tier={0} size={size} /></Animated.View>
      <Animated.View style={front}><Medal id={id} tier={tier} size={size} live /></Animated.View>
    </View>
  )
}
