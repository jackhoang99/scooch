import * as Haptics from 'expo-haptics'
import { play } from './sound'
import { router, usePathname } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Modal, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { TableView } from '../shared/core'
import { useClear } from './up'
import { INK } from './badgeArt'
import { XIcon } from './icons'
import { Confetti } from './motion'
import { useData, useStore } from './store'
import { Ride } from './momentArt'
import { WideSign } from './StreetMoment'
import { Board, StreetHero, signs } from './StreetTable'
import { pavement, wardOf } from './wardScene'
import { c, sheet } from './theme'
import { Round, T } from './ui'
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
  }, [got])

  const at = usePathname()
  const go = (to: string) => {
    setGot(null)
    // Already there underneath: opening it again would take two Backs to leave.
    if (at !== to) router.push(to)
  }
  return (
    <Modal visible={!!got} transparent animationType="fade" onRequestClose={() => setGot(null)} statusBarTranslucent>
      {got && (
        <View style={[s.wrap, { backgroundColor: pavement(got.area) }]}>
          <View style={{ flex: 1, width }}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }} showsVerticalScrollIndicator={false}>
              <StreetHero
                table={got}
                scene={(w) => <Ride driver={got.host} rider={me ?? got.host} width={w} height={Math.min(300, Math.max(170, height * 0.33))} />}
                width={width}
                top={top}
                head={72}
                room={Math.min(300, Math.max(170, height * 0.33))}
                place={got.where?.place ?? got.area}
                shout={t('Có ghế rồi!', 'You’re in!')}
                over={when(got.at, lang)}
                status={<T kind="bold" color={signs[wardOf(got.area).sign].ink} style={{ fontSize: 16, lineHeight: 23 }}>{freed ? t('Có người nhường ghế, tới lượt bạn.', 'A stool came free, and it’s yours.') : t(`${got.host.name} đã xích vô cho bạn.`, `${got.host.name} scooched over for you.`)}</T>}
              />
              <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
                <Board>
                  <T kind="title" color={INK} style={{ fontSize: 18, lineHeight: 26 }}>{got.title}</T>
                  {got.where && <T color="#5A6284" style={{ fontSize: 15, lineHeight: 21 }}>{got.where.address}</T>}
                </Board>
              </View>
            </ScrollView>
            <View style={{ gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottom + 16 }}>
              <WideSign label={t('Chào cả bàn', 'Say hi to the table')} onPress={() => go(`/chat/${got.id}`)} />
              <WideSign tone="paper" label={t('Xem bàn', 'See the table')} onPress={() => go(`/table/${got.id}`)} />
            </View>
            <Round label={t('Đóng', 'Close')} onPress={() => setGot(null)} style={{ position: 'absolute', top: top + 12, right: 16 }}><XIcon size={20} color={c.ink} weight="bold" /></Round>
          </View>
          <Confetti play={got.id} />
        </View>
      )}
    </Modal>
  )
}

const s = sheet(() => ({
  wrap: { flex: 1, alignItems: 'center' },
}))
