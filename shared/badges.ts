import { dishes, OPEN_TABLES, FOOD_LEVELS } from './core.ts'
import type { Dish, Eaten, Passport, Sticker } from './core.ts'
import { areas } from './places.ts'
import type { City } from './places.ts'

/**
 * What earns each badge, in numbers. The words and pictures are in src/badges.ts.
 * badge_levels() in the database keeps the same rules, so a badge pinned to a
 * profile is one that was really earned. The two must change together.
 */
export const badgeIds = ['dishes', 'areas', 'cities', 'people', 'friends', 'host', 'weekly', 'reliable', 'early', 'night', 'swap', 'big', 'stickers', 'again', 'sweet', 'dawn', 'snails'] as const
export type BadgeId = (typeof badgeIds)[number]
/** A badge on someone's profile, and how far they got with it. */
export type Pin = { id: BadgeId; level: number }
export const BADGE_PINS = 3

export type Facts = { city: City; passport: Passport; stickers: Partial<Record<Sticker, number>>; friends: number; absent: number; lateCancels: number }

/** Always turned up, never pulled out late, five meals in: what hosts look for in a request. */
export const ALWAYS = 5
export const alwaysThere = (p: { meals: number; absent: number; lateCancels: number }) => p.meals >= ALWAYS && !p.absent && !p.lateCancels

/** Vietnam time wherever the phone is, as the database counts it. */
const hourOf = (at: number) => ((at + 7 * 3600_000) % 86400_000) / 3600_000
const most = (xs: string[]) => Math.max(0, ...Object.values(xs.reduce<Record<string, number>>((n, x) => ((n[x] = (n[x] ?? 0) + 1), n), {})))
const sweets: Dish[] = ['che', 'trasua', 'matcha', 'caphe']

/** The goal for each level of each badge. */
export const badgeGoals = (city: City): Record<BadgeId, number[]> => ({
  dishes: [...FOOD_LEVELS], areas: [3, 6, areas[city].length], cities: [2, 3], people: [5, 20, 50], friends: [1, 3, 10],
  host: [1, OPEN_TABLES.after, 15], weekly: [3], reliable: [ALWAYS, 15], early: [1, 5], night: [1, 5], swap: [1, 5], big: [1, 5],
  stickers: [3, 6], again: [5, 20], sweet: [3], dawn: [1], snails: [3],
})

/** How far along each badge someone is. */
export function badgeCounts(f: Facts): Record<BadgeId, number> {
  const h = f.passport.history
  const here = areas[f.city] as readonly string[]
  const count = (p: (e: Eaten) => boolean) => h.filter(p).length
  return {
    dishes: dishes.filter((d) => f.passport.dishes.includes(d)).length,
    areas: f.passport.areas.filter((a) => here.includes(a)).length,
    cities: new Set(h.map((e) => e.city)).size,
    people: f.passport.people,
    friends: f.friends,
    host: count((e) => e.hosted),
    weekly: most(h.filter((e) => e.hosted).map((e) => `${e.dish}|${e.area}|${e.place}`)),
    reliable: f.absent || f.lateCancels ? 0 : h.length,
    early: count((e) => hourOf(e.at) < 9),
    night: count((e) => hourOf(e.at) >= 20),
    swap: count((e) => e.lang === 'both'),
    big: count((e) => e.people >= 6),
    stickers: Object.keys(f.stickers).length,
    again: f.stickers.heart ?? 0,
    sweet: sweets.filter((d) => f.passport.dishes.includes(d)).length,
    dawn: count((e) => e.dish === 'pho' && hourOf(e.at) < 8),
    snails: new Set(h.filter((e) => e.dish === 'oc').map((e) => e.area)).size,
  }
}

/** The level reached on each badge, 0 for not yet. */
export const badgeLevels = (f: Facts) => {
  const have = badgeCounts(f)
  const goals = badgeGoals(f.city)
  return Object.fromEntries(badgeIds.map((id) => [id, goals[id].filter((n) => have[id] >= n).length])) as Record<BadgeId, number>
}
