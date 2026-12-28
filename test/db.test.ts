/**
 * The Postgres rules, checked against the real database. Everything runs in one
 * transaction that is rolled back at the end, so nothing is left behind.
 *
 *   npm run test:db    (needs SUPABASE_DB_PASSWORD in .env)
 */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'
import pg from 'pg'
import { badgeIds, badgeLevels } from '../shared/badges.ts'
import { areas } from '../shared/places.ts'

const ref = 'dqdnetkmeqokfjeilazd'
// DB_URL points the tests at a local copy instead (npm run test:db:local, after `supabase start`).
const db = new pg.Client(
  process.env.DB_URL
    ? { connectionString: process.env.DB_URL }
    : {
        host: process.env.DB_HOST ?? 'aws-0-ap-southeast-1.pooler.supabase.com',
        port: 5432,
        user: `postgres.${ref}`,
        password: process.env.SUPABASE_DB_PASSWORD,
        database: 'postgres',
        ssl: { rejectUnauthorized: false },
      },
)
const HOUR = 3600_000

const users: Record<string, string> = {}
let phoneN = 0
const signUp = async (name: string) => {
  const id = randomUUID()
  users[name] = id
  await db.query(`insert into auth.users (id, instance_id, aud, role, phone, phone_confirmed_at) values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $2, now())`, [id, `8499${Date.now() % 1e6}${phoneN++}`])
  return id
}

/** Call an action as someone, the way the app does. Returns the result or the problem. */
const as = async (name: string | null, action: string, args: unknown = {}) => {
  await db.query('savepoint a')
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)`, [
      JSON.stringify(name ? { sub: users[name], role: 'authenticated' } : { role: 'anon' }),
      name ? 'authenticated' : 'anon',
    ])
    const { rows } = await db.query(`select public.act_${action.replace(/[A-Z]/g, (x) => '_' + x.toLowerCase())}($1::jsonb) as r`, [JSON.stringify(args)])
    await db.query('reset role')
    await db.query('release savepoint a')
    return rows[0].r
  } catch (e) {
    await db.query('rollback to savepoint a')
    await db.query('reset role')
    return { problem: (e as Error).message }
  }
}
const ok = async (name: string, action: string, args?: unknown) => {
  const r = await as(name, action, args)
  assert.ok(!r?.problem, `${name} ${action}: ${r?.problem}`)
  return r
}
const nope = async (name: string | null, action: string, args: unknown, problem: string) =>
  assert.equal((await as(name, action, args))?.problem, problem, `${name} ${action}`)

const who = (name: string, more = {}) => ({ name, mascot: 'cat', color: 'red', birthYear: 2001, gender: 'woman', city: 'Sài Gòn', foods: ['pho'], diets: [], talk: 2, languages: ['vi'], prompts: [], work: '', agreed: true, ...more })
const plan = (more = {}) => ({
  dish: 'pho', title: 'Phở and startups', city: 'Sài Gòn', area: 'Tân Định', place: 'Quán Ví Dụ', address: '1 Example Street',
  at: Date.now() + 3 * HOUR, seats: 3, pay: 'split', amount: 60_000, womenOnly: false, question: 'Why this table?', lang: 'vi', ...more,
})
/** Move a meal in time, as if the clock had run on. */
const shift = (id: string, at: number) => db.query('update public.meals set at = to_timestamp($2 / 1000.0) where id = $1', [id, at])

before(async () => {
  await db.connect()
  await db.query('begin')
  for (const n of ['an', 'binh', 'chi', 'dung', 'em']) await signUp(n)
  await ok('an', 'save', who('An'))
  await ok('binh', 'save', who('Bình', { gender: 'man' }))
  await ok('chi', 'save', who('Chi'))
  await ok('dung', 'save', who('Dung'))
})
after(async () => {
  await db.query('rollback')
  await db.end()
})

test('only signed-in people with a profile get in', async () => {
  assert.match((await as(null, 'me')).problem, /permission denied/)
  await nope('em', 'me', {}, 'sign-in')
  await nope('em', 'save', who('Em', { birthYear: new Date().getFullYear() - 17 }), 'too-young')
  await nope('em', 'save', { ...who('Em'), mascot: 'dragon' }, 'bad-input')
  await nope('binh', 'save', who('Bình'), 'bad-input')
  const me = await ok('an', 'me')
  assert.equal(me.name, 'An')
  assert.equal(me.admin, false)
  assert.deepEqual([me.meals, me.absent, me.blockedPeople], [0, 0, []])
})

test('nobody can read the tables directly', async () => {
  await db.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)`, [JSON.stringify({ sub: users.an, role: 'authenticated' })])
  await db.query('savepoint b')
  await assert.rejects(db.query('select * from public.profiles'), /permission denied/)
  await db.query('rollback to savepoint b')
  await db.query('reset role')
})

test('hosting, asking, deciding, and who learns the address', async () => {
  const { id } = await ok('an', 'host', plan({ at: Date.now() + 5 * HOUR }))
  await nope('an', 'host', plan({ at: Date.now() + 5 * 60_000 }), 'past')
  await nope('an', 'host', plan({ area: 'Hoàn Kiếm', at: Date.now() + 9 * HOUR }), 'bad-input')
  await nope('an', 'host', plan(), 'clash')

  const seen = await ok('binh', 'tables', { city: 'Sài Gòn' })
  const t = seen.open.find((x: { id: string }) => x.id === id)
  assert.equal(t.where, null)
  assert.equal(t.chat, null)
  assert.equal(t.host.name, 'An')
  assert.ok(!JSON.stringify(seen).includes('1 Example Street'))
  assert.ok(!JSON.stringify(seen).includes('"gender"'))

  await ok('binh', 'ask', { id, answer: 'hungry' })
  await nope('binh', 'ask', { id, answer: 'again' }, 'bad-input')
  await ok('chi', 'ask', { id, answer: 'me too' })
  await ok('dung', 'ask', { id, answer: 'me three' })
  assert.equal((await ok('an', 'table', { id })).asks.length, 3)
  assert.equal((await ok('binh', 'table', { id })).mine, 'waiting')
  await nope('binh', 'decide', { id, person: users.chi, yes: true }, 'not-yours')

  await ok('an', 'decide', { id, person: users.binh, yes: true })
  await ok('an', 'decide', { id, person: users.chi, yes: false })
  await ok('an', 'decide', { id, person: users.dung, yes: true })
  const inside = await ok('binh', 'table', { id })
  assert.equal(inside.mine, 'seated')
  assert.deepEqual(inside.where, { place: 'Quán Ví Dụ', address: '1 Example Street', placeId: null, lat: null, lng: null })
  assert.equal((await ok('chi', 'table', { id })).mine, 'declined')
  assert.equal((await ok('chi', 'tables', { city: 'Sài Gòn' })).open.some((x: { id: string }) => x.id === id), false, 'full tables leave the list')

  await ok('binh', 'say', { id, text: '  see   you there ' })
  await nope('chi', 'say', { id, text: 'hi' }, 'not-yours')
  const chat = (await ok('dung', 'table', { id })).chat
  assert.equal(chat.at(-1).text, 'see you there')

  await ok('dung', 'leave', { id })
  assert.equal((await ok('an', 'table', { id })).people.length, 2)
})

test('everyone sees women-only tables, only women can ask, and LGBTQ+ tables take anyone', async () => {
  const { id } = await ok('chi', 'host', plan({ womenOnly: true, lgbtq: true, at: Date.now() + 26 * HOUR }))
  const seen = await ok('binh', 'table', { id })
  assert.deepEqual([seen.womenOnly, seen.lgbtq, seen.where], [true, false, null])
  await nope('binh', 'ask', { id, answer: 'hi' }, 'women-only')
  const open = await ok('chi', 'host', plan({ lgbtq: true, at: Date.now() + 70 * HOUR }))
  assert.equal((await ok('binh', 'table', { id: open.id })).lgbtq, true)
  await ok('binh', 'ask', { id: open.id, answer: 'hi' })
  await ok('binh', 'leave', { id: open.id })
  await ok('chi', 'leave', { id: open.id })
  await nope('binh', 'host', plan({ womenOnly: true, at: Date.now() + 50 * HOUR }), 'bad-input')
  assert.equal((await ok('dung', 'table', { id })).mine, 'none')
})

test('thanks, no-shows and what they add up to', async () => {
  const { id } = await ok('dung', 'host', plan({ at: Date.now() + 30 * HOUR, seats: 4 }))
  await ok('an', 'ask', { id, answer: 'yes' })
  await ok('dung', 'decide', { id, person: users.an, yes: true })
  await ok('chi', 'ask', { id, answer: 'yes' })
  await ok('dung', 'decide', { id, person: users.chi, yes: true })
  await nope('an', 'thank', { id, person: users.dung, sticker: 'joy' }, 'bad-input')

  await shift(id, Date.now() - 3 * HOUR)
  assert.deepEqual((await ok('an', 'table', { id })).toThank.sort(), [users.dung, users.chi].sort())
  await ok('an', 'thank', { id, person: users.dung, sticker: 'joy' })
  await nope('an', 'thank', { id, person: users.dung, sticker: 'yum' }, 'bad-input')
  await ok('chi', 'thank', { id, person: users.dung, sticker: 'joy' })
  await ok('an', 'thank', { id, person: users.chi, sticker: 'absent' })
  await ok('dung', 'thank', { id, person: users.chi, sticker: 'absent' })
  const d = await ok('dung', 'me')
  assert.deepEqual([d.meals, d.absent, d.stickers.joy], [1, 0, 2])
  const c = await ok('chi', 'me')
  assert.deepEqual([c.meals, c.absent], [0, 1])
})

test('reporting blocks both ways and takes you off shared tables', async () => {
  const { id } = await ok('binh', 'host', plan({ at: Date.now() + 60 * HOUR }))
  await ok('an', 'ask', { id, answer: 'hi' })
  await ok('binh', 'decide', { id, person: users.an, yes: true })
  await ok('an', 'report', { id, person: users.binh, why: 'Rude in the chat' })
  assert.equal((await ok('an', 'me')).blockedPeople[0].name, 'Bình')
  await nope('an', 'table', { id }, 'gone')
  assert.equal((await ok('binh', 'table', { id })).people.length, 1)
  await nope('an', 'report', { id, person: users.binh, why: 'again' }, 'gone')
})

