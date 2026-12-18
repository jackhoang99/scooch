import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { MEAL, emptyDb, run, tidy } from '../shared/core.ts'
import type { Action, Args, Db, Plan, ProfileInput } from '../shared/core.ts'

const now = new Date(2026, 11, 15, 9).getTime()
const HOUR = 3600_000
let db: Db
let clock: number
const as = (id: string) => <K extends Action>(action: K, args?: Args<K>) => run(db, id, clock, action, args as Args<K>)
const nope = (f: () => unknown, problem: string) => assert.throws(f, { problem })

const who = (name: string, more: Partial<ProfileInput> = {}): ProfileInput => ({
  name, mascot: 'cat', color: 'red', birthYear: 2001, gender: 'woman', city: 'Sài Gòn', foods: ['pho'], diets: [], talk: 2, languages: ['vi'], prompts: [], work: '', agreed: true, ...more,
})
const plan = (more: Partial<Plan> = {}): Plan => ({
  dish: 'pho', title: 'Phở and startups', city: 'Sài Gòn', area: 'Tân Định', place: 'Quán Ví Dụ', address: '1 Example Street', at: now + 3 * HOUR,
  seats: 3, pay: 'split', amount: 60_000, womenOnly: false, question: 'Why this table?', lang: 'vi', ...more,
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
  nope(() => chi('decide', { id, person: 'binh', yes: true }), 'not-yours')
  // Full, so saying yes puts Bình on the waitlist, and the next free stool is his.
  an('decide', { id, person: 'binh', yes: true })
  assert.equal(binh('table', { id }).mine, 'standby')
  assert.equal(an('table', { id }).standby, 1)
  chi('leave', { id })
  assert.equal(binh('table', { id }).mine, 'seated')
  assert.equal(chi('me').lateCancels, 0)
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
  // One mark out of two others isn't enough to call it a no-show.
  assert.deepEqual([chi('me').meals, chi('me').stickers.joy, binh('me').absent, binh('me').meals], [1, 1, 0, 1])
  chi('thank', { id, person: 'binh', sticker: 'absent' })
  assert.deepEqual([binh('me').absent, binh('me').meals, binh('me').standing], [1, 0, 'warned'])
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

/** A meal for two, already eaten, where the host says whether the guest came. */
const ate = (start: number, guest: typeof an, name: string, came: boolean) => {
  clock = start
  const { id } = an('host', plan({ seats: 2, at: start + HOUR }))
  sit(id, an, guest, name)
  clock = start + HOUR + MEAL
  an('thank', { id, person: name, sticker: came ? 'joy' : 'absent' })
}

test('flaking: a warning, then two weeks off, then the account closes', () => {
  for (let i = 0; i < 4; i++) ate(now + i * 4 * HOUR, binh, 'binh', true)
  ate(now + 16 * HOUR, binh, 'binh', false)
  assert.deepEqual([binh('me').absent, binh('me').standing], [1, 'warned'])
  ate(now + 20 * HOUR, binh, 'binh', false)
  assert.equal(binh('me').standing, 'paused')
  const { id } = chi('host', plan({ at: clock + 5 * HOUR }))
  nope(() => binh('ask', { id, answer: 'please' }), 'paused')
  nope(() => binh('host', plan({ at: clock + 9 * HOUR })), 'paused')
  // The pause ends, and one more no-show closes the account.
  clock += 15 * 24 * HOUR
  ate(clock, binh, 'binh', false)
  nope(() => binh('me'), 'banned')
  assert.equal(db.reports.at(-1)?.about, 'binh')
})

test('giving up a seat at the last minute shows on your profile', () => {
  const { id } = an('host', plan({ at: now + 2 * HOUR }))
  sit(id, an, binh, 'binh')
  binh('leave', { id })
  assert.equal(an('table', { id }).host.id, 'an')
  assert.equal(binh('me').lateCancels, 1)
})

test('profiles: languages, prompts and agreeing to the rules', () => {
  nope(() => as('new')('save', who('New', { agreed: false })), 'agree-first')
  nope(() => as('new')('save', who('New', { languages: [] })), 'bad-input')
  nope(() => as('new')('save', who('New', { prompts: [{ q: 1, a: 'a' }, { q: 1, a: 'b' }] })), 'bad-input')
  nope(() => as('new')('save', who('New', { prompts: [{ q: 99, a: 'a' }] })), 'bad-input')
  as('new')('save', who('New', { languages: ['en', 'vi', 'xx' as 'vi'], prompts: [{ q: 2, a: 'Phở, but  fuck  the queue' }], work: 'Designer' }))
  const p = as('new')('me')
  assert.deepEqual(p.languages, ['vi', 'en'])
  assert.equal(p.prompts[0].a, 'Phở, but **** the queue')
  // Later edits don't need agreeing again.
  as('new')('save', who('New', { agreed: undefined }))
})

test('profiles: the basics strip and this-or-that picks', () => {
  // Profiles from before the basics still save, with them left empty.
  assert.deepEqual([an('me').home, an('me').sign, an('me').spice, an('me').picks], ['', '', 0, []])
  nope(() => as('new')('save', who('New', { sign: 'dragon' as 'leo' })), 'bad-input')
  nope(() => as('new')('save', who('New', { mbti: 'ABCD' as 'INTJ' })), 'bad-input')
  nope(() => as('new')('save', who('New', { spice: 4 as 3 })), 'bad-input')
  nope(() => as('new')('save', who('New', { picks: [{ q: 0, a: 0 }, { q: 0, a: 1 }] })), 'bad-input')
  nope(() => as('new')('save', who('New', { picks: [{ q: 8, a: 0 }] })), 'bad-input')
  nope(() => as('new')('save', who('New', { home: 'x'.repeat(31) })), 'bad-input')
  // The newer prompts can be picked too.
  as('new')('save', who('New', { home: ' Huế ', sign: 'leo', mbti: 'ENFP', spice: 3, drinks: 1, picks: [{ q: 0, a: 1 }, { q: 7, a: 0 }], prompts: [{ q: 23, a: 'Đà Lạt' }] }))
  const p = as('new')('me')
  assert.deepEqual([p.home, p.sign, p.mbti, p.spice, p.drinks, p.picks, p.prompts[0].q], ['Huế', 'leo', 'ENFP', 3, 1, [{ q: 0, a: 1 }, { q: 7, a: 0 }], 23])
})

test('confirming, running late, and the chat filter', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  binh('confirm', { id })
  assert.deepEqual(an('table', { id }).confirmed.sort(), ['an', 'binh'])
  assert.deepEqual(chi('table', { id }).confirmed, [])
  nope(() => binh('late', { id, minutes: 10 }), 'past')
  binh('say', { id, text: 'add my zalo 0901 234 567' })
  binh('say', { id, text: 'đm traffic' })
  const chat = an('table', { id }).chat!
  assert.equal(chat[0].flag, 'contact')
  assert.equal(chat[1].text, '** traffic')
  clock = now + 3 * HOUR - 10 * 60_000
  binh('late', { id, minutes: 15 })
  assert.deepEqual([an('table', { id }).chat!.at(-1)!.kind, an('table', { id }).chat!.at(-1)!.text], ['late', '15'])
  // After meeting, swapping Zalo is the point.
  clock = now + 4 * HOUR
  binh('say', { id, text: 'my zalo is 0901234567' })
  assert.equal(an('table', { id }).chat!.at(-1)!.flag, null)
})

test('stories from real meals, reactions, and taking them down', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  nope(() => binh('post', { id, photo: 'p.jpg', caption: 'hi' }), 'past')
  clock = now + 3 * HOUR + 30 * 60_000
  nope(() => chi('post', { id, photo: 'p.jpg', caption: 'hi' }), 'not-yours')
  const s = binh('post', { id, photo: 'p.jpg', caption: 'So good' })
  nope(() => binh('post', { id, photo: 'p2.jpg', caption: '' }), 'bad-input')
  const next = an('host', plan({ at: clock + 26 * HOUR }))
  chi('react', { story: s.id, reaction: 'yum' })
  dung('react', { story: s.id, reaction: 'yum' })
  dung('react', { story: s.id, reaction: 'fire' })
  const [v] = chi('stories', { city: 'Sài Gòn' })
  assert.deepEqual([v.caption, v.reactions, v.mine, v.canHide, v.next?.id], ['So good', { yum: 1, fire: 1 }, 'yum', false, next.id])
  assert.equal(an('stories', { city: 'Sài Gòn' })[0].canHide, true)
  nope(() => chi('unpost', { story: s.id }), 'not-yours')
  chi('reportStory', { story: s.id, why: 'spam' })
  assert.equal(chi('stories', { city: 'Sài Gòn' }).length, 0)
  assert.equal(dung('stories', { city: 'Sài Gòn' }).length, 1)
  an('unpost', { story: s.id })
  assert.equal(dung('stories', { city: 'Sài Gòn' }).length, 0)
  clock = now + 30 * HOUR
  nope(() => an('post', { id, photo: 'late.jpg', caption: '' }), 'past')
})

