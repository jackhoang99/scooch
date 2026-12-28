import { Pressable, View } from 'react-native'
import type { Eaten } from '../shared/core'
import { areas, cities } from '../shared/places'
import type { City } from '../shared/places'
import { ClockIcon, MapPinIcon, StarIcon } from './icons'
import { Decal, tilt } from './Medal'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'
import { anywhere, wardStickers } from './wardArt'
import { wardInfo } from './wards'

/** Eat in a ward once, three times and five times for a white, silver and gold edge on its sticker. */
const TIERS = [1, 3, 5] as const
const edges: [string, string][] = [['viền trắng', 'a white edge'], ['viền bạc', 'a silver edge'], ['viền vàng', 'a gold edge']]
export const cityOf = (area: string) => cities.find((x) => (areas[x] as readonly string[]).includes(area))

/** Meals eaten per district, and the tier each has reached. */
export const districtTiers = (history: Eaten[]) => {
  const n: Record<string, number> = {}
  for (const e of history) n[e.area] = (n[e.area] ?? 0) + 1
  return Object.fromEntries(Object.entries(n).map(([a, k]) => [a, { meals: k, tier: TIERS.filter((x) => k >= x).length }])) as Record<string, { meals: number; tier: number }>
}

/** A ward's landmark as a sticker: white, silver then gold round the edge. */
export const DistrictBadge = ({ area, tier, size = 92 }: { area: string; tier: number; size?: number }) => <Decal of={wardStickers[area] ?? anywhere} tier={tier} size={size} />

/** Every ward of your city, and any others you've eaten in. Where you've eaten most comes first. */
export function DistrictBadges({ city, history, onOpen }: { city: City; history: Eaten[]; onOpen: (area: string) => void }) {
  const { t } = useStore()
  const got = districtTiers(history)
  const list = [...new Set([...(areas[city] as readonly string[]), ...Object.keys(got)])].sort((a, b) => (got[b]?.meals ?? 0) - (got[a]?.meals ?? 0))
  return (
    <View style={s.grid}>
      {list.map((a, i) => {
        const tier = got[a]?.tier ?? 0
        return (
          <Pressable key={a} onPress={() => onOpen(a)} accessibilityRole="button" accessibilityLabel={`${a}: ${t(`${got[a]?.meals ?? 0} bữa`, `${got[a]?.meals ?? 0} meals`)}`} style={s.cell}>
            <View style={{ transform: [{ rotate: tilt(i) }] }}><DistrictBadge area={a} tier={tier} /></View>
            <T kind="small" style={{ textAlign: 'center' }} numberOfLines={1}>{a}</T>
          </Pressable>
        )
      })}
    </View>
  )
}

/** A ward's own story, in three short parts. Nothing for wards we haven't written up. */
export function WardInfo({ area }: { area: string }) {
  const { t } = useStore()
  const x = wardInfo[area]
  if (!x) return null
  const rows = [
    { icon: <MapPinIcon size={20} color="#17734F" weight="fill" />, tint: '#D5F2E1', head: t('Ở đâu', 'Where it is'), text: t(...x.about) },
    { icon: <ClockIcon size={20} color="#2459BE" weight="fill" />, tint: '#DCE7FF', head: t('Lịch sử', 'History'), text: t(...x.history) },
    { icon: <StarIcon size={20} color="#8A5A00" weight="fill" />, tint: '#FFEDB8', head: t('Nổi tiếng với', 'Known for'), text: t(...x.known) },
  ]
  return (
    <View style={s.info}>
      {rows.map((r) => (
        <View key={r.head} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={[s.icon, { backgroundColor: r.tint }]}>{r.icon}</View>
          <View style={{ flex: 1, gap: 1 }}>
            <T kind="bold">{r.head}</T>
            <T>{r.text}</T>
          </View>
        </View>
      ))}
    </View>
  )
}

/** How far you are with a ward, for its detail sheet. */
export const districtStory = (area: string, history: Eaten[], t: (vi: string, en: string) => string) => {
  const { meals = 0, tier = 0 } = districtTiers(history)[area] ?? {}
  if (tier === TIERS.length) return t(`Đã ăn ${meals} bữa ở đây.`, `${meals} meals here.`)
  const more = TIERS[tier] - meals
  return t(`Đã ăn ${meals} bữa ở đây. Thêm ${more} bữa nữa để có ${edges[tier][0]}.`, `${meals} ${meals === 1 ? 'meal' : 'meals'} here. ${more} more for ${edges[tier][1]}.`)
}

const s = sheet(() => ({
  info: { alignSelf: 'stretch', backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 18, marginTop: 8 },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 },
  cell: { width: '33.33%', alignItems: 'center', gap: 1, paddingBottom: 14 },
}))
