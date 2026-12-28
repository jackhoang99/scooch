import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { stickers } from '../../src/badgeArt'
import type { Sticker } from '../../src/badgeArt'
import { BondSteps, BondTable, BondTrail } from '../../src/Bond'
import { sceneOf } from '../../src/Cover'
import { foodStickers } from '../../src/foodArt'
import { bondName, bondWith } from '../../src/friendship'
import { ArrowLeftIcon, ChatCircleDotsIcon } from '../../src/icons'
import { Decal, tilt } from '../../src/Medal'
import { Loading } from '../../src/motion'
import { PersonCard } from '../../src/PersonCard'
import { useData, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { Btn, Round, Sheet, Stuck, T } from '../../src/ui'
import { anywhere, wardStickers } from '../../src/wardArt'
import { dishName, plural } from '../../src/words'

/** You and one food friend: how far you've come, what you've done together, and every meal so far. Each of you has the same page about the other. */
export default function BondPage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { me, t } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { data, problem } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const [profile, setProfile] = useState(false)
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
        <View style={s.hero}>
          <BondTable people={[me, friend]} names={[t('Bạn', 'You'), friend.name]} area={b.ward ?? sceneOf(me)} color={me.color} dishes={b.dishes} />
          <View style={{ padding: 16, paddingTop: 14, gap: 12 }}>
            <T kind="big" style={{ fontSize: 24, lineHeight: 34, textAlign: 'center' }}>{n ? t(`${n} bữa cùng nhau`, `${plural(n, 'meal')} together`) : t(...bondName[0])}</T>
            <BondSteps level={b.level} />
            <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{b.goal === null ? t('Không còn bậc nào cao hơn. Cứ ăn tiếp thôi!', 'There’s nothing above this. Just keep eating!') : t(`Thêm ${more} bữa nữa là “${bondName[b.level][0]}”`, `${plural(more, 'more meal', 'more meals')} to “${bondName[b.level][1]}”`)}</T>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn icon={<ChatCircleDotsIcon size={20} color={c.white} weight="fill" />} label={t('Nhắn tin', 'Message')} onPress={() => router.push(`/friend/${id}`)} style={{ flex: 1, minHeight: 50 }} />
          <Btn tone="white" label={t('Xem hồ sơ', 'See profile')} onPress={() => setProfile(true)} style={{ flex: 1, minHeight: 50 }} />
        </View>

        {(n > 0 || b.next) && (
          <Card>
            <T kind="title" style={s.head}>{t('Chuyện của hai bạn', 'Your story so far')}</T>
            <BondTrail bond={b} onNext={(table) => router.push(`/table/${table}`)} />
          </Card>
        )}

        {charms.length > 0 && (
          <Card>
            <T kind="title" style={s.head}>{t('Điểm chung', 'What you share')}</T>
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
      </ScrollView>
      <Sheet open={profile} onClose={() => setProfile(false)}><PersonCard person={friend} leave={() => setProfile(false)} from="bond" /></Sheet>
    </View>
  )
}

const Card = ({ children }: { children: ReactNode }) => <View style={s.card}>{children}</View>

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  hero: { backgroundColor: c.white, borderRadius: 16 },
  card: { backgroundColor: c.white, borderRadius: 16, padding: 18, gap: 12 },
  head: { fontSize: 19, lineHeight: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 16 },
  charm: { width: '50%', alignItems: 'center', gap: 2, paddingHorizontal: 6 },
}))
