import { useState } from 'react'
import { Pressable, Share, View } from 'react-native'
import { dishes, FOOD_LEVELS, foodLevel } from '../shared/core'
import type { Dish, Eaten, Passport as P } from '../shared/core'
import { foodPerks } from './badges'
import { fewOf, SeeAll, TIERS } from './DistrictBadges'
import { foodStickers } from './foodArt'
import { CheckIcon, LockSimpleIcon } from './icons'
import { Decal, tilt } from './Medal'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Sheet, T } from './ui'
import { day } from './when'
import { dishName, foodLevelName, plural } from './words'
import type { Two } from './words'

/** What each badge is called with a white, silver and gold edge. Same steps as the ward badges: 1, 3 and 5 meals. */
const tierName: Two[] = [['Chưa ăn', 'Not yet'], ['Đã thử', 'Tried it'], ['Ghiền', 'Fan'], ['Sành', 'Expert']]

/** Meals per dish, and the step each has reached. */
const dishTiers = (history: Eaten[]) => {
  const n: Partial<Record<Dish, number>> = {}
  for (const e of history) n[e.dish] = (n[e.dish] ?? 0) + 1
  return (d: Dish) => ({ meals: n[d] ?? 0, tier: TIERS.filter((x) => (n[d] ?? 0) >= x).length })
}

/** A dish as a sticker: white, silver then gold round the edge. */
export const FoodBadge = ({ dish, tier, size = 92 }: { dish: Dish; tier: number; size?: number }) => <Decal of={foodStickers[dish]} tier={tier} size={size} />

/**
 * Food badges: one for every dish eaten with strangers. New dishes raise your level, and two of the levels unlock a perk;
 * eating the same one again only upgrades its edge, so trying things always counts most.
 */
