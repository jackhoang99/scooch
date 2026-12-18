import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { TableView } from '../shared/core.ts'
import { revive } from '../src/draft.ts'
import { byArea, fold, matches } from '../src/search.ts'

const table = {
  title: 'Tofu noodles, quitting jobs and other hard talks',
  question: 'What are you thinking of quitting?',
  area: 'Bình Thạnh',
  dish: 'pho',
  host: { name: 'Ngân' },
} as unknown as TableView

test('search ignores accents, case and extra spaces', () => {
  assert.equal(fold('  Bình   THẠNH '), 'binh thanh')
  assert.equal(fold('Đà Lạt'), 'da lat')
  assert.ok(matches(table, 'binh thanh'))
  assert.ok(matches(table, 'ngan'))
  assert.ok(matches(table, 'PHỞ'))
  assert.ok(matches(table, 'pho'))
})

test('every word has to match somewhere, and an empty search shows everything', () => {
  assert.ok(matches(table, 'quitting binh'))
  assert.ok(!matches(table, 'quitting seafood'))
  assert.ok(matches(table, '   '))
})

const now = new Date(2026, 11, 18, 10).getTime()
const days = Array.from({ length: 7 }, (_, i) => new Date(2026, 11, 18 + i).getTime())
const draft = { step: 3, dish: 'pho', city: 'Sài Gòn', area: 'Bến Thành', place: 'Phở Hoà', address: '260C Pasteur', date: days[1], hour: 19, title: 'Work talk', seats: 4, womenOnly: false, pay: 'each', amount: '60', question: '', talk: 'vi' }
const kept = { by: 'me', at: now - 3600_000, draft }

test('a half-finished table comes back as it was', () => {
  assert.deepEqual(revive(kept, 'me', days, now), draft)
})

test('a draft is dropped when it is old, someone else’s or unreadable', () => {
  assert.equal(revive(kept, 'other', days, now), null)
  assert.equal(revive({ ...kept, at: now - 8 * 86400_000 }, 'me', days, now), null)
  assert.equal(revive({ ...kept, draft: { ...draft, dish: 'gone' } }, 'me', days, now), null)
  for (const bad of [null, undefined, 'x', {}, { by: 'me', at: now }]) assert.equal(revive(bad, 'me', days, now), null)
})

test('a draft goes back to the step that needs fixing', () => {
  const late = revive({ ...kept, draft: { ...draft, date: days[0] - 86400_000 } }, 'me', days, now)!
  assert.deepEqual([late.step, late.date, late.hour], [1, days[0], null])
  // The hour passed while the form was closed.
  assert.equal(revive({ ...kept, draft: { ...draft, date: days[0], hour: 9 } }, 'me', days, now)!.step, 1)
  // A place picked on Google isn't kept, so it has to be picked again.
  assert.equal(revive({ ...kept, draft: { ...draft, place: '', address: '' } }, 'me', days, now)!.step, 1)
  assert.equal(revive({ ...kept, draft: { ...draft, step: 0, place: '' } }, 'me', days, now)!.step, 0)
})

test('the map gets one group per district, busiest first', () => {
  const x = (id: string, area: string) => ({ id, area }) as TableView
  const groups = byArea([x('a', 'Gò Vấp'), x('b', 'Bến Thành'), x('c', 'Bến Thành')])
  assert.deepEqual(groups.map((g) => [g.area, g.list.map((t) => t.id)]), [['Bến Thành', ['b', 'c']], ['Gò Vấp', ['a']]])
})
