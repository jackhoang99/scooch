import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Person } from '../shared/core'
import { bondStickers } from '../src/bondArt'
import { Face } from '../src/Face'
import { BONDS, bondName, bondWith } from '../src/friendship'
import { ArrowLeftIcon, ChatCircleDotsIcon, UserPlusIcon } from '../src/icons'
import { Decal, tilt } from '../src/Medal'
import { Loading, Rise } from '../src/motion'
import { canAdd, MetRow } from '../src/PeopleMet'
import { PersonSheet } from '../src/PersonSheet'
import { useData, useDo, usePull, useStore } from '../src/store'
import { c, sheet } from '../src/theme'
import { Btn, Round, Stuck, T } from '../src/ui'
import { useReadMarks } from '../src/unread'
import { ago, when } from '../src/when'
import { plural } from '../src/words'

/** People to add that show here; the rest are one tap away. */
const FEW = 3

/** Everyone you'd eat with again, and how far each friendship has come. Whoever you ate with last comes first; nobody is ranked. */
export default function Friends() {
  const { me, call, t, lang } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data, problem } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const { data: chats } = useData('friendChats', undefined)
  const { unreadFriend } = useReadMarks()
  const { pulling, pull } = usePull()
  const [person, setPerson] = useState<Person | null>(null)
  if (!me) return null
  const back = () => (router.canGoBack() ? router.back() : router.replace('/you'))
  if (!data) return problem ? <Stuck problem={problem} /> : <Loading top={top} tint={c.paper} />

  const now = Date.now()
  const friends = me.friends
    .map((f) => ({ f, bond: bondWith(f.id, me.id, me.passport.history, data.mine, now), wrote: !!chats?.some((x) => x.person.id === f.id && unreadFriend(x)) }))
    .sort((a, b) => (b.bond.meals[0]?.at ?? 0) - (a.bond.meals[0]?.at ?? 0))
  const asks = me.friendAsks ?? []
  const met = canAdd(me, data.mine)

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 8 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <T kind="title" accessibilityRole="header" style={{ flex: 1 }}>{t('Bạn ăn', 'Food friends')}</T>
        <Round label={t('Thêm bạn ăn', 'Add friends')} onPress={() => router.push('/add')}><UserPlusIcon size={22} color={c.ink} weight="bold" /></Round>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: bottom + 32, gap: 12 }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.ink} />}>
        {asks.map((f) => (
          <View key={f.id} style={[s.card, { gap: 12 }]}>
            <View style={s.line}>
              <View style={{ marginLeft: 4, marginRight: 8 }}><Face person={f} size={62} still /></View>
              <View style={{ flex: 1 }}>
                <T kind="bold" numberOfLines={1} style={{ fontSize: 17 }}>{f.name}</T>
                <T kind="small" color={c.soft}>{t('Muốn làm bạn ăn với bạn', 'Wants to be food friends')}</T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn tone="white" label={t('Bỏ qua', 'Ignore')} disabled={busy} style={s.ignore} onPress={() => go(() => call('befriend', { person: f.id, yes: false }))} />
              <Btn label={t('Đồng ý', 'Accept')} disabled={busy} style={{ flex: 1, minHeight: 46 }} onPress={() => go(() => call('befriend', { person: f.id, yes: true }))} />
            </View>
          </View>
        ))}

        {friends.map(({ f, bond, wrote }, i) => {
          const name = t(...bondName[bond.level - 1])
          const last = bond.meals[0]
          return (
            <Rise key={f.id} i={Math.min(i, 8)}>
              <View style={[s.card, s.line]}>
                <Pressable onPress={() => router.push(`/bond/${f.id}`)} accessibilityRole="button" accessibilityLabel={`${f.name}. ${name}. ${t(`${bond.meals.length} bữa cùng nhau`, `${plural(bond.meals.length, 'meal')} together`)}`} style={({ pressed }) => [s.line, { flex: 1 }, pressed && { opacity: 0.7 }]}>
                  {/* Frames reach a little past the face. */}
                  <View style={{ marginLeft: 4, marginRight: 8 }}><Face person={f} size={66} still /></View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T kind="bold" numberOfLines={1} style={{ fontSize: 17 }}>{f.name}</T>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -4 }}>
                      <Decal of={bondStickers[bond.level - 1]} tier={1} size={30} />
                      <T kind="bold" numberOfLines={1} style={{ fontSize: 14, flexShrink: 1 }}>{name}</T>
                    </View>
                    <T kind="small" color={c.soft} numberOfLines={1}>{bond.next ? t(`Sắp gặp: ${when(bond.next.at, lang)}`, `Next: ${when(bond.next.at, lang)}`) : last ? `${t(`${bond.meals.length} bữa`, plural(bond.meals.length, 'meal'))} · ${ago(last.at, lang)}` : t('Chưa có bữa nào chung', 'No meals together yet')}</T>
                  </View>
                </Pressable>
                <Round label={wrote ? t(`Nhắn ${f.name}, có tin mới`, `Message ${f.name}, new message`) : t(`Nhắn ${f.name}`, `Message ${f.name}`)} onPress={() => router.push(`/friend/${f.id}`)} style={{ backgroundColor: c.well }}>
                  <ChatCircleDotsIcon size={23} color={c.ink} weight="bold" />
                  {wrote && <View style={s.dot} />}
                </Round>
              </View>
            </Rise>
          )
        })}

        {met.length > 0 && (
          <View style={[s.card, { gap: 10, paddingVertical: 16 }]}>
            <T kind="title" style={{ fontSize: 18, lineHeight: 27 }}>{t('Thêm người đã ăn cùng', 'Add people you’ve eaten with')}</T>
            {met.slice(0, FEW).map((x) => <MetRow key={x.person.id} met={x} onPerson={setPerson} />)}
            {met.length > FEW && <Btn tone="white" label={t(`Xem cả ${met.length} người`, `See all ${met.length}`)} onPress={() => router.push('/add')} style={{ minHeight: 46, borderWidth: 2, borderColor: c.line }} />}
          </View>
        )}

        {!friends.length && !asks.length && !met.length && (
          <View style={[s.card, { gap: 14, padding: 20 }]}>
            <T kind="title" style={{ fontSize: 21, lineHeight: 30 }}>{t('Bạn ăn bắt đầu từ một bữa', 'Food friends start with one meal')}</T>
            <T color={c.soft}>{t('Sau bữa ăn, bấm "Kết bạn" với người ngồi cùng bàn. Khi họ đồng ý, hai bạn nhắn tin riêng và rủ nhau vào bàn được.', 'After a meal, tap “Add friend” next to someone you ate with. Once they accept, you can chat and invite each other to your tables.')}</T>
            <Btn label={t('Tìm một bàn', 'Find a table')} onPress={() => router.navigate('/')} />
          </View>
        )}

        <View style={[s.card, { gap: 12, paddingVertical: 18 }]}>
          <View>
            <T kind="title" style={{ fontSize: 18, lineHeight: 27 }}>{t('Càng ăn chung càng thân', 'Closer with every meal')}</T>
            <T kind="small" color={c.soft}>{t('Tính theo số bữa hai bạn ăn cùng nhau. Không bao giờ tụt lại.', 'It counts the meals you share, and never goes back down.')}</T>
          </View>
          <View style={{ flexDirection: 'row', marginHorizontal: -8 }}>
            {BONDS.map((n, i) => (
              <View key={n} style={{ flex: 1, alignItems: 'center', gap: 1, paddingHorizontal: 2 }}>
                <View style={{ transform: [{ rotate: tilt(i) }] }}><Decal of={bondStickers[i]} tier={1} size={70} /></View>
                <T kind="bold" style={{ fontSize: 12.5, lineHeight: 17, textAlign: 'center' }}>{t(...bondName[i])}</T>
                <T kind="small" color={c.soft} style={{ fontSize: 12, lineHeight: 16 }}>{t(`${n} bữa`, plural(n, 'meal'))}</T>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <PersonSheet person={person} onClose={() => setPerson(null)} />
    </View>
  )
}

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  card: { backgroundColor: c.white, borderRadius: 24, padding: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ignore: { flex: 1, minHeight: 46, borderWidth: 2, borderColor: c.line },
  dot: { position: 'absolute', top: 1, right: 1, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: c.white, backgroundColor: '#E8412F' },
}))
