import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Eaten } from '../shared/core.ts'
import { badgeLook, badges, nextUps, recap, rewards, spanOf, streak, streakRun, tierOf, weekOf, unseenBadges } from '../src/badges.ts'

const DAY = 24 * 3600_000
// A Wednesday evening.
const now = new Date(2026, 11, 16, 19).getTime()
const meal = (daysAgo: number, more: Partial<Eaten> = {}): Eaten => ({
  id: String(daysAgo), dish: 'pho', city: 'Sài Gòn', area: 'Tân Định', place: 'Quán', at: now - daysAgo * DAY, hosted: false, lang: 'vi', people: 4, ...more,
})
const facts = (history: Eaten[], more = {}) => ({
  city: 'Sài Gòn' as const,
  passport: { dishes: [...new Set(history.map((h) => h.dish))], areas: [...new Set(history.map((h) => h.area))], people: 7, top: null, history },
  stickers: { yum: 2, ear: 1, heart: 1 }, friends: 1, absent: 0, lateCancels: 0, ...more,
})

test('streaks count weeks with a meal, forgive one quiet week, and break on two', () => {
  assert.deepEqual(streak([], now), { weeks: 0, due: false, last: false })
  assert.deepEqual(streak([meal(0), meal(7), meal(14)], now), { weeks: 3, due: false, last: false })
  // Nothing yet this week: still alive, with a nudge.
  assert.deepEqual(streak([meal(7), meal(14)], now), { weeks: 2, due: true, last: false })
  // Last week was quiet too: this is the week that keeps it.
  assert.deepEqual(streak([meal(14), meal(21)], now), { weeks: 2, due: true, last: true })
  // A quiet week in the middle is forgiven.
  assert.equal(streak([meal(0), meal(14), meal(21)], now).weeks, 3)
  // Two quiet weeks end it.
  assert.equal(streak([meal(0), meal(21), meal(28)], now).weeks, 1)
  assert.equal(streak([meal(21)], now).weeks, 0)
  // Where it runs on the calendar, the quiet week included.
  const w = weekOf(now)
  assert.deepEqual(streakRun([meal(0), meal(14), meal(21), meal(42)], now), { first: w - 3, last: w })
  assert.deepEqual(streakRun([meal(7)], now), { first: w - 1, last: w - 1 })
  assert.equal(streakRun([meal(21)], now), null)
})

test('badges level up, secrets stay secret, and no-shows cost "Always there"', () => {
  const h = [meal(1, { dish: 'che', hosted: true }), meal(2, { dish: 'trasua', lang: 'both' }), meal(3, { dish: 'caphe', area: 'Chợ Lớn', people: 6 }), meal(4), meal(5)]
  const all = badges(facts(h))
  const get = (id: string) => all.find((b) => b.id === id)!
  assert.equal(get('dishes').have, 4)
  assert.equal(get('dishes').level, 1)
  assert.equal(get('areas').have, 2)
  assert.equal(get('sweet').level, 1)
  assert.equal(get('sweet').secret, true)
  assert.equal(get('reliable').level, 1)
  assert.equal(badges(facts(h, { absent: 1 })).find((b) => b.id === 'reliable')!.have, 0)
  const [next] = nextUps(all)
  assert.equal(next.secret, false)
  assert.ok(next.level < next.levels.length)
})

test('the month counts meals and first-time dishes', () => {
  const start = new Date(2026, 11, 1).getTime()
  const h = [meal(1, { dish: 'oc' }), meal(2), meal((now - start) / DAY + 3)]
  const { list, ...dec } = recap(h, spanOf('month', 2026, 11))
  assert.equal(list.length, 2)
  assert.deepEqual(dec, { meals: 2, newDishes: ['oc'], areas: 1, hosted: 0 })
  assert.equal(recap(h, spanOf('month', 2026, 10)).meals, 1)
  assert.equal(recap(h, spanOf('year', 2026, 0)).meals, 3)
  assert.equal(recap(h, spanOf('year', 2025, 0)).meals, 0)
  assert.equal(recap(h, spanOf('all', 0, 0)).meals, 3)
})

test('a meal at midnight on the first belongs to the new month', () => {
  const { from, to } = spanOf('month', 2026, 11)
  const at = (n: number) => meal(0, { at: n })
  assert.equal(recap([at(from), at(from - 1), at(to), at(to - 1)], { from, to }).meals, 2)
  assert.equal(to, new Date(2027, 0, 1).getTime())
})

test('a badge is new only when it goes up, and its last level is gold', () => {
  const before = Object.fromEntries(badges(facts([meal(2), meal(3)])).map((b) => [b.id, b.level]))
  const after = badges(facts([meal(1, { hosted: true }), meal(2), meal(3)]))
  assert.deepEqual(unseenBadges(after, before).map((b) => b.id), ['host'])
  assert.deepEqual(unseenBadges(after, Object.fromEntries(after.map((b) => [b.id, b.level]))), [])
  assert.deepEqual([tierOf(0, 3), tierOf(1, 3), tierOf(2, 3), tierOf(3, 3), tierOf(1, 1), tierOf(1, 2), tierOf(2, 2)], [0, 1, 2, 3, 3, 1, 3])
})

test('every level of every badge gives you something, and no two badges share a look', () => {
  const all = badges(facts([]))
  for (const b of all) for (let i = 1; i <= b.levels.length; i++) assert.ok(rewards(b, i)[0]?.every(Boolean), `${b.id} ${i}`)
  assert.match(rewards(all.find((b) => b.id === 'dawn')!, 1)[0][1], /Phở at dawn.*phở bowl/)
  assert.equal(rewards(all.find((b) => b.id === 'host')!, 2).length, 2)
  assert.equal(new Set(all.map((b) => badgeLook[b.id].to)).size, all.length)
})