test('moderators review reports and banned phones stay out', async () => {
  await nope('chi', 'reports', {}, 'not-yours')
  await db.query('insert into public.admins (person) values ($1)', [users.chi])
  const open = await ok('chi', 'reports')
  const r = open.find((x: { about: { id: string } }) => x.about.id === users.binh)
  assert.equal(r.why, 'Rude in the chat')
  assert.equal(r.by, 'An')
  await ok('chi', 'resolve', { id: r.id, ban: true })
  await nope('binh', 'me', {}, 'banned')
  assert.equal((await ok('chi', 'reports')).some((x: { id: string }) => x.id === r.id), false)

  // A new account on the same phone can't make a profile.
  const { rows } = await db.query('select phone from auth.users where id = $1', [users.binh])
  await db.query('delete from auth.users where id = $1', [users.binh])
  const again = randomUUID()
  users.binh2 = again
  await db.query(`insert into auth.users (id, instance_id, aud, role, phone) values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $2)`, [again, rows[0].phone])
  await nope('binh2', 'save', who('B', { gender: 'man' }), 'banned')
})

test('push tokens and deleting an account', async () => {
  await ok('dung', 'push', { token: 'ExponentPushToken[abcdefghij]', lang: 'en' })
  // Logging out takes the phone off the list.
  await ok('dung', 'push', { token: 'ExponentPushToken[abcdefghij]', off: true })
  await ok('dung', 'push', { token: 'ExponentPushToken[abcdefghij]', lang: 'en' })
  const { id } = await ok('dung', 'host', plan({ at: Date.now() + 80 * HOUR }))
  await ok('dung', 'forget')
  await nope('dung', 'me', {}, 'sign-in')
  await nope('an', 'table', { id }, 'gone')
  const left = await db.query('select (select count(*) from auth.users where id = $1) as u, (select count(*) from public.push_tokens where person = $1) as p', [users.dung])
  assert.deepEqual(left.rows[0], { u: '0', p: '0' })
})

/** A meal for two that already happened, made directly in the database. */
const pastMeal = async (host: string, guest: string, hoursAgo: number) => {
  const { rows } = await db.query(
    `insert into public.meals (host, dish, title, city, area, place, address, at, seats, pay, amount, question)
     values ($1, 'pho', 'Past', 'Sài Gòn', 'Tân Định', 'Q', '1 Street', now() - make_interval(hours => $2), 2, 'each', 50000, 'Q?') returning id`,
    [users[host], hoursAgo],
  )
  await db.query('insert into public.seats (meal, person) values ($1, $2), ($1, $3)', [rows[0].id, users[host], users[guest]])
  return rows[0].id as string
}

/** The database's clock stands still for the whole transaction, so on a slow connection it falls behind ours. */
const dbNow = async () => (await db.query('select now() as n')).rows[0].n.getTime()

/** Photos only go up while the meal is on, so move it there and back. */
const during = async (id: string, f: () => Promise<unknown>) => {
  const at = (await db.query('select at from public.meals where id = $1', [id])).rows[0].at.getTime()
  await shift(id, Date.now() - HOUR)
  const r = await f()
  await shift(id, at)
  return r as { id: string }
}

test('profiles need agreeing, and keep languages and prompts', async () => {
  await signUp('fay')
  await nope('fay', 'save', who('Fay', { agreed: false }), 'agree-first')
  await nope('fay', 'save', who('Fay', { languages: [] }), 'bad-input')
  await nope('fay', 'save', who('Fay', { prompts: [{ q: 1, a: 'a' }, { q: 1, a: 'b' }] }), 'bad-input')
  await ok('fay', 'save', who('Fay', { languages: ['en', 'vi'], prompts: [{ q: 2, a: 'Phở, but  fuck  the queue' }], work: 'Designer' }))
  const me = await ok('fay', 'me')
  assert.deepEqual([me.languages, me.prompts[0].a, me.work, me.standing], [['vi', 'en'], 'Phở, but **** the queue', 'Designer', 'ok'])
  // Older apps only know the first nine languages, so the rest are kept apart from them.
  await ok('fay', 'save', who('Fay', { languages: ['it', 'vi', 'yue'] }))
  const many = await ok('fay', 'me')
  assert.deepEqual([many.languages, many.speaks], [['vi'], ['vi', 'yue', 'it']])
  await ok('fay', 'save', who('Fay', { agreed: undefined, languages: ['vi'], avoid: ' Không ăn bò,  dị ứng tôm ' }))
  assert.equal((await ok('fay', 'me')).avoid, 'Không ăn bò, dị ứng tôm')
  // An older app doesn't send it, and mustn't wipe it. An empty box does.
  await ok('fay', 'save', who('Fay'))
  assert.equal((await ok('fay', 'me')).avoid, 'Không ăn bò, dị ứng tôm')
  await nope('fay', 'save', who('Fay', { avoid: 'x'.repeat(81) }), 'bad-input')
  await ok('fay', 'save', who('Fay', { avoid: '' }))
  assert.equal((await ok('fay', 'me')).avoid, '')
})

test('profiles keep the basics strip and this-or-that picks', async () => {
  // Saved without them, the basics are empty.
  const before = await ok('fay', 'me')
  assert.deepEqual([before.home, before.sign, before.mbti, before.spice, before.drinks, before.picks], ['', '', '', 0, 0, []])
  await nope('fay', 'save', who('Fay', { agreed: undefined, sign: 'dragon' }), 'bad-input')
  await nope('fay', 'save', who('Fay', { agreed: undefined, picks: [{ q: 0, a: 0 }, { q: 0, a: 1 }] }), 'bad-input')
  await nope('fay', 'save', who('Fay', { agreed: undefined, spice: 4 }), 'bad-input')
  await ok('fay', 'save', who('Fay', { agreed: undefined, home: 'Huế', sign: 'leo', mbti: 'ENFP', spice: 3, drinks: 1, picks: [{ q: 7, a: 0 }], prompts: [{ q: 23, a: 'Đà Lạt' }] }))
  const me = await ok('fay', 'me')
  assert.deepEqual([me.home, me.sign, me.mbti, me.spice, me.drinks, me.picks, me.prompts[0].q], ['Huế', 'leo', 'ENFP', 3, 1, [{ q: 7, a: 0 }], 23])
})

test('waitlist, confirming, running late and the chat filter', async () => {
  await signUp('gia'); await ok('gia', 'save', who('Gia'))
  await signUp('hoa'); await ok('hoa', 'save', who('Hoa'))
  const { id } = await ok('gia', 'host', plan({ at: Date.now() + 100 * HOUR, seats: 2 }))
  await ok('fay', 'ask', { id, answer: 'me' })
  await ok('hoa', 'ask', { id, answer: 'me too' })
  await ok('gia', 'decide', { id, person: users.fay, yes: true })
  await ok('gia', 'decide', { id, person: users.hoa, yes: true })
  assert.equal((await ok('hoa', 'table', { id })).mine, 'standby')
  assert.equal((await ok('gia', 'table', { id })).standby, 1)
  await ok('fay', 'leave', { id })
  assert.equal((await ok('hoa', 'table', { id })).mine, 'seated')

  await ok('hoa', 'confirm', { id })
  assert.equal((await ok('gia', 'table', { id })).confirmed.length, 2)
  await nope('hoa', 'late', { id, minutes: 10 }, 'past')
  await ok('hoa', 'say', { id, text: 'add my zalo 0901 234 567' })
  await ok('hoa', 'say', { id, text: 'đm traffic' })
  const chat = (await ok('gia', 'table', { id })).chat
  assert.deepEqual([chat[0].flag, chat[1].text, chat[1].flag], ['contact', '** traffic', null])
  // Your list of tables carries enough of the chat to count what's new.
  assert.equal((await ok('gia', 'tables', { city: 'Sài Gòn' })).mine.find((x: { id: string }) => x.id === id).chat.length, 2)
  await db.query("update public.meals set at = now() + interval '10 minutes' where id = $1", [id])
  await ok('hoa', 'late', { id, minutes: 15 })
  assert.equal((await ok('gia', 'table', { id })).chat.at(-1).kind, 'late')
})

test('late cancels show, and flaking leads to a pause then a ban', async () => {
  await signUp('ivy'); await ok('ivy', 'save', who('Ivy'))
  await signUp('jo'); await ok('jo', 'save', who('Jo'))
  const soon = await ok('ivy', 'host', plan({ at: Date.now() + 2 * HOUR, seats: 2 }))
  await ok('jo', 'ask', { id: soon.id, answer: 'x' })
  await ok('ivy', 'decide', { id: soon.id, person: users.jo, yes: true })
  await ok('jo', 'leave', { id: soon.id })
  const late = await ok('jo', 'me')
  assert.deepEqual([late.lateCancels, late.standing, late.pauseWhy, late.lateRecent], [1, 'paused', 'late', 1])
  await nope('jo', 'host', plan({ at: Date.now() + 30 * HOUR }), 'paused')
  // A day on, the pause is over.
  await db.query(`update public.profiles set paused_until = now() - interval '1 minute', late_until = now() - interval '1 minute' where id = $1`, [users.jo])

  for (let i = 0; i < 4; i++) await ok('ivy', 'thank', { id: await pastMeal('ivy', 'jo', 200 + i * 5), person: users.jo, sticker: 'joy' })
  await ok('ivy', 'thank', { id: await pastMeal('ivy', 'jo', 300), person: users.jo, sticker: 'absent' })
  assert.equal((await ok('jo', 'me')).standing, 'warned')
  await ok('ivy', 'thank', { id: await pastMeal('ivy', 'jo', 310), person: users.jo, sticker: 'absent' })
  assert.equal((await ok('jo', 'me')).standing, 'paused')
  await nope('jo', 'host', plan({ at: Date.now() + 120 * HOUR }), 'paused')
  await ok('ivy', 'thank', { id: await pastMeal('ivy', 'jo', 320), person: users.jo, sticker: 'absent' })
  await nope('jo', 'me', {}, 'banned')
})

