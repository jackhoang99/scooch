import { useEffect, useState } from 'react'
import { View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { HERE_FROM } from '../shared/core'
import { mascotArt } from './art'
import { INK } from './badgeArt'
import { MapPinIcon } from './icons'
import { Pop, Press, Pulse } from './motion'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Pic, T } from './ui'
import { timeLeft } from './when'

const DAY = 24 * 3600_000
const SUN = '#FFC928'

/**
 * The same countdown as the lock screen, on the table page: the time left, a bar
 * that fills toward the meal, and the frog bobbing harder the closer it gets.
 */
export function Countdown({ at, dish, onCheckIn, busy }: { at: number; dish: string; /** Shown once it's almost time: check in early and go live. */ onCheckIn?: () => void; busy?: boolean }) {
  const { t, lang } = useStore()
  const still = useReducedMotion()
  const [now, setNow] = useState(Date.now)
  const left = at - now
  // Once a second in the last minute, otherwise a few times a minute is plenty.
  useEffect(() => {
    const id = setTimeout(() => setNow(Date.now()), left <= 61_000 ? (((left % 1000) + 1000) % 1000 || 1000) + 30 : 5_000)
    return () => clearTimeout(id)
  }, [now, left])

  const done = Math.min(1, Math.max(0, 1 - left / DAY))
  const fill = useSharedValue(still ? done : 0)
  useEffect(() => {
    fill.value = withTiming(done, { duration: still ? 0 : 900, easing: Easing.out(Easing.cubic) })
  }, [done, still, fill])
  const bar = useAnimatedStyle(() => ({ transform: [{ scaleX: fill.value }] }))

  const label = timeLeft(left, lang)
  // "Almost time" is when check-in opens.
  const soon = left < HERE_FROM
  const early = soon && !!onCheckIn
  return (
    <View style={s.card}>
      <Press disabled={!early} onPress={onCheckIn} depth={0.97} accessibilityRole="timer" accessibilityLabel={t(`Bắt đầu sau ${label}`, `Starts in ${label}`)} style={s.top}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={s.row}>
            {soon && <Pulse color={SUN} size={7} />}
            <T kind="small" color="#ffffffb3">{soon ? t('Sắp tới giờ rồi!', 'Almost time!') : t('Bắt đầu sau', 'Starts in')}</T>
          </View>
          {/* Bounces each time the minute (or, at the end, the second) changes. */}
          <Pop when={label} big={1.06}>
            <T kind="title" color={SUN} style={s.time}>{label}</T>
          </Pop>
        </View>
        <Pic art={mascotArt.frog} size={soon ? 54 : 46} />
      </Press>
      <View style={s.track}>
        <Animated.View style={[s.fill, bar]} />
      </View>
      <T kind="small" color="#ffffffb3">{dish}</T>
      {early && (
        <Pop when={early} big={1.08}>
          <Btn tone="white" icon={<MapPinIcon size={19} color={c.ink} weight="fill" />} label={t('Tới sớm rồi? Điểm danh', 'Here early? Check in')} disabled={busy} onPress={onCheckIn} />
        </Pop>
      )}
    </View>
  )
}

const s = sheet(() => ({
  card: { backgroundColor: '#24463F', borderRadius: 16, borderWidth: 2.4, borderColor: INK, padding: 18, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  time: { fontSize: 26, lineHeight: 36, fontVariant: ['tabular-nums'] },
  track: { height: 12, borderRadius: 6, borderWidth: 2, borderColor: INK, backgroundColor: '#FFF9E8', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: SUN, transformOrigin: 'left', borderRadius: 4 },
}))
