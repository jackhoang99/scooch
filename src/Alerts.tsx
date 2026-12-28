import * as Haptics from 'expo-haptics'
import { openChat } from './nav'
import { router, usePathname } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Person, TableView } from '../shared/core'
import { extra, mascotArt, stickerArt } from './art'
import { play } from './sound'
import { useData, useStore } from './store'
import { c, sheet } from './theme'
import { Pic, T } from './ui'
import { readTags, tags } from './tags'
import { friendWords, offWords, stickerName } from './words'

type Alert = { key: string; to: string; title: string; body: string; who?: Pick<Person, 'mascot' | 'color'>; art?: number; good?: boolean }

const SHOW = 4500

/**
 * What changed at your tables while the app is open: someone asking for a stool
 * at your table, a waitlist, new chat messages, a meal to hand out stickers for.
 * Push notifications cover the same moments when the app is closed; this is
 * the banner that drops in while you're using it, and the only one in the demo.
 * (Getting a seat has its own big moment, YoureIn.)
 */
export function Alerts() {
  const { t, me } = useStore()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const mine = data?.mine
  const { data: chats } = useData('friendChats', undefined)
  const { data: got } = useData('gotStickers', undefined)
  const gotIn = useRef(false)
  const { data: notes } = useData('gotFeedback', undefined)
  const notesIn = useRef(false)
  const here = usePathname()
  const seen = useRef<Set<string> | null>(null)
  const chatsIn = useRef(false)
  const was = useRef<Record<string, TableView['mine']>>({})
  const [queue, setQueue] = useState<Alert[]>([])

  useEffect(() => {
    if (!mine || !me) return
    const fresh: Alert[] = []
    const first = seen.current === null
    const known = (seen.current ??= new Set())
    const note = (a: Alert) => {
      if (known.has(a.key)) return
      known.add(a.key)
      if (!first) fresh.push(a)
    }
    for (const x of mine) {
      const at = `/table/${x.id}`
      // The "You're coming" and "can't make it" of friends the host asked along.
      for (const i of x.invites ?? [])
        if (i.state !== 'waiting')
          note({
            key: `invite:${x.id}:${i.person.id}:${i.state}`, to: at, who: i.person, good: i.state === 'accepted', body: x.title,
            title: i.state === 'accepted' ? t(`${i.person.name} nhận lời rồi!`, `${i.person.name} is coming!`) : t(`${i.person.name} không đi được`, `${i.person.name} can’t make it`),
          })
      if (x.heir === me.id) note({ key: `heir:${x.id}`, to: at, who: x.host, good: true, title: t(`${x.host.name} nhờ bạn làm chủ bàn`, `${x.host.name} wants you to host`), body: x.title })
      else known.delete(`heir:${x.id}`)
      if (x.mine === 'seated' && was.current[x.id] === 'host') note({ key: `newhost:${x.id}:${x.host.id}`, to: at, who: x.host, good: true, title: t(`${x.host.name} là chủ bàn mới`, `${x.host.name} is hosting now`), body: x.title })
      if (x.mine === 'host')
        for (const a of x.asks)
          note({
            key: `ask:${x.id}:${a.person.id}:${a.at}`,
            to: at,
            who: a.person,
            good: true,
            title: a.plus
              ? t(`${a.person.name} và ${a.plus.name} xin hai ghế`, `${a.person.name} and ${a.plus.name} asked for two stools`)
              : t(`${a.person.name} xin một ghế`, `${a.person.name} asked for a stool`),
            body: `“${a.answer}” · ${x.title}`,
          })
      if (x.mine === 'expired' && was.current[x.id] === 'waiting')
        note({ key: `expired:${x.id}`, to: at, art: extra.sleep, title: t('Yêu cầu xin ghế đã hết hạn', 'Your request ran out'), body: t(`Chủ bàn chưa kịp trả lời. ${x.title}`, `The host didn’t answer in time. ${x.title}`) })
      if (x.mine === 'standby' && was.current[x.id] === 'waiting')
        note({ key: `standby:${x.id}`, to: at, art: extra.eyes, title: t('Bạn đang trong hàng chờ', 'You’re on the waitlist'), body: t(`Có ai nhường ghế là bạn vào ngay. ${x.title}`, `If a stool comes free, it’s yours. ${x.title}`) })
      const last = x.chat?.at(-1)
      // Not the host's hello that comes with a new seat: "You're in" already says it.
      const justIn = x.id in was.current && was.current[x.id] !== x.mine
      if (last && justIn) known.add(`chat:${last.id}`)
      if (last && last.from !== me.id && here !== `/chat/${x.id}`) {
        const from = x.people.find((p) => p.id === last.from)
        note({ key: `chat:${last.id}`, to: `/chat/${x.id}`, who: from, title: from && last.kind === 'text' && tags(last.text, me.id, x.people) ? t(`${from.name} nhắc tới bạn · ${x.title}`, `${from.name} tagged you · ${x.title}`) : from ? `${from.name} · ${x.title}` : x.title, body: last.kind === 'sticker' ? t('Đã gửi một sticker', 'Sent a sticker') : last.kind === 'spot' ? t('Đang chia sẻ vị trí', 'Sharing their location') : last.kind === 'late' ? t(`Tới trễ khoảng ${last.text} phút`, `Running about ${last.text} minutes late`) : readTags(last.text, x.people) })
      }
      if (x.toThank.length > 0)
        note({ key: `thank:${x.id}`, to: `/thanks/${x.id}`, art: extra.party, title: t(`Bữa “${x.title}” thế nào?`, `How was “${x.title}”?`), body: t('Dán sticker cho từng người trong bàn.', 'Give everyone at the table a sticker.') })
    }
    // Friends' messages load on their own: what was already there when they first arrive isn't news.
    if (chats && !chatsIn.current) {
      chatsIn.current = true
      for (const { last } of chats) if (last) known.add(`dm:${last.id}`)
    }
    for (const { person, last } of chats ?? [])
      if (last && last.from === person.id && here !== `/friend/${person.id}`)
        note({ key: `dm:${last.id}`, to: `/friend/${person.id}`, who: person, good: !!last.invite, title: last.invite ? t(`${person.name} rủ bạn đi ăn`, `${person.name} invited you to a table`) : person.name, body: t(...friendWords(last)) })
    // A sticker someone just gave you. The ones already there when the app opened aren't news.
    if (got && !gotIn.current) {
      gotIn.current = true
      for (const g of got) known.add(`sticker:${g.meal}:${g.sticker}:${g.at}`)
    }
    for (const g of got ?? [])
      note({ key: `sticker:${g.meal}:${g.sticker}:${g.at}`, to: '/inbox?tab=scooch', art: stickerArt[g.sticker], good: true, title: t(`Bạn nhận được sticker “${t(...stickerName[g.sticker])}”`, `You got a “${t(...stickerName[g.sticker])}” sticker`), body: t(`Từ một người ở bàn ${g.title}`, `From someone at ${g.title}`) })
    // A note someone left about you: Scooch says so, and the inbox has the words.
    if (notes && !notesIn.current) {
      notesIn.current = true
      for (const n of notes) known.add(`note:${n.at}:${n.notes.join(',')}`)
    }
    for (const n of notes ?? [])
      note({ key: `note:${n.at}:${n.notes.join(',')}`, to: '/inbox?tab=scooch', art: extra.party, good: true, title: 'Scooch', body: t('Một người ăn cùng bạn vừa gửi lời nhắn', 'Someone you ate with left you a note') })
    // A table called off under you, with the host's reason.
    for (const n of me.notices ?? [])
      if (n.removed) note({ key: `off:${n.id}`, to: '/plans', art: extra.sleep, title: t('Bạn không còn ghế ở bàn này', 'You no longer have a stool here'), body: n.title })
      else note({ key: `off:${n.id}`, to: '/plans', art: extra.sleep, title: t(...offWords(n).title), body: t(...offWords(n).why) })
    for (const f of me.friendAsks ?? []) note({ key: `befriend:${f.id}`, to: '/friends', who: f, good: true, title: t(`${f.name} muốn làm bạn ăn với bạn`, `${f.name} wants to be food friends`), body: t('Bấm để trả lời', 'Tap to answer') })
    // A new table that matches what you asked to hear about.
    for (const id of me.alertTables ?? [])
      note({ key: `match:${id}`, to: `/table/${id}`, art: extra.bell, good: true, title: t('Có bàn mới hợp với bạn!', 'A table you’d like just opened'), body: t('Bấm để xem trước khi kín chỗ.', 'Have a look before it fills up.') })
    was.current = Object.fromEntries(mine.map((x) => [x.id, x.mine]))
    if (fresh.length) setQueue((q) => [...q.filter((a) => !fresh.some((f) => f.to === a.to && a.key.startsWith('chat:') && f.key.startsWith('chat:'))), ...fresh])
  }, [mine, chats, got, notes, me, here, t])

  const top = queue[0]
  return top ? <Banner key={top.key} alert={top} onDone={() => setQueue((q) => q.slice(1))} /> : null
}

