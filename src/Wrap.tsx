import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Modal, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { endOf } from '../shared/core'

/** How long after a meal it still gets its send-off. Later than that, the stickers are waiting in Plans. */
const FRESH = 3 * 3600_000
import type { TableView } from '../shared/core'
import { extra } from './art'
import { Appear, Confetti, Float, Rise, useCount } from './motion'
import { play } from './sound'
import { useDo, useData, useStore } from './store'
import { TableArt } from './TableArt'
import { c, sheet } from './theme'
import { Btn, Pic, T } from './ui'
import { BADGE_PINS } from '../shared/badges'
import { useFrame } from './frame'
import { rewards, tierOf } from './badges'
import { FlipMedal } from './Medal'
import { useBadges } from './newBadges'

/** Meals already wrapped up on this phone, so each one ends with a bang only once. */
const KEY = 'scooch-wrapped'
let done: string[] | null = null
const loaded = AsyncStorage.getItem(KEY).then((s) => {
  try {
    done = JSON.parse(s ?? '[]')
  } catch {
    done = []
  }
})
let showing: TableView | null = null
const remember = (id: string) => {
  done = [id, ...(done ?? []).filter((x) => x !== id)].slice(0, 50)
  void AsyncStorage.setItem(KEY, JSON.stringify(done))
}

/** A meal you sat at that ended within the last few hours and hasn't been wrapped up yet. */
export const toWrap = (mine: TableView[] | undefined, now: number, seen: string[]) =>
  (mine ?? [])
    .filter((x) => (x.mine === 'seated' || x.mine === 'host') && x.people.length > 1 && now >= endOf(x) && now < endOf(x) + FRESH && !seen.includes(x.id))
    .sort((a, b) => b.at - a.at)
// Only the latest one gets the show; older ones from the same day are quietly marked done.

/**
 * When a meal ends, the app says so: the table drops in, everyone hops, confetti
 * falls and the meal's numbers count up, like the end of a workout. Then the
 * two things worth doing next: stickers, and a photo for Explore.
 */
