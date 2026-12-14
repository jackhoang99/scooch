/**
 * Every rule of Scooch, with no network, storage or screen code. The server
 * runs these actions for real users; the app runs the same ones on the phone
 * in demo mode.
 */
import { areas, cities } from './places.ts'
import type { City } from './places.ts'

export const dishes = ['pho', 'comtam', 'bundau', 'lau', 'nuong', 'oc', 'haisan', 'banhxeo', 'banhmi', 'xien', 'chay', 'caphe', 'trasua', 'che'] as const
export const mascots = ['cat', 'frog', 'fox', 'panda', 'bear', 'tiger', 'rabbit', 'koala', 'chick', 'pig', 'monkey', 'dog'] as const
export const colors = ['red', 'blue', 'green', 'yellow', 'pink'] as const
export const diets = ['vegetarian', 'no-beef', 'no-seafood', 'no-spice', 'halal'] as const
export const stickers = ['joy', 'clock', 'yum', 'ear', 'fire', 'heart'] as const
export const pays = ['each', 'split', 'price', 'treat'] as const
export type Dish = (typeof dishes)[number]
export type Mascot = (typeof mascots)[number]
export type Color = (typeof colors)[number]
export type Diet = (typeof diets)[number]
export type Sticker = (typeof stickers)[number]
export type Pay = (typeof pays)[number]
export type Gender = 'woman' | 'man' | 'other'

export type Profile = {
  name: string
  mascot: Mascot
  color: Color
  birthYear: number
  gender: Gender
  city: City
  foods: Dish[]
  diets: Diet[]
  /** 1 would rather listen, 3 never stops. */
  talk: 1 | 2 | 3
}
export type User = Profile & { id: string; blocked: string[] }

export type Plan = {
  dish: Dish
  title: string
  city: City
  area: string
  place: string
  address: string
  at: number
  seats: number
  pay: Pay
  /** Đồng per person: the host's price, or what to expect to spend. */
  amount: number
  womenOnly: boolean
  question: string
}
export type Message = { id: string; from: string; text: string; at: number; kind: 'text' | 'card' }
type Ask = { from: string; answer: string; at: number; state: 'waiting' | 'declined' }
export type Table = Plan & {
  id: string
  host: string
  seated: string[]
  asks: Ask[]
  chat: Message[]
  thanks: Record<string, Record<string, Sticker | 'absent'>>
}
export type Db = {
  users: Record<string, User>
  tables: Record<string, Table>
  reports: { by: string; about: string; why: string; table: string; at: number }[]
}
export const emptyDb = (): Db => ({ users: {}, tables: {}, reports: [] })

/** What other people may know about someone. Gender and blocks stay private. */
export type Person = Pick<Profile, 'name' | 'mascot' | 'color' | 'birthYear' | 'foods' | 'diets' | 'talk'> & {
  id: string
  meals: number
  absent: number
  stickers: Partial<Record<Sticker, number>>
}
export type TableView = Omit<Plan, 'place' | 'address'> & {
  id: string
  host: Person
  people: Person[]
  mine: 'host' | 'seated' | 'waiting' | 'declined' | 'none'
  over: boolean
  /** Only people at the table learn where it is and can read the chat. */
  where: { place: string; address: string } | null
  chat: Message[] | null
  asks: { person: Person; answer: string; at: number }[]
  toThank: string[]
}

const problems = {
  'sign-in': 1, 'bad-input': 1, 'too-young': 1, gone: 1, full: 1, 'past': 1, clash: 1, 'not-yours': 1, 'too-fast': 1, 'too-many': 1,
}
export type Problem = keyof typeof problems
export class Nope extends Error {
  problem: Problem
  constructor(problem: Problem) {
    super(problem)
    this.problem = problem
  }
}
export const isProblem = (x: unknown): x is Problem => typeof x === 'string' && x in problems

const HOUR = 3600_000
/** A meal counts as over two hours after it starts. */
export const MEAL = 2 * HOUR
/** Tables stay readable this long after the meal, for thanks and goodbyes. */
const KEEP = 7 * 24 * HOUR

