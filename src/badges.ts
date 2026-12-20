import { dishes } from '../shared/core.ts'
import type { Dish, Eaten, Passport, Sticker } from '../shared/core.ts'
import { areas } from '../shared/places.ts'
import type { City } from '../shared/places.ts'
import { plural } from './words.ts'
import type { Two } from './words.ts'

/**
 * Badges for the journey page. They reward trying new things, meeting people and
 * turning up, never piling up meals or beating anyone: there is no leaderboard,
 * and the streak forgives a missed week so nobody books a seat just to keep it.
 * Each badge has levels, the page always shows the nearest next one, and a few
 * stay secret until they're earned.
 */
export type Badge = {
  id: string
  icon: string
  name: Two
  /** What earns the next level, or what earned the last one. */
  how: (n: number) => Two
  /** How far along, and the goal for each level. */
  have: number
  levels: number[]
  /** Levels reached, 0 to levels.length. */
  level: number
  secret: boolean
}

/** Only what the journey page needs from the signed-in person. */
export type Facts = { city: City; passport: Passport; stickers: Partial<Record<Sticker, number>>; friends: number; absent: number; lateCancels: number }

const hourOf = (at: number) => new Date(at).getHours() + new Date(at).getMinutes() / 60
const most = (xs: string[]) => Math.max(0, ...Object.values(xs.reduce<Record<string, number>>((n, x) => ((n[x] = (n[x] ?? 0) + 1), n), {})))
const sweets: Dish[] = ['che', 'trasua', 'matcha', 'caphe']

export function badges(f: Facts): Badge[] {
  const h = f.passport.history
  const cityAreas = areas[f.city] as readonly string[]
  const count = (p: (e: Eaten) => boolean) => h.filter(p).length
  const make = (id: string, icon: string, name: Two, how: Badge['how'], have: number, levels: number[], secret = false): Badge => ({
    id, icon, name, how, have, levels, level: levels.filter((l) => have >= l).length, secret,
  })
  return [
    make('dishes', '🥢', ['Thợ săn món', 'Dish hunter'], (n) => [`Ăn ${n} món khác nhau`, `Eat ${n} different dishes`], f.passport.dishes.length, [3, 7, dishes.length]),
    make('areas', '🗺️', [`Dân ${f.city}`, `${f.city} local`], (n) => [`Ăn ở ${n} khu của ${f.city}`, `Eat in ${n} districts of ${f.city}`],
      f.passport.areas.filter((a) => cityAreas.includes(a)).length, [3, 6, cityAreas.length]),
    make('cities', '🛵', ['Đi đâu cũng ăn', 'On the road'], (n) => [`Ăn chung ở ${n} thành phố`, `Share a table in ${n} cities`], new Set(h.map((e) => e.city)).size, [2, 3]),
    make('people', '👋', ['Hết là người lạ', 'Strangers no more'], (n) => [`Gặp ${n} người mới`, `Meet ${n} new people`], f.passport.people, [5, 20, 50]),
    make('friends', '💛', ['Bạn ăn', 'Food friends'], (n) => [`Có ${n} bạn ăn (hai người cùng chọn nhau)`, `Have ${n} food friends (you both picked each other)`], f.friends, [1, 3, 10]),
    make('host', '🪑', ['Chủ bàn', 'Host'], (n) => [`Làm chủ ${n} bàn đã ăn xong`, `Host ${plural(n, 'meal')} that happened`], count((e) => e.hosted), [1, 5, 15]),
    make('weekly', '📅', ['Bàn quen', 'Regular table'], (n) => [`Mở cùng một bàn ${n} lần`, `Host the same table ${n} times`], most(h.filter((e) => e.hosted).map((e) => `${e.dish}|${e.area}|${e.place}`)), [3]),
    make('reliable', '✅', ['Nói là tới', 'Always there'], (n) => [`${n} bữa, chưa bùng kèo hay huỷ sát giờ lần nào`, `${plural(n, 'meal')} without a no-show or late cancel`],
      f.absent || f.lateCancels ? 0 : h.length, [5, 15]),
    make('early', '🌅', ['Dậy sớm', 'Early bird'], (n) => [`${n} bữa bắt đầu trước 9 giờ sáng`, `${plural(n, 'meal')} starting before 9am`], count((e) => hourOf(e.at) < 9), [1, 5]),
    make('night', '🌙', ['Cú đêm', 'Night owl'], (n) => [`${n} bữa từ 8 giờ tối`, `${plural(n, 'meal')} from 8pm`], count((e) => hourOf(e.at) >= 20), [1, 5]),
    make('swap', '🗣️', ['Trao đổi ngôn ngữ', 'Language swap'], (n) => [`${n} bàn nói cả Việt lẫn Anh`, `${plural(n, 'table')} in Vietnamese and English`], count((e) => e.lang === 'both'), [1, 5]),
    make('big', '🎉', ['Bàn đông', 'Full house'], (n) => [`${n} bàn từ 6 người trở lên`, `${plural(n, 'table')} of six or more`], count((e) => e.people >= 6), [1, 5]),
    make('stickers', '🌟', ['Được quý', 'Well liked'], (n) => [`Nhận ${n} loại sticker khác nhau`, `Get ${n} different kinds of sticker`], Object.keys(f.stickers).length, [3, 6]),
    make('again', '🔁', ['Muốn ăn cùng nữa', 'Again please'], (n) => [`${n} người muốn ăn cùng bạn lần nữa`, `${n} people want to eat with you again`], f.stickers.heart ?? 0, [5, 20]),
    // Secrets: shown as a question mark until earned.
    make('sweet', '🍧', ['Hảo ngọt', 'Sweet tooth'], () => ['Chè, trà sữa và cà phê, mỗi thứ một lần', 'Chè, milk tea and coffee, once each'], sweets.filter((d) => f.passport.dishes.includes(d)).length, [3], true),
    make('dawn', '🍜', ['Phở lúc bình minh', 'Phở at dawn'], () => ['Ăn phở trước 8 giờ sáng', 'Phở before 8am'], count((e) => e.dish === 'pho' && hourOf(e.at) < 8), [1], true),
    make('snails', '🐌', ['Ốc tới bến', 'Snail trail'], () => ['Ăn ốc ở ba khu khác nhau', 'Snails in three districts'], new Set(h.filter((e) => e.dish === 'oc').map((e) => e.area)).size, [3], true),
  ]
}