export function Wrap() {
  const { me } = useStore()
  // Used here, where it's always running, so this phone knows which badges are old before a meal adds new ones.
  useBadges()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const [ready, setReady] = useState(done !== null)
  useEffect(() => void loaded.then(() => setReady(true)), [])
  // Looks every half minute, so a meal that ends while the app is open wraps up right then.
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  // The time now, so a meal the host just ended wraps up straight away.
  const now = Date.now()
  // Kept outside the screen too, so it survives the tabs being rebuilt while the app starts.
  const [open, setShown] = useState<TableView | null>(showing)
  const setOpen = (x: TableView | null) => ((showing = x), setShown(x))
  const due = ready && me && !open ? toWrap(data?.mine, now, done ?? []) : []
  const next = due[0]
  useEffect(() => {
    if (!next) return
    for (const y of [...due].reverse()) remember(y.id)
    setOpen(next)
  }, [next?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null
  // Keep the numbers fresh if the table changes while it's showing.
  const x = data?.mine.find((y) => y.id === open.id) ?? open
  return <WrapCard x={x} onClose={() => setOpen(null)} />
}

function WrapCard({ x: brief, onClose }: { x: TableView; onClose: () => void }) {
  const { t, me, call, refresh } = useStore()
  const { go: act } = useDo()
  const { fresh, seen } = useBadges()
  // A meal that ended by the clock changed nothing on the server, so ask again for what it earned.
  useEffect(() => refresh(), []) // eslint-disable-line react-hooks/exhaustive-deps
  const wear = () => {
    const pins = me?.pins?.map((p) => p.id)
    // The newest goes on; the rest move along the shelf.
    if (pins) void act(() => call('pins', { ids: [fresh[0].id, ...pins.filter((x) => x !== fresh[0].id)].slice(0, BADGE_PINS) }))
    go('/journey')
  }
  const close = () => {
    if (fresh.length) seen()
    onClose()
  }
  // The list only carries the last message; the full table has the whole chat to count.
  const { data: full } = useData('table', { id: brief.id })
  const x = full ?? brief
  const { top, bottom } = useSafeAreaInsets()
  const { width, height } = useFrame()
  const [boom, setBoom] = useState<number | null>(null)
  useEffect(() => {
    // The table lands first, then the bang.
    const id = setTimeout(() => {
      setBoom(Date.now())
      play('match')
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
    }, 450)
    return () => clearTimeout(id)
  }, [])
  // Not everyone remembers to check in, so this only ever says who was at the table.
  const came = x.people.length
  const go = (to: string) => {
    close()
    // Let this fade away first: iPhones won't open a page over one that's closing.
    setTimeout(() => router.push(to as never), 350)
  }
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={[s.back, { paddingTop: top + 24, paddingBottom: bottom + 16 }]}>
        <ScrollView style={{ flex: 1, alignSelf: 'stretch' }} contentContainerStyle={{ alignItems: 'center', gap: 22 }} showsVerticalScrollIndicator={false}>
        <Appear rise={60} style={{ alignItems: 'center' }}>
          <View style={[s.plate, { backgroundColor: c.ground[x.dish] }]}>
            <TableArt size={Math.min(width - 120, 240, height * (fresh.length ? 0.17 : 0.28))} dish={x.dish} people={x.people} seats={x.people.length} />
          </View>
        </Appear>
        <Appear delay={350} style={{ alignItems: 'center', gap: 6 }}>
          <View style={s.titleRow}>
            <T kind="big" color="#FFFFFF" style={{ textAlign: 'center' }}>{t('Xong bữa rồi!', 'That’s a wrap!')}</T>
            <Float seed={3} size={44}><Pic art={extra.party} size={44} /></Float>
          </View>
          <T color="#ffffffb3" style={{ textAlign: 'center' }} numberOfLines={2}>{x.title}</T>
        </Appear>
        {fresh.length > 0 && (
          <Appear delay={900} style={s.won}>
            <T kind="title" color="#FFC928" style={{ textAlign: 'center' }}>{t(fresh.length === 1 ? 'Huy hiệu mới!' : `${fresh.length} huy hiệu mới!`, fresh.length === 1 ? 'New badge!' : `${fresh.length} new badges!`)}</T>
            {fresh.map((b, i) => (
              <View key={b.id} style={s.wonRow}>
                <FlipMedal id={b.id} tier={tierOf(b.level, b.levels.length)} size={80} delay={1300 + i * 350} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T kind="bold" color="#FFFFFF">{t(...b.name)}</T>
                  <T kind="small" color="#ffffffb3">{t(...b.how(b.levels[b.level - 1]))}</T>
                  {rewards(b, b.level).map((r) => <T key={r[1]} kind="bold" color="#5FD9A0" style={{ fontSize: 13.5 }}>{`✓ ${t(...r)}`}</T>)}
                </View>
              </View>
            ))}
          </Appear>
        )}
        <View style={s.stats}>
          <Stat i={6} n={came} label={t('người trong bàn', 'at the table')} />
          <Stat i={7} n={full?.chat?.length ?? 0} label={t('tin nhắn', full?.chat?.length === 1 ? 'message' : 'messages')} />
          <Stat i={8} n={x.album?.length ?? 0} label={t('ảnh', x.album?.length === 1 ? 'photo' : 'photos')} />
        </View>
        </ScrollView>
        <Rise i={10} style={{ gap: 10, alignSelf: 'stretch' }}>
          {x.toThank.length > 0 && <Btn tone="white" label={t('Tặng sticker cho cả bàn', 'Hand out stickers')} onPress={() => go(`/thanks/${x.id}`)} />}
          {fresh.length > 0 && <Btn tone="plain" color="#FFFFFF" label={t(`Đeo “${fresh[0].name[0]}” ngay`, `Wear “${fresh[0].name[1]}” now`)} onPress={wear} />}
          <Btn tone="plain" color="#ffffffb3" label={t('Để sau', 'Later')} onPress={close} />
        </Rise>
      </View>
      <Confetti play={boom} />
    </Modal>
  )
}

function Stat({ i, n, label }: { i: number; n: number; label: string }) {
  const shown = useCount(n, 900)
  return (
    <Rise i={i} style={s.stat}>
      <T kind="big" color="#FFC928" style={{ textAlign: 'center' }}>{shown}</T>
      <T kind="small" color="#ffffffcc" style={{ textAlign: 'center' }}>{label}</T>
    </Rise>
  )
}

const s = sheet(() => ({
  back: { flex: 1, backgroundColor: '#101A3A', paddingHorizontal: 24, alignItems: 'center', gap: 22 },
  plate: { borderRadius: 40, padding: 20 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  won: { width: '100%', maxWidth: 440, backgroundColor: '#ffffff14', borderRadius: 26, padding: 18, gap: 14 },
  wonRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stats: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  stat: { flex: 1, backgroundColor: '#ffffff14', borderRadius: 22, paddingVertical: 14, gap: 2 },
}))