test('stories: posting, reactions, photos and taking them down', async () => {
  await signUp('kim'); await ok('kim', 'save', who('Kim'))
  await signUp('lan'); await ok('lan', 'save', who('Lan'))
  const meal = await pastMeal('gia', 'kim', 3)
  await nope('lan', 'post', { id: meal, photo: `${users.lan}/a.jpg`, caption: '' }, 'not-yours')
  await nope('kim', 'post', { id: meal, photo: `${users.kim}/a.jpg`, caption: '' }, 'meal-over')
  await during(meal, () => nope('kim', 'post', { id: meal, photo: `${users.lan}/a.jpg`, caption: '' }, 'bad-input'))
  const { id } = await during(meal, () => ok('kim', 'post', { id: meal, photo: `${users.kim}/a.jpg`, caption: 'So good' }))
  await during(meal, () => nope('kim', 'post', { id: meal, photo: `${users.kim}/b.jpg`, caption: '' }, 'bad-input'))
  await ok('lan', 'react', { story: id, reaction: 'yum' })
  await ok('hoa', 'react', { story: id, reaction: 'fire' })
  await ok('hoa', 'react', { story: id, reaction: 'yum' })
  const [s] = (await ok('lan', 'stories', { city: 'Sài Gòn' })).filter((x: { id: string }) => x.id === id)
  assert.deepEqual([s.caption, s.reactions, s.mine, s.canHide, s.author.name], ['So good', { yum: 2 }, 'yum', false, 'Kim'])

  // Photo files follow the story's visibility.
  const see = async (name: string, path: string) => {
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: users[name] })])
    return (await db.query('select public.can_see_photo($1) as ok', [path])).rows[0].ok
  }
  assert.equal(await see('lan', `${users.kim}/a.jpg`), true)
  assert.equal(await see('lan', `${users.kim}/other.jpg`), false)

  await nope('lan', 'unpost', { story: id }, 'not-yours')
  await nope('lan', 'caption', { story: id, caption: 'mine now' }, 'not-yours')
  await ok('kim', 'caption', { story: id, caption: 'Even better' })
  const words = async () => (await ok('lan', 'stories', { city: 'Sài Gòn' })).find((x: { id: string }) => x.id === id).caption
  assert.equal(await words(), 'Even better')
  await ok('kim', 'caption', { story: id, caption: '' })
  assert.equal(await words(), '')
  await ok('lan', 'report_story', { story: id, why: 'spam' })
  assert.equal((await ok('lan', 'stories', { city: 'Sài Gòn' })).some((x: { id: string }) => x.id === id), false)
  await ok('gia', 'unpost', { story: id })
  assert.equal((await ok('hoa', 'stories', { city: 'Sài Gòn' })).some((x: { id: string }) => x.id === id), false)
  assert.equal(await see('hoa', `${users.kim}/a.jpg`), false)
})

test('a post and a story are two things: one stays, the other lasts a day', async () => {
  await signUp('pia'); await ok('pia', 'save', who('Pia'))
  await signUp('quan'); await ok('quan', 'save', who('Quan'))
  const meal = await pastMeal('pia', 'quan', 3)
  const put = (n: string, kind?: string, caption = '') => ok('pia', 'post', { id: meal, photo: `${users.pia}/${n}.jpg`, caption, kind })
  const [post, story] = (await during(meal, async () => {
    const made = [await put('a'), await put('b', 'story', 'gone tomorrow #zzstorytag')]
    await nope('pia', 'post', { id: meal, photo: `${users.pia}/c.jpg`, caption: '', kind: 'post' }, 'bad-input')
    await nope('pia', 'post', { id: meal, photo: `${users.pia}/c.jpg`, caption: '', kind: 'reel' }, 'bad-input')
    for (let i = 0; i < 9; i++) await put(`s${i}`, 'story')
    await nope('pia', 'post', { id: meal, photo: `${users.pia}/c.jpg`, caption: '', kind: 'story' }, 'bad-input')
    return made
  })) as unknown as { id: string }[]
  const kind = async (id: string) => (await ok('quan', 'stories', { city: 'Sài Gòn' })).find((x: { id: string }) => x.id === id)?.kind
  assert.deepEqual([await kind(post.id), await kind(story.id)], ['post', 'story'])
  assert.equal((await ok('quan', 'search', { city: 'Sài Gòn', q: '#zzstorytag' })).posts.length, 0)
  await db.query(`update public.stories set at = at - interval '25 hours' where id = any($1)`, [[post.id, story.id]])
  assert.deepEqual([await kind(post.id), await kind(story.id)], ['post', undefined])
  await nope('quan', 'thread', { story: story.id }, 'gone')
  // A year on, the post is still there, and the clean-up has only taken the story.
  await db.query(`update public.stories set at = at - interval '1 year', caption = 'Still here #zzoldpost' where id = any($1)`, [[post.id, story.id]])
  await shift(meal, Date.now() - 366 * 24 * HOUR)
  await db.query('select public.tidy()')
  assert.deepEqual((await db.query('select id from public.stories where id = any($1)', [[post.id, story.id]])).rows.map((r) => r.id), [post.id])
  assert.equal((await ok('quan', 'thread', { story: post.id })).story.id, post.id)
  const found = await ok('quan', 'search', { city: 'Sài Gòn', q: '#zzoldpost' })
  assert.deepEqual([found.posts.length, found.tags.length], [1, 1])
  assert.ok(!(await ok('quan', 'search', { city: 'Sài Gòn', q: '' })).tags.some((x: { tag: string }) => x.tag === '#zzoldpost'))
})

test('one city at a time, and tonight is counted', async () => {
  await nope('gia', 'host', plan({ city: 'Hà Nội', area: 'Ba Đình', at: Date.now() + 140 * HOUR }), 'not-open')
  const hn = await ok('gia', 'tables', { city: 'Hà Nội' })
  assert.equal(hn.cityOpen, false)
  const sg = await ok('gia', 'tables', { city: 'Sài Gòn' })
  assert.equal(sg.cityOpen, true)
  assert.equal(typeof sg.tonight.tables, 'number')
})

test('food friends, bringing one along, paying back, repeating and the passport', async () => {
  // An and Chi ate together; Gia was there too.
  await signUp('gia')
  await ok('gia', 'save', who('Gia'))
  await signUp('hoa')
  await ok('hoa', 'save', who('Hoa'))
  await signUp('khanh')
  await ok('khanh', 'save', who('Khánh'))
  const { id: past } = await ok('an', 'host', plan({ title: 'Friends test', seats: 4, at: Date.now() + 40 * HOUR }))
  for (const n of ['chi', 'gia']) {
    await ok(n, 'ask', { id: past, answer: 'hi' })
    await ok('an', 'decide', { id: past, person: users[n], yes: true })
  }
  await nope('an', 'again', { person: users.gia, yes: true }, 'bad-input') // not eaten yet
  await shift(past, Date.now() - 3 * HOUR)
  await ok('an', 'again', { person: users.chi, yes: true })
  assert.equal((await ok('an', 'me')).friends.length, 0, 'one-sided is private')
  await ok('chi', 'again', { person: users.an, yes: true })
  assert.deepEqual((await ok('an', 'me')).friends.map((p: { id: string }) => p.id), [users.chi])
  await nope('an', 'again', { person: users.khanh, yes: true }, 'bad-input') // never met
  const pass = (await ok('an', 'me')).passport
  assert.ok(pass.dishes.includes('pho'))
  assert.ok(pass.people >= 2)

  // Guests come alone; only the host brings a friend, who has to say yes in their chat.
  const { id: next } = await ok('hoa', 'host', plan({ title: 'Plus one', seats: 3, at: Date.now() + 44 * HOUR }))
  await nope('an', 'ask', { id: next, answer: 'hi', plus: users.chi }, 'bad-input')
  await ok('an', 'ask', { id: next, answer: 'hi' })
  await ok('hoa', 'decide', { id: next, person: users.an, yes: true })
  await nope('an', 'invite', { id: next, person: users.chi }, 'not-yours')
  await nope('hoa', 'invite', { id: next, person: users.chi }, 'gone')

  await nope('an', 'tell', { person: users.gia, text: 'hi' }, 'gone')
  await ok('an', 'tell', { person: users.chi, text: 'phở?' })
  assert.equal((await ok('chi', 'friend_chats', {}))[0].last.text, 'phở?')
  await ok('an', 'tell', { person: users.chi, text: 'heart', kind: 'sticker' })
  await ok('an', 'tell', { person: users.chi, kind: 'spot', lat: 10.7912345, lng: 106.69 })
  assert.deepEqual((await ok('chi', 'friend_chat', { person: users.an })).messages.slice(-2).map((m: { kind: string; text: string; spot: unknown }) => [m.kind, m.text, m.spot]), [['sticker', 'heart', null], ['spot', '', { lat: 10.79123, lng: 106.69 }]])
  await nope('an', 'tell', { person: users.chi, text: 'nope', kind: 'sticker' }, 'bad-input')
  await nope('an', 'tell', { person: users.chi, kind: 'spot', lat: 200, lng: 0 }, 'bad-input')
  const { id: mine } = await ok('an', 'host', plan({ title: 'Come along', seats: 2, at: Date.now() + 90 * HOUR }))
  await ok('an', 'invite', { id: mine, person: users.chi })
  await nope('an', 'invite', { id: mine, person: users.chi }, 'bad-input')
  assert.equal((await ok('chi', 'table', { id: mine })).invited, true)
  const other = await ok('gia', 'table', { id: mine })
  assert.deepEqual([other.invited, other.invites], [false, []])
  await nope('gia', 'answer', { id: mine, yes: true }, 'gone')
  const lastInvite = async () => (await ok('chi', 'friend_chat', { person: users.an })).messages.at(-1).invite
  assert.equal((await lastInvite()).state, 'waiting')
  await ok('chi', 'answer', { id: mine, yes: true })
  assert.equal((await lastInvite()).state, 'accepted')
  assert.equal((await ok('chi', 'table', { id: mine })).mine, 'seated')
  assert.equal((await ok('an', 'table', { id: mine })).invites[0].state, 'accepted')
  await ok('an', 'leave', { id: mine })
  assert.deepEqual([(await lastInvite()).state, (await lastInvite()).table], ['over', null])
  // A report from the chat blocks both and ends it.
  await ok('chi', 'report_friend', { person: users.an, why: 'rude' })
  await nope('an', 'friend_chat', { person: users.chi }, 'gone')

  // VietQR: only seated guests see the host's account, and mark themselves paid.
  await nope('hoa', 'bank', { bank: { bank: 'XX', account: '123456', holder: 'Hoa' } }, 'bad-input')
  await ok('hoa', 'bank', { bank: { bank: 'VCB', account: '0123456789', holder: 'Tran Hoa' } })
  assert.equal((await ok('an', 'table', { id: next })).payTo.holder, 'TRAN HOA')
  assert.equal((await ok('gia', 'table', { id: next })).payTo, null)
  await ok('an', 'paid', { id: next, yes: true })
  assert.deepEqual((await ok('hoa', 'table', { id: next })).paid, [users.an])
  await nope('hoa', 'paid', { id: next, yes: true }, 'bad-input')

  // Repeat next week; calling it off on the day with guests counts.
  const again = await ok('hoa', 'repeat', { id: next })
  const r = await ok('hoa', 'table', { id: again.id })
  assert.equal(r.title, 'Plus one')
  const before = (await ok('hoa', 'me')).lateCancels
  await shift(next, Date.now() + 5 * HOUR)
  await ok('hoa', 'leave', { id: next })
  assert.equal((await ok('hoa', 'me')).lateCancels, before + 1)
  await ok('hoa', 'leave', { id: again.id }) // a week out, nobody seated: free
  assert.equal((await ok('hoa', 'me')).lateCancels, before + 1)
})