function Banner({ alert, onDone }: { alert: Alert; onDone: () => void }) {
  const { top } = useSafeAreaInsets()
  const still = useReducedMotion()
  const y = useSharedValue(still ? 0 : -160)
  // The parent's latest callback, reached from the animation thread through a plain function made here.
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })
  const finish = useRef(() => done.current()).current
  const leave = () => {
    y.value = withTiming(-180, { duration: 220 }, (ok) => {
      if (ok) scheduleOnRN(finish)
    })
  }
  useEffect(() => {
    y.value = withSpring(0, { damping: 17, stiffness: 190 })
    void (alert.good ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => {})
    play(alert.good ? 'success' : 'receive')
    const id = setTimeout(leave, SHOW)
    return () => clearTimeout(id)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const open = () => {
    // A message opens its chat over Messages, so Back goes to the rest of your messages.
    if (alert.to.startsWith('/chat/') || alert.to.startsWith('/friend/')) openChat(alert.to)
    else router.push(alert.to as never)
    leave()
  }
  // Flick it up to put it away.
  const flick = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onUpdate((g) => {
      y.value = Math.min(0, g.translationY)
    })
    .onEnd((g) => {
      if (g.translationY < -30 || g.velocityY < -500)
        y.value = withTiming(-180, { duration: 180 }, (ok) => {
          if (ok) scheduleOnRN(finish)
        })
      else y.value = withSpring(0, { damping: 17, stiffness: 190 })
    })
  const look = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))
  return (
    <GestureDetector gesture={flick}>
      <Animated.View style={[s.wrap, { top: top + 6 }, look]} accessibilityLiveRegion="polite">
        <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`${alert.title}. ${alert.body}`} style={({ pressed }) => [s.card, pressed && { transform: [{ scale: 0.98 }] }]}>
          {alert.who ? (
            <View style={[s.face, { backgroundColor: c.stool[alert.who.color] }]}><Pic art={mascotArt[alert.who.mascot]} size={32} still /></View>
          ) : (
            <Pic art={alert.art ?? extra.party} size={40} still />
          )}
          <View style={{ flex: 1 }}>
            <T kind="bold" numberOfLines={1} style={{ fontSize: 15 }}>{alert.title}</T>
            <T kind="small" color={c.soft} numberOfLines={2}>{alert.body}</T>
          </View>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  )
}

const s = sheet(() => ({
  wrap: { position: 'absolute', left: 10, right: 10, zIndex: 50 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 22, backgroundColor: c.white, boxShadow: `0 10px 30px ${c.shade}33`, borderWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  face: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
}))
