import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { areas } from '../shared/places'
import { BadgeBoard } from '../src/BadgeBoard'
import { badges, factsOf, streak } from '../src/badges'
import { EatenMap } from '../src/EatenMap'
import { FirstMeal } from '../src/FirstMeal'
import { ArrowLeftIcon, CaretRightIcon, ShareNetworkIcon } from '../src/icons'
import { Press } from '../src/motion'
import { Recap } from '../src/Recap'
import { ShareJourney } from '../src/ShareJourney'
import { MonthTile, StreakSheet, StreakTile } from '../src/Streak'
import { useStore } from '../src/store'
import { Head, useScrolled } from '../src/Head'
import { c, sheet } from '../src/theme'
import { Round, Sheet, T } from '../src/ui'
import { DistrictBadge, DistrictBadges, WardInfo, districtStory, districtTiers } from '../src/DistrictBadges'
import { plural } from '../src/words'

/** Where you've eaten, who with, and what you've earned along the way. Only you see this page. */
export default function Journey() {
  const { me, t } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const [looking, setLooking] = useState(false)
  const [running, setRunning] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [wards, setWards] = useState(false)
  const [district, setDistrict] = useState<string | null>(null)
  const all = useMemo(
    () => (me ? badges(factsOf(me)) : []),
    [me],
  )
  if (!me) return null
  const h = me.passport.history
  const run = streak(h, Date.now())
  const earned = all.filter((b) => b.level > 0).length
  const byArea = h.reduce<Record<string, number>>((n, e) => ((n[e.area] = (n[e.area] ?? 0) + 1), n), {})
  const here = areas[me.city] as readonly string[]
  const been = here.filter((a) => byArea[a]).length

  const words = t(
    `Hành trình Scooch của mình: ${h.length} bữa với người lạ, ${me.passport.dishes.length} món, ${Object.keys(byArea).length} phường, ${earned} huy hiệu.${run.weeks > 1 ? ` Chuỗi ${run.weeks} tuần 🔥` : ''} Ngồi ké một bàn đi!`,
    `My Scooch journey: ${plural(h.length, 'meal')} with strangers, ${plural(me.passport.dishes.length, 'dish', 'dishes')}, ${plural(Object.keys(byArea).length, 'ward')}, ${plural(earned, 'badge')}.${run.weeks > 1 ? ` ${run.weeks}-week streak 🔥` : ''} Come scooch in!`,
  )

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: top + 68, paddingHorizontal: 18, paddingBottom: bottom + 30, gap: 18 }}>
        <T kind="big" accessibilityRole="header">{t('Hành trình của bạn', 'Your journey')}</T>

        <View style={s.row}>
          <StreakTile history={h} onPress={() => setRunning(true)} />
          <MonthTile history={h} onPress={() => setLooking(true)} />
        </View>

        {h.length === 0 && <FirstMeal />}

        <BadgeBoard />

        <View style={s.card}>
          <View style={s.line}>
            <T kind="title" style={{ flex: 1, fontSize: 20, lineHeight: 30 }} accessibilityRole="header">{t('Đã ăn ở đâu', 'Where you ate')}</T>
            <Press onPress={() => setWards(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t(`Xem tất cả phường, đã ăn ${been} trên ${here.length}`, `See all wards, eaten in ${been} of ${here.length}`)} style={s.all}>
              <T kind="bold">{`${been}/${here.length}`}</T>
              <CaretRightIcon size={15} color={c.ink} weight="bold" />
            </Press>
          </View>
          {h.length === 0 ? (
            <T color={c.soft}>{t('Sau bữa đầu tiên, các phường bạn đã ăn sẽ hiện trên bản đồ.', 'After your first meal, the wards you’ve eaten in show up on the map.')}</T>
          ) : (
            <EatenMap city={me.city} history={h} onAbout={setDistrict} />
          )}
        </View>
      </Animated.ScrollView>
      {/* The back button stays put; the title joins it once it has scrolled away. */}
      <Head
        y={y}
        title={t('Hành trình của bạn', 'Your journey')}
        from={60}
        left={<Round label={t('Quay lại', 'Back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/you'))}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>}
        right={h.length > 0 ? <Round label={t('Khoe hành trình', 'Share my journey')} onPress={() => setSharing(true)}><ShareNetworkIcon size={21} color={c.ink} weight="bold" /></Round> : <View style={{ width: 48 }} />}
      />

      <ShareJourney open={sharing} onClose={() => setSharing(false)} me={me} all={all} weeks={run.weeks} words={words} />
      <StreakSheet open={running} history={h} onClose={() => setRunning(false)} />
      <Recap open={looking} history={h} onClose={() => setLooking(false)} />

      {/* One sheet with two pages: every ward, and the one you tapped. Closing a ward goes back to the rest. */}
      <Sheet open={wards || !!district} page={district ?? 'all'} onClose={() => (district ? setDistrict(null) : setWards(false))}>
        {wards && !district && (
          <>
            <View style={{ paddingRight: 52 }}><T kind="title" accessibilityRole="header">{`${t('Phường của bạn', 'Your wards')} · ${been}/${here.length}`}</T></View>
            <T kind="small" color={c.soft}>{t('Ăn 1, 3, 5 bữa ở một phường để có viền trắng, bạc, vàng.', 'Eat in a ward 1, 3 and 5 times for a white, silver then gold edge.')}</T>
            <DistrictBadges city={me.city} history={h} onOpen={setDistrict} />
          </>
        )}
        {district && (
          <View style={{ alignItems: 'center', gap: 10 }}>
            <DistrictBadge area={district} tier={districtTiers(h)[district]?.tier ?? 0} size={170} />
            <T kind="title" style={{ textAlign: 'center' }}>{district}</T>
            <T style={{ textAlign: 'center' }}>{districtStory(district, h, t)}</T>
            <WardInfo area={district} />
          </View>
        )}
      </Sheet>
    </View>
  )
}

const s = sheet(() => ({
  card: { backgroundColor: c.white, borderRadius: 16, padding: 18, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  all: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.well, borderRadius: 15, paddingLeft: 12, paddingRight: 8, paddingVertical: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
}))