test('a host removes guests, with the reason kept for the team', async () => {
  for (const n of ['mo', 'na', 'oanh', 'phu']) {
    await signUp(n)
    await ok(n, 'save', who(n))
  }
  // A host removes guests and says why; the guest hears only that it happened, and the third goes to the team.
  const { id: strict } = await ok('mo', 'host', plan({ title: 'Strict table', seats: 4, at: Date.now() + 140 * HOUR }))
  const seatAt = async (n: string) => {
    await ok(n, 'ask', { id: strict, answer: 'hi' })
    await ok('mo', 'decide', { id: strict, person: users[n], yes: true })
  }
  await seatAt('na')
  await nope('na', 'remove', { id: strict, person: users.mo, reason: 'rude' }, 'not-yours')
  await nope('mo', 'remove', { id: strict, person: users.na, reason: 'other' }, 'bad-input')
  await ok('mo', 'remove', { id: strict, person: users.na, reason: 'no-answer', note: 'secret words' })
  const told = await ok('na', 'me')
  assert.equal(told.notices.at(-1).removed, true)
  assert.equal(JSON.stringify([told, await ok('na', 'table', { id: strict })]).includes('secret words'), false)
  assert.equal((await ok('na', 'table', { id: strict })).mine, 'declined')
  const flags = async () => (await db.query('select auto from reports where about = $1', [users.mo])).rows.map((r) => r.auto)
  await seatAt('oanh')
  await ok('mo', 'remove', { id: strict, person: users.oanh, reason: 'plans-changed' })
  assert.deepEqual(await flags(), [])
  await seatAt('phu')
  await ok('mo', 'remove', { id: strict, person: users.phu, reason: 'unsafe', report: true })
  assert.deepEqual(await flags(), ['host'])
  assert.deepEqual((await db.query('select why, auto from reports where about = $1', [users.phu])).rows, [{ why: 'unsafe', auto: null }])

  // Handing the table to a guest, who has to say yes.
  await nope('mo', 'offerHost', { id: strict, person: users.na }, 'bad-input')
  const { id: handed } = await ok('na', 'host', plan({ title: 'Handed on', seats: 3, at: Date.now() + 200 * HOUR }))
  await ok('oanh', 'ask', { id: handed, answer: 'hi' })
  await ok('na', 'decide', { id: handed, person: users.oanh, yes: true })
  await nope('oanh', 'offerHost', { id: handed, person: users.oanh }, 'not-yours')
  await ok('na', 'offerHost', { id: handed, person: users.oanh })
  assert.equal((await ok('oanh', 'table', { id: handed })).heir, users.oanh)
  assert.equal((await ok('phu', 'table', { id: handed })).heir, null)
  await ok('na', 'offerHost', { id: handed, person: null })
  await nope('oanh', 'takeHost', { id: handed, yes: true }, 'gone')
  await ok('na', 'offerHost', { id: handed, person: users.oanh })
  await ok('oanh', 'takeHost', { id: handed, yes: true })
  const after = await ok('na', 'table', { id: handed })
  assert.deepEqual([after.mine, after.host.id, after.people[0].id, after.heir], ['seated', users.oanh, users.oanh, null])
  await ok('na', 'leave', { id: handed })
  await ok('oanh', 'leave', { id: handed, reason: 'sick' })
  await ok('mo', 'leave', { id: strict })
})

test('last-hour cancels, chat stickers, live location and friend requests', async () => {
  for (const n of ['rio', 'sam', 'tess']) {
    await signUp(n)
    await ok(n, 'save', who(n))
  }
  const { id } = await ok('rio', 'host', plan({ seats: 3, at: Date.now() + 10 * HOUR }))
  await ok('sam', 'ask', { id, answer: 'hi' })
  await ok('rio', 'decide', { id, person: users.sam, yes: true })
  await ok('rio', 'say', { id, text: 'heart', kind: 'sticker' })
  await ok('rio', 'say', { id, text: 'pho', kind: 'sticker' })
  await nope('rio', 'say', { id, text: 'nope', kind: 'sticker' }, 'bad-input')
  await nope('rio', 'say', { id, text: 'live', kind: 'spot' }, 'bad-input')
  await shift(id, Date.now() + 0.5 * HOUR)
  await ok('rio', 'spot', { id, lat: 10.79, lng: 106.69 })
  await ok('rio', 'say', { id, text: 'live', kind: 'spot' })
  assert.deepEqual((await ok('sam', 'table', { id })).chat.map((x: { kind: string }) => x.kind), ['sticker', 'sticker', 'spot'])
  await nope('rio', 'leave', { id, reason: 'sick' }, 'too-late-cancel')

  await nope('rio', 'befriend', { person: users.sam, yes: true }, 'bad-input')
  await shift(id, Date.now() - 3 * HOUR)
  await nope('rio', 'befriend', { person: users.tess, yes: true }, 'bad-input')
  await ok('rio', 'befriend', { person: users.sam, yes: true })
  const asks = async (n: string) => (await ok(n, 'me')).friendAsks.map((x: { id: string }) => x.id)
  assert.deepEqual([await asks('sam'), await asks('rio')], [[users.rio], []])
  await ok('sam', 'befriend', { person: users.rio, yes: false })
  assert.deepEqual(await asks('sam'), [])
  await ok('rio', 'befriend', { person: users.sam, yes: true })
  await ok('sam', 'befriend', { person: users.rio, yes: true })
  assert.deepEqual([await asks('sam'), (await ok('rio', 'me')).friends.map((x: { id: string }) => x.id)], [[], [users.sam]])
})

test('Google places, sharing where you are, and the journey history', async () => {
  for (const n of ['ivy', 'kim', 'lan']) {
    await signUp(n)
    await ok(n, 'save', who(n))
  }
  // A place picked on Google Maps must be in the table's city.
  const google = { placeId: 'ChIJ-example_1', lat: 10.79, lng: 106.69 }
  await nope('ivy', 'host', plan({ ...google, lat: 21.03, lng: 105.85 }), 'bad-input')
  await nope('ivy', 'host', plan({ ...google, placeId: 'bad id!' }), 'bad-input')
  await nope('ivy', 'host', plan({ placeId: 'ChIJ-example_1' }), 'bad-input')
  const { id } = await ok('ivy', 'host', plan(google))
  const outside = await ok('kim', 'table', { id })
  assert.equal(outside.where, null)
  assert.equal(outside.rated, true)
  assert.equal(JSON.stringify(await ok('kim', 'tables', { city: 'Sài Gòn' })).includes('ChIJ'), false)
  await ok('kim', 'ask', { id, answer: 'hi' })
  await ok('ivy', 'decide', { id, person: users.kim, yes: true })
  assert.deepEqual((await ok('kim', 'table', { id })).where, { place: 'Quán Ví Dụ', address: '1 Example Street', ...google })

  // The places function: only for someone who may see the table, and the link only for people at it.
  const placeOf = async (name: string) => {
    await db.query('savepoint g')
    try {
      await db.query(`select set_config('role', 'service_role', true)`)
      const { rows } = await db.query('select public.place_of($1, $2) as r', [users[name], id])
      await db.query('reset role')
      await db.query('release savepoint g')
      return rows[0].r
    } catch (e) {
      await db.query('rollback to savepoint g')
      await db.query('reset role')
      return { problem: (e as Error).message }
    }
  }
  assert.deepEqual(await placeOf('kim'), { placeId: 'ChIJ-example_1', inside: true })
  assert.deepEqual(await placeOf('lan'), { placeId: 'ChIJ-example_1', inside: false })
  assert.match((await as('kim', 'place_of' as string, {})).problem ?? '', /does not exist|permission denied/)

  // Sharing where you are: only from an hour before, only with the table.
  await nope('kim', 'spot', { id, lat: 10.79, lng: 106.69 }, 'past')
  await nope('lan', 'spot', { id, lat: 10.79, lng: 106.69 }, 'not-yours')
  await shift(id, Date.now() + 30 * 60_000)
  await ok('kim', 'spot', { id, lat: 10.79, lng: 106.69 })
  assert.equal((await ok('kim', 'table', { id })).sharing, true)
  const seen = (await ok('ivy', 'table', { id })).spots
  assert.deepEqual(seen.map((x: { person: string; lat: number }) => [x.person, x.lat]), [[users.kim, 10.79]])
  assert.equal(JSON.stringify(await ok('lan', 'table', { id })).includes('106.69'), false)
  await ok('kim', 'spot', { id, off: true })
  assert.deepEqual((await ok('ivy', 'table', { id })).spots, [])

  // After the meal: no spots, and it's in both people's history.
  await ok('kim', 'spot', { id, lat: 10.79, lng: 106.69 })
  await shift(id, Date.now() - 3 * HOUR)
  assert.deepEqual((await ok('ivy', 'table', { id })).spots, [])
  await nope('kim', 'spot', { id, lat: 10.79, lng: 106.69 }, 'past')
  const [meal] = (await ok('kim', 'me')).passport.history
  assert.deepEqual([meal.id, meal.dish, meal.area, meal.hosted, meal.people], [id, 'pho', 'Tân Định', false, 2])
  assert.equal((await ok('ivy', 'me')).passport.history[0].hosted, true)
})