/** The locked badge closest to its next level: what to aim for. Secrets never count. */
export const nextUp = (all: Badge[]) =>
  all
    .filter((b) => !b.secret && b.level < b.levels.length)
    .sort((a, b) => b.have / b.levels[b.level] - a.have / a.levels[a.level])[0] ?? null

const WEEK = 7 * 24 * 3600_000
/** Weeks counted from a Monday, in the phone's own time. */
const weekOf = (at: number) => {
  const d = new Date(at)
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime()
  return Math.round(monday / WEEK)
}

/**
 * Weeks with a shared meal, in a row. One quiet week never breaks it, two do.
 * "due" means last week had a meal and this one hasn't yet: a gentle nudge, not a threat.
 */
export function streak(history: Eaten[], now: number) {
  const weeks = new Set(history.map((e) => weekOf(e.at)))
  const thisWeek = weekOf(now)
  // This week isn't over, and one quiet week is forgiven: find where the run ends.
  let w = thisWeek
  if (!weeks.has(w)) w--
  if (!weeks.has(w)) w--
  if (!weeks.has(w)) return { weeks: 0, due: false }
  let n = 0
  for (;;) {
    if (weeks.has(w)) n++
    else if (!weeks.has(w - 1)) break
    w--
  }
  return { weeks: n, due: !weeks.has(thisWeek) }
}

/** This month so far: meals, dishes tried for the first time, and districts. */
export function month(history: Eaten[], now: number) {
  const d = new Date(now)
  const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime()
  const here = history.filter((e) => e.at >= start)
  const before = new Set(history.filter((e) => e.at < start).map((e) => e.dish))
  return {
    meals: here.length,
    newDishes: [...new Set(here.map((e) => e.dish))].filter((x) => !before.has(x)),
    areas: new Set(here.map((e) => e.area)).size,
  }
}