test('cities open one at a time, and tonight is counted', () => {
  db.openCities = ['Sài Gòn']
  nope(() => an('host', plan({ city: 'Hà Nội', area: 'Ba Đình' })), 'not-open')
  binh('save', who('Bình', { gender: 'man', city: 'Hà Nội' }))
  const hn = chi('tables', { city: 'Hà Nội' })
  assert.deepEqual([hn.cityOpen, hn.waiting], [false, 1])
  const { id } = an('host', plan({ at: now + HOUR }))
  sit(id, an, chi, 'chi')
  assert.deepEqual(dung('tables', { city: 'Sài Gòn' }).tonight, { tables: 1, people: 2 })
})

test('food friends are mutual and private, and can come along', () => {
  const { id } = an('host', plan({ seats: 4 }))
  sit(id, an, chi, 'chi')
  sit(id, an, dung, 'dung')
  nope(() => an('again', { person: 'chi', yes: true }), 'bad-input') // not eaten yet
  clock = now + 6 * HOUR
  an('again', { person: 'chi', yes: true })
  assert.deepEqual(an('me').friends, [])
  chi('again', { person: 'an', yes: true })
  assert.deepEqual(an('me').friends.map((p) => p.id), ['chi'])
  nope(() => an('again', { person: 'binh', yes: true }), 'bad-input')
  const { history, ...passport } = an('me').passport
  assert.deepEqual(passport, { dishes: ['pho'], areas: ['Tân Định'], people: 2, top: null })
  assert.deepEqual(history.map((h) => [h.dish, h.area, h.place, h.hosted, h.people]), [['pho', 'Tân Định', 'Quán Ví Dụ', true, 3]])

  const { id: next } = binh('host', plan({ at: clock + 5 * HOUR, seats: 3 }))
  nope(() => an('ask', { id: next, answer: 'hi', plus: 'dung' }), 'bad-input')
  an('ask', { id: next, answer: 'hi', plus: 'chi' })
  assert.equal(chi('table', { id: next }).mine, 'waiting')
  assert.equal(binh('table', { id: next }).asks[0].plus?.id, 'chi')
  binh('decide', { id: next, person: 'an', yes: true })
  assert.deepEqual(binh('table', { id: next }).people.map((p) => p.id), ['binh', 'an', 'chi'])
  assert.deepEqual(chi('table', { id: next }).friends, ['an'])
})

