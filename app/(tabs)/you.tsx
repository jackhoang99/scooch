import type { Person } from '../../shared/core'
import { router, useLocalSearchParams } from 'expo-router'
import { openChat } from '../../src/nav'
import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import type { ScrollView } from 'react-native'
import type { ComponentRef } from 'react'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { mascotArt } from '../../src/art'
import { ChatCircleDotsIcon, EyeIcon, GearSixIcon, HeartIcon, PencilSimpleIcon } from '../../src/icons'
import { badgeLook } from '../../src/badges'
import { Medal } from '../../src/Medal'
import { Face, wornBy } from '../../src/Face'
import { BadgeCard } from '../../src/BadgeCard'
import { PersonCard, showUp } from '../../src/PersonCard'
import { Strength, improve } from '../../src/Strength'
import { useData, useDo, useStore } from '../../src/store'
import { friendKey, readAt, useReadMarks } from '../../src/unread'
import { Head, useScrolled } from '../../src/Head'
import { useTop } from '../../src/top'
import { useCount } from '../../src/motion'
import { c, sheet } from '../../src/theme'
import { noticesFor } from '../../src/notices'
import { Btn, Group, Label, Pic, Round, Row, Sheet, T } from '../../src/ui'
import { day } from '../../src/when'

export default function You() {
  const { me, call, t, lang } = useStore()
  const { go, busy } = useDo()
  const { top } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const list = useTop<ComponentRef<typeof ScrollView>>('you')
  const [preview, setPreview] = useState(false)
  const [friend, setFriend] = useState<Person | null>(null)
  // A food-friend request's notification lands here with ?friends=1, and the page scrolls to the Food friends list.
  const { friends: jump } = useLocalSearchParams<{ friends?: string }>()
  const friendsAt = useRef<number | null>(null)
  const toFriends = () => {
    if (!jump || friendsAt.current === null) return
    list.current?.scrollTo({ y: Math.max(0, friendsAt.current - 80), animated: true })
    router.setParams({ friends: undefined })
  }
  useEffect(toFriends, [jump]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!me) return null
  const rate = showUp(me)
  const worn = wornBy(me)
  const { data: chats } = useData('friendChats', undefined)
  const { unreadFriend, unread } = useReadMarks()
  const { data: tables } = useData('tables', { city: me.city })
  const { data: got } = useData('gotStickers', undefined)
  const { data: notes } = useData('gotFeedback', undefined)
  const chat = (id: string) => chats?.find((x) => x.person.id === id)
  const isNew = (id: string) => {
    const x = chat(id)
    return !!x && unreadFriend(x)
  }
  // The messages button's badge: unread chats, plus anything in Scooch's notices waiting on you.
  const inboxCount = (chats ?? []).filter(unreadFriend).length + (tables?.mine ?? []).filter((x) => unread(x, me.id)).length + (tables ? noticesFor(tables.mine, me, t, got ?? [], notes ?? []).filter((n) => n.todo).length : 0)
  const face = (p: { mascot: keyof typeof mascotArt; color: keyof typeof c.stool }) => (
    <View style={[s.mini, { backgroundColor: c.stool[p.color] }]}><Pic art={mascotArt[p.mascot]} size={30} /></View>
  )
  return (
    <View style={{ flex: 1 }}>
    <Animated.ScrollView ref={list} onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ padding: 16, paddingTop: top + 16, paddingBottom: 32, gap: 22 }}>
      {me.standing !== 'ok' && (
        <View style={s.warn}>
          <T kind="bold">{me.standing === 'paused' ? t(`Tạm nghỉ tới ${day(me.pausedUntil!, lang)}`, `On a break until ${day(me.pausedUntil!, lang)}`) : t('Đã có bàn báo bạn không tới', 'A table said you didn’t show up')}</T>
          {me.pauseWhy === 'late' ? (
            <T>{t('Bạn vừa huỷ sát giờ (dưới 4 tiếng trước bữa ăn), nên tạm chưa xin ghế hay mở bàn được. Huỷ sát giờ lần thứ 3 trong tháng sẽ tạm nghỉ 7 ngày.', 'You quit a table less than 4 hours before it started, so joining and hosting are paused for now. A third late cancel in a month means a week off.')}</T>
          ) : (
            <T>{t('Không đi được thì bấm "Không đi được" trước giờ ăn. Bùng kèo nhiều lần sẽ bị tạm nghỉ, rồi khoá tài khoản.', 'If you can’t go, tap “Can’t make it” before the meal. Missing meals again leads to a break, then a closed account.')}</T>
          )}
        </View>
      )}

      {/* Who you are at a glance, the numbers hosts check, and the two things you'd do with it. */}
      <View style={[s.head, { backgroundColor: `${c.stool[me.color]}33` }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: worn ? 20 : 14 }}>
          <Pressable onPress={() => router.push('/edit?step=0')} accessibilityRole="button" accessibilityLabel={t('Đổi linh vật và khung', 'Change your mascot and frame')} style={({ pressed }) => pressed && { transform: [{ scale: 0.95 }] }}>
            <Face person={me} size={worn ? 104 : 80} live />
            <View style={s.pencil}><PencilSimpleIcon size={16} color={c.white} weight="bold" /></View>
          </Pressable>
          {/* A frame takes more room, so the name goes under the buttons rather than squeezed beside them. */}
          <View style={{ flex: 1, paddingTop: worn ? 50 : 0, paddingRight: worn ? 0 : 108 }}>
            <T kind="big" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 30, lineHeight: 42 }} accessibilityRole="header">{me.name}</T>
            {me.username ? <T kind="bold" numberOfLines={1}>@{me.username}</T> : null}
            {worn && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -4 }}><Medal id={worn.id} tier={worn.tier} size={26} /><T kind="bold" color={c.soft} numberOfLines={1} style={{ flex: 1 }}>{t(...badgeLook[worn.id].name)}</T></View>}
          </View>
          <View style={s.tools}>
            <Round label={inboxCount ? t(`Tin nhắn, ${inboxCount} mới`, `Messages, ${inboxCount} new`) : t('Tin nhắn', 'Messages')} onPress={() => router.push('/inbox')} style={{ alignSelf: 'flex-start' }}><ChatCircleDotsIcon size={24} color={c.ink} weight="bold" />{inboxCount > 0 && <View style={s.badge}><T kind="bold" color="#fff" style={{ fontSize: 11, lineHeight: 15 }}>{inboxCount > 9 ? '9+' : inboxCount}</T></View>}</Round>
            <Round label={me.email ? t('Cài đặt', 'Settings') : t('Cài đặt. Email chưa xác nhận', 'Settings. Email not confirmed')} onPress={() => router.push('/settings')} style={{ alignSelf: 'flex-start' }}><GearSixIcon size={24} color={c.ink} weight="bold" />{!me.email && <View style={s.todo} />}</Round>
          </View>
        </View>
        <View style={s.stats}>
          <Stat n={me.meals} small={t('bữa đã ăn', me.meals === 1 ? 'meal' : 'meals')} />
          <Stat n={rate} unit="%" small={t('có mặt', 'showed up')} />
          <Stat n={me.friends.length} small={t('bạn ăn', me.friends.length === 1 ? 'food friend' : 'food friends')} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn label={t('Sửa hồ sơ', 'Edit profile')} onPress={() => router.push('/edit')} style={{ flex: 1, minHeight: 50 }} />
          <Btn tone="white" icon={<EyeIcon size={19} color={c.ink} weight="bold" />} label={t('Xem thử', 'Preview')} onPress={() => setPreview(true)} style={{ flex: 1, minHeight: 50 }} />
        </View>
      </View>

      <View style={s.card}><Strength person={me} onPress={() => router.push(improve(me))} /></View>

      <BadgeCard onPress={() => router.push('/journey')} />

      <View style={{ gap: 8 }} onLayout={(e) => ((friendsAt.current = e.nativeEvent.layout.y), toFriends())}>
        <Group title={t('Bạn ăn', 'Food friends')}>
          {/* People asking come first, with their answer buttons, above the friends you already have. */}
          {(me.friendAsks ?? []).map((f) => (
            <View key={`ask:${f.id}`} style={s.ask}>
              {face(f)}
              <View style={{ flex: 1 }}>
                <T kind="bold" numberOfLines={1}>{f.name}</T>
                <T kind="small" color={c.soft}>{t('Muốn làm bạn ăn với bạn', 'Wants to be food friends')}</T>
              </View>
              <Btn tone="plain" label={t('Bỏ qua', 'Ignore')} disabled={busy} style={s.askBtn} onPress={() => go(() => call('befriend', { person: f.id, yes: false }))} />
              <Btn label={t('Đồng ý', 'Accept')} disabled={busy} style={s.askBtn} onPress={() => go(() => call('befriend', { person: f.id, yes: true }))} />
            </View>
          ))}
          {me.friends.map((f) => {
            const row = { icon: face(f), tint: c.stool[f.color], label: f.name, onPress: () => setFriend(f) }
            // A friend who wrote to you opens straight into your chat; otherwise, their profile.
            return isNew(f.id) ? <UnreadRow key={f.id} row={{ ...row, onPress: () => openChat(`/friend/${f.id}`) }} person={f.id} /> : <Row key={f.id} {...row} />
          })}
        </Group>
        {!me.friends.length && !me.friendAsks?.length && (
          <Hint title={t('Bạn ăn', 'Food friends')} icon={<HeartIcon size={20} color={c.ink} weight="bold" />}>
            {t('Sau bữa ăn, bấm "Kết bạn" với người ngồi cùng bàn. Khi họ đồng ý, hai bạn thành bạn ăn: nhắn tin riêng và rủ nhau vào bàn được.', 'After a meal, tap “Add friend” next to someone you ate with. Once they accept, you’re food friends: you can chat, and invite each other to tables you host.')}
          </Hint>
        )}
      </View>

      {/* A food friend: their profile first, with the chat one tap away. */}
      <Sheet open={!!friend} onClose={() => setFriend(null)}>
        {friend && (
          <Btn
            // Red only when they've written something you haven't read.
            icon={<ChatCircleDotsIcon size={20} color={isNew(friend.id) ? '#FFFFFF' : c.paper} weight="fill" />}
            color={isNew(friend.id) ? '#FFFFFF' : undefined}
            style={isNew(friend.id) ? { backgroundColor: '#E8412F' } : undefined}
            label={isNew(friend.id) ? t(`Nhắn ${friend.name} · có tin mới`, `Message ${friend.name} · new`) : t(`Nhắn ${friend.name}`, `Message ${friend.name}`)}
            onPress={() => {
              // Over Messages, so Back from the chat lands among all your messages.
              setFriend(null)
              openChat(`/friend/${friend.id}`)
            }}
          />
        )}
        {friend && <PersonCard person={friend} />}
      </Sheet>

      <Sheet open={preview} onClose={() => setPreview(false)}>
        <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Chủ bàn thấy hồ sơ của bạn như thế này', 'This is how hosts see you')}</T>
        <PersonCard person={me} />
      </Sheet>
    </Animated.ScrollView>
    <Head y={y} title={me.name} from={110} />
    </View>
  )
}


