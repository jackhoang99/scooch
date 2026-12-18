import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Modal, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MEAL, STORY_POST, endOf } from '../shared/core'

const DAY = 24 * 3600_000
import type { TableView } from '../shared/core'
import { extra } from './art'
import { Appear, Confetti, Float, Rise, useCount } from './motion'
import { play } from './sound'
import { useData, useStore } from './store'
import { TableArt } from './TableArt'
import { c, sheet } from './theme'
import { Btn, Pic, T } from './ui'
import { useFrame } from './frame'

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

/** A meal you sat at that ended within the last day and hasn't been wrapped up yet. */
export const toWrap = (mine: TableView[] | undefined, now: number, seen: string[]) =>
  (mine ?? [])
    .filter((x) => (x.mine === 'seated' || x.mine === 'host') && now >= endOf(x) && now < endOf(x) + DAY && !seen.includes(x.id))
    .sort((a, b) => b.at - a.at)
// Only the latest one gets the show; older ones from the same day are quietly marked done.

/**
 * When a meal ends, the app says so: the table drops in, everyone hops, confetti
 * falls and the meal's numbers count up, like the end of a workout. Then the
 * two things worth doing next: stickers, and a photo for Explore.
 */
export function Wrap() {
  const { me } = useStore()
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
  const { t } = useStore()
  // The list only carries the last message; the full table has the whole chat to count.
  const { data: full } = useData('table', { id: brief.id })
  const x = full ?? brief
  const { top, bottom } = useSafeAreaInsets()
  const { width } = useFrame()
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
  const came = x.arrived?.length || x.people.length
  const go = (to: string) => {
    onClose()
    // Let this fade away first: iPhones won't open a page over one that's closing.
    setTimeout(() => router.push(to as never), 350)
  }
  const canPost = Date.now() <= endOf(x) + STORY_POST - MEAL
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[s.back, { paddingTop: top + 24, paddingBottom: bottom + 16 }]}>
        <Appear rise={60} style={{ alignItems: 'center' }}>
          <View style={[s.plate, { backgroundColor: c.ground[x.dish] }]}>
            <TableArt size={Math.min(width - 120, 240)} dish={x.dish} people={x.people} seats={x.people.length} />
          </View>
        </Appear>
        <Appear delay={350} style={{ alignItems: 'center', gap: 6 }}>
          <View style={s.titleRow}>
            <T kind="big" color={c.white} style={{ textAlign: 'center' }}>{t('Xong bữa rồi!', 'That’s a wrap!')}</T>
            <Float seed={3} size={44}><Pic art={extra.party} size={44} /></Float>
          </View>
          <T color="#ffffffb3" style={{ textAlign: 'center' }} numberOfLines={2}>{x.title}</T>
        </Appear>
        <View style={s.stats}>
          <Stat i={6} n={came} label={t('người tới', 'showed up')} />
          <Stat i={7} n={full?.chat?.length ?? 0} label={t('tin nhắn', full?.chat?.length === 1 ? 'message' : 'messages')} />
          <Stat i={8} n={x.album?.length ?? 0} label={t('ảnh', x.album?.length === 1 ? 'photo' : 'photos')} />
        </View>
        <View style={{ flex: 1 }} />
        <Rise i={10} style={{ gap: 10, alignSelf: 'stretch' }}>
          {x.toThank.length > 0 && <Btn tone="white" label={t('Tặng sticker cho cả bàn', 'Hand out stickers')} onPress={() => go(`/thanks/${x.id}`)} />}
          {canPost && <Btn tone={x.toThank.length ? 'plain' : 'white'} label={t('Đăng một ảnh bữa ăn', 'Post a photo of the meal')} onPress={() => go(`/post/${x.id}`)} color={x.toThank.length ? c.white : undefined} />}
          <Btn tone="plain" color="#ffffffb3" label={t('Để sau', 'Later')} onPress={onClose} />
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
  stats: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  stat: { flex: 1, backgroundColor: '#ffffff14', borderRadius: 22, paddingVertical: 14, gap: 2 },
}))
