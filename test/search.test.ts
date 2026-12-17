import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { TableView } from '../shared/core.ts'
import { fold, matches } from '../src/search.ts'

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
