import { badgeCounts, badgeGoals } from '../shared/badges.ts'
import type { BadgeId, Facts } from '../shared/badges.ts'
import { OPEN_TABLES } from '../shared/core.ts'
import type { Eaten, Me } from '../shared/core.ts'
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
  id: BadgeId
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
  /** What a level unlocks, by level. Only on badges where it follows from what you did; the rest are keepsakes. */
  perks: Partial<Record<number, Two>>
}

/** The facts badges are counted from, for the signed-in person. */
export const factsOf = (me: Me): Facts => ({ city: me.city, passport: me.passport, stickers: me.stickers, friends: me.friends.length, absent: me.absent, lateCancels: me.lateCancels })

/** How each badge looks and reads: its sticker (drawn in badgeArt.tsx), its frame (drawn in frameArt.tsx) and what `more` the frame gets at tier 2 or 3. What earns it is in shared/badges.ts. */
export const badgeLook: Record<BadgeId, { icon: string; to: string; frame: Two; more?: Partial<Record<2 | 3, Two>>; name: Two; how: Badge['how']; perks?: Badge['perks']; secret?: true }> = {
  dishes: { icon: '🍽️', to: '#E8552D', frame: ['khung đĩa men xanh', 'a blue enamel plate frame'], more: { 2: ['Thêm lát chanh và viền hoa', 'A slice of lime and more painted flowers'], 3: ['Viền vàng, rau thơm và ớt', 'A gold rim, herbs and chilli'] }, name: ['Thợ săn món', 'Dish hunter'], how: (n) => [`Ăn ${n} món khác nhau`, `Eat ${n} different dishes`] },
  areas: { icon: '🗺️', to: '#15936A', frame: ['khung chợ Bến Thành', 'a Bến Thành market frame'], more: { 2: ['Thêm nhà phố hai bên', 'Shophouses on both sides'], 3: ['Mái vàng, ngôi sao và thêm nhà phố', 'A gold roof, a star and more shophouses'] }, name: ['Dân sành phố', 'City local'], how: (n) => [`Ăn ở ${n} phường trong thành phố của bạn`, `Eat in ${n} wards of your city`] },
  cities: { icon: '🛵', to: '#1F6FD6', frame: ['khung đường phượt', 'an open road frame'], more: { 3: ['Vạch đường vàng và cây dừa', 'Gold road lines and a palm tree'] }, name: ['Đi đâu cũng ăn', 'On the road'], how: (n) => [`Ăn chung ở ${n} thành phố`, `Share a table in ${n} cities`] },
  people: { icon: '👋', to: '#E08A1E', frame: ['khung bàn ghế nhựa', 'a plastic stools frame'], more: { 2: ['Thêm bốn ghế quanh bàn', 'Four more stools round the table'], 3: ['Mặt bàn vàng', 'A gold table'] }, name: ['Hết là người lạ', 'Strangers no more'], how: (n) => [`Gặp ${n} người mới`, `Meet ${n} new people`] },
  friends: { icon: '💛', to: '#DB3F83', frame: ['khung vòng tay tình bạn', 'a friendship bracelet frame'], more: { 2: ['Thêm hạt trắng', 'White beads'], 3: ['Chỉ vàng, tim vàng và hạt tím', 'Gold thread, a gold heart and purple beads'] }, name: ['Bạn ăn', 'Food friends'], how: (n) => [`Có ${n} bạn ăn (hai người cùng chọn nhau)`, `Have ${plural(n, 'food friend')} (you both picked each other)`] },
  host: { icon: '🪑', to: '#C92E2E', frame: ['khung quán vỉa hè', 'a street stall frame'], more: { 2: ['Treo thêm đèn lồng', 'Lanterns on your stall'], 3: ['Mái che vàng và ngôi sao', 'A gold awning and a star'] }, name: ['Chủ bàn', 'Host'], how: (n) => [`Làm chủ ${n} bàn đã ăn xong`, `Host ${plural(n, 'meal')} that happened`], perks: { 2: [`Mở ${OPEN_TABLES.more} bàn cùng lúc thay vì ${OPEN_TABLES.normal}`, `Have ${OPEN_TABLES.more} tables open at once, not ${OPEN_TABLES.normal}`] } },
  weekly: { icon: '📅', to: '#4F55CF', frame: ['khung lịch xé', 'a tear-off calendar frame'], name: ['Bàn quen', 'Regular table'], how: (n) => [`Mở cùng một bàn ${n} lần`, `Host the same table ${n} times`] },
  reliable: { icon: '✅', to: '#22884A', frame: ['khung tre', 'a bamboo frame'], more: { 3: ['Tre vàng, thêm lá', 'Golden bamboo with more leaves'] }, name: ['Nói là tới', 'Always there'], how: (n) => [`${n} bữa, chưa bùng kèo hay huỷ sát giờ lần nào`, `${plural(n, 'meal')} without a no-show or late cancel`], perks: { 1: ['Dấu “Luôn có mặt” khi bạn xin ghế', 'An “Always shows up” tick when you ask for a stool'] } },
  early: { icon: '🌅', to: '#EE7B3A', frame: ['khung bình minh', 'a sunrise frame'], more: { 3: ['Nắng vàng và đàn chim', 'Golden rays and birds'] }, name: ['Dậy sớm', 'Early bird'], how: (n) => [`${n} bữa bắt đầu trước 9 giờ sáng`, `${plural(n, 'meal')} starting before 9am`] },
  night: { icon: '🌙', to: '#3D2E9C', frame: ['khung đèn neon', 'a neon sign frame'], more: { 3: ['Thêm một vòng neon và ngôi sao', 'A second neon tube and another star'] }, name: ['Cú đêm', 'Night owl'], how: (n) => [`${n} bữa từ 8 giờ tối`, `${plural(n, 'meal')} from 8pm`] },
  swap: { icon: '🗣️', to: '#0F7FA8', frame: ['khung bong bóng thoại', 'a speech bubble frame'], more: { 3: ['Chữ vàng, ngôi sao và trái tim', 'Gold letters, a star and a heart'] }, name: ['Trao đổi ngôn ngữ', 'Language swap'], how: (n) => [`${n} bàn nói cả Việt lẫn Anh`, `${plural(n, 'table')} in Vietnamese and English`] },
  big: { icon: '🎉', to: '#A52CB5', frame: ['khung lồng đèn', 'a festival lantern frame'], more: { 3: ['Viền vàng, thêm sáu lồng đèn', 'A gold border and six more lanterns'] }, name: ['Bàn đông', 'Full house'], how: (n) => [`${n} bàn từ 6 người trở lên`, `${plural(n, 'table')} of six or more`] },
  stickers: { icon: '🌟', to: '#C98A00', frame: ['khung dán sticker', 'a sticker frame'], more: { 3: ['Giấy vàng, thêm ba sticker', 'Gold paper and three more stickers'] }, name: ['Được quý', 'Well liked'], how: (n) => [`Nhận ${n} loại sticker khác nhau`, `Get ${n} different kinds of sticker`] },
  again: { icon: '🔁', to: '#D43A55', frame: ['khung thư tay', 'an airmail letter frame'], more: { 3: ['Con tem, sáp vàng và đôi cánh', 'A stamp, gold wax and wings'] }, name: ['Muốn ăn cùng nữa', 'Again please'], how: (n) => [`${n} người muốn ăn cùng bạn lần nữa`, `${n} people want to eat with you again`] },
  sweet: { icon: '🍧', to: '#B84FC4', frame: ['khung ly chè', 'a chè dessert frame'], name: ['Hảo ngọt', 'Sweet tooth'], how: () => ['Chè, trà sữa và cà phê, mỗi thứ một lần', 'Chè, milk tea and coffee, once each'], secret: true },
  dawn: { icon: '🍜', to: '#D65A3A', frame: ['khung tô phở', 'a phở bowl frame'], name: ['Phở lúc bình minh', 'Phở at dawn'], how: () => ['Ăn phở trước 8 giờ sáng', 'Phở before 8am'], secret: true },
  snails: { icon: '🐌', to: '#5F8A2E', frame: ['khung con ốc', 'a snail shell frame'], name: ['Ốc tới bến', 'Snail trail'], how: () => ['Ăn ốc ở ba phường khác nhau', 'Snails in three wards'], secret: true },
}

