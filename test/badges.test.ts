import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Eaten } from '../shared/core.ts'
import { badges, month, nextUp, streak } from '../src/badges.ts'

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
  assert.deepEqual(streak([], now), { weeks: 0, due: false })
  assert.deepEqual(streak([meal(0), meal(7), meal(14)], now), { weeks: 3, due: false })
  // Nothing yet this week: still alive, with a nudge.
  assert.deepEqual(streak([meal(7), meal(14)], now), { weeks: 2, due: true })
  // A quiet week in the middle is forgiven.
  assert.equal(streak([meal(0), meal(14), meal(21)], now).weeks, 3)
  // Two quiet weeks end it.
  assert.equal(streak([meal(0), meal(21), meal(28)], now).weeks, 1)
  assert.equal(streak([meal(21)], now).weeks, 0)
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
  const next = nextUp(all)!
  assert.equal(next.secret, false)
  assert.ok(next.level < next.levels.length)
})

test('the month counts meals and first-time dishes', () => {
  const start = new Date(2026, 11, 1).getTime()
  const h = [meal(1, { dish: 'oc' }), meal(2), meal((now - start) / DAY + 3)]
  assert.deepEqual(month(h, now), { meals: 2, newDishes: ['oc'], areas: 1 })
})