export function Passport({ passport: p }: { passport: P }) {
  const { t, me, lang, call } = useStore()
  const { go, busy } = useDo()
  const [open, setOpen] = useState<Dish | null>(null)
  const [every, setEvery] = useState(false)
  const of = dishTiers(p.history)
  const n = p.dishes.length
  // What you eat most comes first.
  const list = [...dishes].sort((a, b) => of(b).meals - of(a).meals)
  const few = fewOf(n)
  const level = foodLevel(n)
  const goal = FOOD_LEVELS[level]
  // Servers from before the perks don't send this, so nothing is promised that they can't do.
  const live = me?.tasted !== undefined
  const share = () =>
    Share.share({
      message: t(
        `Huy hiệu món ăn Scooch của mình: ${n}/${dishes.length} món, ${p.areas.length} phường, đã ăn cùng ${p.people} người lạ. Ngồi ké một bàn đi!`,
        `My Scooch food badges: ${n}/${dishes.length} dishes, ${p.areas.length} wards, ate with ${p.people} strangers. Come scooch in!`,
      ),
    }).catch(() => {})
  const more = goal === undefined ? 0 : goal - n
  const progress = (
    <View style={{ gap: 6 }}>
      <View style={s.line}>
        <T kind="bold" style={{ flex: 1 }}>{level ? t(...foodLevelName[level - 1]) : t('Chưa có cấp', 'No level yet')}</T>
        {goal !== undefined && <T kind="small" color={c.soft}>{t(`Thêm ${more} món nữa`, `${plural(more, 'new dish', 'new dishes')} to go`)}</T>}
      </View>
      <View style={s.track}><View style={[s.fill, { width: `${goal === undefined ? 100 : (n / goal) * 100}%` }]} /></View>
    </View>
  )
  const head = (
    <View style={s.line}>
      <T kind="title" style={{ flex: 1, fontSize: 20, lineHeight: 30 }}>{t('Huy hiệu món ăn', 'Food badges')}</T>
      <T kind="bold" color={c.soft}>{`${n}/${dishes.length}`}</T>
    </View>
  )

  const got = open ? of(open) : null
  const first = open ? p.history.filter((e) => e.dish === open).at(-1) : undefined
  const next = got ? TIERS[got.tier] : undefined
  return (
    <View style={s.box}>
      {head}
      {progress}
      {live && (
        <View style={s.perks}>
          {Object.entries(foodPerks).map(([at, perk]) => {
            const i = Number(at) - 1
            const on = level > i
            return (
              <View key={i} style={s.line} accessible accessibilityLabel={`${t(...perk!)}. ${on ? t('Đã mở khoá', 'Unlocked') : t(`Cần ${FOOD_LEVELS[i]} món`, `Needs ${FOOD_LEVELS[i]} dishes`)}`}>
                <View style={[s.lock, on && { backgroundColor: c.goodFill }]}>{on ? <CheckIcon size={16} color={c.good} weight="bold" /> : <LockSimpleIcon size={16} color={c.soft} weight="bold" />}</View>
                <View style={{ flex: 1 }}>
                  <T kind="bold" color={on ? c.ink : c.soft}>{t(...perk!)}</T>
                  <T kind="small" color={c.soft}>{`${t(...foodLevelName[i])} · ${t(`${FOOD_LEVELS[i]} món`, `${FOOD_LEVELS[i]} dishes`)}`}</T>
                </View>
              </View>
            )
          })}
        </View>
      )}
      <T kind="small" color={c.soft}>{t('Món mới giúp bạn lên cấp. Ăn một món 1, 3, 5 bữa để có viền trắng, bạc, vàng.', 'New dishes raise your level. Eat one 1, 3 and 5 times for a white, silver then gold edge.')}</T>
      <View style={s.grid}>
        {(every ? list : list.slice(0, few)).map((d, i) => {
          const { tier } = of(d)
          return (
            <Pressable key={d} onPress={() => setOpen(d)} accessibilityRole="button" accessibilityLabel={`${t(...dishName[d])}: ${t(...tierName[tier])}`} style={s.cell}>
              <View style={{ transform: [{ rotate: tilt(i) }] }}><FoodBadge dish={d} tier={tier} /></View>
              <T kind="small" style={{ textAlign: 'center' }} numberOfLines={1}>{t(...dishName[d])}</T>
              {tier > 0 && <T kind="small" style={{ fontSize: 11.5, lineHeight: 15 }}>{t(...tierName[tier])}</T>}
            </Pressable>
          )
        })}
      </View>
      {list.length > few && <SeeAll every={every} n={list.length} onPress={() => setEvery(!every)} />}
      <View style={s.row}>
        <Stat n={p.people} label={t('người đã gặp', 'people met')} />
        <Stat n={p.areas.length} label={t('phường đã ăn', 'wards')} />
      </View>
      {n > 0 && <Btn tone="white" label={t('Khoe huy hiệu', 'Share my badges')} onPress={share} />}

      <Sheet open={!!open} onClose={() => setOpen(null)}>
        {open && got && (
          <View style={{ alignItems: 'center', gap: 10 }}>
            <FoodBadge dish={open} tier={got.tier} size={170} />
            <T kind="title" style={{ textAlign: 'center' }}>{`${t(...dishName[open])} · ${t(...tierName[got.tier])}`}</T>
            {first && <T kind="bold" color={c.soft} style={{ textAlign: 'center' }}>{t(`Lần đầu: ${day(first.at, lang)}, ${first.area}`, `First time: ${day(first.at, lang)}, ${first.area}`)}</T>}
            <T style={{ textAlign: 'center' }}>
              {next === undefined
                ? t(`${got.meals} bữa rồi. Không ai rành món này hơn bạn!`, `${got.meals} meals. Nobody knows this one like you!`)
                : got.meals === 0
                  ? t('Ăn món này với một bàn để có huy hiệu.', 'Share this one at a table to earn the badge.')
                  : t(`Đã ăn ${got.meals} bữa. Thêm ${next - got.meals} bữa nữa để lên “${tierName[got.tier + 1][0]}”.`, `${plural(got.meals, 'meal')} so far. ${next - got.meals} more to reach “${tierName[got.tier + 1][1]}”.`)}
            </T>
            {live && got.tier > 0 && (level >= 1 ? (
              <Btn
                tone={me.signature === open ? 'white' : 'ink'}
                label={me.signature === open ? t('Gỡ khỏi hồ sơ', 'Take off my profile') : t('Chọn làm món tủ', 'Make it my signature dish')}
                disabled={busy}
                style={{ alignSelf: 'stretch' }}
                onPress={async () => (await go(() => call('signature', { dish: me.signature === open ? null : open }))) && setOpen(null)}
              />
            ) : (
              <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t(`Thử đủ ${FOOD_LEVELS[0]} món để khoe món tủ trên hồ sơ.`, `Try ${FOOD_LEVELS[0]} dishes to show one on your profile.`)}</T>
            ))}
          </View>
        )}
      </Sheet>
    </View>
  )
}

const Stat = ({ n, label }: { n: number; label: string }) => (
  <View style={s.stat}>
    <T kind="title" style={{ fontSize: 22, lineHeight: 30 }}>{String(n)}</T>
    <T kind="small" color={c.soft}>{label}</T>
  </View>
)

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { height: 10, borderRadius: 5, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: c.ink },
  perks: { gap: 12, backgroundColor: c.well, borderRadius: 18, padding: 14 },
  lock: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 },
  cell: { width: '33.33%', alignItems: 'center', gap: 1, paddingBottom: 14 },
  row: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: 18, borderWidth: 2, borderColor: c.line, padding: 10, alignItems: 'center' },
}))