export function badges(f: Facts): Badge[] {
  const have = badgeCounts(f)
  const goals = badgeGoals(f.city)
  return (Object.keys(badgeLook) as BadgeId[]).map((id) => {
    const { icon, name, how, perks = {}, secret = false } = badgeLook[id]
    return { id, icon, name, how, perks, secret, have: have[id], levels: goals[id], level: goals[id].filter((n) => have[id] >= n).length }
  })
}

/** What each badge counts, one and many in English. */
const units: Record<BadgeId, [string, string, string]> = {
  dishes: ['món', 'dish', 'dishes'], areas: ['phường', 'ward', 'wards'], cities: ['thành phố', 'city', 'cities'], people: ['người', 'person', 'people'],
  friends: ['bạn ăn', 'food friend', 'food friends'], host: ['bàn', 'table', 'tables'], weekly: ['lần', 'time', 'times'], reliable: ['bữa', 'meal', 'meals'],
  early: ['bữa', 'meal', 'meals'], night: ['bữa', 'meal', 'meals'], swap: ['bàn', 'table', 'tables'], big: ['bàn', 'table', 'tables'],
  stickers: ['loại', 'kind', 'kinds'], again: ['người', 'person', 'people'], sweet: ['món', 'dish', 'dishes'], dawn: ['bữa', 'meal', 'meals'], snails: ['phường', 'ward', 'wards'],
}
/** How much is left to the next level: "Còn 1 người nữa". */
export const leftTo = (b: Badge): Two => {
  const n = Math.max(1, b.levels[b.level] - b.have)
  const [vi, one, many] = units[b.id]
  return [`Còn ${n} ${vi} nữa`, `${n} more ${n === 1 ? one : many}`]
}