test('editing a table', async () => {
  for (const n of ['gia', 'hoa', 'khanh']) {
    await signUp(n)
    await ok(n, 'save', who(n === 'hoa' ? 'Hoà' : n === 'gia' ? 'Gia' : 'Khánh', n === 'khanh' ? { gender: 'man' } : {}))
  }
  const day = 24 * HOUR
  const { id } = await ok('gia', 'host', plan({ at: Date.now() + 20 * day, seats: 3 }))
  // Following is gone. Builds from before still get empty answers instead of a crash.
  await ok('hoa', 'follow', { person: users.gia, yes: true })
  const me = await ok('gia', 'me')
  assert.deepEqual([me.following, me.followers], [[], 0])

  // Editing: the words and stools any time, the time only while alone.
  const edit = { id, title: 'Phở, new title', question: 'New question?', seats: 4, lang: 'both' }
  await nope('hoa', 'edit', edit, 'not-yours')
  const later = Date.now() + 21 * day
  await ok('gia', 'edit', { ...edit, at: later })
  let t = await ok('gia', 'table', { id })
  assert.deepEqual([t.title, t.question, t.seats, t.lang, Math.round(t.at / 1000)], ['Phở, new title', 'New question?', 4, 'both', Math.round(later / 1000)])
  await nope('gia', 'edit', { ...edit, at: Date.now() + 5 * 60_000 }, 'past')
  await ok('hoa', 'ask', { id, answer: 'me' })
  await ok('gia', 'decide', { id, person: users.hoa, yes: true })
  await nope('gia', 'edit', { ...edit, at: later + day }, 'bad-input')
  await ok('gia', 'edit', { ...edit, at: t.at, seats: 2 })
  await nope('gia', 'edit', { ...edit, seats: 1 }, 'bad-input')
  // A waitlisted guest gets the stool when the host adds one.
  await ok('khanh', 'ask', { id, answer: 'me too' })
  await ok('gia', 'decide', { id, person: users.khanh, yes: true })
  assert.equal((await ok('khanh', 'table', { id })).mine, 'standby')
  await ok('gia', 'edit', { ...edit, seats: 3 })
  t = await ok('khanh', 'table', { id })
  assert.equal(t.mine, 'seated')

  await ok('gia', 'report', { id, person: users.hoa, why: 'rude' })
  // After the meal, someone you reported isn't in your stickers.
  await shift(id, Date.now() - 3 * HOUR)
  assert.deepEqual((await ok('gia', 'table', { id })).toThank, [users.khanh])
  // The report was before the meal, so Hoà also lost the seat.
  assert.deepEqual((await ok('khanh', 'table', { id })).toThank, [users.gia])
  await ok('khanh', 'report', { id, person: users.gia, why: 'After the meal: made me uncomfortable' })
  assert.deepEqual((await ok('khanh', 'table', { id })).toThank, [])
})

test('push notifications for asking, saying no, dropping out and after the meal', async () => {
  for (const n of ['lan', 'minh', 'nga', 'oanh']) {
    await signUp(n)
    await ok(n, 'save', who(n[0].toUpperCase() + n.slice(1)))
    await ok(n, 'push', { token: `ExponentPushToken[${n}0000000000]`, lang: 'en' })
  }
  /** The titles of pushes queued for someone since the test started. */
  const start = (await db.query('select coalesce(max(id), 0) as n from net.http_request_queue')).rows[0].n
  const sent = async (n: string) =>
    (await db.query(`select m->>'title' as t from net.http_request_queue q, jsonb_array_elements(convert_from(q.body, 'utf8')::jsonb) m where q.id > $1 and m->>'to' = $2`, [start, `ExponentPushToken[${n}0000000000]`])).rows.map((r) => r.t)

  const { id } = await ok('lan', 'host', plan({ at: Date.now() + 30 * HOUR, seats: 2 }))
  await ok('minh', 'ask', { id, answer: 'hungry' })
  await ok('nga', 'ask', { id, answer: 'me too' })
  await ok('oanh', 'ask', { id, answer: 'me three' })
  assert.ok((await sent('lan')).includes('Minh asked for a seat at your table'))

  await ok('lan', 'decide', { id, person: users.oanh, yes: false })
  assert.deepEqual(await sent('oanh'), ['Not this time. Plenty of other tables are open'])

  await ok('lan', 'decide', { id, person: users.minh, yes: true })
  await ok('minh', 'leave', { id })
  assert.ok((await sent('lan')).includes('Minh can’t make it anymore'))
  // Nga takes the stool Minh left, then the meal happens.
  await ok('lan', 'decide', { id, person: users.nga, yes: true })

  await shift(id, Date.now() - 4 * HOUR)
  await db.query('select public.remind()')
  await db.query('select public.remind()')
  assert.deepEqual((await sent('nga')).filter((t) => t.startsWith('How was')), ['How was it? Hand out stickers and post your photo'])
})

test('a table nobody joined closes an hour before, and tags say so in the push', async () => {
  for (const n of ['pam', 'quy', 'ron', 'siu']) {
    await signUp(n)
    await ok(n, 'save', who(n[0].toUpperCase() + n.slice(1), { username: `zz${n}` }))
    await ok(n, 'push', { token: `ExponentPushToken[${n}0000000000]`, lang: 'en' })
  }
  const start = (await db.query('select coalesce(max(id), 0) as n from net.http_request_queue')).rows[0].n
  const sent = async (n: string) =>
    (await db.query(`select m->>'title' as t, m->>'body' as b from net.http_request_queue q, jsonb_array_elements(convert_from(q.body, 'utf8')::jsonb) m where q.id > $1 and m->>'to' = $2`, [start, `ExponentPushToken[${n}0000000000]`])).rows
  const there = async (id: string) => (await db.query('select 1 from meals where id = $1', [id])).rowCount === 1
  const near = async (id: string) => {
    await shift(id, Date.now() + 59 * 60_000)
    await db.query('update meals set quick = false where id = $1', [id])
  }
  const empty = (await ok('pam', 'host', plan())).id
  const joined = (await ok('quy', 'host', plan())).id
  await ok('siu', 'ask', { id: empty, answer: 'hi' })
  for (const n of ['ron', 'siu']) { await ok(n, 'ask', { id: joined, answer: 'hi' }); await ok('quy', 'decide', { id: joined, person: users[n], yes: true }) }
  await db.query('select public.close_empty_tables()')
  assert.ok(await there(empty))
  for (const id of [empty, joined]) await near(id)
  // Planned just now for half an hour from now: only friends can come, so it waits for them.
  await signUp('tod'); await ok('tod', 'save', who('Tod'))
  const quick = (await ok('tod', 'host', plan({ at: Date.now() + HOUR / 2 }))).id
  await db.query('select public.close_empty_tables()')
  assert.deepEqual([await there(empty), await there(joined), await there(quick)], [false, true, true])
  const pam = await ok('pam', 'me')
  assert.deepEqual([pam.notices.map((x: { host: string; reason: string }) => [x.host, x.reason]), pam.standing, pam.lateCancels], [[['Scooch', 'too-few']], 'ok', 0])
  assert.deepEqual((await sent('pam')).at(-1), { t: 'Nobody joined, so your table was called off', b: plan().title })
  assert.equal((await ok('quy', 'me')).notices.length, 0)

  await ok('quy', 'say', { id: joined, text: 'hey @zzron, bring cash' })
  assert.deepEqual((await sent('ron')).at(-1), { t: `Quy tagged you · ${plan().title}`, b: 'hey @Ron, bring cash' })
  assert.deepEqual((await sent('siu')).at(-1), { t: `Quy · ${plan().title}`, b: 'hey @Ron, bring cash' })
  await ok('quy', 'say', { id: joined, text: 'a@zzron and @zzronny' })
  assert.deepEqual((await sent('ron')).at(-1), { t: `Quy · ${plan().title}`, b: 'a@zzron and @zzronny' })
})

test('the host ends the meal early', async () => {
  for (const n of ['tam', 'uyen']) {
    await signUp(n)
    await ok(n, 'save', who(n[0].toUpperCase() + n.slice(1)))
    await ok(n, 'push', { token: `ExponentPushToken[${n}0000000000]`, lang: 'en' })
  }
  const start = (await db.query('select coalesce(max(id), 0) as n from net.http_request_queue')).rows[0].n
  const { id } = await ok('tam', 'host', plan({ at: Date.now() + 10 * HOUR }))
  await ok('uyen', 'ask', { id, answer: 'hungry' })
  await ok('tam', 'decide', { id, person: users.uyen, yes: true })
  await nope('tam', 'end', { id }, 'past')
  const planned = Date.now() - 30 * 60_000
  await shift(id, planned)
  await nope('uyen', 'end', { id }, 'not-yours')
  await ok('tam', 'end', { id })
  const t = await ok('uyen', 'table', { id })
  assert.equal(t.over, true)
  assert.equal(t.ended, true)
  assert.ok(Math.abs(t.at - planned) < 1000)
  assert.ok(Math.abs(t.ends - (await dbNow())) < 1000)
  assert.deepEqual(t.toThank, [users.tam])
  const pushed = (await db.query(`select m->>'title' as t from net.http_request_queue q, jsonb_array_elements(convert_from(q.body, 'utf8')::jsonb) m where q.id > $1 and m->>'to' = $2`, [start, 'ExponentPushToken[uyen0000000000]'])).rows.map((r: { t: string }) => r.t)
  assert.ok(pushed.includes('That’s a wrap! Hand out stickers to the table'))
  await nope('tam', 'end', { id }, 'past')
})

