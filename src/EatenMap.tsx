import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import Animated, { SlideInRight } from 'react-native-reanimated'
import { dishes } from '../shared/core'
import type { Dish, Eaten } from '../shared/core'
import { areaMiddle, cities, cityMiddle } from '../shared/places'
import type { City } from '../shared/places'
import { dishArt } from './art'
import { XIcon } from './icons'
import { Map } from './Map'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Pic, T } from './ui'
import { day } from './when'
import { dishName, plural } from './words'

/**
 * Every ward you've eaten in, on one map, a city at a time. Tap one and its restaurants slide in on the right,
 * while the map moves over to keep that ward in view.
 */
export function EatenMap({ city, history }: { city: City; history: Eaten[] }) {
  const { t } = useStore()
  const been = cities.filter((x) => history.some((e) => e.city === x))
  const [picked, setPicked] = useState<City | null>(null)
  const [ward, setWard] = useState<string | null>(null)
  const at = picked ?? (been.includes(city) ? city : been[0] ?? city)
  const meals: Record<string, number> = {}
  for (const e of history) if (e.city === at && areaMiddle[e.area]) meals[e.area] = (meals[e.area] ?? 0) + 1
  // Most meals last, so it sits on top where two wards are close.
  const wards = Object.entries(meals).sort((a, b) => a[1] - b[1])
  // Names would cover each other in the middle of town, so a busy map has numbers, with the names under it.
  const busy = wards.length > 3
  const middle = wards.length ? areaMiddle[wards[wards.length - 1][0]] : cityMiddle[at]
  const tap = (a: string) => setWard((x) => (x === a ? null : a))
  return (
    <>
      <T kind="small" color={c.soft}>{t('Bấm vào một phường để xem các quán bạn đã ăn.', 'Tap a ward to see the restaurants you’ve been to.')}</T>
      {been.length > 1 && (
        <View style={s.chips}>
          {been.map((x) => <Chip key={x} label={x} on={x === at} onPress={() => (setPicked(x), setWard(null))} />)}
        </View>
      )}
      <View style={s.map}>
        <Map
          key={at}
          ours
          height={340}
          center={middle}
          aim={ward ? { ...areaMiddle[ward], x: 0.2 } : null}
          label={t('Bản đồ các phường bạn đã ăn', 'Map of the wards you’ve eaten in')}
          rings={wards.map(([a, n]) => ({ id: a, ...areaMiddle[a], radius: 380 + Math.min(n, 8) * 70, color: c.stool.red }))}
          pins={wards.map(([a, n]) => ({ id: a, ...areaMiddle[a], label: `${a} · ${n}`, count: busy ? n : undefined, color: a === ward ? '#D7301F' : undefined, onPress: () => tap(a) }))}
        />
        {ward && (
          <Animated.View key={ward} entering={SlideInRight.duration(240)} style={s.side}>
            <Places area={ward} history={history} onClose={() => setWard(null)} />
          </Animated.View>
        )}
      </View>
      {busy && (
        <View style={s.chips}>
          {[...wards].reverse().map(([a, n]) => <Chip key={a} label={a} n={n} on={a === ward} onPress={() => tap(a)} />)}
        </View>
      )}
    </>
  )
}

const Chip = ({ label, n, on, onPress }: { label: string; n?: number; on: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={({ pressed }) => [s.chip, on && { backgroundColor: c.ink }, pressed && { opacity: 0.7 }]}>
    <T kind="bold" color={on ? c.white : c.ink} style={{ fontSize: 14 }}>{n === undefined ? label : `${label} · ${n}`}</T>
  </Pressable>
)

/** The restaurants you've eaten at in one ward, each once, the latest first. */
function Places({ area, history, onClose }: { area: string; history: Eaten[]; onClose: () => void }) {
  const { t, lang } = useStore()
  const here = history.filter((e) => e.area === area)
  const by: Record<string, Eaten[]> = {}
  for (const e of here) (by[e.place] ??= []).push(e)
  const list = Object.entries(by).sort((a, b) => b[1][0].at - a[1][0].at)
  return (
    <>
      <View style={s.head}>
        <View style={{ flex: 1 }}>
          <T kind="title" style={{ fontSize: 17, lineHeight: 25 }} accessibilityRole="header">{area}</T>
          <T kind="small" color={c.soft}>{t(`${list.length} quán`, plural(list.length, 'restaurant'))}</T>
        </View>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Đóng', 'Close')} style={s.close}><XIcon size={15} color={c.ink} weight="bold" /></Pressable>
      </View>
      <ScrollView nestedScrollEnabled style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12 }}>
        {list.map(([place, ate], i) => {
          const had = dishes.filter((d: Dish) => ate.some((e) => e.dish === d))
          return (
            <View key={place} style={[s.place, i > 0 && { borderTopWidth: 1, borderColor: c.line }]}>
              <Pic art={dishArt[ate[0].dish]} size={30} />
              <View style={{ flex: 1 }}>
                <T kind="bold" numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>{place || t('Quán chưa có tên', 'Unnamed place')}</T>
                <T kind="small" color={c.soft} style={{ fontSize: 12, lineHeight: 17 }}>{had.map((d) => t(...dishName[d])).join(', ')}</T>
                <T kind="small" color={c.soft} style={{ fontSize: 12, lineHeight: 17 }}>{`${ate.length > 1 ? `${t(`${ate.length} bữa`, plural(ate.length, 'meal'))} · ` : ''}${day(ate[0].at, lang)}`}</T>
              </View>
            </View>
          )
        })}
      </ScrollView>
    </>
  )
}

const s = sheet(() => ({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: c.well },
  /** Nearly to the card's edges, so there's room for the map and the panel. */
  map: { marginHorizontal: -10, borderRadius: 22, overflow: 'hidden' },
  /** Above the web map's own layers, which go up to 1000, and short of the map's credit line. */
  side: { position: 'absolute', top: 8, right: 8, maxHeight: 306, width: '57%', zIndex: 1100, borderRadius: 18, overflow: 'hidden', backgroundColor: c.white, borderWidth: 1, borderColor: c.line },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, padding: 12, paddingBottom: 6 },
  close: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.well, alignItems: 'center', justifyContent: 'center' },
  place: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 10 },
}))
