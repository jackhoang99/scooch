import { router } from 'expo-router'
import { useState } from 'react'
import { FlatList, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Person } from '../shared/core'
import { ArrowLeftIcon } from '../src/icons'
import { Loading } from '../src/motion'
import { canAdd, MetRow } from '../src/PeopleMet'
import { PersonSheet } from '../src/PersonSheet'
import { useData, useStore } from '../src/store'
import { c, sheet } from '../src/theme'
import { Btn, Round, Stuck, T } from '../src/ui'

/** Add food friends: everyone you've shared a table with, the latest first. You can only add people you've eaten with. */
export default function AddFriends() {
  const { me, t } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { data, problem } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const [person, setPerson] = useState<Person | null>(null)
  if (!me) return null
  if (!data) return problem ? <Stuck problem={problem} /> : <Loading top={top} tint={c.paper} />
  const all = canAdd(me, data.mine)

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 8 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/friends'))}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <T kind="title" accessibilityRole="header" style={{ flex: 1 }}>{t('Thêm bạn ăn', 'Add friends')}</T>
      </View>
      <FlatList
        data={all}
        keyExtractor={(x) => x.person.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottom + 32, gap: 10 }}
        ListHeaderComponent={all.length > 0 ? <T kind="small" color={c.soft} style={{ paddingHorizontal: 4 }}>{t('Những người bạn đã ăn cùng. Khi họ đồng ý, hai bạn nhắn tin riêng được.', 'People you’ve eaten with. Once they accept, you can chat.')}</T> : undefined}
        renderItem={({ item }) => <View style={s.card}><MetRow met={item} onPerson={setPerson} /></View>}
        ListEmptyComponent={
          <View style={[s.card, { gap: 14, padding: 20 }]}>
            <T kind="title" style={{ fontSize: 21, lineHeight: 30 }}>{me.friends.length ? t('Bạn đã thêm hết rồi', 'You’ve added everyone') : t('Ăn chung một bữa trước đã', 'Share a meal first')}</T>
            <T color={c.soft}>{t('Người ngồi cùng bàn với bạn sẽ hiện ở đây sau bữa ăn, để bạn kết bạn.', 'People you share a table with show up here after the meal, ready to add.')}</T>
            <Btn label={t('Tìm một bàn', 'Find a table')} onPress={() => router.navigate('/')} />
          </View>
        }
      />
      <PersonSheet person={person} onClose={() => setPerson(null)} />
    </View>
  )
}

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  card: { backgroundColor: c.white, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 14 },
}))
