import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import Svg, { Circle, Ellipse, G, Line, Rect } from 'react-native-svg'
import { DishPic } from './DishPic'
import type { Color, Dish, Person, Vibe } from '../shared/core'
import { mascotArt } from './art'
import { Face, wornBy } from './Face'
import { CheckIcon, ClockIcon } from './icons'
import { Pop, useLoop } from './motion'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Pic } from './ui'
import { vibeLook } from './vibes'

type Sitter = Pick<Person, 'id' | 'name' | 'mascot' | 'color' | 'pins' | 'tasted'>
type Props = {
  size: number
  dish: Dish
  people: Sitter[]
  seats: number
  /** Someone whose stool is still waiting for the host's answer. */
  asking?: Sitter | null
  onEmpty?: () => void
  onPerson?: (id: string) => void
  /** Mascots hop on their stools in turn, for as long as it's on screen. On by default. */
  bounce?: boolean
  /**
   * Who has checked in, once check-in is open. People who are here hop on their stool
   * with a green tick; everyone else sits still and dimmed with a grey clock, their place
   * at the table not set yet. (A dashed stool means something else: asked, waiting for the host.)
   */
  here?: string[]
  /** The table's vibe dresses the table top: its colour, a rim, and candles or confetti. */
  vibe?: Vibe | null
}

/** Candles for a romantic table, confetti for a lively one, a ring of dots for the rest. */
function Dressing({ vibe, mid, r, size }: { vibe: Vibe; mid: number; r: number; size: number }) {
  const v = vibeLook[vibe]
  const at = (a: number, d: number) => ({ x: mid + Math.cos(a) * r * d, y: mid + Math.sin(a) * r * d })
  if (vibe === 'romantic') {
    return (
      <G>
        {[-0.62, 0.62].map((a) => {
          const { x, y } = at(a - Math.PI / 2, 0.72)
          const w = size * 0.016
          return (
            <G key={a}>
              <Rect x={x - w} y={y - w * 1.2} width={w * 2} height={w * 3.2} rx={w * 0.4} fill="#FFF7EC" stroke="#E9C9A5" strokeWidth={size * 0.003} />
              <Ellipse cx={x} cy={y - w * 2.1} rx={w * 0.7} ry={w * 1.2} fill="#FFB347" />
              <Ellipse cx={x} cy={y - w * 1.9} rx={w * 0.35} ry={w * 0.6} fill="#FFF1A8" />
            </G>
          )
        })}
        {Array.from({ length: 7 }, (_, i) => {
          const { x, y } = at((i / 7) * 2 * Math.PI + 0.4, 0.82)
          return <Ellipse key={i} cx={x} cy={y} rx={size * 0.009} ry={size * 0.006} fill={v.rim} opacity={0.7} transform={`rotate(${i * 50} ${x} ${y})`} />
        })}
      </G>
    )
  }
  if (vibe === 'lively') {
    const colours = ['#F08A24', '#2F6BFF', '#E5486D', '#3BB39A', '#F5C518']
    return (
      <G>
        {Array.from({ length: 14 }, (_, i) => {
          const { x, y } = at((i / 14) * 2 * Math.PI + 0.2, i % 2 ? 0.66 : 0.84)
          return <Rect key={i} x={x} y={y} width={size * 0.012} height={size * 0.006} fill={colours[i % colours.length]} transform={`rotate(${i * 37} ${x} ${y})`} />
        })}
      </G>
    )
  }
  return (
    <G>
      {Array.from({ length: 12 }, (_, i) => {
        const { x, y } = at((i / 12) * 2 * Math.PI, 0.665)
        return <Circle key={i} cx={x} cy={y} r={size * 0.0045} fill={v.rim} opacity={0.55} />
      })}
    </G>
  )
}