function Stat({ n, unit = '', small }: { n: number | null; unit?: string; small: string }) {
  const shown = useCount(n ?? 0)
  return (
    <View style={s.stat} accessible accessibilityLabel={`${n === null ? '–' : `${n}${unit}`} ${small}`}>
      <T kind="title" style={{ fontSize: 21, lineHeight: 29, fontVariant: ['tabular-nums'] }}>{n === null ? '–' : `${shown}${unit}`}</T>
      <T kind="small" color={c.soft} numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 16 }}>{small}</T>
    </View>
  )
}

/** What a group would hold, and how to fill it, while it's still empty. */
const Hint = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: string }) => (
  <View style={{ gap: 8 }}>
    <Label>{title}</Label>
    <View style={[s.card, { flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
      <View style={s.hintIcon}>{icon}</View>
      <T kind="small" color={c.soft} style={{ flex: 1 }}>{children}</T>
    </View>
  </View>
)

const s = sheet(() => ({
  head: { borderRadius: 30, padding: 18, gap: 16 },
  tools: { position: 'absolute', top: 0, right: 0, flexDirection: 'row', gap: 10 },
  stats: { flexDirection: 'row', backgroundColor: c.white, borderRadius: 20, paddingVertical: 10 },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  card: { backgroundColor: c.white, borderRadius: 24, padding: 16 },
  warn: { backgroundColor: c.dangerFill, borderRadius: 20, padding: 16, gap: 6 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  askBtn: { minHeight: 42, paddingHorizontal: 14, borderRadius: 14 },
  /** On the gear while the email still needs confirming. */
  badge: { position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, borderWidth: 2, borderColor: c.white, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8412F' },
  todo: { position: 'absolute', top: 2, right: 2, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: c.white, backgroundColor: '#E8412F' },
  fresh: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E8412F' },
  pencil: { position: 'absolute', right: -7, top: -7, width: 30, height: 30, borderRadius: 15, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' },
  mini: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  hintIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: c.well, alignItems: 'center', justifyContent: 'center' },
}))

/** A friend with messages you haven't read: says how many, never what. Their chat loads only for this. */
function UnreadRow({ row, person }: { row: { icon: React.ReactNode; tint: string; label: string; onPress: () => void }; person: string }) {
  const { t } = useStore()
  const { data } = useData('friendChat', { person })
  const since = readAt(friendKey(person))
  const n = data ? Math.max(1, data.messages.filter((m) => m.from === person && m.at > since).length) : 1
  return <Row {...row} value={t(`${n} tin chưa đọc`, n === 1 ? '1 unread message' : `${n} unread messages`)} right={<View style={s.fresh} />} />
}
