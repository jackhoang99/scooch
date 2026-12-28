import { areas } from '../shared/places.ts'
import type { City } from '../shared/places.ts'
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { newSince, upToNine } from '../src/count.ts'
import { MEAL, dishes, emptyDb, hashtags, run, tidy } from '../shared/core.ts'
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

test('a table nobody joined closes an hour before, and its host hears', () => {
  const { id } = an('host', plan())
  const full = chi('host', plan()).id
  sit(full, chi, dung, 'dung')
  binh('ask', { id, answer: 'hungry' })
  clock = now + 2 * HOUR - 1
  tidy(db, clock)
  assert.ok(db.tables[id])
  clock = now + 2 * HOUR
  tidy(db, clock)
  assert.equal(db.tables[id], undefined)
  assert.ok(db.tables[full])
  for (const p of [an, binh]) assert.deepEqual(p('me').notices.map((x) => [x.host, x.reason]), [['Scooch', 'too-few']])
  assert.equal(chi('me').notices.length, 0)
  assert.deepEqual([an('me').standing, an('me').lateCancels], ['ok', 0])
})

test('a table planned for within the hour stays open, waiting for invited friends', () => {
  const { id } = an('host', plan({ at: now + HOUR / 2 }))
  tidy(db, clock)
  assert.ok(db.tables[id])
})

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

test('the list of tables carries enough of a chat to count what is new', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  for (let i = 0; i < 12; i++) {
    clock += 60_000
    binh('say', { id, text: `hi ${i}` })
  }
  const chat = an('tables', { city: 'Sài Gòn' }).mine.find((x) => x.id === id)!.chat!
  assert.deepEqual([chat.length, chat.at(-1)!.text], [10, 'hi 11'])
  assert.equal(upToNine(newSince(chat, 'an', 0)), '9+')
  const m = (from: string, at: number) => ({ from, at })
  assert.equal(newSince([m('binh', 1), m('binh', 2), m('binh', 3)], 'an', 1), 2)
  // Writing back means you've read what came before.
  assert.equal(newSince([m('binh', 1), m('an', 2), m('binh', 3)], 'an', 0), 1)
  assert.equal(newSince([], 'an', 0), 0)
})