/** The whole idea in one picture: a steel table from above, and who is on each stool. */
export function TableArt({ size, dish, people, seats, asking, onEmpty, onPerson, bounce = true, here, vibe }: Props) {
  const v = vibe ? vibeLook[vibe] : null
  const { t } = useStore()
  const mid = size / 2
  const r = size * 0.275
  const mine = size * (seats > 6 ? 0.19 : 0.215)
  const spots = Array.from({ length: seats }, (_, i) => {
    const sitter = people[i]
    const waits = !sitter && i === people.length && asking ? asking : null
    const arrived = !!here && !!sitter && here.includes(sitter.id)
    const missing = !!here && !!sitter && !arrived
    return { angle: (i / seats) * 2 * Math.PI - Math.PI / 2, sitter, waits, arrived, missing }
  })
  return (
    // Only the stools and faces take taps: anything else falls through to what's behind (a card that opens on tap).
    <View pointerEvents="box-none" style={{ width: size, height: size }}>
      <Svg pointerEvents="none" width={size} height={size} style={StyleSheet.absoluteFill}>
        <Ellipse cx={mid} cy={mid + size * 0.03} rx={r} ry={r} fill={c.shade} opacity={0.22} />
        <Circle cx={mid} cy={mid} r={r} fill={v?.top ?? '#DCE4F3'} />
        {v && <Circle cx={mid} cy={mid} r={r * 0.985} fill="none" stroke={v.rim} strokeWidth={size * 0.016} />}
        <Circle cx={mid} cy={mid} r={r * 0.93} fill="none" stroke="#fff" strokeWidth={size * 0.012} />
        <Circle cx={mid} cy={mid} r={r * 0.6} fill={v?.inner ?? '#CBD6EC'} />
        {vibe && <Dressing vibe={vibe} mid={mid} r={r} size={size} />}
        {spots.map(({ angle, sitter, missing }, i) => {
          if (!sitter) return null
          const x = mid + Math.cos(angle) * r * 0.77, y = mid + Math.sin(angle) * r * 0.77, b = size * 0.037
          return (
            <G key={i} opacity={missing ? 0.3 : 1} transform={`rotate(${(angle * 180) / Math.PI + 90} ${x} ${y})`}>
              <Circle cx={x} cy={y} r={b} fill="#fff" />
              <Circle cx={x} cy={y} r={b * 0.72} fill="none" stroke="#2F6BFF" strokeWidth={size * 0.005} />
              <Line x1={x + b * 1.35} y1={y - b} x2={x + b * 1.35} y2={y + b} stroke="#A8442A" strokeWidth={size * 0.008} strokeLinecap="round" />
              <Line x1={x + b * 1.75} y1={y - b} x2={x + b * 1.75} y2={y + b} stroke="#A8442A" strokeWidth={size * 0.008} strokeLinecap="round" />
            </G>
          )
        })}
      </Svg>
      <DishPic dish={dish} size={r * 1.02} live style={{ position: 'absolute', left: mid - r * 0.51, top: mid - r * 0.53 }} />
      {spots.map(({ angle, sitter, waits, arrived, missing }, i) => {
        const who = sitter ?? waits
        const tap = who ? (sitter && onPerson ? () => onPerson(sitter.id) : null) : (onEmpty ?? null)
        const label = sitter ? `${sitter.name}${arrived ? t(', đã tới', ', here') : missing ? t(', chưa tới', ', not here yet') : ''}` : waits ? t('Ghế của bạn, đang chờ', 'Your stool, waiting') : t('Ghế trống', 'Empty stool')
        const inside = (
          <>
            <View style={[styles.fill, missing && { opacity: 0.5 }]}>
              {/* Someone wearing a badge sits in its frame; it takes the stool's place, a little bigger. */}
              {who && wornBy(who) ? (
                <View style={[styles.framed, { left: -mine * 0.06, top: -mine * 0.06 }, waits && { opacity: 0.55 }]}><Face person={who} size={mine * 1.12} still /></View>
              ) : (
                <Stool size={mine} color={who?.color} faint={!!waits} />
              )}
              {who && !wornBy(who) && <Pic still art={mascotArt[who.mascot]} size={mine * 0.8} style={[styles.sitter, waits && { opacity: 0.55 }]} />}
            </View>
            {(arrived || missing) && (
              <Pop when={arrived} big={1.5} style={[styles.tick, { width: mine * 0.38, height: mine * 0.38, borderRadius: mine * 0.19, backgroundColor: arrived ? '#1FA855' : '#8A93A8' }]}>
                {arrived ? <CheckIcon size={mine * 0.22} color="#FFFFFF" weight="bold" /> : <ClockIcon size={mine * 0.24} color="#FFFFFF" weight="bold" />}
              </Pop>
            )}
          </>
        )
        return (
          <Spot key={i + (who?.id ?? '-')} angle={angle} far={size * 0.4} center={mid} size={mine} delay={i * 45} bounce={bounce && !missing ? (who ? 'hop' : 'pulse') : undefined} beat={i}>
            {/* Only a stool that does something is a button, so a table inside a card never nests one button in another. */}
            {tap ? (
              <Pressable style={styles.fill} onPress={tap} accessibilityRole="button" hitSlop={6} accessibilityLabel={label}>{inside}</Pressable>
            ) : (
              <View style={styles.fill} accessibilityLabel={label}>{inside}</View>
            )}
          </Spot>
        )
      })}
    </View>
  )
}

