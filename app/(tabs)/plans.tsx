import { router } from 'expo-router'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { TableView } from '../../shared/core'
import { extra } from '../../src/art'
import { useData, useStore } from '../../src/store'
import { TableArt } from '../../src/TableArt'
import { ground, white } from '../../src/theme'
import { Btn, Pic, T } from '../../src/ui'
import { when } from '../../src/when'

export default function Plans() {
  const { t, me } = useStore()
  const { top } = useSafeAreaInsets()
  const { data } = useData('tables', { city: me!.city })
  if (!data) return null
  const ahead = data.mine.filter((x) => !x.over)
  const groups = [
    [t('Sắp ăn', 'Coming up'), ahead.filter((x) => x.mine !== 'waiting')],
    [t('Đang chờ chủ bàn', 'Waiting for the host'), ahead.filter((x) => x.mine === 'waiting')],
    [t('Đã ăn', 'Eaten'), data.mine.filter((x) => x.over).reverse()],
  ] as const
  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingTop: top + 12, gap: 14, flexGrow: 1 }}>
      <T kind="big">{t('Kèo của bạn', 'Your plans')}</T>
      {groups.map(([name, list]) => list.length > 0 && (
        <View key={name} style={{ gap: 10 }}>
          <T kind="bold">{name}</T>
          {list.map((x) => <Row key={x.id} table={x} />)}
        </View>
      ))}
      {data.mine.length === 0 && (
        <View style={s.empty}>
          <Pic art={extra.eyes} size={96} />
          <T kind="title" style={{ textAlign: 'center' }}>{t('Chưa có kèo nào', 'Nothing planned yet')}</T>
          <Btn label={t('Tìm một bàn', 'Find a table')} onPress={() => router.navigate('/')} />
          <Btn tone="white" label={t('Tự mở bàn', 'Host your own')} onPress={() => router.push('/new')} />
        </View>
      )}
    </ScrollView>
  )
}

function Row({ table: x }: { table: TableView }) {
  const { t, lang, me } = useStore()
  const last = x.chat?.at(-1)
  const note = x.toThank.length
    ? t('Dán sticker cho mọi người', 'Hand out stickers')
    : x.asks.length
      ? t(`${x.asks.length} người xin ngồi ké`, x.asks.length === 1 ? '1 person wants a seat' : `${x.asks.length} people want a seat`)
      : last && last.kind === 'text' && !x.over
        ? `${x.people.find((p) => p.id === last.from)?.name ?? '…'}: ${last.text}`
        : x.area
  return (
    <Pressable onPress={() => router.push(x.toThank.length ? `/thanks/${x.id}` : `/table/${x.id}`)} accessibilityRole="button" style={({ pressed }) => [s.row, { backgroundColor: ground[x.dish] }, pressed && { opacity: 0.8 }]}>
      <TableArt size={96} dish={x.dish} people={x.people} seats={x.seats} asking={x.mine === 'waiting' ? me : null} />
      <View style={{ flex: 1, gap: 3 }}>
        <T kind="bold" style={{ fontSize: 14 }}>{when(x.at, lang)}</T>
        <T kind="title" numberOfLines={2} style={{ fontSize: 17, lineHeight: 25 }}>{x.title}</T>
        <T kind="small" numberOfLines={1} style={x.asks.length || x.toThank.length ? s.note : undefined}>{note}</T>
      </View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 26, padding: 12, paddingRight: 18 },
  note: { alignSelf: 'flex-start', backgroundColor: white, borderRadius: 9, overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 3 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 14, paddingBottom: 60 },
})
