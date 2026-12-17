import assert from 'node:assert/strict'
import { test } from 'node:test'
import { makeDemo } from '../src/demo.ts'

test('the demo stays stocked and never overwrites a meal you were at', async () => {
  let saved = ''
  const open = (db: string | null) => makeDemo(db, 'vi', (s) => (saved = s), () => {})
  const call = open(null)
  await call('save', { name: 'An', mascot: 'cat', color: 'red', birthYear: 2000, gender: 'woman', city: 'Sài Gòn', foods: [], diets: [], talk: 2, languages: ['vi'], prompts: [], work: '', agreed: true })
  const { open: tables } = await call('tables', { city: 'Sài Gòn' })
  assert.ok(tables.length >= 6)

  const db = JSON.parse(saved)
  const mine = db.tables[tables[0].id]
  mine.seated.push('me')
  mine.at = Date.now() - 3 * 3600_000
  const again = await open(JSON.stringify(db))('tables', { city: 'Sài Gòn' })
  const kept = again.mine.find((t) => t.id === mine.id)
  assert.ok(kept)
  assert.ok(kept.toThank.length > 0)
  // Yesterday's meals give stickers to hand out and the first passport stamps.
  assert.ok(again.mine.some((t) => t.id.startsWith('memory-') && t.toThank.length > 0))
  const me = await open(JSON.stringify(db))('me', undefined)
  assert.ok(me.passport.dishes.length >= 2)
  assert.equal(again.open.length, tables.length)
})
