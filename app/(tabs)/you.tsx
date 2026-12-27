import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import type { ScrollView } from 'react-native'
import type { ComponentRef } from 'react'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChatCircleDotsIcon, EyeIcon, GearSixIcon, PencilSimpleIcon } from '../../src/icons'
import { badgeLook } from '../../src/badges'
import { INK } from '../../src/badgeArt'
import { Medal } from '../../src/Medal'
import { Cover, sceneOf } from '../../src/Cover'
import { SignButton } from '../../src/SignButton'
import { Face, wornBy } from '../../src/Face'
import { BadgeCard } from '../../src/BadgeCard'
import { FriendsCard } from '../../src/FriendsCard'
import { PersonCard, showUp } from '../../src/PersonCard'
import { Strength, improve, strength } from '../../src/Strength'
import { useData, useStore } from '../../src/store'
import { useReadMarks } from '../../src/unread'
import { Head, useScrolled } from '../../src/Head'
import { useTop } from '../../src/top'
import { useCount } from '../../src/motion'
import { c, sheet } from '../../src/theme'
import { noticesFor } from '../../src/notices'
import { Sheet, T } from '../../src/ui'
import { day } from '../../src/when'

export default function You() {
  const { me, t, lang } = useStore()
  const { top } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const list = useTop<ComponentRef<typeof ScrollView>>('you')
  const [preview, setPreview] = useState(false)
  if (!me) return null
  const rate = showUp(me)
  const worn = wornBy(me)
  const scene = sceneOf(me)
  const { data: chats } = useData('friendChats', undefined)
  const { unreadFriend, unread } = useReadMarks()
  const { data: tables } = useData('tables', { city: me.city })
  const { data: got } = useData('gotStickers', undefined)
  const { data: notes } = useData('gotFeedback', undefined)
  // The messages button's badge: unread chats, plus anything in Scooch's notices waiting on you.
  const inboxCount = (chats ?? []).filter(unreadFriend).length + (tables?.mine ?? []).filter((x) => unread(x, me.id)).length + (tables ? noticesFor(tables.mine, me, t, got ?? [], notes ?? []).filter((n) => n.todo).length : 0)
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

      {/* You in front of the ward you picked, the numbers hosts check, and the two things you'd do with it. */}
      <View style={s.head}>
        <Pressable onPress={() => router.push('/edit?step=0&tab=scene')} accessibilityRole="button" accessibilityLabel={t(`Đổi nền. Đang là ${scene}`, `Change your background. Now ${scene}`)} style={s.cover}>
          <Cover area={scene} color={me.color} zoom={0.58} mark={0.52} />
        </Pressable>
        <View style={s.tools}>
          <View>
            <SignButton label={inboxCount ? t(`Tin nhắn, ${inboxCount} mới`, `Messages, ${inboxCount} new`) : t('Tin nhắn', 'Messages')} size={46} paint="#FFC21A" rim="#FFF4DC" onPress={() => router.push('/inbox')}><ChatCircleDotsIcon size={22} color={INK} weight="bold" /></SignButton>
            {inboxCount > 0 && <View pointerEvents="none" style={s.badge}><T kind="bold" color="#FFFFFF" style={{ fontSize: 11.5, lineHeight: 16 }}>{inboxCount > 9 ? '9+' : inboxCount}</T></View>}
          </View>
          <View>
            <SignButton label={me.email ? t('Cài đặt', 'Settings') : t('Cài đặt. Email chưa xác nhận', 'Settings. Email not confirmed')} size={46} paint="#FFF9E8" rim="#F2402F" onPress={() => router.push('/settings')}><GearSixIcon size={22} color={INK} weight="bold" /></SignButton>
            {!me.email && <View pointerEvents="none" style={s.todo} />}
          </View>
        </View>
        <View style={s.body}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: worn ? 18 : 14 }}>
            <Pressable onPress={() => router.push('/edit?step=0')} accessibilityRole="button" accessibilityLabel={t('Đổi linh vật và khung', 'Change your mascot and frame')} style={({ pressed }) => [{ marginTop: -54, marginLeft: worn ? 6 : 0 }, pressed && { transform: [{ scale: 0.95 }] }]}>
              <Face person={me} size={96} live />
              <View style={s.pencil}><PencilSimpleIcon size={15} color={INK} weight="bold" /></View>
            </Pressable>
            <View style={{ flex: 1 }}>
              <T kind="big" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 25, lineHeight: 36 }} accessibilityRole="header">{me.name}</T>
              {me.username ? <T kind="bold" color={c.soft} numberOfLines={1} style={{ fontSize: 14, lineHeight: 20 }}>@{me.username}</T> : null}
            </View>
          </View>
          {worn && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -4 }}><Medal id={worn.id} tier={worn.tier} size={26} /><T kind="bold" numberOfLines={1} style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>{t(...badgeLook[worn.id].name)}</T></View>}
          <View style={s.stats}>
            <Stat n={me.meals} small={t('bữa đã ăn', me.meals === 1 ? 'meal' : 'meals')} hint={t('Xem hành trình của bạn', 'See your journey')} onPress={() => router.push('/journey')} />
            {rate === null ? <Stat n={t('Mới', 'New')} small={t('dùng Scooch', 'to Scooch')} /> : <Stat n={rate} unit="%" small={t('có mặt', 'showed up')} />}
            <Stat n={me.friends.length} small={t('bạn ăn', me.friends.length === 1 ? 'food friend' : 'food friends')} hint={t('Xem bạn ăn', 'See your food friends')} onPress={() => router.push('/friends')} />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><SignButton label={t('Sửa hồ sơ', 'Edit profile')} size={50} wide="100%" paint="#2459BE" rim="#FFFFFF" onPress={() => router.push('/edit')}><T kind="bold" color="#FFFFFF">{t('Sửa hồ sơ', 'Edit profile')}</T></SignButton></View>
            <View style={{ flex: 1 }}><SignButton label={t('Xem thử', 'Preview')} size={50} wide="100%" paint="#FFF9E8" rim="#F2402F" onPress={() => setPreview(true)}><EyeIcon size={19} color={INK} weight="bold" /><T kind="bold" color={INK}>{t('Xem thử', 'Preview')}</T></SignButton></View>
          </View>
        </View>
      </View>

      {/* Only while something's missing: Edit profile is right above for everything else. */}
      {strength(me) < 100 && <View style={s.card}><Strength person={me} onPress={() => router.push(improve(me))} /></View>}

      <BadgeCard onPress={() => router.push('/journey')} />

      <FriendsCard onPress={() => router.push('/friends')} />

      <Sheet open={preview} onClose={() => setPreview(false)}>
        <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Chủ bàn thấy hồ sơ của bạn như thế này', 'This is how hosts see you')}</T>
        <PersonCard person={me} />
      </Sheet>
    </Animated.ScrollView>
    <Head y={y} title={me.name} from={110} />
    </View>
  )
}

