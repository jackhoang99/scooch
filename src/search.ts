import type { TableView } from '../shared/core.ts'
import { dishName } from './words.ts'

/** Lower case without accents, so "pho" finds "phở" and "binh thanh" finds "Bình Thạnh". */
export const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim()

/** Tables by district, busiest first, so a district gets one pin however many tables it has. */
export const byArea = (tables: TableView[]) => {
  const groups = new Map<string, TableView[]>()
  for (const x of tables) groups.set(x.area, [...(groups.get(x.area) ?? []), x])
  return [...groups].map(([area, list]) => ({ area, list })).sort((a, b) => b.list.length - a.list.length)
}

/** Every word typed has to appear somewhere: the title, the host's question, the district, the dish or the host's name. */
export const matches = (x: TableView, query: string) => {
  const words = fold(query).split(' ').filter(Boolean)
  if (!words.length) return true
  const hay = fold([x.title, x.question, x.area, ...dishName[x.dish], x.host.name].join(' '))
  return words.every((w) => hay.includes(w))
}