test('the host says how long the meal is', async () => {
  for (const n of ['long', 'mai']) {
    await signUp(n)
    await ok(n, 'save', who(n[0].toUpperCase() + n.slice(1)))
  }
  await nope('long', 'host', plan({ at: Date.now() + 10 * HOUR, mins: 45 }), 'bad-input')
  const { id } = await ok('long', 'host', plan({ at: Date.now() + 10 * HOUR, mins: 180 }))
  const edit = { id, title: 'Phở', question: 'Why?', seats: 4, lang: 'vi' }
  await nope('mai', 'edit', { ...edit, mins: 60 }, 'not-yours')
  await ok('long', 'edit', { ...edit, mins: 90 })
  assert.equal((await ok('long', 'table', { id })).mins, 90)
  await ok('long', 'edit', { ...edit, mins: 180 })
  await ok('mai', 'ask', { id, answer: 'hungry' })
  await ok('long', 'decide', { id, person: users.mai, yes: true })
  await nope('long', 'edit', { ...edit, mins: 60 }, 'bad-input')
  // Past two hours but not three: still going.
  await shift(id, Date.now() - 2.5 * HOUR)
  let t = await ok('mai', 'table', { id })
  assert.deepEqual([t.over, t.ends - t.at], [false, 3 * HOUR])
  await nope('mai', 'thank', { id, person: users.long, sticker: 'joy' }, 'bad-input')
  await ok('long', 'end', { id })
  t = await ok('mai', 'table', { id })
  assert.equal(t.over, true)
  assert.ok(Math.abs(t.ends - (await dbNow())) < 1000)
  await ok('mai', 'thank', { id, person: users.long, sticker: 'joy' })
  // Nothing still counts on the old fixed two hours, apart from the reminders before a meal.
  const left = (await db.query(`select proname from pg_proc where pronamespace = 'public'::regnamespace and prosrc ~ 'interval ''(2|26) hours''' and prosrc !~ 'reminded_soon'`)).rows
  assert.deepEqual(left, [])
  const remind = (await db.query(`select prosrc from pg_proc where pronamespace = 'public'::regnamespace and prosrc ~ 'reminded_soon'`)).rows.map((r: { prosrc: string }) => r.prosrc).join('')
  assert.doesNotMatch(remind, /- interval '2 hours'/)
})