/** One number about you, or a word when there's no number yet. With `onPress`, it opens what it counts. */
function Stat({ n, unit = '', small, hint, onPress }: { n: number | string; unit?: string; small: string; hint?: string; onPress?: () => void }) {
  const shown = useCount(typeof n === 'number' ? n : 0)
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessible accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${n}${unit} ${small}`} accessibilityHint={hint} style={({ pressed }) => [s.stat, pressed && { opacity: 0.6 }]}>
      <T kind="title" style={{ fontSize: 20, lineHeight: 28, fontVariant: ['tabular-nums'] }}>{typeof n === 'string' ? n : `${shown}${unit}`}</T>
      <T kind="small" color={c.soft} numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 16 }}>{small}</T>
    </Pressable>
  )
}

const s = sheet(() => ({
  head: { borderRadius: 24, borderWidth: 2.6, borderColor: INK, overflow: 'hidden', backgroundColor: c.white },
  cover: { height: 148, borderBottomWidth: 2.6, borderColor: INK, overflow: 'hidden' },
  tools: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', gap: 10 },
  body: { padding: 16, paddingTop: 12, gap: 14 },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },
  card: { backgroundColor: c.white, borderRadius: 24, padding: 16 },
  warn: { backgroundColor: c.dangerFill, borderRadius: 20, padding: 16, gap: 6 },
  /** On the gear while the email still needs confirming. */
  badge: { position: 'absolute', top: -6, right: -6, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 4, borderWidth: 2, borderColor: INK, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8412F' },
  todo: { position: 'absolute', top: -3, right: -3, width: 15, height: 15, borderRadius: 8, borderWidth: 2, borderColor: INK, backgroundColor: '#E8412F' },
  pencil: { position: 'absolute', left: -9, top: -9, width: 30, height: 30, borderRadius: 15, borderWidth: 2.2, borderColor: INK, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
}))
