import { Pressable, View } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Path, Polygon, Stop } from 'react-native-svg'
import type { Eaten } from '../shared/core'
import { areas, cities } from '../shared/places'
import type { City } from '../shared/places'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

/**
 * A badge for every district, each with its own look: the city sets the shape
 * (a hexagon for Sài Gòn, a round seal for Hà Nội, a wave-cut diamond for Đà Nẵng),
 * the district its colours and landmark. Eat there once, three times and five
 * times for bronze, silver and gold.
 */
export const districtLook: Record<string, { glyph: string; from: string; to: string; landmark: [string, string] }> = {
  'Bến Thành': { glyph: '🕰️', from: '#FF8A5B', to: '#E2453A', landmark: ['Tháp đồng hồ chợ Bến Thành', 'Bến Thành market clock'] },
  'Tân Định': { glyph: '⛪', from: '#FFB3D1', to: '#F0609C', landmark: ['Nhà thờ hồng Tân Định', 'The pink church'] },
  'Thảo Điền': { glyph: '🌴', from: '#7EE0B5', to: '#1FA67A', landmark: ['Ven sông Sài Gòn', 'Saigon riverside'] },
  'Bình Thạnh': { glyph: '🌉', from: '#8FB8FF', to: '#3B6FE0', landmark: ['Cầu Thủ Thiêm', 'The Thủ Thiêm bridge'] },
  'Phú Nhuận': { glyph: '🌸', from: '#FFD1E8', to: '#E879B6', landmark: ['Phố hoa Phú Nhuận', 'Flower streets'] },
  'Chợ Lớn': { glyph: '🏮', from: '#FFD166', to: '#E63946', landmark: ['Đèn lồng Chợ Lớn', 'Chợ Lớn lanterns'] },
  'Gò Vấp': { glyph: '🛵', from: '#C9B6FF', to: '#7B5CE6', landmark: ['Phố xe máy', 'Motorbike lanes'] },
  'Phú Mỹ Hưng': { glyph: '🏙️', from: '#9BE5E8', to: '#2A9DB0', landmark: ['Khu đô thị bên hồ', 'The lakeside new town'] },
  'Thủ Đức': { glyph: '🎓', from: '#FFE08A', to: '#E0A21B', landmark: ['Làng đại học', 'University village'] },
  'Hoàn Kiếm': { glyph: '🐢', from: '#8EDB6B', to: '#2E8B57', landmark: ['Hồ Gươm và rùa vàng', 'Sword Lake’s turtle'] },
  'Ba Đình': { glyph: '🪷', from: '#FFC2D6', to: '#D94F7A', landmark: ['Sen Hồ Tây', 'Lotus ponds'] },
  'Tây Hồ': { glyph: '🌅', from: '#FFB36B', to: '#E0603A', landmark: ['Hoàng hôn Hồ Tây', 'West Lake sunset'] },
  'Đống Đa': { glyph: '📜', from: '#E8D3A8', to: '#B5833F', landmark: ['Văn Miếu', 'Temple of Literature'] },
  'Cầu Giấy': { glyph: '🌳', from: '#A8E6A1', to: '#3E9E4F', landmark: ['Công viên Cầu Giấy', 'Cầu Giấy park'] },
  'Hai Bà Trưng': { glyph: '🎐', from: '#B9D8FF', to: '#5B8FE0', landmark: ['Phố cổ yên bình', 'Quiet old streets'] },
  'Thanh Xuân': { glyph: '🚇', from: '#C3C8FF', to: '#5B5BD6', landmark: ['Tuyến tàu trên cao', 'The skytrain'] },
  'Mỹ Đình': { glyph: '🏟️', from: '#FFD9A0', to: '#E08A1E', landmark: ['Sân vận động Mỹ Đình', 'Mỹ Đình stadium'] },
  'Hải Châu': { glyph: '🐉', from: '#FFD166', to: '#E2453A', landmark: ['Cầu Rồng phun lửa', 'The fire-breathing Dragon Bridge'] },
  'An Thượng': { glyph: '🏄', from: '#8FE3FF', to: '#1C8FD0', landmark: ['Lướt sóng An Thượng', 'Surf streets'] },
  'Mỹ An': { glyph: '🏖️', from: '#FFE9A8', to: '#E8B13A', landmark: ['Biển Mỹ Khê', 'Mỹ Khê beach'] },
  'Sơn Trà': { glyph: '🐒', from: '#A8E6A1', to: '#2E7D4F', landmark: ['Voọc chà vá Sơn Trà', 'Sơn Trà’s langurs'] },
  'Thanh Khê': { glyph: '🎣', from: '#9BD6FF', to: '#2F6BFF', landmark: ['Làng chài Thanh Khê', 'Fishing village'] },
}
const fallback = { glyph: '📍', from: '#CBD5F2', to: '#7C8BB8', landmark: ['', ''] as [string, string] }
export const TIERS = [1, 3, 5] as const
const rims = ['#B9C2DE', '#C98A4B', '#AEB8C8', '#F4C430']
const tierName: [string, string][] = [['Chưa ghé', 'Not yet'], ['Khách ghé', 'Visitor'], ['Khách quen', 'Regular'], ['Dân địa phương', 'Local']]
export const cityOf = (area: string) => cities.find((x) => (areas[x] as readonly string[]).includes(area))