test('a full table takes nobody else, and a declined guest cannot ask again', () => {
  const { id } = an('host', plan({ seats: 2, at: now + 5 * HOUR }))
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

test('everyone sees a women-only table, only women can ask', () => {
  const { id } = an('host', plan({ womenOnly: true, lgbtq: true }))
  assert.equal(binh('table', { id }).womenOnly, true)
  assert.equal(binh('table', { id }).where, null)
  // One or the other: women only isn't open to everyone.
  assert.equal(binh('table', { id }).lgbtq, false)
  nope(() => binh('ask', { id, answer: 'hi' }), 'women-only')
  assert.equal(binh('tables', { city: 'Sài Gòn' }).open.length, 1)
  assert.equal(chi('tables', { city: 'Sài Gòn' }).open.length, 1)
  nope(() => binh('save', who('Bình', { gender: 'woman' })), 'bad-input')
  nope(() => binh('host', plan({ womenOnly: true })), 'bad-input')
})

test('an LGBTQ+ table says so and takes anyone', () => {
  const { id } = an('host', plan({ lgbtq: true }))
  assert.equal(binh('table', { id }).lgbtq, true)
  binh('ask', { id, answer: 'hi' })
  assert.equal(binh('table', { id }).mine, 'waiting')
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
  // Chi hears which sticker and where, never from whom; a no-show mark isn't a sticker.
  assert.deepEqual(chi('gotStickers').map((g) => [g.meal, g.sticker]), [[id, 'joy']])
  assert.equal('by' in chi('gotStickers')[0], false)
  assert.deepEqual(binh('gotStickers'), [])
  // A note about Chi reaches her inbox without who wrote it. Two others sat there, so it can say which meal.
  an('feedback', { id, person: 'chi', notes: ['friendly'], text: 'Vui lắm' })
  assert.deepEqual(chi('gotFeedback').map((n) => [n.notes, n.text]), [[['friendly'], 'Vui lắm']])
  assert.equal(Object.keys(chi('gotFeedback')[0]).sort().join(), 'at,meal,notes,text')
  assert.equal(chi('gotFeedback')[0].meal, id)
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
  const { id } = an('host', plan({ seats: 2, at: start + 2 * HOUR }))
  sit(id, an, guest, name)
  clock = start + 2 * HOUR + MEAL
  an('thank', { id, person: name, sticker: came ? 'joy' : 'absent' })
}

test('flaking: a warning, then two weeks off, then the account closes', () => {
  for (let i = 0; i < 4; i++) ate(now + i * 24 * HOUR, binh, 'binh', true)
  ate(now + 4 * 24 * HOUR, binh, 'binh', false)
  assert.deepEqual([binh('me').absent, binh('me').standing], [1, 'warned'])
  ate(now + 5 * 24 * HOUR, binh, 'binh', false)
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
  as('new')('save', who('New', { agreed: undefined, avoid: ' Không ăn bò,  dị ứng tôm ' }))
  assert.equal(as('new')('me').avoid, 'Không ăn bò, dị ứng tôm')
  // An older app doesn't send it, and mustn't wipe it. An empty box does.
  as('new')('save', who('New'))
  assert.equal(as('new')('me').avoid, 'Không ăn bò, dị ứng tôm')
  nope(() => as('new')('save', who('New', { avoid: 'x'.repeat(81) })), 'bad-input')
  as('new')('save', who('New', { avoid: '' }))
  assert.equal(as('new')('me').avoid, '')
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

test('a post and a story are two things: one stays, the other lasts a day', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  clock = now + 3 * HOUR + 30 * 60_000
  binh('post', { id, photo: 'p.jpg', caption: 'Lunch #pho' })
  for (let i = 0; i < 10; i++) binh('post', { id, photo: `s${i}.jpg`, caption: '#storytag', kind: 'story' })
  nope(() => binh('post', { id, photo: 'one-more.jpg', caption: '', kind: 'story' }), 'bad-input')
  nope(() => binh('post', { id, photo: 'p2.jpg', caption: '', kind: 'post' }), 'bad-input')
  nope(() => an('post', { id, photo: 'x.jpg', caption: '', kind: 'reel' as never }), 'bad-input')
  const kinds = () => chi('stories', { city: 'Sài Gòn' }).map((x) => x.kind)
  assert.deepEqual([kinds().filter((k) => k === 'story').length, kinds().filter((k) => k === 'post').length], [10, 1])
  assert.equal(chi('search', { city: 'Sài Gòn', q: '#storytag' }).posts.length, 0)
  assert.equal(chi('search', { city: 'Sài Gòn', q: '#pho' }).posts.length, 1)
  clock += 25 * HOUR
  assert.deepEqual(kinds(), ['post'])
  clock += 400 * 24 * HOUR
  tidy(db, clock)
  assert.deepEqual(kinds(), ['post'])
  assert.equal(chi('search', { city: 'Sài Gòn', q: '#pho' }).posts.length, 1)
  assert.equal(chi('search', { city: 'Sài Gòn', q: '' }).tags.length, 0)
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
  nope(() => chi('caption', { story: s.id, caption: 'mine now' }), 'not-yours')
  binh('caption', { story: s.id, caption: 'Even better' })
  assert.equal(chi('stories', { city: 'Sài Gòn' })[0].caption, 'Even better')
  binh('caption', { story: s.id, caption: '' })
  assert.equal(chi('stories', { city: 'Sài Gòn' })[0].caption, '')
  chi('reportStory', { story: s.id, why: 'spam' })
  assert.equal(chi('stories', { city: 'Sài Gòn' }).length, 0)
  assert.equal(dung('stories', { city: 'Sài Gòn' }).length, 1)
  an('unpost', { story: s.id })
  assert.equal(dung('stories', { city: 'Sài Gòn' }).length, 0)
  clock = now + 3 * HOUR + MEAL
  nope(() => an('post', { id, photo: 'late.jpg', caption: '' }), 'meal-over')
})

test('cities open one at a time, and tonight is counted', () => {
  db.openCities = ['Sài Gòn']
  nope(() => an('host', plan({ city: 'Hà Nội', area: 'Ba Đình' })), 'not-open')
  binh('save', who('Bình', { gender: 'man', city: 'Hà Nội' }))
  const hn = chi('tables', { city: 'Hà Nội' })
  assert.deepEqual([hn.cityOpen, hn.waiting], [false, 1])
  const { id } = an('host', plan({ at: now + 2 * HOUR }))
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
  // Guests come alone; only the host brings a friend.
  nope(() => an('ask', { id: next, answer: 'hi', plus: 'chi' }), 'bad-input')
  nope(() => an('invite', { id: next, person: 'chi' }), 'not-yours')
  nope(() => binh('invite', { id: next, person: 'chi' }), 'gone')
})

test('no cancelling in the last hour once guests are coming', () => {
  clock = now
  const { id } = an('host', plan({ at: now + 5 * HOUR }))
  sit(id, an, chi, 'chi')
  const { id: empty } = binh('host', plan({ at: now + 5 * HOUR }))
  clock = now + 4 * HOUR + 60_000
  nope(() => an('leave', { id }), 'too-late-cancel')
  // A guest can still say they're not coming, and a table nobody joined harms nobody.
  binh('leave', { id: empty })
  // Handing it over is still the way out.
  an('offerHost', { id, person: 'chi' }); chi('takeHost', { id, yes: true }); an('leave', { id })
  assert.equal(chi('table', { id }).people.length, 1)
})

test('stickers and live location in the chat', () => {
  clock = now
  const { id } = an('host', plan({ at: now + 5 * HOUR }))
  sit(id, an, chi, 'chi')
  an('say', { id, text: 'heart', kind: 'sticker' })
  an('say', { id, text: 'pho', kind: 'sticker' })
  nope(() => an('say', { id, text: 'nope', kind: 'sticker' }), 'bad-input')
  nope(() => an('say', { id, text: 'live', kind: 'spot' }), 'bad-input')
  clock = now + 4 * HOUR + 60_000
  an('spot', { id, lat: 10.79, lng: 106.69 })
  an('say', { id, text: 'live', kind: 'spot' })
  assert.deepEqual(chi('table', { id }).chat!.slice(-3).map((m) => [m.kind, m.text]), [['sticker', 'heart'], ['sticker', 'pho'], ['spot', 'live']])
})

test('asking someone you ate with to be food friends', () => {
  clock = now
  for (const u of [db.users.an, db.users.chi]) { u.again = []; u.friendAsks = []; u.blocked = [] }
  nope(() => an('befriend', { person: 'dung', yes: true }), 'bad-input')
  const { id } = an('host', plan())
  sit(id, an, chi, 'chi')
  clock = now + 3 * HOUR + MEAL + 60_000
  an('befriend', { person: 'chi', yes: true })
  assert.deepEqual(chi('me').friendAsks.map((p) => p.id), ['an'])
  assert.equal(an('me').friends.length, 0)
  // Taking it back, then being turned down, leave nothing behind.
  an('befriend', { person: 'chi', yes: false })
  assert.equal(chi('me').friendAsks.length, 0)
  an('befriend', { person: 'chi', yes: true })
  chi('befriend', { person: 'an', yes: false })
  assert.equal(chi('me').friendAsks.length, 0)
  an('befriend', { person: 'chi', yes: true })
  chi('befriend', { person: 'an', yes: true })
  assert.deepEqual([an('me').friends.map((p) => p.id), chi('me').friends.map((p) => p.id), chi('me').friendAsks], [['chi'], ['an'], []])
})

test('a host hands the table to a guest, who has to say yes', () => {
  clock = now
  const { id } = an('host', plan({ seats: 4, at: now + 30 * HOUR }))
  sit(id, an, chi, 'chi')
  nope(() => an('offerHost', { id, person: 'binh' }), 'bad-input')
  nope(() => chi('offerHost', { id, person: 'chi' }), 'not-yours')
  an('offerHost', { id, person: 'chi' })
  assert.equal(chi('table', { id }).heir, 'chi')
  assert.equal(binh('table', { id }).heir, null)
  assert.equal(an('table', { id }).mine, 'host')
  chi('takeHost', { id, yes: false })
  nope(() => chi('takeHost', { id, yes: true }), 'gone')
  an('offerHost', { id, person: 'chi' })
  an('offerHost', { id, person: null })
  nope(() => chi('takeHost', { id, yes: true }), 'gone')
  an('offerHost', { id, person: 'chi' })
  chi('takeHost', { id, yes: true })
  assert.deepEqual([chi('table', { id }).mine, an('table', { id }).mine, an('table', { id }).host.id, an('table', { id }).people[0].id], ['host', 'seated', 'chi', 'chi'])
  // The old host can leave now without ending it.
  an('leave', { id })
  assert.equal(chi('table', { id }).people.length, 1)
})

test('a host removes a guest, says why, and a pattern is flagged', () => {
  clock = now
  db.reports = []
  db.removals = []
  const { id } = an('host', plan({ seats: 4, at: now + 30 * HOUR }))
  sit(id, an, chi, 'chi')
  nope(() => chi('remove', { id, person: 'an', reason: 'rude' }), 'not-yours')
  nope(() => an('remove', { id, person: 'an', reason: 'rude' }), 'bad-input')
  nope(() => an('remove', { id, person: 'chi', reason: 'nah' as never }), 'bad-input')
  nope(() => an('remove', { id, person: 'chi', reason: 'other' }), 'bad-input')
  an('remove', { id, person: 'chi', reason: 'no-answer', note: 'secret words' })
  assert.equal(chi('table', { id }).mine, 'declined')
  assert.equal(chi('me').notices.at(-1)?.removed, true)
  // They hear it happened, never why.
  assert.equal(JSON.stringify([chi('me'), chi('table', { id })]).includes('secret words'), false)
  nope(() => chi('ask', { id, answer: 'again?' }), 'bad-input')
  // Reporting along with it blocks them both.
  sit(id, an, dung, 'dung')
  an('remove', { id, person: 'dung', reason: 'unsafe', report: true })
  assert.deepEqual(db.reports.map((r) => [r.by, r.about]), [['an', 'dung']])
  assert.equal(db.users.an.blocked.includes('dung'), true)
  // The third in a month goes to the team, once.
  for (const n of [3, 4]) {
    sit(id, an, binh, 'binh')
    an('remove', { id, person: 'binh', reason: 'plans-changed' })
    db.tables[id].asks = []
    assert.equal(db.reports.filter((r) => r.by === 'scooch' && r.about === 'an').length, 1, `after ${n}`)
  }
  sit(id, an, binh, 'binh')
  clock = now + 31 * HOUR
  nope(() => an('remove', { id, person: 'binh', reason: 'rude' }), 'past')
  clock = now
  db.users.an.blocked = []
})

test('a host invites a food friend, who answers in their chat', () => {
  clock = now
  const { id } = an('host', plan({ seats: 4 }))
  sit(id, an, chi, 'chi')
  sit(id, an, dung, 'dung')
  clock = now + 6 * HOUR
  nope(() => an('tell', { person: 'chi', text: 'hi' }), 'gone')
  an('again', { person: 'chi', yes: true }); chi('again', { person: 'an', yes: true })
  an('again', { person: 'dung', yes: true }); dung('again', { person: 'an', yes: true })
  an('tell', { person: 'chi', text: 'phở?' })
  assert.equal(chi('friendChats').find((x) => x.person.id === 'an')?.last?.text, 'phở?')
  an('tell', { person: 'chi', text: 'heart', kind: 'sticker' })
  an('tell', { person: 'chi', kind: 'spot', lat: 10.7912345, lng: 106.69 })
  assert.deepEqual(chi('friendChat', { person: 'an' }).messages.slice(-2).map((m) => [m.kind, m.text, m.spot]), [['sticker', 'heart', null], ['spot', '', { lat: 10.79123, lng: 106.69 }]])
  nope(() => an('tell', { person: 'chi', text: 'nope', kind: 'sticker' }), 'bad-input')
  nope(() => an('tell', { person: 'chi', kind: 'spot', lat: 200, lng: 0 }), 'bad-input')
  nope(() => dung('friendChat', { person: 'chi' }), 'gone')

  const { id: t } = an('host', plan({ at: clock + 30 * HOUR, seats: 2 }))
  an('invite', { id: t, person: 'chi' })
  nope(() => an('invite', { id: t, person: 'chi' }), 'bad-input')
  // Two stools, and the free one is already offered.
  nope(() => an('invite', { id: t, person: 'dung' }), 'full')
  assert.equal(an('table', { id: t }).people.length, 1)
  assert.equal(chi('table', { id: t }).invited, true)
  assert.equal(dung('table', { id: t }).invited, false)
  assert.deepEqual(dung('table', { id: t }).invites, [])
  assert.equal(JSON.stringify(dung('table', { id: t })).includes('"invites":[{'), false)
  const last = () => chi('friendChat', { person: 'an' }).messages.at(-1)!.invite
  assert.equal(last()?.state, 'waiting')
  nope(() => dung('answer', { id: t, yes: true }), 'gone')
  chi('answer', { id: t, yes: true })
  assert.equal(last()?.state, 'accepted')
  assert.equal(chi('table', { id: t }).mine, 'seated')
  assert.equal(an('table', { id: t }).invites?.[0].state, 'accepted')
  chi('leave', { id: t })
  assert.equal(last()?.state, 'over')
  an('invite', { id: t, person: 'dung' })
  dung('answer', { id: t, yes: false })
  assert.equal(an('table', { id: t }).invites?.[0].state, 'declined')
  nope(() => an('invite', { id: t, person: 'dung' }), 'bad-input')

  // Reporting from the chat blocks both and ends it.
  chi('reportFriend', { person: 'an', why: 'rude' })
  nope(() => an('friendChat', { person: 'chi' }), 'gone')
  assert.equal(an('me').friends.some((p) => p.id === 'chi'), false)
})

test('VietQR pay-back and host call-offs', () => {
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

  const { id: next } = an('host', plan({ at: now + 7 * 24 * HOUR }))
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
  // A week after the meal the coordinates go.
  clock = now + 3 * HOUR + MEAL + 8 * 24 * HOUR
  tidy(db, clock)
  assert.equal(an('table', { id }).where?.lat, null)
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

test('live location stops by itself an hour after it starts', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  clock = now + 2 * HOUR + 60_000 // just after sharing opens, an hour before the meal
  binh('spot', { id, lat: 10.79, lng: 106.69 })
  // Moving around keeps it live, but doesn't restart the hour.
  for (let i = 0; i < 2; i++) {
    clock += 20 * 60_000
    binh('spot', { id, lat: 10.79 + i / 1000, lng: 106.69 })
    assert.equal(binh('table', { id }).sharing, true)
  }
  clock += 10 * 60_000 // 50 minutes in, last update 10 minutes ago
  assert.equal(an('table', { id }).spots.length, 1)
  clock += 11 * 60_000 // 61 minutes in
  assert.equal(binh('table', { id }).sharing, false)
  assert.deepEqual(an('table', { id }).spots, [])
  // The phone's next update ends it, and turning it on again starts a fresh hour.
  binh('spot', { id, lat: 10.8, lng: 106.7 })
  assert.equal(db.tables[id].spots?.binh, undefined)
  binh('spot', { id, lat: 10.8, lng: 106.7 })
  assert.equal(binh('table', { id }).sharing, true)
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

test('the host says how long the meal is, and the end follows', () => {
  nope(() => an('host', plan({ mins: 45 })), 'bad-input')
  const { id } = an('host', plan({ mins: 180 }))
  const edit = { id, title: 'Phở', question: 'Why?', seats: 4, lang: 'vi' as const }
  nope(() => an('edit', { ...edit, mins: 100 }), 'bad-input')
  an('edit', { ...edit, mins: 90 })
  assert.equal(an('table', { id }).mins, 90)
  an('edit', { ...edit, mins: 180 })
  sit(id, an, binh, 'binh')
  nope(() => an('edit', { ...edit, mins: 60 }), 'bad-input')
  an('edit', { ...edit, mins: 180 })
  const { at, ends } = an('table', { id })
  assert.equal(ends, at + 3 * HOUR)
  clock = at + 2.5 * HOUR
  assert.equal(binh('table', { id }).over, false)
  nope(() => binh('thank', { id, person: 'an', sticker: 'joy' }), 'bad-input')
  // A photo can go up until the meal ends, and not after.
  binh('post', { id, photo: 'p.jpg', caption: '' })
  clock = at + 3 * HOUR
  binh('thank', { id, person: 'an', sticker: 'joy' })
  nope(() => an('post', { id, photo: 'q.jpg', caption: '' }), 'meal-over')
})

test('two meals a day at most, four hours apart', () => {
  const day = new Date(2026, 11, 16, 9).getTime()
  const a = an('host', plan({ at: day }))
  nope(() => an('host', plan({ at: day + 3 * HOUR })), 'clash')
  const b = an('host', plan({ at: day + 4 * HOUR }))
  nope(() => an('host', plan({ at: day + 9 * HOUR })), 'day-full')
  an('host', plan({ at: day + 24 * HOUR }))
  // A guest with two meals that day can't ask for a third.
  const c = binh('host', plan({ at: day + 10 * HOUR }))
  sit(a.id, an, chi, 'chi')
  sit(b.id, an, chi, 'chi')
  nope(() => chi('ask', { id: c.id, answer: 'x' }), 'day-full')
})

test('a request runs out after a day, or an hour before the meal', () => {
  const { id } = an('host', plan({ at: now + 3 * 24 * HOUR }))
  binh('ask', { id, answer: 'hi' })
  assert.equal(binh('table', { id }).expires, now + 24 * HOUR)
  clock = now + 24 * HOUR
  assert.equal(binh('table', { id }).mine, 'expired')
  assert.equal(an('table', { id }).asks.length, 0)
  nope(() => an('decide', { id, person: 'binh', yes: true }), 'past')
  binh('ask', { id, answer: 'still keen' })
  an('decide', { id, person: 'binh', yes: true })
  assert.equal(binh('table', { id }).mine, 'seated')
  const soon = chi('host', plan({ at: now + 24 * HOUR + 90 * 60_000 }))
  dung('ask', { id: soon.id, answer: 'x' })
  clock = now + 24 * HOUR + 31 * 60_000
  assert.equal(dung('table', { id: soon.id }).mine, 'expired')
  nope(() => an('ask', { id: soon.id, answer: 'x' }), 'past')
})

test('quitting less than four hours before pauses you, and a week after the third in a month', () => {
  for (let i = 0; i < 3; i++) {
    const { id } = an('host', plan({ at: clock + 5 * HOUR }))
    sit(id, an, binh, 'binh')
    clock += 2 * HOUR
    binh('leave', { id })
    assert.equal(binh('me').standing, 'paused')
    assert.equal(binh('me').pauseWhy, 'late')
    clock += i < 2 ? 25 * HOUR : 2 * 24 * HOUR
  }
  // The third in a month: still paused two days on.
  assert.equal(binh('me').lateRecent, 3)
  nope(() => binh('host', plan({ at: clock + 5 * HOUR })), 'paused')
  clock += 6 * 24 * HOUR
  binh('host', plan({ at: clock + 5 * HOUR }))
})

test('a host calls a table off with a reason, and everyone there is told', () => {
  const { id } = an('host', plan({ at: now + 30 * HOUR }))
  sit(id, an, binh, 'binh')
  chi('ask', { id, answer: 'x' })
  nope(() => an('leave', { id, reason: 'nap' as never }), 'bad-input')
  an('leave', { id, reason: 'sick', note: 'so sorry, next week!' })
  for (const p of [binh, chi]) assert.deepEqual(p('me').notices.map((x) => [x.reason, x.note, x.host]), [['sick', 'so sorry, next week!', 'An']])
  assert.equal(dung('me').notices.length, 0)
  assert.equal(an('me').standing, 'ok')
  binh('seen')
  assert.equal(binh('me').notices.length, 0)
})

test('a table alert finds tables that open later and match', () => {
  binh('alert', { city: 'Sài Gòn', dishes: ['lau'], areas: [] })
  an('host', plan({ dish: 'pho' }))
  const { id } = chi('host', plan({ dish: 'lau', at: now + 10 * HOUR }))
  assert.deepEqual(binh('me').alertTables, [id])
  binh('alert', {})
  assert.deepEqual([binh('me').alert, binh('me').alertTables], [null, []])
})

test('a vibe shows on the table, and feedback stays private and anonymous', () => {
  nope(() => an('host', plan({ vibe: 'spicy' as never })), 'bad-input')
  const { id } = an('host', plan({ vibe: 'romantic' }))
  assert.equal(binh('table', { id }).vibe, 'romantic')
  sit(id, an, binh, 'binh')
  sit(id, an, chi, 'chi')
  nope(() => binh('feedback', { id, person: 'an', notes: ['welcoming'] }), 'bad-input')
  clock = now + 3 * HOUR + MEAL
  binh('feedback', { id, person: 'an', notes: ['welcoming', 'friendly'], text: 'Great spot' })
  chi('feedback', { id, person: 'an', notes: ['welcoming'] })
  nope(() => binh('feedback', { id, person: 'an', notes: ['too-loud'] }), 'bad-input')
  nope(() => an('feedback', { id, person: 'binh', notes: [] }), 'bad-input')
  an('feedback', { id, person: 'binh', notes: ['on-time'] })
  assert.deepEqual(an('me').feedback, { notes: { welcoming: 2 }, lines: ['Great spot'] })
  assert.equal(JSON.stringify(an('table', { id })).includes('Great spot'), false)
})

test('replies under a post, with @mentions of people who can see it', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  clock = now + 3 * HOUR + 10 * 60_000
  const { id: story } = binh('post', { id, photo: 'p.jpg', caption: 'phở!' })
  chi('reply', { story, text: '@binh looks amazing' })
  const th = an('thread', { story })
  assert.deepEqual(th.replies.map((r) => [r.author.id, r.text]), [['chi', '@binh looks amazing']])
  assert.deepEqual(th.people.map((p) => p.id).sort(), ['binh', 'chi'])
  assert.equal(an('stories', { city: 'Sài Gòn' })[0].replies, 1)
  const reply = th.replies[0].id
  an('reactReply', { story, reply, reaction: 'fire' })
  binh('reactReply', { story, reply, reaction: 'lol' })
  an('reactReply', { story, reply, reaction: 'lol' })
  nope(() => an('reactReply', { story, reply, reaction: 'nah' as never }), 'bad-input')
  nope(() => an('reactReply', { story, reply: 'nope', reaction: 'lol' }), 'gone')
  assert.deepEqual([an('thread', { story }).replies[0].reactions, an('thread', { story }).replies[0].reacted], [{ lol: 2 }, 'lol'])
  an('reactReply', { story, reply, reaction: null })
  assert.deepEqual([an('thread', { story }).replies[0].reactions, an('thread', { story }).replies[0].reacted], [{ lol: 1 }, null])
  // Anyone but the writer can report a comment: it goes to the moderators with the words, and stays up until they look.
  nope(() => chi('reportReply', { story, reply, why: 'spam' }), 'bad-input')
  nope(() => an('reportReply', { story, reply: 'nope', why: 'spam' }), 'gone')
  an('reportReply', { story, reply, why: 'Ads or scams' })
  assert.deepEqual(db.reports.at(-1)?.about, 'chi')
  assert.ok(db.reports.at(-1)?.why.includes('@binh looks amazing'))
  assert.equal(an('thread', { story }).replies.length, 1)
  nope(() => an('unreply', { story, reply: th.replies[0].id }), 'not-yours')
  binh('unreply', { story, reply: th.replies[0].id })
  assert.equal(an('thread', { story }).replies.length, 0)
})

test('search finds #hashtags without accents, @usernames and words', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  clock = now + 3 * HOUR + 10 * 60_000
  an('post', { id, photo: 'a.jpg', caption: 'Best #phởbò, and #saigon nights' })
  binh('post', { id, photo: 'b.jpg', caption: 'Late #phobo again' })
  assert.deepEqual(hashtags('Best #phởbò, and #saigon nights'), ['phởbò', 'saigon'])
  const top = chi('search', { city: 'Sài Gòn', q: '' })
  assert.deepEqual([top.posts.length, top.tags.find((x) => x.tag === 'saigon')?.posts], [0, 1])
  assert.equal(chi('search', { city: 'Sài Gòn', q: '#PHOBO' }).posts.length, 2)
  assert.equal(chi('search', { city: 'Sài Gòn', q: '#pho' }).posts.length, 2)
  assert.deepEqual(chi('search', { city: 'Sài Gòn', q: '@bin' }).people.map((p) => p.id), ['binh'])
  assert.deepEqual(chi('search', { city: 'Sài Gòn', q: '@bin' }).posts.map((x) => x.author.id), ['binh'])
  assert.equal(chi('search', { city: 'Sài Gòn', q: 'late' }).posts.length, 1)
  assert.equal(chi('search', { city: 'Hà Nội', q: '#phobo' }).posts.length, 0)
  // A dish finds every post from its tables, whatever was written.
  const { dish } = chi('table', { id })
  const other = dish === 'lau' ? 'oc' : 'lau'
  assert.equal(chi('search', { city: 'Sài Gòn', q: 'x', dish }).posts.length, 2)
  assert.equal(chi('search', { city: 'Sài Gòn', q: 'x', dish: other }).posts.length, 0)
  nope(() => chi('search', { city: 'Sài Gòn', q: 'x', dish: 'nope' as never }), 'bad-input')
})

test('usernames are unique, made from the name until someone picks one', () => {
  const an2 = as('an2')
  an2('save', who('Ấn'))
  assert.deepEqual([an('me').username, an2('me').username, chi('me').username], ['an', 'an2', 'chi'])
  const eve = as('eve')
  nope(() => eve('save', who('Eve', { username: 'an' })), 'taken')
  nope(() => eve('save', who('Eve', { username: 'Hi!' })), 'bad-input')
  eve('save', who('Eve', { username: 'Eve.saigon' }))
  assert.equal(chi('table', { id: eve('host', plan()).id }).host.username, 'eve.saigon')
  assert.deepEqual([chi('nameFree', { username: 'an' }).free, chi('nameFree', { username: 'chi_new' }).free], [false, true])
  // Name, username and birth year are settled once you've joined; the rest can change.
  nope(() => eve('save', who('Eve', { username: 'eve.new' })), 'bad-input')
  nope(() => eve('save', who('Eva')), 'bad-input')
  nope(() => eve('save', who('Eve', { birthYear: 1990 })), 'bad-input')
  eve('save', who('Eve', { mascot: 'fox' }))
  assert.deepEqual([eve('me').username, eve('me').mascot], ['eve.saigon', 'fox'])
})

// The email address checks live in their own file; running them with these keeps package.json (and the app's native fingerprint) unchanged.
import './emailCheck.test.ts'

test('chats: replies, reactions, pins and seen, at a table and between friends', () => {
  clock = now
  const { id } = an('host', plan({ seats: 4 }))
  sit(id, an, chi, 'chi')
  sit(id, an, dung, 'dung')
  an('say', { id, text: 'Who likes it spicy?' })
  const asked = an('table', { id }).chat!.at(-1)!.id
  clock += 1000
  chi('say', { id, text: 'Me!', reply: asked })
  clock += 1000
  dung('say', { id, text: 'hi', reply: 'not-a-message' })
  const chat = an('table', { id }).chat!
  assert.deepEqual(chat.at(-2)!.reply, { id: asked, from: 'an', text: 'Who likes it spicy?', kind: 'text' })
  assert.equal(chat.at(-1)!.reply, null)
  // One reaction a person: a new one replaces it, null takes it back.
  chi('reactMessage', { id, message: asked, reaction: 'fire' })
  dung('reactMessage', { id, message: asked, reaction: 'love' })
  dung('reactMessage', { id, message: asked, reaction: 'lol' })
  assert.deepEqual(an('table', { id }).chat![0].reactions, { chi: 'fire', dung: 'lol' })
  chi('reactMessage', { id, message: asked, reaction: null })
  assert.deepEqual(an('table', { id }).chat![0].reactions, { dung: 'lol' })
  nope(() => chi('reactMessage', { id, message: asked, reaction: 'meh' as never }), 'bad-input')
  nope(() => binh('reactMessage', { id, message: asked, reaction: 'fire' }), 'not-yours')
  // Up to three pins; a fourth lets the oldest go.
  for (const m of an('table', { id }).chat!) chi('pinMessage', { id, message: m.id, pin: true })
  clock += 1000
  an('say', { id, text: 'Table by the window' })
  const window = an('table', { id }).chat!.at(-1)!.id
  dung('pinMessage', { id, message: window, pin: true })
  assert.deepEqual(an('table', { id }).chat!.filter((m) => m.pinned).map((m) => m.text), ['Me!', 'hi', 'Table by the window'])
  dung('pinMessage', { id, message: window, pin: false })
  assert.equal(an('table', { id }).chat!.at(-1)!.pinned, null)
  // Seen: when the others last read, never yourself; nobody outside the table.
  clock += 1000
  chi('readChat', { id })
  assert.deepEqual(an('table', { id }).seen, { chi: clock })
  assert.deepEqual(chi('table', { id }).seen, {})
  assert.equal(binh('table', { id }).seen, undefined)

  // The same between food friends.
  clock = now + 3 * HOUR + MEAL + 60_000
  an('again', { person: 'chi', yes: true })
  chi('again', { person: 'an', yes: true })
  an('tell', { person: 'chi', text: 'Same again Friday?' })
  const first = chi('friendChat', { person: 'an' }).messages[0].id
  chi('tell', { person: 'an', text: 'Yes!', reply: first })
  an('reactFriend', { person: 'chi', message: first, reaction: 'yum' })
  chi('pinFriend', { person: 'an', message: first, pin: true })
  const talk = an('friendChat', { person: 'chi' })
  assert.equal(talk.messages[1].reply?.text, 'Same again Friday?')
  assert.deepEqual(talk.messages[0].reactions, { an: 'yum' })
  assert.ok(talk.messages[0].pinned)
  assert.equal(talk.seen, null)
  chi('readFriend', { person: 'an' })
  assert.equal(an('friendChat', { person: 'chi' }).seen, clock)
  assert.equal(chi('friendChat', { person: 'an' }).seen, null)
  nope(() => binh('readFriend', { person: 'an' }), 'gone')
})

test('calling a table off reaches guests and people waiting, not people turned down', () => {
  const { id } = an('host', plan({ seats: 4 }))
  sit(id, an, binh, 'binh')
  chi('ask', { id, answer: 'hi' }); dung('ask', { id, answer: 'hi' })
  an('decide', { id, person: 'dung', yes: false })
  // Deleting the account calls off the table too.
  an('forget')
  assert.deepEqual([binh('me').notices?.length, chi('me').notices?.length, dung('me').notices?.length ?? 0], [1, 1, 0])
})

test('one "didn’t come" at a bigger table judges nobody until the table agrees', () => {
  const { id } = an('host', plan({ seats: 4 }))
  for (const [g, name] of [[binh, 'binh'], [chi, 'chi'], [dung, 'dung']] as const) sit(id, an, g, name)
  // Missed meals from before, so any judging would pause him.
  for (let i = 0; i < 4; i++) {
    db.tables[`old${i}`] = { ...structuredClone(db.tables[id]), id: `old${i}`, at: now - (i + 2) * 24 * HOUR, seated: ['an', 'binh'], thanks: i < 2 ? { an: { binh: 'absent' } } : {} }
  }
  clock = now + 3 * HOUR + MEAL
  an('thank', { id, person: 'binh', sticker: 'absent' })
  assert.equal(binh('me').standing, 'ok')
  chi('thank', { id, person: 'binh', sticker: 'absent' })
  assert.notEqual(binh('me').standing, 'ok')
})

test('a background location update never starts sharing again', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  clock = now + 2.5 * HOUR
  const at = { id, lat: 10.79, lng: 106.69 }
  an('spot', { ...at, keep: true })
  assert.equal(an('table', { id }).sharing, false)
  an('spot', at)
  an('spot', { ...at, keep: true })
  assert.equal(an('table', { id }).sharing, true)
  an('spot', { id, off: true })
  an('spot', { ...at, keep: true })
  assert.equal(an('table', { id }).sharing, false)
})

test('trying more dishes unlocks a signature dish, and hosting meals more open tables', () => {
  const eat = (n: number, host = 'chi') => {
    for (const [i, dish] of dishes.slice(0, n).entries())
      db.tables[`ate-${i}`] = { ...db.tables[seed], id: `ate-${i}`, dish, host, at: now - (i + 2) * 24 * HOUR, seated: ['an', 'chi'], confirmed: [], asks: [], chat: [], thanks: {} }
  }
  const { id: seed } = an('host', plan({ at: now + 20 * 24 * HOUR }))
  eat(2)
  nope(() => an('signature', { dish: 'pho' }), 'bad-input') // two dishes is too few
  eat(3)
  assert.equal(an('me').tasted, 3)
  nope(() => an('signature', { dish: dishes[5] }), 'bad-input') // never eaten it
  an('signature', { dish: 'pho' })
  assert.equal(an('me').signature, 'pho')
  assert.equal(binh('table', { id: seed }).host.signature, 'pho')
  an('signature', { dish: null })
  assert.equal(an('me').signature, null)
  // Five open tables, until five hosted meals make it eight. Dishes alone don't.
  for (let i = 1; i < 5; i++) an('host', plan({ at: now + (20 + i) * 24 * HOUR }))
  eat(7)
  nope(() => an('host', plan({ at: now + 5 * 24 * HOUR })), 'too-many')
  eat(5, 'an')
  for (let i = 5; i < 8; i++) an('host', plan({ at: now + i * 24 * HOUR }))
  nope(() => an('host', plan({ at: now + 9 * 24 * HOUR })), 'too-many')
})

test('skipping someone’s sticker stops the asking, and counts for nothing', () => {
  const { id } = an('host', plan())
  db.tables[id] = { ...db.tables[id], seated: ['an', 'binh', 'chi'], confirmed: ['an', 'binh', 'chi'] }
  nope(() => an('skipThank', { id, person: 'binh' }), 'bad-input') // not over yet
  db.tables[id].at = now - 10 * HOUR
  assert.deepEqual(an('table', { id }).toThank, ['binh', 'chi'])
  an('skipThank', { id, person: 'binh' })
  assert.deepEqual(an('table', { id }).toThank, ['chi'])
  assert.ok(binh('table', { id }).toThank.includes('an'))
  assert.deepEqual([binh('me').meals, binh('me').absent, binh('me').stickers], [1, 0, {}])
  assert.ok(!('skips' in binh('table', { id })))
  nope(() => an('skipThank', { id, person: 'an' }), 'bad-input')
  an('thank', { id, person: 'chi', sticker: 'joy' })
  nope(() => an('skipThank', { id, person: 'chi' }), 'bad-input')
})

test('your profile has a ward behind it: one of your city’s, then the one you pick', () => {
  const mine = an('me')
  assert.ok((areas[mine.city as City] as readonly string[]).includes(mine.scene!))
  an('scene', { area: 'Tây Hồ' })
  assert.equal(an('me').scene, 'Tây Hồ')
  nope(() => an('scene', { area: 'Sài Gòn' }), 'bad-input')
  nope(() => binh('scene', {} as never), 'bad-input')
})

test('pinned badges are earned ones, three at most, and drop off when lost', () => {
  const { id: seed } = an('host', plan({ at: now + 20 * 24 * HOUR }))
  nope(() => an('pins', { ids: ['host'] }), 'bad-input')
  for (let i = 0; i < 5; i++)
    db.tables[`ate-${i}`] = { ...db.tables[seed], id: `ate-${i}`, dish: dishes[i % 3], host: 'an', at: now - (i + 2) * 24 * HOUR, seated: ['an', 'chi'], confirmed: [], asks: [], chat: [], thanks: {} }
  // Nothing chosen yet, so the best ones show by themselves.
  assert.deepEqual(binh('table', { id: seed }).host.pins![0], { id: 'host', level: 2 })
  assert.equal(an('me').pins!.length, 3)
  assert.deepEqual(an('me').earned!.slice(0, 3), an('me').pins)
  an('pins', { ids: ['reliable', 'host'] })
  assert.deepEqual(binh('table', { id: seed }).host.pins, [{ id: 'reliable', level: 1 }, { id: 'host', level: 2 }])
  nope(() => an('pins', { ids: ['night'] }), 'bad-input') // not earned
  nope(() => an('pins', { ids: ['host', 'dishes', 'weekly', 'reliable'] }), 'bad-input') // one too many
  db.users.an.cancels = 1
  assert.deepEqual(an('me').pins, [{ id: 'host', level: 2 }])
  an('pins', { ids: [] })
  assert.deepEqual(an('me').pins, [])
  assert.ok(an('me').earned!.some((x) => x.id === 'host')) // still earned, just not shown off
})

test('a note from a table of two never says which table', () => {
  const { id } = an('host', plan())
  sit(id, an, binh, 'binh')
  clock = now + 3 * HOUR + MEAL
  an('feedback', { id, person: 'binh', notes: ['friendly'], text: '' })
  assert.equal(Object.keys(binh('gotFeedback')[0]).sort().join(), 'at,notes,text')
})
