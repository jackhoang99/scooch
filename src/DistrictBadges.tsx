import { useState } from 'react'
import { Pressable, View } from 'react-native'
import type { Eaten } from '../shared/core'
import { areas, cities } from '../shared/places'
import type { City } from '../shared/places'
import { Decal, tilt } from './Medal'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Btn, T } from './ui'
import { anywhere, wardStickers } from './wardArt'

/** What's on each ward's badge, drawn in wardArt.tsx. Eat there once, three times and five times for a white, silver and gold edge. */
export const landmarks: Record<string, [string, string]> = {
  'Sài Gòn': ['Nhà hát Thành phố', 'The Opera House'],
  'Xuân Hòa': ['Hồ Con Rùa', 'Turtle Lake'],
  'An Đông': ['Chợ An Đông', 'An Đông market'],
  'An Khánh': ['Thảo Điền ven sông', 'Thảo Điền riverside'],
  'Cầu Ông Lãnh': ['Kênh Bến Nghé', 'Bến Nghé canal'],
  'Hòa Hưng': ['Đường Cách Mạng Tháng Tám', 'Cách Mạng Tháng Tám street'],
  'Tân Hưng': ['Khu Phú Mỹ Hưng', 'Phú Mỹ Hưng'],
  'Chợ Quán': ['Nhà thờ Chợ Quán', 'Chợ Quán church'],
  'Thạnh Mỹ Tây': ['Landmark 81', 'Landmark 81'],
  'Bến Thành': ['Tháp đồng hồ chợ Bến Thành', 'Bến Thành market clock'],
  'Tân Định': ['Nhà thờ hồng Tân Định', 'The pink church'],
  'Thảo Điền': ['Ven sông Sài Gòn', 'Saigon riverside'],
  'Bình Thạnh': ['Landmark 81', 'Landmark 81'],
  'Tân Sơn Hòa': ['Máy bay Tân Sơn Nhất', 'Planes over Tân Sơn Nhất'],
  'Nhiêu Lộc': ['Cá kênh Nhiêu Lộc', 'Nhiêu Lộc canal’s fish'],
  'Cầu Kiệu': ['Phố hoa Phan Xích Long', 'Phan Xích Long’s flower streets'],
  'Phú Nhuận': ['Đường tàu qua phố', 'Trains through the streets'],
  'Chợ Lớn': ['Đèn lồng Chợ Lớn', 'Chợ Lớn lanterns'],
  'Gò Vấp': ['Phố xe máy', 'Motorbike lanes'],
  'Phú Mỹ Hưng': ['Khu đô thị bên hồ', 'The lakeside new town'],
  'Thủ Đức': ['Làng đại học', 'University village'],
  'Hoàn Kiếm': ['Hồ Gươm và rùa vàng', 'Sword Lake’s turtle'],
  'Ba Đình': ['Sen Hồ Tây', 'Lotus ponds'],
  'Tây Hồ': ['Hoàng hôn Hồ Tây', 'West Lake sunset'],
  'Đống Đa': ['Văn Miếu', 'Temple of Literature'],
  'Cầu Giấy': ['Công viên Cầu Giấy', 'Cầu Giấy park'],
  'Hai Bà Trưng': ['Phố cổ yên bình', 'Quiet old streets'],
  'Thanh Xuân': ['Tuyến tàu trên cao', 'The skytrain'],
  'Mỹ Đình': ['Sân vận động Mỹ Đình', 'Mỹ Đình stadium'],
  'Hải Châu': ['Cầu Rồng phun lửa', 'The fire-breathing Dragon Bridge'],
  'An Thượng': ['Lướt sóng An Thượng', 'Surf streets'],
  'Mỹ An': ['Biển Mỹ Khê', 'Mỹ Khê beach'],
  'Sơn Trà': ['Voọc chà vá Sơn Trà', 'Sơn Trà’s langurs'],
  'Thanh Khê': ['Làng chài Thanh Khê', 'Fishing village'],
}
export const TIERS = [1, 3, 5] as const
/** Badges a section opens with: two rows, or as many as you've earned, in full rows. */
export const fewOf = (earned: number) => Math.max(6, Math.ceil(earned / 3) * 3)
const tierName: [string, string][] = [['Chưa ghé', 'Not yet'], ['Khách ghé', 'Visitor'], ['Khách quen', 'Regular'], ['Dân địa phương', 'Local']]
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
  const [every, setEvery] = useState(false)
  const list = [...new Set([...(areas[city] as readonly string[]), ...Object.keys(got)])].sort((a, b) => (got[b]?.meals ?? 0) - (got[a]?.meals ?? 0))
  const few = fewOf(Object.keys(got).length)
  return (
    <>
      <View style={s.grid}>
        {(every ? list : list.slice(0, few)).map((a, i) => {
          const tier = got[a]?.tier ?? 0
          return (
            <Pressable key={a} onPress={() => onOpen(a)} accessibilityRole="button" accessibilityLabel={`${a}: ${t(...tierName[tier])}`} style={s.cell}>
              <View style={{ transform: [{ rotate: tilt(i) }] }}><DistrictBadge area={a} tier={tier} /></View>
              <T kind="small" style={{ textAlign: 'center' }} numberOfLines={1}>{a}</T>
              {/* Faded already says not yet, so until then it says what's there. */}
              <T kind="small" color={tier ? c.ink : c.soft} numberOfLines={2} style={{ fontSize: 11.5, lineHeight: 15, textAlign: 'center', paddingHorizontal: 4 }}>{t(...(tier ? tierName[tier] : landmarks[a] ?? tierName[0]))}</T>
            </Pressable>
          )
        })}
      </View>
      {list.length > few && <SeeAll every={every} n={list.length} onPress={() => setEvery(!every)} />}
    </>
  )
}

/** Opens a section of badges in full, and folds it again. */
export function SeeAll({ every, n, onPress }: { every: boolean; n: number; onPress: () => void }) {
  const { t } = useStore()
  return <Btn tone="white" label={every ? t('Thu gọn', 'Show less') : t(`Xem cả ${n}`, `See all ${n}`)} onPress={onPress} style={{ borderWidth: 2, borderColor: c.line }} />
}

/** What a ward badge means, for its detail sheet. */
export const districtStory = (area: string, history: Eaten[], t: (vi: string, en: string) => string) => {
  const landmark = landmarks[area] ?? ['', '']
  const { meals = 0, tier = 0 } = districtTiers(history)[area] ?? {}
  const next = TIERS[tier]
  return {
    title: `${area} · ${t(...tierName[tier])}`,
    landmark: t(...landmark),
    line: next
      ? t(`Đã ăn ${meals} bữa ở đây. Thêm ${next - meals} bữa nữa để lên “${tierName[tier + 1][0]}”.`, `${meals} ${meals === 1 ? 'meal' : 'meals'} here. ${next - meals} more to become a ${tierName[tier + 1][1]}.`)
      : t(`${meals} bữa ở đây. Bạn là dân ${area} thật rồi!`, `${meals} meals here. You’re a true ${area} local!`),
  }
}

const s = sheet(() => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -8 },
  cell: { width: '33.33%', alignItems: 'center', gap: 1, paddingBottom: 14 },
}))
