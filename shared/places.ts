/** Cities and the neighbourhood names people actually use when they make plans. */
export const areas = {
  'Sài Gòn': ['Bến Thành', 'Tân Định', 'Thảo Điền', 'Bình Thạnh', 'Phú Nhuận', 'Chợ Lớn', 'Gò Vấp', 'Phú Mỹ Hưng', 'Thủ Đức'],
  'Hà Nội': ['Hoàn Kiếm', 'Ba Đình', 'Tây Hồ', 'Đống Đa', 'Cầu Giấy', 'Hai Bà Trưng', 'Thanh Xuân', 'Mỹ Đình'],
  'Đà Nẵng': ['Hải Châu', 'An Thượng', 'Mỹ An', 'Sơn Trà', 'Thanh Khê'],
} as const
export type City = keyof typeof areas
export const cities = Object.keys(areas) as City[]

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
 */
export const areaMiddle: Record<string, Spot> = {
  'Bến Thành': { lat: 10.7725, lng: 106.698 }, 'Tân Định': { lat: 10.7905, lng: 106.689 }, 'Thảo Điền': { lat: 10.803, lng: 106.736 },
  'Bình Thạnh': { lat: 10.8106, lng: 106.7091 }, 'Phú Nhuận': { lat: 10.799, lng: 106.68 }, 'Chợ Lớn': { lat: 10.752, lng: 106.66 },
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
