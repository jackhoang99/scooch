import assert from 'node:assert/strict'
import { test } from 'node:test'
import { areas } from '../shared/places.ts'
import { wardInfo } from '../src/wards.ts'

test('every Sài Gòn ward has its three parts, in both languages', () => {
  assert.deepEqual(Object.keys(wardInfo).sort(), [...areas['Sài Gòn']].sort())
  for (const x of Object.values(wardInfo)) for (const words of [x.about, x.history, x.known]) assert.ok(words.length === 2 && words.every((w) => w.length > 10))
})
