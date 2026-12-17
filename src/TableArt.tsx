import { useEffect } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated'
import Svg, { Circle, Ellipse, G, Line, Rect } from 'react-native-svg'
import type { Color, Dish, Person } from '../shared/core'
import { dishArt, mascotArt } from './art'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Pic } from './ui'

type Sitter = Pick<Person, 'id' | 'name' | 'mascot' | 'color'>
type Props = {
  size: number
  dish: Dish
  people: Sitter[]
  seats: number
  /** Someone whose stool is still waiting for the host's answer. */
  asking?: Sitter | null
  onEmpty?: () => void
  onPerson?: (id: string) => void
}

/** The whole idea in one picture: a steel table from above, and who is on each stool. */
export function TableArt({ size, dish, people, seats, asking, onEmpty, onPerson }: Props) {
  const { t } = useStore()
  const mid = size / 2
  const r = size * 0.275
  const mine = size * (seats > 6 ? 0.19 : 0.215)
  const spots = Array.from({ length: seats }, (_, i) => {
    const sitter = people[i]
    const waits = !sitter && i === people.length && asking ? asking : null
    return { angle: (i / seats) * 2 * Math.PI - Math.PI / 2, sitter, waits }
  })
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Ellipse cx={mid} cy={mid + size * 0.03} rx={r} ry={r} fill={c.shade} opacity={0.22} />
        <Circle cx={mid} cy={mid} r={r} fill="#DCE4F3" />
        <Circle cx={mid} cy={mid} r={r * 0.93} fill="none" stroke="#fff" strokeWidth={size * 0.012} />
        <Circle cx={mid} cy={mid} r={r * 0.6} fill="#CBD6EC" />
        {spots.map(({ angle, sitter }, i) => {
          if (!sitter) return null
          const x = mid + Math.cos(angle) * r * 0.77, y = mid + Math.sin(angle) * r * 0.77, b = size * 0.037
          return (
            <G key={i} transform={`rotate(${(angle * 180) / Math.PI + 90} ${x} ${y})`}>
              <Circle cx={x} cy={y} r={b} fill="#fff" />
              <Circle cx={x} cy={y} r={b * 0.72} fill="none" stroke="#2F6BFF" strokeWidth={size * 0.005} />
              <Line x1={x + b * 1.35} y1={y - b} x2={x + b * 1.35} y2={y + b} stroke="#A8442A" strokeWidth={size * 0.008} strokeLinecap="round" />
              <Line x1={x + b * 1.75} y1={y - b} x2={x + b * 1.75} y2={y + b} stroke="#A8442A" strokeWidth={size * 0.008} strokeLinecap="round" />
            </G>
          )
        })}
      </Svg>
      <Pic art={dishArt[dish]} size={r * 1.02} style={{ position: 'absolute', left: mid - r * 0.51, top: mid - r * 0.53 }} />
      {spots.map(({ angle, sitter, waits }, i) => {
        const who = sitter ?? waits
        const tap = who ? (sitter && onPerson ? () => onPerson(sitter.id) : null) : (onEmpty ?? null)
        const label = sitter ? sitter.name : waits ? t('Ghế của bạn, đang chờ', 'Your stool, waiting') : t('Ghế trống', 'Empty stool')
        const inside = (
          <>
            <Stool size={mine} color={who?.color} faint={!!waits} />
            {who && <Pic art={mascotArt[who.mascot]} size={mine * 0.8} style={[styles.sitter, waits && { opacity: 0.55 }]} />}
          </>
        )
        return (
          <Spot key={i + (who?.id ?? '-')} angle={angle} far={size * 0.4} center={mid} size={mine} delay={i * 45}>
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

/** Stools scoot in towards the table when they appear. */
function Spot({ angle, far, center, size, delay, children }: { angle: number; far: number; center: number; size: number; delay: number; children: React.ReactNode }) {
  const away = useSharedValue(1)
  useEffect(() => {
    away.value = withDelay(delay, withSpring(0, { damping: 11, stiffness: 130 }))
  }, [away, delay])
  const style = useAnimatedStyle(() => {
    const d = far + away.value * size * 0.9
    return { opacity: 1 - Math.min(1, Math.max(0, away.value)) * 0.9, transform: [{ translateX: Math.cos(angle) * d }, { translateY: Math.sin(angle) * d }] }
  })
  return <Animated.View style={[{ position: 'absolute', left: center - size / 2, top: center - size / 2, width: size, height: size }, style]}>{children}</Animated.View>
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

const styles = sheet(() => ({ fill: { flex: 1 }, sitter: { position: 'absolute', left: '10%', top: '7%' } }))
