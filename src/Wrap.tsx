import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Modal, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { endOf } from '../shared/core'
import type { TableView } from '../shared/core'
import { Appear, Confetti, Rise } from './motion'
import { play } from './sound'
import { useDo, useData, useStore } from './store'
import { Bill, WideSign } from './StreetMoment'
import { Flash, Polaroid, Rope } from './momentArt'
import { Board, price } from './StreetTable'
import { c, sheet } from './theme'
import { Btn, T } from './ui'
import { INK } from './badgeArt'
import { BADGE_PINS } from '../shared/badges'
import { useFrame } from './frame'
import { rewards, tierOf } from './badges'
import { FlipMedal } from './Medal'
import { useBadges } from './newBadges'

/** How long after a meal it still gets its send-off. Later than that, the stickers are waiting in Plans. */
const FRESH = 3 * 3600_000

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
 * When a meal ends, the app says so: the camera flashes, everyone's photo hangs on the line,
 * confetti falls and the meal's numbers count up on the bill. Then what's worth doing next:
 * stickers, and wearing a badge the meal just earned.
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
  const go = (to: string) => {
    close()
    // Let this fade away first: iPhones won't open a page over one that's closing.
    setTimeout(() => router.push(to as never), 350)
  }
  const said = full?.chat?.length ?? 0
  const shot = x.album?.length ?? 0
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={[s.back, { backgroundColor: c.ground[x.dish] }]}>
        <View style={{ flex: 1, width }}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
            <View style={{ paddingTop: top + 18, paddingHorizontal: 20 }}>
              <T kind="big" style={{ textAlign: 'center' }}>{t('Xong bữa rồi!', 'That’s a wrap!')}</T>
            </View>
            {/* One last photo of everyone, pegged up on the line. */}
            <View style={{ alignItems: 'center', marginTop: 6 }}>
              <Rope width={width} />
              <Appear delay={150} rise={-40} style={{ marginTop: -14 }}>
                <View>
                  <Polaroid by="peg" tilt={-2.4} people={x.people} area={x.area} dish={x.dish} width={Math.min(width - 72, 330, height * (fresh.length ? 0.32 : 0.4))} caption={x.title} />
                  <Flash when={boom} />
                </View>
              </Appear>
            </View>
            <View style={s.under}>
              <Appear delay={350}>
                <Bill
                  title={t('Bữa này có', 'This meal')}
                  stamp={t('Đã ăn', 'Eaten')}
                  rows={[
                    // Not everyone remembers to check in, so this only ever says who was at the table.
                    { label: t('Người trong bàn', 'At the table'), n: x.people.length },
                    ...(said ? [{ label: t('Tin nhắn', 'Messages'), n: said }] : []),
                    ...(shot ? [{ label: t('Ảnh', 'Photos'), n: shot }] : []),
                  ]}
                  total={x.pay === 'treat' ? { label: price(x, t), n: '♥' } : { label: t('Mỗi người', 'Each'), n: price(x, t) }}
                />
              </Appear>
              {fresh.length > 0 && (
                <Appear delay={900}>
                  <Board style={{ gap: 12, paddingTop: 10, paddingBottom: 14 }}>
                    <T kind="title" color="#C42A1C" style={{ fontSize: 19, lineHeight: 27 }}>{t(fresh.length === 1 ? 'Huy hiệu mới!' : `${fresh.length} huy hiệu mới!`, fresh.length === 1 ? 'New badge!' : `${fresh.length} new badges!`)}</T>
                    {fresh.map((b, i) => (
                      <View key={b.id} style={s.wonRow}>
                        <FlipMedal id={b.id} tier={tierOf(b.level, b.levels.length)} size={80} delay={1300 + i * 350} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <T kind="bold" color={INK}>{t(...b.name)}</T>
                          <T kind="small" color="#5A6284">{t(...b.how(b.levels[b.level - 1]))}</T>
                          {rewards(b, b.level).map((r) => <T key={r[1]} kind="bold" color="#0B7A4B" style={{ fontSize: 13.5 }}>{`✓ ${t(...r)}`}</T>)}
                        </View>
                      </View>
                    ))}
                  </Board>
                </Appear>
              )}
            </View>
          </ScrollView>
          <Rise i={10} style={{ gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottom + 14 }}>
            {x.toThank.length > 0 && <WideSign label={t('Tặng sticker cho cả bàn', 'Hand out stickers')} onPress={() => go(`/thanks/${x.id}`)} />}
            {fresh.length > 0 && <WideSign tone="paper" label={t(`Đeo “${fresh[0].name[0]}” ngay`, `Wear “${fresh[0].name[1]}” now`)} onPress={wear} />}
            {x.toThank.length + fresh.length > 0 ? <Btn tone="plain" label={t('Để sau', 'Later')} onPress={close} style={{ minHeight: 44 }} /> : <WideSign label={t('Hẹn bữa sau!', 'Until next time!')} onPress={close} />}
          </Rise>
        </View>
      </View>
      <Confetti play={boom} />
    </Modal>
  )
}

const s = sheet(() => ({
  back: { flex: 1, alignItems: 'center' },
  under: { paddingHorizontal: 16, paddingTop: 20, gap: 18 },
  wonRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
}))