/** Meals eaten per district, and the tier each has reached. */
export const districtTiers = (history: Eaten[]) => {
  const n: Record<string, number> = {}
  for (const e of history) n[e.area] = (n[e.area] ?? 0) + 1
  return Object.fromEntries(Object.entries(n).map(([a, k]) => [a, { meals: k, tier: TIERS.filter((x) => k >= x).length }])) as Record<string, { meals: number; tier: number }>
}

/** The badge's outline, from the city. */
function Shape({ city, size, fill, rim }: { city: City | undefined; size: number; fill: string; rim: string }) {
  const m = size / 2, r = size * 0.46, w = size * 0.07
  if (city === 'Hà Nội') {
    // A round seal with a notched edge, like a temple stamp.
    const pts = Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * 2 * Math.PI, rr = i % 2 ? r : r * 0.92
      return `${m + Math.cos(a) * rr},${m + Math.sin(a) * rr}`
    }).join(' ')
    return <><Polygon points={pts} fill={rim} /><Circle cx={m} cy={m} r={r * 0.8} fill={fill} /></>
  }
  if (city === 'Đà Nẵng') {
    // A diamond with a wave cut into its lower edge: the sea.
    const d = `M${m},${m - r} L${m + r},${m} Q${m + r * 0.5},${m + r * 0.35} ${m},${m + r * 0.2} Q${m - r * 0.1},${m + r * 0.6} ${m},${m + r} L${m - r},${m} Z`
    return <><Path d={`M${m},${m - r} L${m + r},${m} L${m},${m + r} L${m - r},${m} Z`} fill={rim} /><Path d={d} fill={fill} transform={`translate(${m * 0.12} ${m * 0.12}) scale(0.88)`} /></>
  }
  const hex = (rr: number) => Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * 2 * Math.PI - Math.PI / 2
    return `${m + Math.cos(a) * rr},${m + Math.sin(a) * rr}`
  }).join(' ')
  return <><Polygon points={hex(r)} fill={rim} /><Polygon points={hex(r - w)} fill={fill} /></>
}

export function DistrictBadge({ area, tier, size = 72 }: { area: string; tier: number; size?: number }) {
  const look = districtLook[area] ?? fallback
  const city = cityOf(area)
  const id = `g-${area.replace(/\W/g, '')}`
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: tier ? 1 : 0.4 }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={tier ? look.from : '#DDE3F3'} />
            <Stop offset="1" stopColor={tier ? look.to : '#AEB6D0'} />
          </LinearGradient>
        </Defs>
        <Shape city={city} size={size} fill={`url(#${id})`} rim={rims[tier]} />
      </Svg>
      <T style={{ fontSize: size * 0.36, lineHeight: size * 0.46 }}>{look.glyph}</T>
      {tier === 3 && <T style={{ position: 'absolute', top: -2, right: -2, fontSize: size * 0.22 }}>👑</T>}
    </View>
  )
}

/** Every district of your city, and any others you've eaten in. */
export function DistrictBadges({ city, history, onOpen }: { city: City; history: Eaten[]; onOpen: (area: string) => void }) {
  const { t } = useStore()
  const got = districtTiers(history)
  const list = [...new Set([...(areas[city] as readonly string[]), ...Object.keys(got)])]
  return (
    <View style={s.grid}>
      {list.map((a) => {
        const tier = got[a]?.tier ?? 0
        return (
          <Pressable key={a} onPress={() => onOpen(a)} accessibilityRole="button" accessibilityLabel={`${a}: ${t(...tierName[tier])}`} style={s.cell}>
            <DistrictBadge area={a} tier={tier} />
            <T kind="small" style={{ textAlign: 'center' }} numberOfLines={1}>{a}</T>
            <T kind="small" color={tier ? c.ink : c.soft} style={{ fontSize: 11.5, lineHeight: 15 }}>{t(...tierName[tier])}</T>
          </Pressable>
        )
      })}
    </View>
  )
}

/** What a district badge means, for its detail sheet. */
export const districtStory = (area: string, history: Eaten[], t: (vi: string, en: string) => string) => {
  const look = districtLook[area] ?? fallback
  const { meals = 0, tier = 0 } = districtTiers(history)[area] ?? {}
  const next = TIERS[tier]
  return {
    title: `${area} · ${t(...tierName[tier])}`,
    landmark: t(...look.landmark),
    line: next
      ? t(`Đã ăn ${meals} bữa ở đây. Thêm ${next - meals} bữa nữa để lên “${tierName[tier + 1][0]}”.`, `${meals} ${meals === 1 ? 'meal' : 'meals'} here. ${next - meals} more to become a ${tierName[tier + 1][1]}.`)
      : t(`${meals} bữa ở đây. Bạn là dân ${area} thật rồi!`, `${meals} meals here. You’re a true ${area} local!`),
  }
}

const s = sheet(() => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-start' },
  cell: { width: '31%', alignItems: 'center', gap: 3, paddingVertical: 8 },
}))
