import type { Dish } from '../shared/core.ts'
import { areaMiddle, areas } from '../shared/places.ts'
import type { City, Spot } from '../shared/places.ts'
import { dishName } from './words.ts'

/** Demo mode: made-up places near each neighbourhood, with made-up Google ratings. */
type Found = Spot & { placeId: string; name: string; address: string; rating: number | null; count: number; price: number | null }

const cooks = ['Cô Ba', 'Chú Tư', 'Bà Năm', 'Út Hiền', 'Anh Sáu', 'Dì Bảy']
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
const ratingFor = (id: string) => {
  const h = hash(id)
  return { rating: Math.round((3.8 + (h % 11) / 10) * 10) / 10, count: 40 + (h % 2400), price: 1 + (h % 2) }
}

/** A made-up place, always the same for the same id. */
export const demoPlace = (id: string, dish: Dish, area: string, lang: 'vi' | 'en'): Found => {
  const h = hash(id)
  const middle = areaMiddle[area]
  const [vi, en] = dishName[dish]
  return {
    placeId: id,
    name: `${lang === 'vi' ? vi.split(',')[0] : en} ${cooks[h % cooks.length]}`,
    address: `${10 + (h % 190)} ${lang === 'vi' ? 'đường Ví Dụ' : 'Example Street'}, ${area}`,
    lat: Math.round((middle.lat + (((h >> 3) % 200) - 100) / 25_000) * 1e6) / 1e6,
    lng: Math.round((middle.lng + (((h >> 11) % 200) - 100) / 25_000) * 1e6) / 1e6,
    ...ratingFor(id),
  }
}
export const demoPlaceId = (dish: Dish, area: string, n: number) => `demo-${hash(dish + area)}-${n}`

export const demoSearch = (text: string, city: City, lang: 'vi' | 'en'): Found[] => {
  const words = text.toLowerCase()
  const area = (areas[city] as readonly string[]).find((a) => words.includes(a.toLowerCase())) ?? areas[city][0]
  const dish = (Object.keys(dishName) as Dish[]).find((d) => dishName[d].some((n) => words.includes(n.toLowerCase().split(',')[0]))) ?? 'pho'
  return Array.from({ length: 6 }, (_, i) => demoPlace(demoPlaceId(dish, area, i), dish, area, lang)).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
}

/** The demo tells this module which made-up place each table is at. */
let placeOfTable: (table: string) => string | null | undefined = () => null
export const lookUpDemoPlaces = (f: typeof placeOfTable) => void (placeOfTable = f)
export const demoRating = (table: string) => {
  const id = placeOfTable(table)
  return id ? { ...ratingFor(id), url: null } : null
}
