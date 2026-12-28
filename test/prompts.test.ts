import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROMPTS } from '../shared/core.ts'
import { inTopics, onePerTopic, promptGroups, prompts } from '../src/words.ts'

const qs = (list: { q: number }[]) => list.map((x) => x.q)

test('prompts: three topics in order, with every prompt in exactly one', () => {
  assert.deepEqual(promptGroups.map(([name]) => name[0]), ['Về mình', 'Ăn uống', 'Bắt chuyện'])
  assert.equal(prompts.length, PROMPTS)
  assert.deepEqual(promptGroups.flatMap(([, list]) => list).sort((a, b) => a - b), prompts.map((_, i) => i))
})

test('prompts: one answer per topic, in topic order', () => {
  assert.deepEqual(qs(inTopics([{ q: 4 }, { q: 0 }, { q: 2 }])), [2, 0, 4])
  assert.deepEqual(qs(onePerTopic([{ q: 9 }, { q: 1 }, { q: 3 }])), [3, 1, 9])
  // An older profile with two on one topic keeps the first, and has a topic left to answer.
  assert.deepEqual(qs(onePerTopic([{ q: 2 }, { q: 3 }, { q: 0 }])), [2, 0])
  assert.deepEqual(qs(onePerTopic([{ q: 2 }, { q: 3 }, { q: 0 }, { q: 4 }])), [2, 0, 4])
})
