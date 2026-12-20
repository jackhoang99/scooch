import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deal } from '../src/deal.ts'
import { either, lieIdeas, likely } from '../src/gameCards.ts'

test('a pile deals every card once before any comes back', () => {
  const first = Array.from({ length: 24 }, () => deal('a', 24))
  assert.deepEqual([...first].sort((x, y) => x - y), Array.from({ length: 24 }, (_, i) => i))
  const again = Array.from({ length: 24 }, () => deal('a', 24))
  assert.equal(new Set(again).size, 24)
})

test('every card has both languages, and none is there twice', () => {
  for (const pile of [likely, lieIdeas, either.flat()]) {
    for (const [vi, en] of pile) assert.ok(vi.trim() && en.trim())
    assert.equal(new Set(pile.map(([, en]) => en)).size, pile.length)
  }
  // Three ideas a turn come out of one pile, so it has to split evenly or a turn could show the same one twice.
  assert.equal(lieIdeas.length % 3, 0)
})

test('Vietnamese "most likely" cards leave the "nhất" to the screen', () => {
  for (const [vi] of likely) assert.doesNotMatch(vi, /nhất/)
})
