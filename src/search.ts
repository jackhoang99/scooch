import type { TableView } from '../shared/core.ts'
import { dishName } from './words.ts'

/** Lower case without accents, so "pho" finds "phở" and "binh thanh" finds "Bình Thạnh". */
export const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim()

/** Every word typed has to appear somewhere: the title, the host's question, the district, the dish or the host's name. */
export const matches = (x: TableView, query: string) => {
  const words = fold(query).split(' ').filter(Boolean)
  if (!words.length) return true
  const hay = fold([x.title, x.question, x.area, ...dishName[x.dish], x.host.name].join(' '))
  return words.every((w) => hay.includes(w))
}