test('a full table waitlists a pair until two stools free up', () => {
  clock = now
  const { id } = an('host', plan({ seats: 4 }))
  sit(id, an, chi, 'chi')
  clock = now + 6 * HOUR
  an('again', { person: 'chi', yes: true }); chi('again', { person: 'an', yes: true })
  const { id: t } = binh('host', plan({ at: clock + 5 * HOUR, seats: 3 }))
  sit(t, binh, dung, 'dung')
  an('ask', { id: t, answer: 'hi', plus: 'chi' })
  binh('decide', { id: t, person: 'an', yes: true })
  assert.equal(an('table', { id: t }).mine, 'standby')
  dung('leave', { id: t })
  assert.equal(an('table', { id: t }).mine, 'seated')
  assert.equal(chi('table', { id: t }).mine, 'seated')
})

test('VietQR pay-back, repeating a table and host call-offs', () => {
  const { id } = an('host', plan({ pay: 'split' }))
  sit(id, an, binh, 'binh')
  sit(id, an, chi, 'chi')
  nope(() => an('bank', { bank: { bank: 'XX' as never, account: '1234', holder: 'An' } }), 'bad-input')
  an('bank', { bank: { bank: 'VCB', account: '0123456789', holder: 'Nguyen An' } })
  assert.equal(binh('table', { id }).payTo?.holder, 'NGUYEN AN')
  assert.equal(an('table', { id }).payTo, null)
  assert.equal(dung('table', { id }).payTo, null)
  binh('paid', { id, yes: true })
  assert.deepEqual(an('table', { id }).paid, ['binh'])
  nope(() => an('paid', { id, yes: true }), 'bad-input')

  const { id: next } = an('repeat', { id })
  assert.equal(an('table', { id: next }).at, now + 3 * HOUR + 7 * 24 * HOUR)
  an('leave', { id: next }) // nobody else there, a week out
  assert.equal(an('me').lateCancels, 0)
  an('leave', { id }) // guests seated, on the day
  assert.equal(an('me').lateCancels, 1)
})

