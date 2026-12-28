import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BondSteps, BondTable, BondTrail } from '../../src/Bond'
import { sceneOf } from '../../src/Cover'
import { bondName, bondWith } from '../../src/friendship'
import { ArrowLeftIcon, ChatCircleDotsIcon } from '../../src/icons'
import { Loading } from '../../src/motion'
import { PersonCard } from '../../src/PersonCard'
import { useData, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { Btn, Round, Sheet, Stuck, T } from '../../src/ui'
import { plural } from '../../src/words'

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
}))
