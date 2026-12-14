import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { MEAL, emptyDb, run, tidy } from '../shared/core.ts'
import type { Action, Args, Db, Plan, Profile } from '../shared/core.ts'

const now = new Date(2026, 11, 15, 9).getTime()
const HOUR = 3600_000
let db: Db
let clock: number
const as = (id: string) => <K extends Action>(action: K, args?: Args<K>) => run(db, id, clock, action, args as Args<K>)
const nope = (f: () => unknown, problem: string) => assert.throws(f, { problem })

const who = (name: string, more: Partial<Profile> = {}): Profile => ({
  name, mascot: 'cat', color: 'red', birthYear: 2001, gender: 'woman', city: 'Sài Gòn', foods: ['pho'], diets: [], talk: 2, ...more,
})
const plan = (more: Partial<Plan> = {}): Plan => ({
  dish: 'pho', title: 'Phở and startups', city: 'Sài Gòn', area: 'Tân Định', place: 'Quán Ví Dụ', address: '1 Example Street', at: now + 3 * HOUR,
  seats: 3, pay: 'split', amount: 60_000, womenOnly: false, question: 'Why this table?', ...more,
})
const an = as('an'), binh = as('binh'), chi = as('chi'), dung = as('dung')
beforeEach(() => {
  db = emptyDb()
  clock = now
  an('save', who('An')); binh('save', who('Bình', { gender: 'man' })); chi('save', who('Chi')); dung('save', who('Dung'))
})
const sit = (id: string, host: typeof an, guest: typeof an, name: string) => {
  guest('ask', { id, answer: 'hungry' })
  host('decide', { id, person: name, yes: true })
}

test('asking, being let in, and only then learning the address', () => {
  const { id } = an('host', plan())
  assert.equal(binh('table', { id }).where, null)
  assert.equal(JSON.stringify(binh('tables', { city: 'Sài Gòn' })).includes('Example Street'), false)
  binh('ask', { id, answer: 'I love phở' })
  assert.equal(binh('table', { id }).mine, 'waiting')
  nope(() => binh('say', { id, text: 'hi' }), 'not-yours')
  assert.equal(an('table', { id }).asks[0].answer, 'I love phở')
  assert.deepEqual(chi('table', { id }).asks, [])
  an('decide', { id, person: 'binh', yes: true })
  assert.equal(binh('table', { id }).where?.address, '1 Example Street')
  binh('say', { id, text: 'hi' })
  assert.equal(an('table', { id }).chat?.length, 1)
})

test('a full table takes nobody else, and a declined guest cannot ask again', () => {
  const { id } = an('host', plan({ seats: 2 }))
  chi('ask', { id, answer: 'me' })
  dung('ask', { id, answer: 'me too' })
  an('decide', { id, person: 'dung', yes: false })
  nope(() => dung('ask', { id, answer: 'please' }), 'bad-input')
  binh('ask', { id, answer: 'me three' })
  an('decide', { id, person: 'chi', yes: true })
  nope(() => an('decide', { id, person: 'binh', yes: true }), 'full')
  nope(() => chi('decide', { id, person: 'binh', yes: true }), 'not-yours')
})

test('women-only tables do not exist for anyone else', () => {
  const { id } = an('host', plan({ womenOnly: true }))
  nope(() => binh('table', { id }), 'gone')
  nope(() => binh('ask', { id, answer: 'hi' }), 'gone')
  assert.equal(binh('tables', { city: 'Sài Gòn' }).open.length, 0)
  assert.equal(chi('tables', { city: 'Sài Gòn' }).open.length, 1)
  nope(() => binh('save', who('Bình', { gender: 'woman' })), 'bad-input')
  nope(() => binh('host', plan({ womenOnly: true })), 'bad-input')
})

test('nobody can be in two places at once', () => {
  const a = an('host', plan()), b = binh('host', plan({ at: now + 4 * HOUR }))
  nope(() => an('host', plan()), 'clash')
  chi('ask', { id: a.id, answer: 'x' })
  chi('ask', { id: b.id, answer: 'x' })
  an('decide', { id: a.id, person: 'chi', yes: true })
  nope(() => binh('decide', { id: b.id, person: 'chi', yes: true }), 'clash')
})

test('reporting blocks both ways and separates them at once', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh'); sit(id, an, chi, 'chi')
  chi('report', { id, person: 'binh', why: 'rude' })
  nope(() => chi('table', { id }), 'gone')
  assert.equal(an('table', { id }).people.length, 2)
  const next = chi('host', plan())
  nope(() => binh('table', { id: next.id }), 'gone')
  assert.equal(chi('me').blockedPeople[0].name, 'Bình')
  assert.equal('gender' in an('table', { id }).people[0] || 'blocked' in an('table', { id }).people[0], false)
  chi('unblock', { person: 'binh' })
  assert.equal(binh('table', { id: next.id }).mine, 'none')
})

test('stickers and no-shows after the meal', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh'); sit(id, an, chi, 'chi')
  nope(() => an('thank', { id, person: 'chi', sticker: 'joy' }), 'bad-input')
  clock = now + 3 * HOUR + MEAL
  assert.deepEqual(an('table', { id }).toThank, ['binh', 'chi'])
  an('thank', { id, person: 'chi', sticker: 'joy' })
  nope(() => an('thank', { id, person: 'chi', sticker: 'joy' }), 'bad-input')
  an('thank', { id, person: 'binh', sticker: 'absent' })
  assert.deepEqual([chi('me').meals, chi('me').stickers.joy, binh('me').absent, binh('me').meals], [1, 1, 1, 0])
  nope(() => an('leave', { id }), 'past')
})

test('bad plans and people under 18 are refused', () => {
  nope(() => as('kid')('save', who('Kid', { birthYear: 2008 })), 'too-young')
  nope(() => as('nobody')('tables', { city: 'Sài Gòn' }), 'sign-in')
  nope(() => an('host', plan({ at: now - HOUR })), 'past')
  for (const bad of [{ seats: 9 }, { seats: 2.5 }, { title: ' ' }, { area: 'Hoàn Kiếm' }, { amount: -5 }, { dish: 'pizza' as 'pho' }, { at: NaN }])
    nope(() => an('host', plan(bad)), 'bad-input')
  nope(() => an('table', { id: 'constructor' }), 'gone')
  nope(() => an('toString' as 'me'), 'bad-input')
  assert.equal(an('host', plan({ pay: 'treat', amount: 999 })) && Object.values(db.tables)[0].amount, 0)
})

test('leaving, cancelling, deleting an account and forgetting old addresses', () => {
  const { id } = an('host', plan())
  sit(id, an, chi, 'chi')
  chi('say', { id, text: 'see you' })
  chi('forget')
  assert.deepEqual([an('table', { id }).people.length, an('table', { id }).chat?.length], [1, 0])
  binh('ask', { id, answer: 'x' }); binh('leave', { id }); binh('ask', { id, answer: 'again' })
  an('leave', { id })
  nope(() => binh('table', { id }), 'gone')
  const later = an('host', plan())
  clock = now + 10 * 24 * HOUR
  assert.equal(tidy(db, clock), true)
  assert.equal(db.tables[later.id].address, '')
})