test('a Google Maps place: only seated people learn where it is, and it must be in the city', () => {
  const google = { placeId: 'ChIJ-example_1', lat: 10.79, lng: 106.69 }
  nope(() => an('host', plan({ ...google, lat: 21.03, lng: 105.85 })), 'bad-input') // Hà Nội, for a Sài Gòn table
  nope(() => an('host', plan({ ...google, placeId: 'bad id!' })), 'bad-input')
  nope(() => an('host', plan({ placeId: 'ChIJ-example_1' })), 'bad-input') // an id without coordinates
  const { id } = an('host', plan(google))
  const outside = binh('table', { id })
  assert.equal(outside.where, null)
  assert.equal(outside.rated, true)
  assert.equal(JSON.stringify(binh('tables', { city: 'Sài Gòn' })).includes('ChIJ'), false)
  assert.equal(JSON.stringify(outside).includes('10.79'), false)
  sit(id, an, binh, 'binh')
  assert.deepEqual(binh('table', { id }).where, { place: 'Quán Ví Dụ', address: '1 Example Street', ...google })
  // Typed by hand still works, with no rating.
  const { id: plain } = chi('host', plan({ at: now + 6 * HOUR }))
  assert.equal(chi('table', { id: plain }).rated, false)
  // A week after the meal the coordinates go; the repeat keeps no stale place.
  clock = now + 3 * HOUR + MEAL + 8 * 24 * HOUR
  tidy(db, clock)
  assert.equal(an('table', { id }).where?.lat, null)
  const { id: next } = an('repeat', { id })
  assert.equal(an('table', { id: next }).rated, false)
})

