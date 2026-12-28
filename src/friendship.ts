import type { Dish, Eaten, Person, TableView } from '../shared/core.ts'
import type { Two } from './words.ts'

/**
 * How two food friends stand: meals shared, and nothing else. It only ever grows, both of you get there
 * together, and friends are never ranked against each other.
 */
export const BONDS = [1, 3, 6, 10] as const
export const bondName: Two[] = [['Mới quen', 'New friends'], ['Bạn quen bàn', 'Table regulars'], ['Bạn thân', 'Close friends'], ['Như người nhà', 'Like family']]
/** The same, said of one person: the label by their name. */
export const bondOne: Two[] = [['Mới quen', 'New friend'], ['Bạn quen bàn', 'Table regular'], ['Bạn thân', 'Close friend'], ['Như người nhà', 'Like family']]

const most = <X extends string>(all: X[]) => {
  const n = new Map<X, number>()
  for (const x of all) n.set(x, (n.get(x) ?? 0) + 1)
  const [top] = [...n].sort((a, b) => b[1] - a[1])
  return top ? { what: top[0], times: top[1] } : null
}

export type Bond = {
  /** Meals you were both at, newest first. */
  meals: Eaten[]
  /** 1 to 4. Food friends have always met, so it starts at 1. */
  level: number
  /** Meals needed for the next level, or null at the top. */
  goal: number | null
  first: Eaten | null
  /** The dish you've had most together, once it's happened twice. */
  dish: { what: Dish; times: number } | null
  /** Every dish you've had together, the latest first. */
  dishes: Dish[]
  /** Different wards you've eaten in together, and the one you go to most. */
  wards: number
  ward: string | null
  /** Meals one of you hosted. */
  mine: number
  theirs: number
  /** The next table you both have a stool at. */
  next: TableView | null
}

/** `history` is your meals that counted, so one you missed isn't in it; `tables` says who else was there. */
export function bondWith(friend: string, me: string, history: Eaten[], tables: TableView[], now: number): Bond {
  const shared = new Map(tables.filter((x) => x.people.some((p) => p.id === friend) && x.people.some((p) => p.id === me)).map((x) => [x.id, x]))
  const meals = history.filter((e) => shared.has(e.id)).sort((a, b) => b.at - a.at)
  const level = Math.max(1, BONDS.filter((n) => meals.length >= n).length)
  const dish = most(meals.map((e) => e.dish))
  return {
    meals,
    level,
    goal: BONDS[level] ?? null,
    first: meals.at(-1) ?? null,
    dish: dish && dish.times > 1 ? dish : null,
    dishes: [...new Set(meals.map((e) => e.dish))],
    wards: new Set(meals.map((e) => e.area)).size,
    ward: most(meals.map((e) => e.area))?.what ?? null,
    mine: meals.filter((e) => e.hosted).length,
    theirs: meals.filter((e) => shared.get(e.id)!.host.id === friend).length,
    next: [...shared.values()].filter((x) => !x.over && x.at > now).sort((a, b) => a.at - b.at)[0] ?? null,
  }
}

export type Met = { person: Person; at: number; dish: Dish; times: number }
/** The server lets you ask once a meal has had time to happen. */
const AFTER = 2 * 3600_000

/** People you've eaten with who aren't in `skip` (friends, people already asking you, anyone blocked), the latest first. */
export function peopleMet(me: string, history: Eaten[], tables: TableView[], skip: string[], now: number): Met[] {
  const went = new Set(history.map((e) => e.id))
  const met = new Map<string, Met>()
  for (const x of tables.filter((y) => y.over && went.has(y.id) && y.at + AFTER <= now).sort((a, b) => b.at - a.at))
    for (const p of x.people) {
      if (p.id === me || skip.includes(p.id)) continue
      const was = met.get(p.id)
      if (was) was.times++
      else met.set(p.id, { person: p, at: x.at, dish: x.dish, times: 1 })
    }
  return [...met.values()]
}