/** One hop and then a rest, as fractions of the loop: up, down, a small bounce, still. */
const HOP = 1660
const at = [0, 0.157, 0.222, 0.277, 0.31, 0.338, 1]
const height = [0, 1, 0, 0.25, 0, 0, 0]

/** Stools scoot in towards the table when they appear, then each one hops in turn, round the table. */
/** True around a table that is coming back into view (a rewound card): its stools are already in their places, so they don't fly in again. */
export const Settled = createContext(false)

function Spot({ angle, far, center, size, delay, bounce, beat = 0, children }: { angle: number; far: number; center: number; size: number; delay: number; bounce?: 'hop' | 'pulse'; beat?: number; children: React.ReactNode }) {
  const still = useReducedMotion()
  const settled = useContext(Settled)
  const away = useRef(new Animated.Value(still || settled ? 0 : 1)).current
  const { t } = useLoop(HOP, !!bounce)
  useEffect(() => {
    if (still) return
    const a = Animated.spring(away, { toValue: 0, delay, damping: 18, stiffness: 130, mass: 1, useNativeDriver: Platform.OS !== 'web' })
    a.start()
    return () => a.stop()
  }, [away, delay, still])
  const style = useMemo(() => {
    // Each stool takes its turn by starting a little later in the same loop.
    const late = (beat * 260) % HOP / HOP
    const points = [...new Set([0, 1, ...at.map((x) => (x + late) % 1)])].sort((a, b) => a - b)
    const jump = points.map((p) => {
      const x = (((p - late) % 1) + 1) % 1
      const i = Math.max(1, at.findIndex((v) => v >= x))
      return height[i - 1] + ((height[i] - height[i - 1]) * (x - at[i - 1])) / (at[i] - at[i - 1])
    })
    const hop = (to: (j: number) => number) => t.interpolate({ inputRange: points, outputRange: jump.map(to) })
    const slide = (n: number) => away.interpolate({ inputRange: [0, 1], outputRange: [0, n * size * 0.9] })
    return {
      opacity: away.interpolate({ inputRange: [0, 1], outputRange: [1, 0.1], extrapolate: 'clamp' }),
      transform: [
        { translateX: slide(Math.cos(angle)) },
        { translateY: Animated.add(slide(Math.sin(angle)), hop((j) => (bounce === 'hop' ? -j * size * 0.28 : 0))) },
        { scale: hop((j) => 1 + j * (bounce === 'pulse' ? 0.12 : 0.04)) },
      ],
    }
  }, [angle, size, bounce, beat, t, away])
  // The seat's real place is in its layout, not the animation, so taps always land on it.
  return <Animated.View style={[{ position: 'absolute', left: center - size / 2 + Math.cos(angle) * far, top: center - size / 2 + Math.sin(angle) * far, width: size, height: size }, style]}>{children}</Animated.View>
}

/** A plastic stool from above. Without a colour it is free, marked with a plus. */
export function Stool({ size, color, faint }: { size: number; color?: Color; faint?: boolean }) {
  const fill = color ? c.stool[color] : '#fff'
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={faint ? 0.75 : 1}>
      <Rect x="4" y="10" width="92" height="90" rx="28" fill={'#101A3A'} opacity={0.2} />
      <Rect x="4" y="3" width="92" height="90" rx="28" fill={fill} />
      <Rect x="14" y="12" width="72" height="72" rx="20" fill={color ? '#fff' : '#101A3A'} opacity={color ? 0.22 : 0.07} />
      {!color && <Line x1="50" y1="32" x2="50" y2="64" stroke={'#101A3A'} strokeWidth="9" strokeLinecap="round" />}
      {!color && <Line x1="34" y1="48" x2="66" y2="48" stroke={'#101A3A'} strokeWidth="9" strokeLinecap="round" />}
      {faint && <Rect x="4" y="3" width="92" height="90" rx="28" fill="none" stroke={'#101A3A'} strokeWidth="5" strokeDasharray="12 10" />}
    </Svg>
  )
}

const styles = sheet(() => ({
  fill: { flex: 1 },
  framed: { position: 'absolute' },
  sitter: { position: 'absolute', left: '10%', top: '7%' },
  tick: { position: 'absolute', right: '-12%', top: '-12%', borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
}))