test('sharing where you are: only around the meal, only with the table, and it stops', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  nope(() => binh('spot', { id, lat: 10.79, lng: 106.69 }), 'past') // too early
  nope(() => chi('spot', { id, lat: 10.79, lng: 106.69 }), 'not-yours')
  clock = now + 3 * HOUR - 30 * 60_000
  binh('spot', { id, lat: 10.79, lng: 106.69 })
  assert.equal(binh('table', { id }).sharing, true)
  assert.deepEqual(an('table', { id }).spots.map((s) => [s.person, s.lat]), [['binh', 10.79]])
  assert.equal(an('table', { id }).sharing, false)
  assert.equal(JSON.stringify(chi('table', { id })).includes('106.69'), false)
  // Stale spots stop showing; turning it off removes it.
  clock += 20 * 60_000
  assert.deepEqual(an('table', { id }).spots, [])
  binh('spot', { id, lat: 10.791, lng: 106.691 })
  binh('spot', { id, off: true })
  assert.deepEqual(an('table', { id }).spots, [])
  // After the meal nobody sees anything, and the spots are cleared.
  binh('spot', { id, lat: 10.791, lng: 106.691 })
  clock = now + 3 * HOUR + MEAL + 60_000
  assert.deepEqual(an('table', { id }).spots, [])
  nope(() => binh('spot', { id, lat: 10.79, lng: 106.69 }), 'past')
  tidy(db, clock)
  assert.deepEqual(db.tables[id].spots, {})
})

test('the passport remembers each meal for the journey page', () => {
  const { id } = an('host', plan({ dish: 'oc', area: 'Chợ Lớn', lang: 'both' }))
  sit(id, an, binh, 'binh')
  assert.deepEqual(binh('me').passport.history, [])
  clock = now + 3 * HOUR + MEAL
  const [meal] = binh('me').passport.history
  assert.deepEqual([meal.dish, meal.area, meal.hosted, meal.lang, meal.people], ['oc', 'Chợ Lớn', false, 'both', 2])
  assert.equal(an('me').passport.history[0].hosted, true)
})

test('following a host: private, one way, and gone with a block', () => {
  nope(() => binh('follow', { person: 'an', yes: true }), 'bad-input') // An has never hosted
  const { id } = an('host', plan())
  nope(() => an('follow', { person: 'an', yes: true }), 'bad-input')
  binh('follow', { person: 'an', yes: true })
  chi('follow', { person: 'an', yes: true })
  assert.equal(binh('table', { id }).followed, true)
  assert.equal(dung('table', { id }).followed, false)
  assert.equal(an('table', { id }).followed, false)
  assert.deepEqual(binh('me').following.map((p) => p.id), ['an'])
  // The host sees how many, never who.
  assert.equal(an('me').followers, 2)
  assert.equal(JSON.stringify(an('me')).includes('binh'), false)
  binh('follow', { person: 'an', yes: false })
  assert.equal(an('me').followers, 1)
  // Reporting ends following both ways.
  sit(id, an, chi, 'chi')
  an('report', { id, person: 'chi', why: 'rude' })
  assert.equal(an('me').followers, 0)
  nope(() => chi('follow', { person: 'an', yes: true }), 'bad-input')
})

test('the host edits a table, and only moves the time while alone', () => {
  const { id } = an('host', plan({ seats: 3 }))
  const edit = { id, title: 'Phở, new title', question: 'New question?', seats: 4, lang: 'both' as const }
  nope(() => binh('edit', edit), 'not-yours')
  an('edit', { ...edit, at: now + 5 * HOUR })
  let t = an('table', { id })
  assert.deepEqual([t.title, t.question, t.seats, t.lang, t.at], ['Phở, new title', 'New question?', 4, 'both', now + 5 * HOUR])
  nope(() => an('edit', { ...edit, at: now + 5 * 60_000 }), 'past')
  sit(id, an, binh, 'binh')
  nope(() => an('edit', { ...edit, at: now + 6 * HOUR }), 'bad-input')
  // Same time is fine with guests.
  an('edit', { ...edit, at: now + 5 * HOUR, seats: 2 })
  assert.equal(an('table', { id }).seats, 2)
  nope(() => an('edit', { ...edit, seats: 1 }), 'bad-input')
  // A waitlisted guest gets the stool when the host adds one.
  chi('ask', { id, answer: 'me' })
  an('decide', { id, person: 'chi', yes: true })
  assert.equal(chi('table', { id }).mine, 'standby')
  an('edit', { ...edit, seats: 3 })
  t = chi('table', { id })
  assert.equal(t.mine, 'seated')
  clock = now + 5 * HOUR
  nope(() => an('edit', edit), 'past')
})