/** Bronze, silver or gold for a level. The last level is always gold, however many come before it. */
export const tierOf = (level: number, levels: number) => (level === 0 ? 0 : level >= levels ? 3 : level)

/**
 * What reaching a level gives you. Every badge dresses up your profile: a frame and a title first,
 * then a better frame each level. A few also unlock something to use.
 */
export function rewards(b: Badge, level: number): Two[] {
  const tier = tierOf(level, b.levels.length)
  const { frame, more } = badgeLook[b.id]
  const look: Two = level === 1 ? [`Danh hiệu “${b.name[0]}” và ${frame[0]}`, `“${b.name[1]}” title and ${frame[1]}`] : more![tier as 2 | 3]!
  const perk = b.perks[level]
  return perk ? [look, perk] : [look]
}

/** Badges that went up since they were last shown. */
export const unseenBadges = (all: Badge[], seen: Record<string, number>) => all.filter((b) => b.level > (seen[b.id] ?? 0))

/**
 * The badges closest to their next level: what to aim for. When it's a tie, the one needing the fewest more, then the
 * ones you get just by turning up. Secrets never count, and nobody is told to visit another city for one. */
const easy: BadgeId[] = ['night', 'swap', 'big', 'early', 'host']
const ease = (b: Badge) => (easy.includes(b.id) ? easy.indexOf(b.id) : easy.length)
export const nextUps = (all: Badge[], n = 3) =>
  all
    .filter((b) => !b.secret && b.id !== 'cities' && b.level < b.levels.length)
    .sort((a, b) => b.have / b.levels[b.level] - a.have / a.levels[a.level] || a.levels[a.level] - a.have - (b.levels[b.level] - b.have) || ease(a) - ease(b))
    .slice(0, n)

const WEEK = 7 * 24 * 3600_000
/** Weeks counted from a Monday, in the phone's own time. */
export const weekOf = (at: number) => {
  const d = new Date(at)
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime()
  return Math.round(monday / WEEK)
}

/** The first and last week of the run that's still alive, or nothing. One quiet week inside it, or just before now, is forgiven. */
export function streakRun(history: Eaten[], now: number) {
  const weeks = new Set(history.map((e) => weekOf(e.at)))
  // This week isn't over, and one quiet week is forgiven: find where the run ends.
  const last = [0, 1, 2].map((n) => weekOf(now) - n).find((w) => weeks.has(w))
  if (last === undefined) return null
  let first = last
  while (weeks.has(first - 1) || weeks.has(first - 2)) first -= weeks.has(first - 1) ? 1 : 2
  return { first, last }
}

/**
 * Weeks with a shared meal, in a row. One quiet week never breaks it, two do.
 * "due" means the run is alive and this week hasn't had a meal yet: a gentle nudge, not a threat.
 * "last" means last week was the quiet one, so it ends on Sunday without a meal.
 */
export function streak(history: Eaten[], now: number) {
  const run = streakRun(history, now)
  if (!run) return { weeks: 0, due: false, last: false }
  const weeks = new Set(history.map((e) => weekOf(e.at)).filter((w) => w >= run.first && w <= run.last))
  return { weeks: weeks.size, due: run.last !== weekOf(now), last: run.last === weekOf(now) - 2 }
}

/** A month or a year, or everything, on the phone's calendar. `to` is where the next one starts. */
export type Span = 'month' | 'year' | 'all'
export function spanOf(span: Span, year: number, month: number) {
  if (span === 'all') return { from: -Infinity, to: Infinity }
  return span === 'year'
    ? { from: new Date(year, 0, 1).getTime(), to: new Date(year + 1, 0, 1).getTime() }
    : { from: new Date(year, month, 1).getTime(), to: new Date(year, month + 1, 1).getTime() }
}

/** What happened between two moments: the meals, dishes tried for the first time ever, wards, and meals hosted. */
export function recap(history: Eaten[], { from, to }: { from: number; to: number }) {
  const list = history.filter((e) => e.at >= from && e.at < to)
  const before = new Set(history.filter((e) => e.at < from).map((e) => e.dish))
  return {
    list,
    meals: list.length,
    newDishes: [...new Set(list.map((e) => e.dish))].filter((x) => !before.has(x)),
    areas: new Set(list.map((e) => e.area)).size,
    hosted: list.filter((e) => e.hosted).length,
  }
}
