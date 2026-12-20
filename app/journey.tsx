import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Pressable, Share, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { areaMiddle, areas, cityMiddle } from '../shared/places'
import { dishArt } from '../src/art'
import { badges, month, nextUp, streak } from '../src/badges'
import type { Badge } from '../src/badges'
import { ArrowLeftIcon } from '../src/icons'
import { Map } from '../src/Map'
import { Passport } from '../src/Passport'
import { useStore } from '../src/store'
import { Head, useScrolled } from '../src/Head'
import { c, sheet } from '../src/theme'
import { Btn, Pic, Round, Sheet, T } from '../src/ui'
import { DistrictBadge, DistrictBadges, districtStory, districtTiers } from '../src/DistrictBadges'
import { day } from '../src/when'
import { dishName, plural } from '../src/words'

/** Badge levels: not yet, then yellow, blue and red. Read while drawing, so it follows light and dark. */
const medal = (level: number) => [c.line, c.stool.yellow, c.stool.blue, c.stool.red][Math.min(level, 3)]

/** Where you've eaten, who with, and what you've earned along the way. Only you see this page. */
export default function Journey() {
  const { me, t, lang } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const [open, setOpen] = useState<Badge | null>(null)
  const [district, setDistrict] = useState<string | null>(null)
  const all = useMemo(
    () => (me ? badges({ city: me.city, passport: me.passport, stickers: me.stickers, friends: me.friends.length, absent: me.absent, lateCancels: me.lateCancels }) : []),
    [me],
  )
  if (!me) return null
  const h = me.passport.history
  const run = streak(h, Date.now())
  const now = month(h, Date.now())
  const next = nextUp(all)
  const earned = all.filter((b) => b.level > 0).length
  const byArea = h.reduce<Record<string, number>>((n, e) => ((n[e.area] = (n[e.area] ?? 0) + 1), n), {})
  // The map shows your own city; meals elsewhere stay in the list below it.
  const mapped = Object.entries(byArea).filter(([a]) => areaMiddle[a] && (areas[me.city] as readonly string[]).includes(a))
  const places = [...new globalThis.Map(h.filter((e) => e.place).map((e) => [`${e.place}|${e.area}`, e])).values()]

  const share = () =>
    Share.share({
      message: t(
        `Hành trình Scooch của mình: ${h.length} bữa với người lạ, ${me.passport.dishes.length} món, ${Object.keys(byArea).length} khu, ${earned} huy hiệu.${run.weeks > 1 ? ` Chuỗi ${run.weeks} tuần 🔥` : ''} Ngồi ké một bàn đi!`,
        `My Scooch journey: ${plural(h.length, 'meal')} with strangers, ${plural(me.passport.dishes.length, 'dish', 'dishes')}, ${plural(Object.keys(byArea).length, 'district')}, ${plural(earned, 'badge')}.${run.weeks > 1 ? ` ${run.weeks}-week streak 🔥` : ''} Come scooch in!`,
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
          <View style={[s.card, s.half]}>
            <T kind="bold" color={c.soft}>{t('Tháng này', 'This month')}</T>
            <T kind="title" style={{ fontSize: 22, lineHeight: 30 }}>{t(`${now.meals} bữa`, now.meals === 1 ? '1 meal' : `${now.meals} meals`)}</T>
            <T kind="small">{t(`${now.newDishes.length} món mới · ${now.areas} khu`, `${now.newDishes.length} new ${now.newDishes.length === 1 ? 'dish' : 'dishes'} · ${now.areas} ${now.areas === 1 ? 'district' : 'districts'}`)}</T>
          </View>
        </View>

        {next && (
          <Pressable onPress={() => setOpen(next)} accessibilityRole="button" style={s.card}>
            <T kind="bold" color={c.soft}>{t('Sắp đạt', 'Next up')}</T>
            <View style={s.line}>
              <View style={[s.medal, { backgroundColor: medal(next.level) }]}><T style={{ fontSize: 26 }}>{next.icon}</T></View>
              <View style={{ flex: 1, gap: 4 }}>
                <T kind="bold">{t(...next.name)}</T>
                <T kind="small" color={c.soft}>{t(...next.how(next.levels[next.level]))}</T>
                <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, (next.have / next.levels[next.level]) * 100)}%` }]} /></View>
                <T kind="small">{`${next.have}/${next.levels[next.level]}`}</T>
              </View>
            </View>
          </Pressable>
        )}

        <View style={s.card}>
          <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t('Đã ăn ở đâu', 'Where you’ve eaten')}</T>
          {h.length === 0 ? (
            <T color={c.soft}>{t('Sau bữa đầu tiên, các khu bạn đã ăn sẽ hiện trên bản đồ.', 'After your first meal, the districts you’ve eaten in show up on the map.')}</T>
          ) : (
            <>
              <Map
                height={230}
                center={cityMiddle[me.city]}
                label={t('Bản đồ các khu bạn đã ăn', 'Map of the districts you’ve eaten in')}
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
            <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t('Khu của bạn', 'Your districts')}</T>
            <T kind="bold" color={c.soft}>{`${Object.keys(districtTiers(h)).length}/${(areas[me.city] as readonly string[]).length}`}</T>
          </View>
          <T kind="small" color={c.soft}>{t('Mỗi khu một huy hiệu riêng. Ăn 1, 3, 5 bữa ở đó để lên đồng, bạc, vàng.', 'Each district has its own badge. Eat there 1, 3 and 5 times for bronze, silver and gold.')}</T>
          <DistrictBadges city={me.city} history={h} onOpen={setDistrict} />
        </View>

        <View style={s.card}>
          <View style={[s.line, { justifyContent: 'space-between' }]}>
            <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t('Huy hiệu', 'Badges')}</T>
            <T kind="bold" color={c.soft}>{`${earned}/${all.length}`}</T>
          </View>
          <View style={s.grid}>
            {all.map((b) => {
              const hidden = b.secret && b.level === 0
              return (
                <Pressable key={b.id} onPress={() => setOpen(b)} accessibilityRole="button" accessibilityLabel={hidden ? t('Huy hiệu bí mật', 'Secret badge') : t(...b.name)} style={s.badge}>
                  <View style={[s.medal, { backgroundColor: medal(b.level) }, b.level === 0 && { opacity: 0.45 }]}>
                    <T style={{ fontSize: 26 }}>{hidden ? '?' : b.icon}</T>
                  </View>
                  <T kind="small" style={{ textAlign: 'center' }} numberOfLines={2}>{hidden ? t('Bí mật', 'Secret') : t(...b.name)}</T>
                  {!hidden && b.levels.length > 1 && (
                    <View style={s.dots}>{b.levels.map((_, i) => <View key={i} style={[s.dot, i < b.level && { backgroundColor: c.ink }]} />)}</View>
                  )}
                </Pressable>
              )
            })}
          </View>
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

      <Sheet open={!!district} onClose={() => setDistrict(null)}>
        {district && (() => {
          const d = districtStory(district, h, t)
          return (
            <View style={{ alignItems: 'center', gap: 10 }}>
              <DistrictBadge area={district} tier={districtTiers(h)[district]?.tier ?? 0} size={130} />
              <T kind="title" style={{ textAlign: 'center' }}>{d.title}</T>
              {d.landmark ? <T kind="bold" color={c.soft}>{d.landmark}</T> : null}
              <T style={{ textAlign: 'center' }}>{d.line}</T>
            </View>
          )
        })()}
      </Sheet>
      <Sheet open={!!open} onClose={() => setOpen(null)}>
        {open && (open.secret && open.level === 0 ? (
          <>
            <T kind="title">{t('Huy hiệu bí mật', 'A secret badge')}</T>
            <T>{t('Cứ ăn, cứ thử món mới, rồi sẽ biết.', 'Keep eating and trying new things. You’ll find out.')}</T>
          </>
        ) : (
          <>
            <T style={{ fontSize: 44, lineHeight: 54 }}>{open.icon}</T>
            <T kind="title">{t(...open.name)}</T>
            {open.levels.map((n, i) => (
              <View key={n} style={s.line}>
                <View style={[s.dot, { width: 14, height: 14, borderRadius: 7 }, i < open.level && { backgroundColor: c.ink }]} />
                <T style={{ flex: 1 }} color={i < open.level ? c.ink : c.soft}>{t(...open.how(n))}</T>
              </View>
            ))}
            <T kind="bold">{open.level === open.levels.length ? t('Đã đạt hết!', 'All done!') : `${open.have}/${open.levels[open.level]}`}</T>
          </>
        ))}
      </Sheet>
    </View>
  )
}

const s = sheet(() => ({
  card: { backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1, gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  medal: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  track: { height: 10, borderRadius: 5, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: c.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between' },
  badge: { width: '31%', alignItems: 'center', gap: 4, paddingVertical: 8, minHeight: 44 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.line },
}))