const text = (x: unknown, min: number, max: number) => {
  if (typeof x !== 'string') throw new Nope('bad-input')
  const s = x.replace(/\s+/g, ' ').trim()
  if (s.length < min || s.length > max) throw new Nope('bad-input')
  return s
}
const one = <T>(x: unknown, of: readonly T[]) => {
  if (!of.includes(x as T)) throw new Nope('bad-input')
  return x as T
}
const some = <T>(x: unknown, of: readonly T[]) => {
  if (!Array.isArray(x)) throw new Nope('bad-input')
  return of.filter((o) => x.includes(o))
}
const whole = (x: unknown, min: number, max: number) => {
  if (!Number.isInteger(x) || (x as number) < min || (x as number) > max) throw new Nope('bad-input')
  return x as number
}
let n = 0
const newId = (now: number) => now.toString(36) + (n++ % 1296).toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 7)

type Ctx = { db: Db; id: string; now: number }
const me = ({ db, id }: Ctx) => {
  const u = db.users[id]
  if (!u) throw new Nope('sign-in')
  return u
}

const profile = (p: Profile, now: number): Profile => {
  const year = new Date(now).getFullYear()
  const birthYear = whole(p?.birthYear, 1930, year)
  // Only the year is asked, so wait until the birthday has surely passed.
  if (year - birthYear < 19) throw new Nope('too-young')
  return {
    name: text(p.name, 1, 20),
    mascot: one(p.mascot, mascots),
    color: one(p.color, colors),
    birthYear,
    gender: one(p.gender, ['woman', 'man', 'other'] as const),
    city: one(p.city, cities),
    foods: some(p.foods, dishes),
    diets: some(p.diets, diets),
    talk: one(p.talk, [1, 2, 3] as const),
  }
}

/** Meals eaten, stickers and no-shows for everyone, in one pass. */
const records = ({ db, now }: Ctx) => {
  const all: Record<string, { meals: number; absent: number; stickers: Partial<Record<Sticker, number>> }> = {}
  for (const t of Object.values(db.tables)) {
    if (now < t.at + MEAL || t.seated.length < 2) continue
    for (const id of t.seated) {
      const r = (all[id] ??= { meals: 0, absent: 0, stickers: {} })
      const said = t.seated.filter((o) => o !== id).map((o) => t.thanks[o]?.[id])
      const missed = said.filter((s) => s === 'absent').length
      // One grudge is not enough, unless only one other person was there.
      if (missed > 0 && missed * 2 >= t.seated.length - 1) r.absent++
      else r.meals++
      for (const s of said) if (s && s !== 'absent') r.stickers[s] = (r.stickers[s] ?? 0) + 1
    }
  }
  return all
}
const person = (c: Ctx, id: string, rec: ReturnType<typeof records>): Person => {
  const u = c.db.users[id]
  const { meals, absent, stickers: got } = rec[id] ?? { meals: 0, absent: 0, stickers: {} }
  if (!u) return { id, name: '…', mascot: 'koala', color: 'blue', birthYear: 2000, foods: [], diets: [], talk: 2, meals, absent, stickers: got }
  const { name, mascot, color, birthYear, foods, diets: d, talk } = u
  return { id, name, mascot, color, birthYear, foods, diets: d, talk, meals, absent, stickers: got }
}

const apart = (db: Db, a: string, b: string) => !!(db.users[a]?.blocked.includes(b) || db.users[b]?.blocked.includes(a))
const visible = (c: Ctx, t: Table) => {
  if (t.seated.includes(c.id)) return true
  if (t.womenOnly && c.db.users[c.id]?.gender !== 'woman') return false
  return !t.seated.some((o) => apart(c.db, c.id, o))
}
const find = (c: Ctx, id: unknown) => {
  const t = typeof id === 'string' && Object.hasOwn(c.db.tables, id) ? c.db.tables[id] : undefined
  if (!t || !visible(c, t)) throw new Nope('gone')
  return t
}
const atTable = (c: Ctx, id: unknown) => {
  const t = find(c, id)
  if (!t.seated.includes(c.id)) throw new Nope('not-yours')
  return t
}
const busy = (c: Ctx, who: string, at: number, except?: string) =>
  Object.values(c.db.tables).some((t) => t.id !== except && t.seated.includes(who) && Math.abs(t.at - at) < MEAL)

const view = (c: Ctx, t: Table, rec = records(c)): TableView => {
  const { place, address, seated, asks, chat, thanks, host, ...open } = t
  const inside = seated.includes(c.id)
  const over = c.now >= t.at + MEAL
  return {
    ...open,
    host: person(c, host, rec),
    people: seated.map((id) => person(c, id, rec)),
    mine: host === c.id ? 'host' : inside ? 'seated' : (asks.find((a) => a.from === c.id)?.state ?? 'none'),
    over,
    where: inside ? { place, address } : null,
    chat: inside ? chat : null,
    asks:
      host === c.id && c.now < t.at
        ? asks.filter((a) => a.state === 'waiting' && c.db.users[a.from]).map((a) => ({ person: person(c, a.from, rec), answer: a.answer, at: a.at }))
        : [],
    toThank: inside && over ? seated.filter((id) => id !== c.id && c.db.users[id] && !thanks[c.id]?.[id]) : [],
  }
}

