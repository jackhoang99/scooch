import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Eaten, TableView } from '../shared/core.ts'
import { BONDS, bondName, bondOne, bondWith, peopleMet } from '../src/friendship.ts'

const DAY = 24 * 3600_000
const now = new Date(2026, 11, 16, 19).getTime()
const eaten = (id: string, daysAgo: number, more: Partial<Eaten> = {}): Eaten => ({ id, dish: 'pho', city: 'Sài Gòn', area: 'Tân Định', place: 'Quán', at: now - daysAgo * DAY, hosted: false, lang: 'vi', people: 3, ...more })
const table = (id: string, people: string[], host = people[0], more: Partial<TableView> = {}) => ({ id, host: { id: host }, people: people.map((p) => ({ id: p })), over: true, at: now - DAY, ...more }) as TableView

test('a friendship counts only meals you both had, and remembers them', () => {
  const history = [eaten('a', 1, { dish: 'oc' }), eaten('b', 9, { dish: 'oc', area: 'Chợ Lớn', hosted: true }), eaten('c', 20), eaten('d', 3)]
  const tables = [
    table('a', ['linh', 'me']), table('b', ['me', 'linh']), table('c', ['khoa', 'linh', 'me']), table('d', ['khoa', 'me']),
    table('missed', ['linh', 'me']), // not in your history: you weren't there
    table('later', ['linh', 'me'], 'linh', { over: false, at: now + 5 * DAY }), table('soon', ['me', 'linh'], 'me', { over: false, at: now + DAY }),
    table('asked', ['linh'], 'linh', { over: false, at: now + 3600_000 }), // you only asked for a stool
  ]
  const b = bondWith('linh', 'me', history, tables, now)
  assert.deepEqual(b.meals.map((e) => e.id), ['a', 'b', 'c'])
  assert.deepEqual([b.level, b.goal, b.first?.id, b.wards, b.ward, b.mine, b.theirs, b.next?.id], [2, 6, 'c', 2, 'Tân Định', 1, 1, 'soon'])
  assert.deepEqual(b.dish, { what: 'oc', times: 2 })
  // What's laid on your table: each dish once, the latest first.
  assert.deepEqual(b.dishes, ['oc', 'pho'])
})

test('friendships start at the first level and stop at the last', () => {
  assert.equal(bondName.length, BONDS.length)
  // One person's label says the same as the friendship page.
  assert.deepEqual(bondOne.map(([vi]) => vi), bondName.map(([vi]) => vi))
  const none = bondWith('linh', 'me', [], [], now)
  assert.deepEqual([none.level, none.goal, none.first, none.dish, none.next], [1, 3, null, null, null])
  const ids = Array.from({ length: 12 }, (_, i) => `m${i}`)
  const many = bondWith('linh', 'me', ids.map((id, i) => eaten(id, i + 1)), ids.map((id) => table(id, ['me', 'linh'])), now)
  assert.deepEqual([many.level, many.goal], [4, null])
})

test('you can add people you ate with, the latest first, and nobody else', () => {
  const history = [eaten('a', 1), eaten('b', 9), eaten('now', 0)]
  const tables = [
    table('b', ['linh', 'khoa', 'me'], 'linh', { at: now - 9 * DAY }), table('a', ['vy', 'linh', 'me', 'an'], 'vy', { at: now - DAY }),
    table('missed', ['minh', 'me']), // not in your history: you weren't there
    table('now', ['bao', 'me'], 'bao', { at: now - 3600_000 }), // ended early, and too soon for the server
    table('soon', ['thao', 'me'], 'thao', { over: false, at: now + DAY }),
  ]
  assert.deepEqual(peopleMet('me', history, tables, ['an'], now).map((x) => [x.person.id, x.times]), [['vy', 1], ['linh', 2], ['khoa', 1]])
})
