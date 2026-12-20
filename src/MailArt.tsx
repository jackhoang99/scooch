import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg'
import { mascotArt } from './art'
import { c } from './theme'
import { Pic } from './ui'

const STRIPES = ['#F2402F', '#FFFFFF', '#2F6BFF', '#FFFFFF']

/**
 * Scooch's envelope for the email screens: the flap is the striped street-kitchen
 * awning from the welcome screen, and the frog peeks out of it. When the code is
 * on its way (`sent`), the frog hops up out of the envelope. While the email is
 * still going (`sending`), the envelope wiggles and three dots pulse above it.
 */
export function MailArt({ sent, sending, width = 220 }: { sent: boolean; sending?: boolean; width?: number }) {
  const w = width, h = w * 0.62, top = w * 0.32, H = top + h
  const still = useReducedMotion()
  const rise = useSharedValue(0)
  const bob = useSharedValue(0)
  const wiggle = useSharedValue(0)
  useEffect(() => {
    wiggle.value =
      sending && !still
        ? withRepeat(withSequence(withTiming(1, { duration: 160, easing: Easing.inOut(Easing.quad) }), withTiming(-1, { duration: 320, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 160 }), withTiming(0, { duration: 260 })), -1)
        : withSpring(0)
  }, [sending, still, wiggle])
  const shake = useAnimatedStyle(() => ({ transform: [{ rotate: `${wiggle.value * 4}deg` }, { translateY: -Math.abs(wiggle.value) * 4 }] }))
  useEffect(() => {
    rise.value = withSpring(sent ? 1 : 0, { damping: 9, stiffness: 120 })
  }, [sent, rise])
  useEffect(() => {
    bob.value = withDelay(400, withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) })), -1))
  }, [bob])
  const frog = useAnimatedStyle(() => ({ transform: [{ translateY: top + h * 0.2 - rise.value * w * 0.3 - bob.value * 6 }, { rotate: `${(bob.value - 0.5) * 6}deg` }] }))
  // Stripes across the whole width, clipped to the flap's triangle.
  const stripes = (id: string, d: string) => (
    <>
      <Defs><ClipPath id={id}><Path d={d} /></ClipPath></Defs>
      <G clipPath={`url(#${id})`}>
        {Array.from({ length: 8 }, (_, i) => <Rect key={i} x={(i * w) / 8} y={0} width={w / 8 + 0.5} height={H} fill={STRIPES[i % 4]} />)}
      </G>
      <Path d={d} fill="none" stroke={c.ink} strokeWidth={3} strokeLinejoin="round" />
    </>
  )
  const flap = `M3 ${top} L${w / 2} ${top - w * 0.3} L${w - 3} ${top} Z`
  const pocket = `M3 ${top + h * 0.28} L${w / 2} ${top + h * 0.62} L${w - 3} ${top + h * 0.28} L${w - 3} ${H - 3} L3 ${H - 3} Z`
  return (
    <Animated.View style={[{ width: w, height: H, alignSelf: 'center' }, shake]} accessible={false}>
      {sending && (
        <View style={{ position: 'absolute', top: -26, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
          {[0, 1, 2].map((i) => <Dot key={i} i={i} still={still} />)}
        </View>
      )}
      {/* The back of the envelope and its open, striped flap. */}
      <Svg width={w} height={H} style={{ position: 'absolute' }}>
        {stripes('flap', flap)}
        <Rect x={3} y={top} width={w - 6} height={h - 3} rx={14} fill={c.stool.yellow} stroke={c.ink} strokeWidth={3} />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: (w - w * 0.46) / 2, top: 0 }, frog]}>
        <Pic art={mascotArt.frog} size={w * 0.46} still />
      </Animated.View>
      {/* The front pocket, over the frog. */}
      <Svg width={w} height={H} style={{ position: 'absolute' }}>
        <Path d={pocket} fill={c.white} stroke={c.ink} strokeWidth={3} strokeLinejoin="round" />
        <Path d={`M3 ${H - 3} L${w * 0.38} ${top + h * 0.52} M${w - 3} ${H - 3} L${w * 0.62} ${top + h * 0.52}`} stroke={c.line} strokeWidth={3} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  )
}

/** One dot of the "on its way" trio, pulsing a beat after the one before. */
function Dot({ i, still }: { i: number; still: boolean }) {
  const p = useSharedValue(0)
  useEffect(() => {
    if (!still) p.value = withDelay(i * 180, withRepeat(withSequence(withTiming(1, { duration: 300 }), withTiming(0, { duration: 300 }), withTiming(0, { duration: 300 })), -1))
  }, [i, still, p])
  const look = useAnimatedStyle(() => ({ opacity: still ? 0.6 : 0.3 + p.value * 0.7, transform: [{ translateY: -p.value * 6 }] }))
  return <Animated.View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.ink }, look]} />
}