test('checking in and the table album', async () => {
  for (const n of ['phuong', 'quan', 'son']) {
    await signUp(n)
    await ok(n, 'save', who(n[0].toUpperCase() + n.slice(1)))
  }
  const { id } = await ok('phuong', 'host', plan({ at: Date.now() + 10 * HOUR, seats: 3 }))
  await ok('quan', 'ask', { id, answer: 'hungry' })
  await ok('phuong', 'decide', { id, person: users.quan, yes: true })
  await nope('quan', 'here', { id }, 'past')
  await shift(id, Date.now() + 70 * 60_000)
  await nope('quan', 'here', { id }, 'past')
  await shift(id, Date.now() + 50 * 60_000)
  await ok('quan', 'here', { id })
  await nope('son', 'here', { id }, 'not-yours')
  assert.deepEqual((await ok('phuong', 'table', { id })).arrived, [users.quan])
  assert.deepEqual((await ok('son', 'table', { id })).arrived, [])

  await nope('quan', 'add_photos', { id, photos: [`${users.quan}/a.jpg`] }, 'past')
  await shift(id, Date.now() - 30 * 60_000)
  await nope('quan', 'add_photos', { id, photos: [`${users.phuong}/a.jpg`] }, 'bad-input')
  const { ids } = await ok('quan', 'add_photos', { id, photos: [`${users.quan}/a.jpg`, `${users.quan}/b.jpg`] })
  await nope('quan', 'add_photos', { id, photos: Array.from({ length: 11 }, (_, i) => `${users.quan}/${i}.jpg`) }, 'too-many')
  await nope('son', 'add_photos', { id, photos: [`${users.son}/a.jpg`] }, 'not-yours')
  assert.deepEqual((await ok('phuong', 'table', { id })).album.map((x: { photo: string }) => x.photo), [`${users.quan}/a.jpg`, `${users.quan}/b.jpg`])
  assert.deepEqual((await ok('son', 'table', { id })).album, [])
  // People at the table can open the photos; others can't.
  const see = async (n: string, path: string) =>
    (await db.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true); `, [JSON.stringify({ sub: users[n], role: 'authenticated' })]),
    (await db.query('select public.can_see_photo($1) as ok', [path]).finally(() => db.query('reset role'))).rows[0].ok)
  assert.equal(await see('phuong', `${users.quan}/a.jpg`), true)
  assert.equal(await see('son', `${users.quan}/a.jpg`), false)
  await ok('phuong', 'unphoto', { id, photo: ids[0] })
  await nope('quan', 'unphoto', { id, photo: ids[0] }, 'gone')
  assert.equal((await ok('quan', 'table', { id })).album.length, 1)

  await shift(id, Date.now() - 3 * HOUR)
  await nope('phuong', 'thank', { id, person: users.quan, sticker: 'absent' }, 'bad-input')
  await ok('phuong', 'thank', { id, person: users.quan, sticker: 'joy' })
})

test('two meals a day four hours apart, requests that run out, and a host calling off with a reason', async () => {
  for (const n of ['vy', 'xuan', 'yen']) { await signUp(n); await ok(n, 'save', who(n[0].toUpperCase() + n.slice(1))) }
  for (const n of ['vy', 'xuan', 'yen']) await ok(n, 'push', { token: `ExponentPushToken[${n}0000000000]`, lang: 'en' })
  const queued = async (n: string, from: number) =>
    (await db.query(`select m->>'title' as t from net.http_request_queue q, jsonb_array_elements(convert_from(q.body, 'utf8')::jsonb) m where q.id > $1 and m->>'to' = $2`, [from, `ExponentPushToken[${n}0000000000]`])).rows.map((r: { t: string }) => r.t)
  const mark = async () => (await db.query('select coalesce(max(id), 0) as n from net.http_request_queue')).rows[0].n
  // Ten days out, at 9:00 Vietnam time.
  const d = new Date(Date.now() + 10 * 24 * HOUR)
  const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 2)
  const a = await ok('vy', 'host', plan({ at: day, vibe: 'romantic' }))
  assert.equal((await ok('xuan', 'table', { id: a.id })).vibe, 'romantic')
  await nope('vy', 'host', plan({ at: day + 3 * HOUR, vibe: 'romantic' }), 'clash')
  await nope('vy', 'host', plan({ at: day + 5 * HOUR, vibe: 'spicy' }), 'bad-input')
  await ok('vy', 'host', plan({ at: day + 4 * HOUR }))
  await nope('vy', 'host', plan({ at: day + 9 * HOUR }), 'day-full')
  const r = await ok('vy', 'repeat', { id: a.id })
  assert.equal((await ok('vy', 'table', { id: r.id })).vibe, 'romantic')

  // An alert hears about a matching table.
  await ok('yen', 'alert', { city: 'Sài Gòn', dishes: ['lau'], areas: [] })
  let from = await mark()
  const hotpot = await ok('xuan', 'host', plan({ dish: 'lau', at: Date.now() + 50 * HOUR }))
  await ok('xuan', 'host', plan({ dish: 'pho', at: Date.now() + 60 * HOUR }))
  assert.deepEqual(await queued('yen', from), ['A table you’d like just opened'])
  assert.deepEqual((await ok('yen', 'me')).alertTables, [hotpot.id])
  await ok('yen', 'alert', {})
  assert.equal((await ok('yen', 'me')).alert, null)

  // A request runs out after a day without an answer.
  await ok('yen', 'ask', { id: hotpot.id, answer: 'hotpot!' })
  assert.ok((await ok('yen', 'table', { id: hotpot.id })).expires > Date.now())
  await db.query(`update public.asks set at = now() - interval '25 hours' where meal = $1`, [hotpot.id])
  assert.equal((await ok('yen', 'table', { id: hotpot.id })).mine, 'expired')
  assert.equal((await ok('xuan', 'table', { id: hotpot.id })).asks.length, 0)
  await nope('xuan', 'decide', { id: hotpot.id, person: users.yen, yes: true }, 'past')
  from = await mark()
  await db.query('select public.remind()')
  assert.deepEqual(await queued('yen', from), ['Your request ran out. The host didn’t answer in time'])
  await ok('yen', 'ask', { id: hotpot.id, answer: 'still keen' })
  await ok('xuan', 'decide', { id: hotpot.id, person: users.yen, yes: true })
  await ok('vy', 'ask', { id: hotpot.id, answer: 'me too' })

  // The host calls it off: everyone there hears why, and a day out it is no pause.
  from = await mark()
  await nope('xuan', 'leave', { id: hotpot.id, reason: 'nap' }, 'bad-input')
  await ok('xuan', 'leave', { id: hotpot.id, reason: 'sick', note: 'so sorry' })
  for (const n of ['yen', 'vy']) {
    assert.deepEqual((await ok(n, 'me')).notices.map((x: { reason: string; note: string; host: string }) => [x.reason, x.note, x.host]), [['sick', 'so sorry', 'Xuan']])
    assert.deepEqual(await queued(n, from), ['This table was called off: the host is unwell'])
  }
  assert.equal((await ok('xuan', 'me')).standing, 'ok')
  await ok('yen', 'seen')
  assert.deepEqual((await ok('yen', 'me')).notices, [])
})

test('feedback after the meal, and replies under posts with @mentions', async () => {
  for (const n of ['zen', 'ai', 'bo']) { await signUp(n); await ok(n, 'save', who(n[0].toUpperCase() + n.slice(1))) }
  for (const n of ['zen', 'ai', 'bo']) await ok(n, 'push', { token: `ExponentPushToken[${n}0000000000]`, lang: 'en' })
  const meal = await pastMeal('zen', 'ai', 3)
  await nope('bo', 'feedback', { id: meal, person: users.zen, notes: ['welcoming'] }, 'not-yours')
  await nope('ai', 'feedback', { id: meal, person: users.zen, notes: [] }, 'bad-input')
  await ok('ai', 'feedback', { id: meal, person: users.zen, notes: ['welcoming', 'fun'], text: 'Lovely host' })
  await nope('ai', 'feedback', { id: meal, person: users.zen, notes: ['too-loud'] }, 'bad-input')
  await ok('zen', 'feedback', { id: meal, person: users.ai, notes: ['on-time'] })
  assert.deepEqual((await ok('zen', 'me')).feedback, { notes: { welcoming: 1 }, lines: ['Lovely host'] })
  assert.ok(!JSON.stringify(await ok('zen', 'table', { id: meal })).includes('Lovely host'))

  const { id: story } = await during(meal, () => ok('ai', 'post', { id: meal, photo: `${users.ai}/a.jpg`, caption: 'phở!' }))
  const from = (await db.query('select coalesce(max(id), 0) as n from net.http_request_queue')).rows[0].n
  await ok('bo', 'reply', { story, text: '@zen looks amazing', mentions: [users.zen, users.bo] })
  const titles = async (n: string) =>
    (await db.query(`select m->>'title' as t from net.http_request_queue q, jsonb_array_elements(convert_from(q.body, 'utf8')::jsonb) m where q.id > $1 and m->>'to' = $2`, [from, `ExponentPushToken[${n}0000000000]`])).rows.map((r: { t: string }) => r.t)
  assert.deepEqual(await titles('zen'), ['Bo mentioned you'])
  assert.deepEqual(await titles('ai'), ['Bo replied to your post'])
  const th = await ok('zen', 'thread', { story })
  assert.deepEqual(th.replies.map((x: { text: string; mine: boolean }) => [x.text, x.mine]), [['@zen looks amazing', false]])
  assert.deepEqual(th.people.map((x: { id: string }) => x.id).sort(), [users.ai, users.bo].sort())
  assert.equal((await ok('zen', 'stories', { city: 'Sài Gòn' })).find((x: { id: string }) => x.id === story).replies, 1)
  const reply = th.replies[0].id
  await ok('zen', 'reactReply', { story, reply, reaction: 'fire' })
  await ok('zen', 'reactReply', { story, reply, reaction: 'lol' })
  await ok('ai', 'reactReply', { story, reply, reaction: 'lol' })
  await nope('zen', 'reactReply', { story, reply, reaction: 'nah' }, 'bad-input')
  await nope('zen', 'reactReply', { story, reply: story, reaction: 'lol' }, 'gone')
  assert.deepEqual(await titles('bo'), ['Zen liked your comment'])
  const one = async () => (await ok('zen', 'thread', { story })).replies[0]
  assert.deepEqual([(await one()).reactions, (await one()).reacted], [{ lol: 2 }, 'lol'])
  await ok('zen', 'reactReply', { story, reply, reaction: null })
  assert.deepEqual([(await one()).reactions, (await one()).reacted], [{ lol: 1 }, null])
  await nope('zen', 'unreply', { story, reply: th.replies[0].id }, 'not-yours')
  await ok('ai', 'unreply', { story, reply: th.replies[0].id })
  assert.equal((await ok('zen', 'thread', { story })).replies.length, 0)
})

test('usernames: unique, from the name until picked, and on every person', async () => {
  for (const n of ['cam1', 'cam2']) { await signUp(n); await ok(n, 'save', who('Cẩm')) }
  const [a, b] = [(await ok('cam1', 'me')).username, (await ok('cam2', 'me')).username]
  assert.equal(a, 'cam')
  assert.equal(b, 'cam2')
  await signUp('cam3')
  await nope('cam3', 'save', who('Cẩm', { username: 'cam' }), 'taken')
  await nope('cam3', 'save', who('Cẩm', { username: 'no way' }), 'bad-input')
  await ok('cam3', 'save', who('Cẩm', { username: 'Cam.HN' }))
  // Name, username and birth year are settled once you've joined; the rest can change.
  await nope('cam3', 'save', who('Cẩm', { username: 'cam.new' }), 'bad-input')
  await nope('cam3', 'save', who('Cẩm Tú'), 'bad-input')
  await nope('cam3', 'save', who('Cẩm', { birthYear: 1990 }), 'bad-input')
  await ok('cam3', 'save', who('Cẩm', { username: 'cam.hn', mascot: 'fox' }))
  assert.deepEqual([(await ok('cam3', 'me')).username, (await ok('cam3', 'me')).mascot], ['cam.hn', 'fox'])
  assert.deepEqual([(await ok('cam1', 'name_free', { username: 'cam.hn' })).free, (await ok('cam1', 'name_free', { username: 'cam.sg' })).free], [false, true])
  const meal = await pastMeal('cam1', 'cam3', 3)
  assert.deepEqual((await ok('cam1', 'table', { id: meal })).people.map((p: { username: string }) => p.username).sort(), ['cam', 'cam.hn'])
})

test('email codes: a sensible address, not too often, five tries, then proved', async () => {
  await signUp('eli'); await ok('eli', 'save', who('Eli'))
  await signUp('fin'); await ok('fin', 'save', who('Fin'))
  const start = async (n: string, addr: string, hash: string) => {
    await db.query('savepoint e')
    try {
      const r = (await db.query('select public.email_code_start($1, $2, $3) as r', [users[n], addr, hash])).rows[0].r
      await db.query('release savepoint e')
      return r
    } catch (e) {
      await db.query('rollback to savepoint e')
      return { problem: (e as Error).message }
    }
  }
  const check = async (n: string, hash: string) => (await db.query('select public.email_code_check($1, $2) as r', [users[n], hash])).rows[0].r
  assert.equal((await start('eli', 'not an email', 'h')).problem, 'bad-input')
  assert.deepEqual(await start('eli', ' Eli@Example.com ', 'h1'), { email: 'eli@example.com', name: 'Eli' })
  assert.equal((await start('eli', 'eli@example.com', 'h2')).problem, 'too-fast')
  assert.deepEqual(await check('eli', 'nope'), { problem: 'wrong-code', left: 4 })
  const done = await check('eli', 'h1')
  assert.deepEqual([done.email, done.welcome], ['eli@example.com', true])
  assert.equal((await ok('eli', 'me')).email, 'eli@example.com')
  assert.equal((await start('fin', 'eli@example.com', 'x')).problem, 'taken')
  // Five wrong tries and the code is spent.
  await start('fin', 'fin@example.com', 'right')
  for (let i = 0; i < 5; i++) await check('fin', 'wrong')
  assert.deepEqual(await check('fin', 'right'), { problem: 'code-expired' })
  // Nobody signed in can call these.
  assert.equal((await as('fin', 'email_code_start', {}))?.problem?.includes('does not exist') || (await as('fin', 'email_code_start', {}))?.problem?.includes('permission'), true)
})

test('search: #hashtags without accents, @usernames, and the top tags', async () => {
  for (const n of ['gia', 'hai']) { await signUp(n); await ok(n, 'save', who(n === 'gia' ? 'Gia' : 'Hải')) }
  const meal = await pastMeal('gia', 'hai', 2)
  await during(meal, () => ok('gia', 'post', { id: meal, photo: `${users.gia}/a.jpg`, caption: 'Best #phởbò and #saigon nights' }))
  await during(meal, () => ok('hai', 'post', { id: meal, photo: `${users.hai}/b.jpg`, caption: 'Late #phobo, again' }))
  // The live database has posts of its own, so only these two people's are counted.
  const ours = async (city: string, q: string) => (await ok('gia', 'search', { city, q })).posts.filter((x: { author: { id: string } }) => [users.gia, users.hai].includes(x.author.id)).length
  const top = await ok('gia', 'search', { city: 'Sài Gòn', q: '' })
  assert.deepEqual(top.posts, [])
  const counted = top.tags.map((x: { posts: number }) => x.posts)
  assert.ok(counted.length > 0 && counted.every((n: number) => n >= 1))
  assert.deepEqual(counted, [...counted].sort((a, b) => b - a))
  assert.equal(await ours('Sài Gòn', '#phobo'), 2)
  assert.equal(await ours('Sài Gòn', '#saigon'), 1)
  assert.equal(await ours('Sài Gòn', '#pho'), 2)
  const at = await ok('gia', 'search', { city: 'Sài Gòn', q: '@hai' })
  assert.ok(at.people.some((p: { username: string }) => p.username === 'hai'))
  assert.ok(at.posts.every((x: { author: { username: string } }) => x.author.username.startsWith('hai')))
  assert.ok((await ok('gia', 'search', { city: 'Sài Gòn', q: 'hai' })).people.some((p: { username: string }) => p.username === 'hai'))
  assert.equal(await ours('Hà Nội', '#phobo'), 0)
  // A dish finds every post from its tables, whatever was written.
  const { dish } = await ok('gia', 'table', { id: meal })
  const eaten = (await ok('gia', 'search', { city: 'Sài Gòn', q: 'x', dish })).posts as { table: { dish: string }; author: { id: string } }[]
  assert.ok(eaten.every((x) => x.table.dish === dish) && eaten.some((x) => x.author.id === users.gia))
})

test('signing in with an email: the profile starts with it confirmed, and one welcome', async () => {
  await signUp('ivy')
  await db.query(`update auth.users set email = 'Ivy@Example.com', email_confirmed_at = now() where id = $1`, [users.ivy])
  await ok('ivy', 'save', who('Ivy'))
  assert.equal((await ok('ivy', 'me')).email, 'ivy@example.com')
  const due = async () => (await db.query('select public.email_welcome_due($1) as r', [users.ivy])).rows[0].r
  assert.equal((await due()).email, 'ivy@example.com')
  assert.equal(await due(), null)
  // Someone else already using that address keeps it; the newcomer starts without one.
  await signUp('jo')
  await db.query(`update auth.users set email = 'ivy@example.com', email_confirmed_at = now() where id = $1`, [users.jo])
  await ok('jo', 'save', who('Jo'))
  assert.equal((await ok('jo', 'me')).email ?? null, null)
})

test('calling off: no penalty without guests, and people turned down hear nothing', async () => {
  for (const n of ['ken', 'lee', 'moe']) { await signUp(n); await ok(n, 'save', who(n)) }
  const { id } = await ok('ken', 'host', plan())
  for (const n of ['lee', 'moe']) await ok(n, 'ask', { id, answer: 'hi' })
  await ok('ken', 'decide', { id, person: users.moe, yes: false })
  await ok('ken', 'leave', { id })
  const ken = await ok('ken', 'me')
  assert.deepEqual([ken.standing, ken.lateCancels], ['ok', 0])
  assert.equal((await ok('lee', 'me')).notices.length, 1)
  assert.equal((await ok('moe', 'me')).notices.length, 0)
})

test('a host who deletes their account tells the guests, and hands nobody their powers', async () => {
  for (const n of ['nam', 'oan', 'pia']) { await signUp(n); await ok(n, 'save', who(n)) }
  const ahead = (await ok('nam', 'host', plan({ at: Date.now() + 30 * HOUR }))).id
  const now = (await ok('nam', 'host', plan())).id
  for (const id of [ahead, now])
    for (const n of ['oan', 'pia']) { await ok(n, 'ask', { id, answer: 'hi' }); await ok('nam', 'decide', { id, person: users[n], yes: true }) }
  await shift(now, Date.now() - 10 * 60_000)
  await ok('nam', 'forget')
  assert.equal((await ok('oan', 'me')).notices.length, 1)
  await nope('oan', 'end', { id: now }, 'not-yours')
  await nope('oan', 'here', { id: now, person: users.pia }, 'not-yours')
  await ok('oan', 'here', { id: now })
})

test('someone banned can’t come back with the same email', async () => {
  await signUp('quy')
  await db.query(`update auth.users set phone = null, email = 'quy@example.com', email_confirmed_at = now() where id = $1`, [users.quy])
  await ok('quy', 'save', who('Quy'))
  await db.query(`select public.close_account($1, 'test')`, [users.quy])
  await ok('quy', 'forget')
  await signUp('quy')
  await db.query(`update auth.users set phone = null, email = 'quy@example.com', email_confirmed_at = now() where id = $1`, [users.quy])
  await nope('quy', 'save', who('Quy'), 'banned')
})

test('a background location update never starts sharing again', async () => {
  for (const n of ['rin', 'sam']) { await signUp(n); await ok(n, 'save', who(n)) }
  const { id } = await ok('rin', 'host', plan())
  await ok('sam', 'ask', { id, answer: 'hi' })
  await ok('rin', 'decide', { id, person: users.sam, yes: true })
  await shift(id, Date.now() + 30 * 60_000)
  const at = { id, lat: 10.79, lng: 106.69 }
  await ok('rin', 'spot', { ...at, keep: true })
  assert.equal((await ok('rin', 'table', { id })).sharing, false)
  await ok('rin', 'spot', at)
  await ok('rin', 'spot', { ...at, keep: true })
  assert.equal((await ok('rin', 'table', { id })).sharing, true)
})

test('skipping someone’s sticker stops the asking, and counts for nothing', async () => {
  for (const n of ['nga', 'phu']) {
    await signUp(n)
    await ok(n, 'save', who(n === 'nga' ? 'Nga' : 'Phú'))
  }
  const { rows } = await db.query(
    `insert into public.meals (host, dish, title, city, area, place, address, at, seats, pay, amount, question)
     values ($1, 'pho', 'Past', 'Sài Gòn', 'Tân Định', 'Q', '1 Street', now() - interval '1 day', 2, 'each', 50000, 'Q?') returning id`, [users.nga])
  const id = rows[0].id
  await db.query('insert into public.seats (meal, person) values ($1, $2), ($1, $3)', [id, users.nga, users.phu])
  assert.deepEqual((await ok('nga', 'table', { id })).toThank, [users.phu])
  await nope('an', 'skip_thank', { id, person: users.phu }, 'bad-input')
  await ok('nga', 'skip_thank', { id, person: users.phu })
  assert.deepEqual((await ok('nga', 'table', { id })).toThank, [])
  assert.deepEqual((await ok('phu', 'table', { id })).toThank, [users.nga])
  const phu = await ok('phu', 'me')
  assert.deepEqual([phu.meals, phu.absent, phu.stickers], [1, 0, {}])
  await nope('nga', 'skip_thank', { id, person: users.phu }, 'bad-input')
})

test('everyone has a ward behind their profile, and can pick another', async () => {
  await signUp('canh')
  await ok('canh', 'save', { ...who('Cảnh'), city: 'Đà Nẵng' })
  assert.ok((areas['Đà Nẵng'] as readonly string[]).includes((await ok('canh', 'me')).scene))
  for (const area of Object.values(areas).flat()) await ok('canh', 'scene', { area })
  assert.equal((await ok('canh', 'me')).scene, 'Thanh Khê')
  await nope('canh', 'scene', { area: 'Sài Gòn' }, 'bad-input')
})

test('trying more dishes unlocks a signature dish, and hosting meals more open tables', async () => {
  for (const n of ['sen', 'tho']) {
    await signUp(n)
    await ok(n, 'save', who(n === 'sen' ? 'Sen' : 'Thọ'))
  }
  const day = 24 * HOUR
  const menu = ['pho', 'comtam', 'lau', 'oc', 'chay', 'che', 'caphe']
  const eat = async (from: number, to: number, host = users.tho) => {
    for (let i = from; i < to; i++) {
      const { rows } = await db.query(
        `insert into public.meals (host, dish, title, city, area, place, address, at, seats, pay, amount, question)
         values ($1, $2, 'Past', 'Sài Gòn', 'Tân Định', 'Q', '1 Street', now() - make_interval(days => $3), 2, 'each', 50000, 'Q?') returning id`, [host, menu[i], i + 2])
      await db.query('insert into public.seats (meal, person) values ($1, $2), ($1, $3)', [rows[0].id, users.sen, users.tho])
    }
  }
  await eat(0, 2)
  await nope('sen', 'signature', { dish: 'pho' }, 'bad-input')
  await eat(2, 3)
  assert.equal((await ok('sen', 'me')).tasted, 3)
  await nope('sen', 'signature', { dish: 'che' }, 'bad-input')
  await nope('sen', 'signature', {}, 'bad-input')
  await ok('sen', 'signature', { dish: 'pho' })
  const { id } = await ok('sen', 'host', plan({ at: Date.now() + 10 * day }))
  assert.equal((await ok('tho', 'table', { id })).host.signature, 'pho')
  await ok('sen', 'signature', { dish: null })
  assert.equal((await ok('sen', 'me')).signature, null)
  for (let i = 1; i < 5; i++) await ok('sen', 'host', plan({ at: Date.now() + (10 + i) * day }))
  await eat(3, 7)
  await nope('sen', 'host', plan({ at: Date.now() + 20 * day }), 'too-many')
  await eat(0, 5, users.sen)
  for (let i = 5; i < 8; i++) await ok('sen', 'host', plan({ at: Date.now() + (10 + i) * day }))
  await nope('sen', 'host', plan({ at: Date.now() + 20 * day }), 'too-many')
})

test('pinned badges are earned ones, counted the way the app counts them', async () => {
  for (const n of ['uyen', 'viet']) {
    await signUp(n)
    await ok(n, 'save', who(n === 'uyen' ? 'Uyên' : 'Việt'))
  }
  await nope('uyen', 'pins', { ids: ['host'] }, 'bad-input')
  const menu = ['pho', 'che', 'trasua', 'caphe', 'oc']
  for (const [i, dish] of menu.entries()) {
    // Seven in the morning in Vietnam, so the hours are checked too.
    const { rows } = await db.query(
      `insert into public.meals (host, dish, title, city, area, place, address, at, seats, pay, amount, question, lang)
       values ($1, $2, 'Past', 'Sài Gòn', $3, 'Q', '1 Street', ((current_date - $4::int) + time '07:00') at time zone 'Asia/Ho_Chi_Minh', 2, 'each', 50000, 'Q?', 'both') returning id`,
      [users.uyen, dish, ['Bến Thành', 'Tân Định', 'An Khánh'][i % 3], i + 2])
    await db.query('insert into public.seats (meal, person) values ($1, $2), ($1, $3)', [rows[0].id, users.uyen, users.viet])
    await db.query(`insert into public.thanks (meal, by, whom, sticker) values ($1, $2, $3, 'heart')`, [rows[0].id, users.viet, users.uyen])
  }
  const mine = await ok('uyen', 'me')
  const { rows } = await db.query('select public.badge_levels($1) as r', [users.uyen])
  assert.deepEqual(rows[0].r, badgeLevels({ ...mine, friends: mine.friends.length }))
  assert.deepEqual([rows[0].r.host, rows[0].r.early, rows[0].r.dawn, rows[0].r.sweet, rows[0].r.reliable], [2, 2, 1, 1, 1])
  // Nothing chosen yet, so the best ones show by themselves.
  assert.deepEqual(mine.pins, [{ id: 'swap', level: 2 }, { id: 'early', level: 2 }, { id: 'host', level: 2 }])
  await ok('uyen', 'pins', { ids: ['reliable', 'host'] })
  const { id } = await ok('uyen', 'host', plan({ at: Date.now() + 200 * HOUR }))
  assert.deepEqual((await ok('viet', 'table', { id })).host.pins, [{ id: 'reliable', level: 1 }, { id: 'host', level: 2 }])
  await nope('uyen', 'pins', { ids: ['night'] }, 'bad-input')
  await nope('uyen', 'pins', { ids: ['nothing'] }, 'bad-input')
  await nope('uyen', 'pins', { ids: ['host', 'host'] }, 'bad-input')
  await nope('uyen', 'pins', { ids: ['host', 'early', 'dawn', 'sweet'] }, 'bad-input')
  await db.query('update public.profiles set cancels = 1 where id = $1', [users.uyen])
  assert.deepEqual((await ok('uyen', 'me')).pins, [{ id: 'host', level: 2 }])
  await ok('uyen', 'pins', { ids: [] })
  const bare = await ok('uyen', 'me')
  assert.deepEqual(bare.pins, [])
  // Every badge earned, best first, in the order the app puts them.
  const now = badgeLevels({ ...bare, friends: bare.friends.length })
  assert.deepEqual(bare.earned, [...badgeIds].reverse().filter((b) => now[b] > 0).sort((a, b) => now[b] - now[a]).map((id) => ({ id, level: now[id] })))
})
