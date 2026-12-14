/** Cities and the neighbourhood names people actually use when they make plans. */
export const areas = {
  'Sài Gòn': ['Bến Thành', 'Tân Định', 'Thảo Điền', 'Bình Thạnh', 'Phú Nhuận', 'Chợ Lớn', 'Gò Vấp', 'Phú Mỹ Hưng', 'Thủ Đức'],
  'Hà Nội': ['Hoàn Kiếm', 'Ba Đình', 'Tây Hồ', 'Đống Đa', 'Cầu Giấy', 'Hai Bà Trưng', 'Thanh Xuân', 'Mỹ Đình'],
  'Đà Nẵng': ['Hải Châu', 'An Thượng', 'Mỹ An', 'Sơn Trà', 'Thanh Khê'],
} as const
export type City = keyof typeof areas
export const cities = Object.keys(areas) as City[]
