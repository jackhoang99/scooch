import { router } from 'expo-router'
import { useState } from 'react'
import { FlatList, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Person } from '../shared/core'
import { ArrowLeftIcon, MagnifyingGlassIcon, XIcon } from '../src/icons'
import { Loading } from '../src/motion'
import { canAdd, MetRow } from '../src/PeopleMet'
import { PersonSheet } from '../src/PersonSheet'
import { fold } from '../src/search'
import { useData, useStore } from '../src/store'
import { body, c, sheet } from '../src/theme'
import { INPUT, Btn, Input, Round, Stuck, T } from '../src/ui'

/** Add food friends: everyone you've shared a table with, the latest first. You can only add people you've eaten with. */
export default function AddFriends() {
  const { me, t } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { data, problem } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const [text, setText] = useState('')
  const [person, setPerson] = useState<Person | null>(null)
  if (!me) return null
  if (!data) return problem ? <Stuck problem={problem} /> : <Loading top={top} tint={c.paper} />
  const all = canAdd(me, data.mine)
  const q = fold(text.trim().replace(/^@/, ''))
  const found = q ? all.filter(({ person: p }) => fold(p.name).includes(q) || p.username.includes(q)) : all

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 8 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/friends'))}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <T kind="title" accessibilityRole="header" style={{ flex: 1 }}>{t('Thêm bạn ăn', 'Add friends')}</T>
      </View>
      {all.length > 0 && (
        <View style={s.box}>
          <MagnifyingGlassIcon size={19} color={c.soft} weight="bold" />
          <Input value={text} onChangeText={setText} autoCapitalize="none" autoCorrect={false} returnKeyType="search" placeholder={t('Tìm tên hoặc @tên', 'Search a name or @username')} placeholderTextColor={c.soft} style={s.input} accessibilityLabel={t('Tìm người đã ăn cùng', 'Search people you’ve eaten with')} />
          {text ? <Pressable onPress={() => setText('')} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Xoá', 'Clear')}><XIcon size={16} color={c.soft} weight="bold" /></Pressable> : null}
        </View>
      )}
      <FlatList
        data={found}
        keyExtractor={(x) => x.person.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: bottom + 32, gap: 10 }}
        ListHeaderComponent={all.length > 0 ? <T kind="small" color={c.soft} style={{ paddingHorizontal: 4 }}>{t('Những người bạn đã ăn cùng. Khi họ đồng ý, hai bạn nhắn tin riêng được.', 'People you’ve eaten with. Once they accept, you can chat.')}</T> : undefined}
        renderItem={({ item }) => <View style={s.card}><MetRow met={item} onPerson={setPerson} /></View>}
        ListEmptyComponent={all.length ? (
          <T color={c.soft} style={{ textAlign: 'center', padding: 24 }}>{t(`Chưa ăn cùng ai tên “${text.trim()}”. Chỉ thêm được người đã ngồi chung bàn.`, `You haven’t eaten with anyone called “${text.trim()}”. You can only add people you’ve shared a table with.`)}</T>
        ) : (
          <View style={[s.card, { gap: 14, padding: 20 }]}>
            <T kind="title" style={{ fontSize: 21, lineHeight: 30 }}>{me.friends.length ? t('Bạn đã thêm hết rồi', 'You’ve added everyone') : t('Ăn chung một bữa trước đã', 'Share a meal first')}</T>
            <T color={c.soft}>{t('Người ngồi cùng bàn với bạn sẽ hiện ở đây sau bữa ăn, để bạn kết bạn.', 'People you share a table with show up here after the meal, ready to add.')}</T>
            <Btn label={t('Tìm một bàn', 'Find a table')} onPress={() => router.navigate('/')} />
          </View>
        )}
      />
      <PersonSheet person={person} onClose={() => setPerson(null)} />
    </View>
  )
}

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, marginHorizontal: 16, paddingHorizontal: 14, borderRadius: 16, backgroundColor: c.white },
  input: { flex: 1, fontFamily: body, fontSize: INPUT, color: c.ink, paddingVertical: 0 },
  card: { backgroundColor: c.white, borderRadius: 22, paddingVertical: 8, paddingHorizontal: 14 },
}))
