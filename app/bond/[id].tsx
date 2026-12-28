import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { stickers } from '../../src/badgeArt'
import type { Sticker } from '../../src/badgeArt'
import { bondStickers } from '../../src/bondArt'
import { foodStickers } from '../../src/foodArt'
import { bondName, bondWith } from '../../src/friendship'
import { ArrowLeftIcon, CaretRightIcon, ChatCircleDotsIcon } from '../../src/icons'
import { Decal, tilt } from '../../src/Medal'
import { Loading } from '../../src/motion'
import { PersonCard } from '../../src/PersonCard'
import { useData, useStore } from '../../src/store'
import { TwoAtATable } from '../../src/StreetCorner'
import { c, sheet } from '../../src/theme'
import { Btn, Round, Sheet, Stuck, T } from '../../src/ui'
import { anywhere, wardStickers } from '../../src/wardArt'
import { day, when } from '../../src/when'
import { dishName, plural } from '../../src/words'

const FEW = 5

/** You and one food friend: how far you've come, what you've done together, and every meal so far. Each of you has the same page about the other. */
export default function BondPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { me, t, lang } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { data, problem } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const [profile, setProfile] = useState(false)
  const [every, setEvery] = useState(false)
  if (!me) return null
  const friend = me.friends.find((f) => f.id === id)
  if (!friend) return <Stuck problem="gone" words={t('Hai bạn không còn là bạn ăn nữa.', 'You’re no longer food friends.')} />
  if (!data) return problem ? <Stuck problem={problem} /> : <Loading top={top} tint={c.paper} />
  const b = bondWith(id, me.id, me.passport.history, data.mine, Date.now())
  const n = b.meals.length
  const more = b.goal === null ? 0 : b.goal - n
  const both = friend.foods.filter((f) => me.foods.includes(f))

  // Little things worth remembering. Only ones that are true so far, so nothing here is ever empty or locked.
  const charms: { art: Sticker; title: string; line: string }[] = []
  if (b.first) charms.push({ art: foodStickers[b.first.dish], title: t('Bữa đầu tiên', 'Where it began'), line: `${t(...dishName[b.first.dish])}, ${b.first.area} · ${day(b.first.at, lang)}` })
  if (b.dish) charms.push({ art: foodStickers[b.dish.what], title: t('Món của hai bạn', 'Your dish together'), line: t(`${dishName[b.dish.what][0]}, ${b.dish.times} lần`, `${dishName[b.dish.what][1]}, ${b.dish.times} times`) })
  if (b.wards > 1) charms.push({ art: wardStickers[b.ward!] ?? anywhere, title: t(`${b.wards} phường cùng nhau`, `${b.wards} wards together`), line: t(`Hay ghé ${b.ward} nhất`, `Mostly ${b.ward}`) })
  if (b.mine || b.theirs) charms.push({ art: stickers.host, title: b.mine && b.theirs ? t('Thay nhau mở bàn', 'You take turns hosting') : b.mine ? t(`Bạn mời ${friend.name}`, `You hosted ${friend.name}`) : t(`${friend.name} mời bạn`, `${friend.name} hosted you`), line: b.mine && b.theirs ? t(`Bạn ${b.mine} · ${friend.name} ${b.theirs}`, `You ${b.mine} · ${friend.name} ${b.theirs}`) : t(`${b.mine || b.theirs} bữa`, plural(b.mine || b.theirs, 'meal')) })
  if (both.length) charms.push({ art: foodStickers[both[0]], title: t('Cùng mê', 'You both love'), line: both.slice(0, 3).map((f) => t(...dishName[f])).join(', ') })
  if (friend.home && friend.home === me.home) charms.push({ art: anywhere, title: t('Đồng hương', 'Same hometown'), line: friend.home })

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 8 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/friends'))}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <T kind="title" numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>{t(`Bạn và ${friend.name}`, `You and ${friend.name}`)}</T>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: bottom + 32, gap: 14 }}>
        <View style={{ gap: 0 }}>
          <TwoAtATable people={[me, friend]}><Decal of={bondStickers[b.level - 1]} tier={1} size={88} live /></TwoAtATable>
        </View>

        <Card>
          <View style={s.line}>
            <T kind="title" style={{ flex: 1, fontSize: 22, lineHeight: 31 }}>{t(...bondName[b.level - 1])}</T>
            <T kind="bold" color={c.soft}>{t(`${n} bữa`, plural(n, 'meal'))}</T>
          </View>
          {b.goal !== null && <View style={s.track}><View style={[s.fill, { width: `${(n / b.goal) * 100}%` }]} /></View>}
          <T kind="small" color={c.soft}>{b.goal === null ? t('Không còn bậc nào cao hơn. Cứ ăn tiếp thôi!', 'There’s nothing above this. Just keep eating!') : t(`Thêm ${more} bữa nữa là “${bondName[b.level][0]}”`, `${plural(more, 'more meal', 'more meals')} to “${bondName[b.level][1]}”`)}</T>
        </Card>

        {b.next && (
          <Pressable onPress={() => router.push(`/table/${b.next!.id}`)} accessibilityRole="button" style={({ pressed }) => [s.next, pressed && { opacity: 0.85 }]}>
            <Decal of={foodStickers[b.next.dish]} tier={1} size={58} />
            <View style={{ flex: 1 }}>
              <T kind="bold" color="#101A3A" style={{ fontSize: 13.5 }}>{t('Bữa tiếp theo cùng nhau', 'Your next meal together')}</T>
              <T kind="bold" color="#101A3A" numberOfLines={1} style={{ fontSize: 17 }}>{b.next.title}</T>
              <T kind="small" color="#101A3A">{when(b.next.at, lang)}</T>
            </View>
            <CaretRightIcon size={18} color="#101A3A" weight="bold" />
          </Pressable>
        )}

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn icon={<ChatCircleDotsIcon size={20} color={c.white} weight="fill" />} label={t('Nhắn tin', 'Message')} onPress={() => router.push(`/friend/${id}`)} style={{ flex: 1, minHeight: 50 }} />
          <Btn tone="white" label={t('Xem hồ sơ', 'See profile')} onPress={() => setProfile(true)} style={{ flex: 1, minHeight: 50 }} />
        </View>

        {charms.length > 0 && (
          <Card>
            <T kind="title" style={s.head}>{t('Chuyện của hai bạn', 'Your story so far')}</T>
            <View style={s.grid}>
              {charms.map((x, i) => (
                <View key={x.title} style={s.charm}>
                  <View style={{ transform: [{ rotate: tilt(i) }] }}><Decal of={x.art} tier={1} size={84} /></View>
                  <T kind="bold" style={{ textAlign: 'center', fontSize: 14.5, lineHeight: 20 }}>{x.title}</T>
                  <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{x.line}</T>
                </View>
              ))}
            </View>
          </Card>
        )}

        {n > 0 && (
          <Card>
            <T kind="title" style={s.head}>{t('Những bữa đã ăn cùng nhau', 'Meals together')}</T>
            {(every ? b.meals : b.meals.slice(0, FEW)).map((e) => (
              <View key={e.id} style={s.line}>
                <Decal of={foodStickers[e.dish]} tier={1} size={48} />
                <View style={{ flex: 1 }}>
                  <T kind="bold" numberOfLines={1}>{e.place || t(...dishName[e.dish])}</T>
                  <T kind="small" color={c.soft} numberOfLines={1}>{`${day(e.at, lang)} · ${e.area}`}</T>
                </View>
              </View>
            ))}
            {n > FEW && <Btn tone="white" label={every ? t('Thu gọn', 'Show less') : t(`Xem cả ${n} bữa`, `See all ${n} meals`)} onPress={() => setEvery(!every)} style={{ borderWidth: 2, borderColor: c.line }} />}
          </Card>
        )}
      </ScrollView>
      <Sheet open={profile} onClose={() => setProfile(false)}><PersonCard person={friend} /></Sheet>
    </View>
  )
}

const Card = ({ children }: { children: ReactNode }) => <View style={s.card}>{children}</View>

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  card: { backgroundColor: c.white, borderRadius: 16, padding: 18, gap: 12 },
  head: { fontSize: 19, lineHeight: 28 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { height: 12, borderRadius: 6, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 12, borderRadius: 6, backgroundColor: '#F2402F' },
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFC21A', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 },
  charm: { width: '50%', alignItems: 'center', gap: 2, paddingHorizontal: 6 },
}))