test('reporting someone after the meal takes them off your stickers', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  sit(id, an, chi, 'chi')
  clock = now + 3 * HOUR + MEAL
  assert.deepEqual(binh('table', { id }).toThank, ['an', 'chi'])
  binh('report', { id, person: 'chi', why: 'After the meal: made me uncomfortable' })
  assert.deepEqual(binh('table', { id }).toThank, ['an'])
  assert.deepEqual(chi('table', { id }).toThank, ['an'])
})

test('checking in at the table, and nobody who checked in counts as a no-show', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  sit(id, an, chi, 'chi')
  nope(() => binh('here', { id }), 'past')
  nope(() => dung('here', { id }), 'not-yours')
  // From an hour before: early birds can check in once it's "almost time".
  clock = now + 3 * HOUR - 70 * 60_000
  nope(() => binh('here', { id }), 'past')
  clock = now + 3 * HOUR - 50 * 60_000
  binh('here', { id })
  nope(() => binh('here', { id, person: 'chi' }), 'not-yours')
  // Chi's phone died: the host checks her in.
  an('here', { id, person: 'chi' })
  assert.deepEqual(an('table', { id }).arrived!.sort(), ['binh', 'chi'])
  assert.ok(binh('table', { id }).confirmed.includes('binh'))
  assert.deepEqual(dung('table', { id }).arrived!, [])
  clock = now + 3 * HOUR + MEAL + 1
  nope(() => an('here', { id }), 'past')
  nope(() => an('thank', { id, person: 'binh', sticker: 'absent' }), 'bad-input')
  an('thank', { id, person: 'binh', sticker: 'joy' })
})

test('the table album: only people at the table, up to twelve each, and taking photos out', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  nope(() => binh('addPhotos', { id, photos: ['binh/a.jpg'] }), 'past')
  clock = now + 3 * HOUR + 10 * 60_000
  const { ids } = binh('addPhotos', { id, photos: ['binh/a.jpg', 'binh/b.jpg'] })
  nope(() => chi('addPhotos', { id, photos: ['chi/a.jpg'] }), 'not-yours')
  nope(() => binh('addPhotos', { id, photos: Array.from({ length: 11 }, (_, i) => `binh/${i}.jpg`) }), 'too-many')
  assert.deepEqual(an('table', { id }).album!.map((x) => x.photo), ['binh/a.jpg', 'binh/b.jpg'])
  assert.deepEqual(chi('table', { id }).album!, [])
  an('addPhotos', { id, photos: ['an/x.jpg'] })
  nope(() => binh('unphoto', { id, photo: an('table', { id }).album![2].id }), 'not-yours')
  an('unphoto', { id, photo: ids[0] })
  binh('unphoto', { id, photo: ids[1] })
  assert.deepEqual(binh('table', { id }).album!.map((x) => x.photo), ['an/x.jpg'])
  // The album stays, but stops taking photos a week after the meal.
  clock = now + 3 * HOUR + MEAL + 8 * 24 * HOUR
  nope(() => binh('addPhotos', { id, photos: ['binh/c.jpg'] }), 'past')
  assert.equal(binh('table', { id }).album!.length, 1)
})

test('the host can end the meal early, and everything after the meal starts then', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  const planned = an('table', { id }).at
  nope(() => an('end', { id }), 'past')
  clock = planned + 30 * 60_000
  nope(() => binh('end', { id }), 'not-yours')
  assert.deepEqual(binh('table', { id }).toThank, [])
  an('end', { id })
  const after = binh('table', { id })
  assert.equal(after.over, true)
  assert.equal(after.ended, true)
  // People still see when it was planned for; it ends now.
  assert.equal(after.at, planned)
  assert.equal(after.ends, clock)
  assert.deepEqual(after.toThank, ['an'])
  binh('thank', { id, person: 'an', sticker: 'joy' })
  nope(() => an('end', { id }), 'past')
  nope(() => binh('here', { id }), 'past')
})
