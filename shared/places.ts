/**
 * Cities and where in them people eat. Sài Gòn has fifteen of its wards (the ones drawn in July 2025):
 * those with the most restaurants, cafés and bars on OpenStreetMap in December 2026, most first.
 * An Lạc and Hiệp Bình counted high too but are left out: one is a residential ward few people cross town to eat in,
 * the other is nearly all cafés.
 * The ward called Sài Gòn is left out too: under a city of the same name, nobody could tell which was meant.
 * The same lists are in choices() in the database, so the two must change together.
 */
export const areas = {
  'Sài Gòn': ['Bến Thành', 'Xuân Hòa', 'An Đông', 'An Khánh', 'Chợ Lớn', 'Cầu Ông Lãnh', 'Hòa Hưng', 'Tân Định', 'Tân Hưng', 'Chợ Quán', 'Thạnh Mỹ Tây', 'Tân Sơn Hòa', 'Nhiêu Lộc', 'Cầu Kiệu', 'Phú Nhuận'],
  'Hà Nội': ['Hoàn Kiếm', 'Ba Đình', 'Tây Hồ', 'Đống Đa', 'Cầu Giấy', 'Hai Bà Trưng', 'Thanh Xuân', 'Mỹ Đình'],
  'Đà Nẵng': ['Hải Châu', 'An Thượng', 'Mỹ An', 'Sơn Trà', 'Thanh Khê'],
} as const
export type City = keyof typeof areas
export const cities = Object.keys(areas) as City[]

/** The ward drawn behind someone's profile until they choose one: one of their own city's, a different one from person to person. */
export const firstScene = (city: City, id: string): string => {
  const list = areas[city]
  return list[[...id].reduce((n, x) => (n * 31 + x.charCodeAt(0)) % 9973, 7) % list.length]
}

export type Spot = { lat: number; lng: number }

/** Roughly the middle of each city, to search near and to centre maps on. */
export const cityMiddle: Record<City, Spot> = {
  'Sài Gòn': { lat: 10.7769, lng: 106.7009 },
  'Hà Nội': { lat: 21.0278, lng: 105.8342 },
  'Đà Nẵng': { lat: 16.0544, lng: 108.2022 },
}

/**
 * Roughly the middle of each neighbourhood. Before someone has a seat, this is
 * all the map and the distance use, so a table's real place stays hidden.
 * For Sài Gòn's wards it's the middle of their restaurants, not of their borders.
 */
export const areaMiddle: Record<string, Spot> = {
  'Bến Thành': { lat: 10.7692, lng: 106.6944 }, 'Xuân Hòa': { lat: 10.7821, lng: 106.6898 },
  'An Đông': { lat: 10.7544, lng: 106.6727 }, 'An Khánh': { lat: 10.8037, lng: 106.7339 }, 'Chợ Lớn': { lat: 10.7528, lng: 106.6616 },
  'Cầu Ông Lãnh': { lat: 10.7638, lng: 106.6907 }, 'Hòa Hưng': { lat: 10.7745, lng: 106.6695 }, 'Tân Định': { lat: 10.7917, lng: 106.6945 },
  'Tân Hưng': { lat: 10.7318, lng: 106.7088 }, 'Chợ Quán': { lat: 10.756, lng: 106.6788 }, 'Thạnh Mỹ Tây': { lat: 10.7932, lng: 106.7148 },
  'Tân Sơn Hòa': { lat: 10.8033, lng: 106.6658 }, 'Nhiêu Lộc': { lat: 10.7856, lng: 106.6785 }, 'Cầu Kiệu': { lat: 10.7983, lng: 106.6875 },
  'Phú Nhuận': { lat: 10.7939, lng: 106.6754 },
  // Areas from before the wards: no new tables, but older meals are still there.
  'Sài Gòn': { lat: 10.7779, lng: 106.7034 },
  'Thảo Điền': { lat: 10.803, lng: 106.736 },
  'Bình Thạnh': { lat: 10.8106, lng: 106.7091 },
  'Gò Vấp': { lat: 10.8387, lng: 106.6653 }, 'Phú Mỹ Hưng': { lat: 10.729, lng: 106.719 }, 'Thủ Đức': { lat: 10.85, lng: 106.772 },
  'Hoàn Kiếm': { lat: 21.0285, lng: 105.852 }, 'Ba Đình': { lat: 21.034, lng: 105.815 }, 'Tây Hồ': { lat: 21.068, lng: 105.819 },
  'Đống Đa': { lat: 21.015, lng: 105.827 }, 'Cầu Giấy': { lat: 21.033, lng: 105.79 }, 'Hai Bà Trưng': { lat: 21.006, lng: 105.857 },
  'Thanh Xuân': { lat: 20.993, lng: 105.811 }, 'Mỹ Đình': { lat: 21.028, lng: 105.765 },
  'Hải Châu': { lat: 16.06, lng: 108.22 }, 'An Thượng': { lat: 16.049, lng: 108.246 }, 'Mỹ An': { lat: 16.043, lng: 108.243 },
  'Sơn Trà': { lat: 16.071, lng: 108.238 }, 'Thanh Khê': { lat: 16.064, lng: 108.188 },
}

/** Anywhere in Vietnam, give or take: what a table's coordinates must fall inside. */
export const inVietnam = (lat: number, lng: number) => lat >= 8 && lat <= 23.5 && lng >= 102 && lng <= 110

/** Straight-line distance in metres. */
export const metres = (a: Spot, b: Spot) => {
  const r = (d: number) => (d * Math.PI) / 180
  const dLat = r(b.lat - a.lat)
  const dLng = r(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371_000 * Math.asin(Math.sqrt(h))
}