const leaveTable = (c: Ctx, t: Table, who: string) => {
  t.seated = t.seated.filter((id) => id !== who)
  t.asks = t.asks.filter((a) => a.from !== who)
}

export const actions = {
  me(c: Ctx) {
    const u = me(c)
    return { ...u, ...person(c, u.id, records(c)), blockedPeople: u.blocked.filter((b) => c.db.users[b]).map((b) => ({ id: b, name: c.db.users[b].name })) }
  },
  save(c: Ctx, a: Profile) {
    const p = profile(a, c.now)
    const old = c.db.users[c.id]
    // Women-only tables rely on this answer, so it can't be switched later.
    if (old && old.gender !== p.gender) throw new Nope('bad-input')
    c.db.users[c.id] = { ...p, id: c.id, blocked: old?.blocked ?? [] }
  },

  /** Tables you could still join in a city, soonest first, plus all of yours. */
  tables(c: Ctx, a: { city: City }) {
    me(c)
    const city = one(a?.city, cities)
    const rec = records(c)
    const all = Object.values(c.db.tables).sort((x, y) => x.at - y.at)
    return {
      open: all
        .filter((t) => t.city === city && t.at > c.now && t.seated.length < t.seats && !t.seated.includes(c.id) && visible(c, t))
        .slice(0, 60)
        .map((t) => view(c, t, rec)),
      mine: all
        .filter((t) => t.seated.includes(c.id) || (t.at > c.now && visible(c, t) && t.asks.some((x) => x.from === c.id && x.state === 'waiting')))
        .map((t) => ({ ...view(c, t, rec), chat: t.seated.includes(c.id) ? t.chat.slice(-1) : null })),
    }
  },
  table: (c: Ctx, a: { id: string }) => (me(c), view(c, find(c, a?.id))),

  host(c: Ctx, a: Plan) {
    me(c)
    const city = one(a?.city, cities)
    const at = whole(a.at, 0, Number.MAX_SAFE_INTEGER)
    if (at < c.now + 15 * 60_000) throw new Nope('past')
    if (at > c.now + 30 * 24 * HOUR) throw new Nope('bad-input')
    if (busy(c, c.id, at)) throw new Nope('clash')
    if (Object.values(c.db.tables).filter((t) => t.host === c.id && t.at > c.now).length >= 5) throw new Nope('too-many')
    const womenOnly = a.womenOnly === true
    if (womenOnly && c.db.users[c.id].gender !== 'woman') throw new Nope('bad-input')
    const pay = one(a.pay, pays)
    const id = newId(c.now)
    c.db.tables[id] = {
      id, host: c.id, city, at, pay, womenOnly,
      dish: one(a.dish, dishes),
      title: text(a.title, 3, 60),
      area: one(a.area, areas[city] as readonly string[]),
      place: text(a.place, 2, 60),
      address: text(a.address, 5, 120),
      seats: whole(a.seats, 2, 8),
      amount: pay === 'treat' ? 0 : whole(a.amount, 10_000, 5_000_000),
      question: text(a.question, 3, 120),
      seated: [c.id], asks: [], chat: [], thanks: {},
    }
    return { id }
  },
  ask(c: Ctx, a: { id: string; answer: string }) {
    me(c)
    const t = find(c, a?.id)
    const answer = text(a.answer, 1, 200)
    if (c.now >= t.at) throw new Nope('past')
    if (t.seated.includes(c.id) || t.asks.some((x) => x.from === c.id)) throw new Nope('bad-input')
    if (t.seated.length >= t.seats) throw new Nope('full')
    if (busy(c, c.id, t.at)) throw new Nope('clash')
    t.asks.push({ from: c.id, answer, at: c.now, state: 'waiting' })
  },
  decide(c: Ctx, a: { id: string; person: string; yes: boolean }) {
    const t = atTable(c, a?.id)
    if (t.host !== c.id) throw new Nope('not-yours')
    if (c.now >= t.at) throw new Nope('past')
    const ask = t.asks.find((x) => x.from === a.person && x.state === 'waiting')
    if (!ask) throw new Nope('gone')
    if (a.yes !== true) {
      ask.state = 'declined'
      return
    }
    if (t.seated.length >= t.seats) throw new Nope('full')
    if (busy(c, ask.from, t.at)) throw new Nope('clash')
    if (t.seated.some((id) => apart(c.db, id, ask.from))) throw new Nope('gone')
    t.asks = t.asks.filter((x) => x !== ask)
    t.seated.push(ask.from)
  },
  /** Take back a request, give up a seat, or, as the host, call the meal off. */
  leave(c: Ctx, a: { id: string }) {
    const t = find(c, a?.id)
    if (c.now >= t.at) throw new Nope('past')
    if (t.host === c.id) delete c.db.tables[t.id]
    else if (t.seated.includes(c.id) || t.asks.some((x) => x.from === c.id && x.state === 'waiting')) leaveTable(c, t, c.id)
  },

  say(c: Ctx, a: { id: string; text: string; kind?: 'text' | 'card' }) {
    const t = atTable(c, a?.id)
    const last = t.chat.filter((m) => m.from === c.id && c.now - m.at < 10_000)
    if (last.length >= 6) throw new Nope('too-fast')
    t.chat.push({ id: newId(c.now), from: c.id, text: text(a.text, 1, 500), at: c.now, kind: a.kind === 'card' ? 'card' : 'text' })
    if (t.chat.length > 300) t.chat.shift()
  },
  thank(c: Ctx, a: { id: string; person: string; sticker: Sticker | 'absent' }) {
    const t = atTable(c, a?.id)
    if (c.now < t.at + MEAL || a.person === c.id || !t.seated.includes(a.person)) throw new Nope('bad-input')
    const mine = (t.thanks[c.id] ??= {})
    if (mine[a.person]) throw new Nope('bad-input')
    mine[a.person] = one(a.sticker, [...stickers, 'absent'] as const)
  },

  /** Report someone you can see at a table. They are blocked both ways at once. */
  report(c: Ctx, a: { id: string; person: string; why: string }) {
    const u = me(c)
    const t = find(c, a?.id)
    const known = t.seated.includes(a.person) || (t.host === c.id && t.asks.some((x) => x.from === a.person))
    if (a.person === c.id || !known) throw new Nope('bad-input')
    c.db.reports.push({ by: c.id, about: a.person, why: text(a.why, 1, 500), table: t.id, at: c.now })
    if (!u.blocked.includes(a.person)) u.blocked.push(a.person)
    // Nobody should have to sit with someone they just reported.
    for (const x of Object.values(c.db.tables)) {
      if (x.at <= c.now) continue
      if (x.host === c.id) leaveTable(c, x, a.person)
      else if (x.seated.includes(a.person) || x.host === a.person) leaveTable(c, x, c.id)
    }
  },
  unblock(c: Ctx, a: { person: string }) {
    const u = me(c)
    u.blocked = u.blocked.filter((b) => b !== a?.person)
  },
  /** Delete the account, future plans and everything written in chats. */
  forget(c: Ctx) {
    me(c)
    for (const t of Object.values(c.db.tables)) {
      if (t.host === c.id && t.at > c.now) delete c.db.tables[t.id]
      else {
        if (t.at > c.now) leaveTable(c, t, c.id)
        t.chat = t.chat.filter((m) => m.from !== c.id)
        delete t.thanks[c.id]
      }
    }
    delete c.db.users[c.id]
  },
}

export type Actions = typeof actions
export type Action = keyof Actions
export type Args<K extends Action> = Parameters<Actions[K]>[1]
export type Result<K extends Action> = ReturnType<Actions[K]>
export type Me = Result<'me'>

/** Actions that only read, so nothing needs saving or announcing afterwards. */
export const reads: readonly Action[] = ['me', 'tables', 'table']

export const run = <K extends Action>(db: Db, id: string, now: number, action: K, args: Args<K>): Result<K> => {
  if (!Object.hasOwn(actions, action)) throw new Nope('bad-input')
  if (args !== undefined && (typeof args !== 'object' || args === null)) throw new Nope('bad-input')
  return (actions[action] as (c: Ctx, a: Args<K>) => Result<K>)({ db, id, now }, args)
}

/** Addresses and chats are only kept for a week after the meal. */
export const tidy = (db: Db, now: number) => {
  let changed = false
  for (const t of Object.values(db.tables))
    if (now > t.at + MEAL + KEEP && (t.chat.length || t.address)) {
      t.chat = []
      t.address = ''
      t.asks = []
      changed = true
    }
  return changed
}
