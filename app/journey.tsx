import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, Share, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { areaMiddle, areas, cityMiddle } from '../shared/places'
import { dishArt } from '../src/art'
import { BadgeBoard } from '../src/BadgeBoard'
import { badges, factsOf, recap, spanOf, streak } from '../src/badges'
import { ArrowLeftIcon, CaretRightIcon } from '../src/icons'
import { Map } from '../src/Map'
import { Passport } from '../src/Passport'
import { Recap } from '../src/Recap'
import { useStore } from '../src/store'
import { Head, useScrolled } from '../src/Head'
import { c, sheet } from '../src/theme'
import { Btn, Pic, Round, Sheet, T } from '../src/ui'
import { DistrictBadge, DistrictBadges, districtStory, districtTiers } from '../src/DistrictBadges'
import { day } from '../src/when'
import { dishName, plural } from '../src/words'

/** Where you've eaten, who with, and what you've earned along the way. Only you see this page. */
export default function Journey() {
  const { me, t, lang } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const [looking, setLooking] = useState(false)
  const [district, setDistrict] = useState<string | null>(null)
  const all = useMemo(
    () => (me ? badges(factsOf(me)) : []),
    [me],
  )
  if (!me) return null
  const h = me.passport.history
  const run = streak(h, Date.now())
  const today = new Date()
  const now = recap(h, spanOf('month', today.getFullYear(), today.getMonth()))
  const earned = all.filter((b) => b.level > 0).length
  const byArea = h.reduce<Record<string, number>>((n, e) => ((n[e.area] = (n[e.area] ?? 0) + 1), n), {})
  // The map shows your own city; meals elsewhere stay in the list below it.
  const mapped = Object.entries(byArea).filter(([a]) => areaMiddle[a] && (areas[me.city] as readonly string[]).includes(a))
  const places = [...new globalThis.Map(h.filter((e) => e.place).map((e) => [`${e.place}|${e.area}`, e])).values()]

  const share = () =>
    Share.share({
      message: t(
        `Hành trình Scooch của mình: ${h.length} bữa với người lạ, ${me.passport.dishes.length} món, ${Object.keys(byArea).length} phường, ${earned} huy hiệu.${run.weeks > 1 ? ` Chuỗi ${run.weeks} tuần 🔥` : ''} Ngồi ké một bàn đi!`,
        `My Scooch journey: ${plural(h.length, 'meal')} with strangers, ${plural(me.passport.dishes.length, 'dish', 'dishes')}, ${plural(Object.keys(byArea).length, 'ward')}, ${plural(earned, 'badge')}.${run.weeks > 1 ? ` ${run.weeks}-week streak 🔥` : ''} Come scooch in!`,
      ),
    }).catch(() => {})

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: top + 68, paddingHorizontal: 18, paddingBottom: bottom + 30, gap: 18 }}>
        <T kind="big" accessibilityRole="header">{t('Hành trình của bạn', 'Your journey')}</T>

        <View style={s.row}>
          <View style={[s.card, s.half, { backgroundColor: run.weeks ? c.stool.yellow : c.white }]}>
            <T style={{ fontSize: 30, lineHeight: 38 }}>🔥</T>
            <T kind="title" color={run.weeks ? '#101A3A' : undefined} style={{ fontSize: 22, lineHeight: 30 }}>{t(`${run.weeks} tuần`, run.weeks === 1 ? '1 week' : `${run.weeks} weeks`)}</T>
            <T kind="small" color={run.weeks ? '#101A3A' : undefined}>
              {run.weeks === 0
                ? t('Ăn chung một bữa tuần này để bắt đầu.', 'Share a meal this week to start.')
                : run.due
                  ? t('Tuần này chưa có bữa nào. Một tuần nghỉ vẫn giữ chuỗi.', 'Nothing this week yet. One quiet week won’t break it.')
                  : t('Liên tiếp có bữa ăn chung.', 'In a row with a shared meal.')}
            </T>
          </View>
          <Pressable onPress={() => setLooking(true)} accessibilityRole="button" accessibilityHint={t('Xem các tháng và năm trước', 'See past months and years')} style={({ pressed }) => [s.card, s.half, pressed && { opacity: 0.8 }]}>
            <View style={[s.line, { justifyContent: 'space-between' }]}>
              <T kind="bold" color={c.soft}>{t('Tháng này', 'This month')}</T>
              <CaretRightIcon size={18} color={c.soft} weight="bold" />
            </View>
            <T kind="title" style={{ fontSize: 22, lineHeight: 30 }}>{t(`${now.meals} bữa`, now.meals === 1 ? '1 meal' : `${now.meals} meals`)}</T>
            <T kind="small">{t(`${now.newDishes.length} món mới · ${now.areas} phường`, `${now.newDishes.length} new ${now.newDishes.length === 1 ? 'dish' : 'dishes'} · ${now.areas} ${now.areas === 1 ? 'ward' : 'wards'}`)}</T>
            <T kind="bold" color={c.soft} style={{ fontSize: 13.5, marginTop: 'auto' }}>{t('Xem tháng trước', 'See past months')}</T>
          </Pressable>
        </View>

        <BadgeBoard />

        <View style={s.card}>
          <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t('Đã ăn ở đâu', 'Where you’ve eaten')}</T>
          {h.length === 0 ? (
            <T color={c.soft}>{t('Sau bữa đầu tiên, các phường bạn đã ăn sẽ hiện trên bản đồ.', 'After your first meal, the wards you’ve eaten in show up on the map.')}</T>
          ) : (
            <>
              <Map
                height={230}
                center={cityMiddle[me.city]}
                label={t('Bản đồ các phường bạn đã ăn', 'Map of the wards you’ve eaten in')}
                rings={mapped.map(([a, n]) => ({ id: a, ...areaMiddle[a], radius: 450 + n * 120, color: c.stool.red }))}
                pins={mapped.map(([a, n]) => ({ id: a, ...areaMiddle[a], label: `${a} · ${n}` }))}
              />
              {places.slice(0, 12).map((e) => (
                <View key={e.id} style={s.line}>
                  <Pic art={dishArt[e.dish]} size={36} />
                  <View style={{ flex: 1 }}>
                    <T kind="bold" numberOfLines={1}>{e.place}</T>
                    <T kind="small" color={c.soft} numberOfLines={1}>{`${t(...dishName[e.dish])} · ${e.area} · ${day(e.at, lang)}${e.hosted ? t(' · chủ bàn', ' · you hosted') : ''}`}</T>
                  </View>
                </View>
              ))}
            </>
          )}
        </View>

        <View style={s.card}>
          <View style={[s.line, { justifyContent: 'space-between' }]}>
            <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t('Phường của bạn', 'Your wards')}</T>
            <T kind="bold" color={c.soft}>{`${Object.keys(districtTiers(h)).filter((a) => (areas[me.city] as readonly string[]).includes(a)).length}/${(areas[me.city] as readonly string[]).length}`}</T>
          </View>
          <T kind="small" color={c.soft}>{t('Mỗi phường một huy hiệu riêng. Ăn 1, 3, 5 bữa ở đó để có viền trắng, bạc, vàng.', 'Each ward has its own badge. Eat there 1, 3 and 5 times for a white, silver then gold edge.')}</T>
          <DistrictBadges city={me.city} history={h} onOpen={setDistrict} />
        </View>

        <Passport passport={me.passport} />

        {h.length > 0 && <Btn label={t('Khoe hành trình', 'Share my journey')} onPress={share} />}
      </Animated.ScrollView>
      {/* The back button stays put; the title joins it once it has scrolled away. */}
      <Head
        y={y}
        title={t('Hành trình của bạn', 'Your journey')}
        from={60}
        left={<Round label={t('Quay lại', 'Back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/you'))}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>}
        right={<View style={{ width: 48 }} />}
      />

      <Recap open={looking} history={h} onClose={() => setLooking(false)} />

      <Sheet open={!!district} onClose={() => setDistrict(null)}>
        {district && (() => {
          const d = districtStory(district, h, t)
          return (
            <View style={{ alignItems: 'center', gap: 10 }}>
              <DistrictBadge area={district} tier={districtTiers(h)[district]?.tier ?? 0} size={170} />
              <T kind="title" style={{ textAlign: 'center' }}>{d.title}</T>
              {d.landmark ? <T kind="bold" color={c.soft}>{d.landmark}</T> : null}
              <T style={{ textAlign: 'center' }}>{d.line}</T>
            </View>
          )
        })()}
      </Sheet>
    </View>
  )
}

const s = sheet(() => ({
  card: { backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
}))
