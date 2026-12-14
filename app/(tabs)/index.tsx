import { router } from 'expo-router'
import { useState } from 'react'
import { FlatList, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { TableView } from '../../shared/core'
import { cities } from '../../shared/places'
import { AskSheet } from '../../src/AskSheet'
import { extra } from '../../src/art'
import { MapPinIcon } from '../../src/icons'
import { useData, useStore } from '../../src/store'
import { TableArt } from '../../src/TableArt'
import { ground, ink, white } from '../../src/theme'
import { Btn, Chip, Chips, Pic, Sheet, T } from '../../src/ui'
import { gen, money, when } from '../../src/when'
import { payName } from '../../src/words'

const PEEK = 44
const GAP = 10
const filters = {
  today: ['Hôm nay', 'Today', (x: TableView) => new Date(x.at).toDateString() === new Date().toDateString()],
  cheap: ['Dưới 70k', 'Under 70k', (x: TableView) => x.amount <= 70_000],
  small: ['Bàn nhỏ', 'Small tables', (x: TableView) => x.seats <= 4],
  women: ['Chỉ nữ', 'Women only', (x: TableView) => x.womenOnly],
} as const
type Filter = keyof typeof filters

export default function Discover() {
  const { me, t } = useStore()
  const { top } = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const [city, setCity] = useState(me!.city)
  const [picking, setPicking] = useState(false)
  const [on, setOn] = useState<Filter[]>([])
  const [asking, setAsking] = useState<string | null>(null)
  const [height, setHeight] = useState(0)
  const { data } = useData('tables', { city })
  const shown = data?.open.filter((x) => on.every((f) => filters[f][2](x)))
  const card = height - PEEK - GAP

  return (
    <View style={{ flex: 1, paddingTop: top + 6 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.bar}>
        <Pressable onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={t(`Thành phố: ${city}. Đổi`, `City: ${city}. Change`)} style={s.city}>
          <MapPinIcon size={20} color={ink} weight="fill" />
          <T kind="title" style={{ fontSize: 19, lineHeight: 28 }}>{city}</T>
        </Pressable>
        {(Object.keys(filters) as Filter[])
          .filter((f) => f !== 'women' || me!.gender === 'woman')
          .map((f) => <Chip key={f} label={t(filters[f][0], filters[f][1])} on={on.includes(f)} onPress={() => setOn(on.includes(f) ? on.filter((x) => x !== f) : [...on, f])} />)}
      </ScrollView>
      <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {height > 0 && shown && (
          <FlatList
            key={city}
            data={shown}
            keyExtractor={(x) => x.id}
            snapToInterval={card + GAP}
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: PEEK + GAP, gap: GAP, flexGrow: 1 }}
            initialNumToRender={2}
            windowSize={3}
            renderItem={({ item }) => <Card table={item} height={card} width={width - 24} onAsk={() => setAsking(item.id)} />}
            ListEmptyComponent={
              <View style={s.empty}>
                <Pic art={extra.sleep} size={96} />
                <T kind="title" style={{ textAlign: 'center' }}>{on.length ? t('Không có bàn nào khớp', 'No tables match') : t('Chưa ai mở bàn ở đây', 'No tables here yet')}</T>
                {on.length ? <Btn tone="white" label={t('Bỏ bộ lọc', 'Clear filters')} onPress={() => setOn([])} /> : <Btn label={t('Mở bàn đầu tiên', 'Host the first one')} onPress={() => router.push('/new')} />}
              </View>
            }
          />
        )}
      </View>
      <AskSheet table={shown?.find((x) => x.id === asking) ?? null} onClose={() => setAsking(null)} />
      <Sheet open={picking} onClose={() => setPicking(false)}>
        <T kind="title">{t('Ăn ở đâu hôm nay?', 'Where are you eating?')}</T>
        <Chips>{cities.map((c) => <Chip key={c} label={c} on={c === city} onPress={() => (setCity(c), setPicking(false))} />)}</Chips>
      </Sheet>
    </View>
  )
}

/** One table per screen: what they'll talk about, and which stools are free. */
function Card({ table: x, height, width, onAsk }: { table: TableView; height: number; width: number; onAsk: () => void }) {
  const { t, lang, me } = useStore()
  const free = x.seats - x.people.length
  const open = () => router.push(`/table/${x.id}`)
  return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`${x.title}. ${when(x.at, lang)}. ${x.area}`} style={[s.card, { height, backgroundColor: ground[x.dish] }]}>
      <View style={s.tags}>
        <Tag text={when(x.at, lang)} />
        <Tag text={x.pay === 'treat' ? t(...payName.treat) : `${x.pay === 'price' ? '' : '~'}${money(x.amount)}`} />
        {x.womenOnly && <Tag text={t('Chỉ nữ', 'Women only')} />}
      </View>
      <T kind="big" numberOfLines={3} style={{ fontSize: height < 520 ? 25 : 29, lineHeight: height < 520 ? 36 : 41 }}>{x.title}</T>
      <View style={s.art}>
        <TableArt size={Math.min(width - 28, height * (height < 520 ? 0.49 : 0.56))} dish={x.dish} people={x.people} seats={x.seats} asking={x.mine === 'waiting' ? me : null} onEmpty={x.mine === 'none' ? onAsk : open} onPerson={open} />
      </View>
      <View style={s.foot}>
        <View style={{ flex: 1 }}>
          <T kind="bold">{`${x.host.name}, ${gen(x.host.birthYear, lang)}`}</T>
          <T>{x.area}</T>
        </View>
        <T kind="bold" style={{ textAlign: 'right' }}>
          {x.mine === 'waiting' ? t('Đang chờ chủ bàn', 'Waiting for the host') : x.mine === 'declined' ? t('Hẹn bàn khác nhé', 'Maybe the next one') : t(`Còn ${free} ghế`, free === 1 ? '1 stool left' : `${free} stools left`)}
        </T>
      </View>
    </Pressable>
  )
}
const Tag = ({ text }: { text: string }) => <View style={s.tag}><T kind="bold" color={white} style={{ fontSize: 14, lineHeight: 20 }}>{text}</T></View>

const s = StyleSheet.create({
  bar: { paddingHorizontal: 14, gap: 8, alignItems: 'center', paddingBottom: 10 },
  city: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingRight: 6 },
  card: { borderRadius: 34, padding: 20, overflow: 'hidden' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  tag: { backgroundColor: ink, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 5 },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
})
