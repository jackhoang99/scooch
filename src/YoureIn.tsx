import * as Haptics from 'expo-haptics'
import { play } from './sound'
import { router, usePathname } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Animated, Modal, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { TableView } from '../shared/core'
import { useClear } from './up'
import { extra, mascotArt } from './art'
import { XIcon } from './icons'
import { Confetti } from './motion'
import { useData, useStore } from './store'
import { TableArt } from './TableArt'
import { c, sheet } from './theme'
import { Btn, Pic, Round, T } from './ui'
import { when } from './when'
import { useFrame } from './frame'

/** Notices the moment a waiting stool becomes yours, wherever you are in the app, and makes a moment of it. */
export function YoureIn() {
  const { t, lang, me } = useStore()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const mine = data?.mine
  // iPhones won't show this over an open sheet, so it waits until there's room.
  const clear = useClear()
  const { top, bottom } = useSafeAreaInsets()
  const { width, height } = useFrame()
  const waiting = useRef<string[]>([])
  const lined = useRef<string[]>([])
  // Whether the stool came from the waitlist, where nobody said yes just now: it simply came free.
  const [freed, setFreed] = useState(false)
  const [won, setGot] = useState<TableView | null>(null)
  const got = clear ? won : null
  const pop = useRef(new Animated.Value(0)).current
  const bob = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!mine) return
    const now = mine.find((x) => x.mine === 'seated' && waiting.current.includes(x.id))
    const fromLine = !!now && lined.current.includes(now.id)
    lined.current = mine.filter((x) => x.mine === 'standby').map((x) => x.id)
    waiting.current = mine.filter((x) => x.mine === 'waiting' || x.mine === 'standby').map((x) => x.id)
    if (!now) return
    setFreed(fromLine)
    setGot(now)
  }, [mine])

  useEffect(() => {
    if (!got) return
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
    play('match')
    pop.setValue(0)
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start()
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [got, pop, bob])

  const at = usePathname()
  const go = (to: string) => {
    setGot(null)
    // Already there underneath: opening it again would take two Backs to leave.
    if (at !== to) router.push(to)
  }
  const short = height < 700
  const size = Math.min(width - 60, height * (short ? 0.26 : 0.34))
  return (
    <Modal visible={!!got} transparent animationType="fade" onRequestClose={() => setGot(null)} statusBarTranslucent>
      {got && (
        <View style={[s.wrap, { backgroundColor: c.ground[got.dish], paddingTop: top + 12, paddingBottom: bottom + 18 }]}>
          <Round label={t('Đóng', 'Close')} onPress={() => setGot(null)} style={s.close}><XIcon size={20} color={c.ink} weight="bold" /></Round>
          <View style={s.middle}>
            {height >= 600 && <Animated.View style={{ flexDirection: 'row', alignItems: 'center', transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }] }}>
              {me && <Pic art={mascotArt[me.mascot]} size={64} style={{ transform: [{ rotate: '-10deg' }] }} />}
              <Pic art={extra.party} size={78} />
              <Pic art={mascotArt[got.host.mascot]} size={64} style={{ transform: [{ rotate: '10deg' }] }} />
            </Animated.View>}
            <Animated.View style={{ opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }, { rotate: '-3deg' }] }}>
              <T kind="big" style={[s.shout, short && { fontSize: 38, lineHeight: 52 }]} accessibilityRole="header">{t('Có ghế rồi!', 'You’re in!')}</T>
            </Animated.View>
            <T kind="bold" style={{ textAlign: 'center', fontSize: 17 }}>
              {freed ? t('Có người nhường ghế, tới lượt bạn.', 'A stool came free, and it’s yours.') : t(`${got.host.name} đã xích vô cho bạn.`, `${got.host.name} scooched over for you.`)}
            </T>
            <TableArt size={size} dish={got.dish} people={got.people} seats={got.seats} />
            <T style={{ textAlign: 'center' }}>{`${got.title} · ${when(got.at, lang)}`}</T>
          </View>
          <View style={{ gap: 10 }}>
            <Btn label={t('Chào cả bàn', 'Say hi to the table')} onPress={() => go(`/chat/${got.id}`)} />
            <Btn tone="white" label={t('Xem địa chỉ', 'See the address')} onPress={() => go(`/table/${got.id}`)} />
          </View>
          <Confetti play={got.id} />
        </View>
      )}
    </Modal>
  )
}

const s = sheet(() => ({
  wrap: { flex: 1, paddingHorizontal: 22, justifyContent: 'space-between' },
  close: { alignSelf: 'flex-end' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  shout: { fontSize: 52, lineHeight: 70, textAlign: 'center' },
}))
