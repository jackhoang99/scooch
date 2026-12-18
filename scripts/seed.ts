/**
 * Stocks the live database with test people, Sài Gòn tables and last week's
 * meals with photos, so the app has something to show while we test.
 * Everything goes in through the app's own rules (act_* functions), as each
 * person, the same way the app would do it.
 *
 *   node --env-file=.env scripts/seed.ts           add the test people and tables
 *   node --env-file=.env scripts/seed.ts --remove  take every one of them out again (do this before launch)
 *   node --env-file=.env scripts/seed.ts --dry     try it all, then roll back and leave nothing behind
 *   node --env-file=.env scripts/seed.ts --posts   add more Explore posts (hashtags, @mentions, likes, replies) by the test people already there
 *                                                  (add --dry to try it and roll back)
 *
 * (Not npm scripts: package.json scripts count towards the app's native fingerprint.)
 *
 * Every test person is tagged scooch_seed in auth.users, so removing them is exact:
 * their tables, seats, asks, messages and stories go with them.
 * Needs SUPABASE_DB_PASSWORD in .env.
 */
import { randomUUID } from 'node:crypto'
import pg from 'pg'
import { mbtis, signs, PAIRS } from '../shared/core.ts'
import { demoPlace, demoPlaceId } from '../src/demoPlaces.ts'
import { sampleData } from '../src/demo.ts'

const { people, seeds, memories, samplePrompts, homes, jobs } = sampleData
const ref = 'dqdnetkmeqokfjeilazd'
const HOUR = 3600_000
const TAG = `raw_app_meta_data->>'scooch_seed' = 'true'`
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

const ids: Record<string, string> = {}
const problems: string[] = []

/** Do something as one of the test people, the way the app does. */
const as = async (who: string, action: string, args: unknown) => {
  await db.query('savepoint a')
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)`, [JSON.stringify({ sub: ids[who], role: 'authenticated' })])
    const { rows } = await db.query(`select public.act_${action}($1::jsonb) as r`, [JSON.stringify(args)])
    await db.query('reset role')
    await db.query('release savepoint a')
    return rows[0].r
  } catch (e) {
    await db.query('rollback to savepoint a')
    await db.query('reset role')
    problems.push(`${who} ${action}: ${(e as Error).message}`)
    return null
  }
}

/** Ask for a stool. The rule returns nothing when it works, so success is "no problem was added". */
const asked = async (guest: string, id: string) => {
  const before = problems.length
  await as(guest, 'ask', { id, answer: 'Cho mình ngồi ké với!', plus: null })
  return problems.length === before
}

/** More of last week's meals than the demo has, so Explore has plenty to scroll. */
const moreMemories: typeof memories = [
  ['pho', 'Phở sáng chủ nhật', 'Sunday morning phở', ['khoa', 'an', 'trang'], 'Tô phở đầu tiên của tuần, nước dùng trong veo', 'First phở of the week, the broth was perfect'],
  ['comtam', 'Cơm tấm trưa với dân văn phòng', 'Office-lunch broken rice', ['minh', 'quynh', 'kiet', 'yen'], 'Sườn nướng than thơm cả con hẻm', 'The charcoal pork smelled up the whole alley'],
  ['bundau', 'Bún đậu và chuyện đổi nghề', 'Tofu noodles and career changes', ['linh', 'phuc', 'hoa'], 'Ba người, ba lần đổi nghề, một mẹt bún đậu', 'Three people, three career changes, one big tray'],
  ['nuong', 'Đồ nướng cuối tuần', 'Weekend grill', ['long', 'dat', 'son', 'nhi'], 'Nướng tới khuya, không ai muốn về', 'Grilled until late, nobody wanted to leave'],
  ['trasua', 'Trà sữa và Ma Sói', 'Bubble tea and Werewolf', ['an', 'trang', 'kiet', 'lan'], 'Mình làm sói và thua sau 2 vòng 😅', 'I was the werewolf and lost in two rounds'],
  ['haisan', 'Hải sản Thủ Đức', 'Seafood in Thủ Đức', ['phuc', 'long', 'hoa'], 'Ghẹ rang me ngon xỉu', 'The tamarind crab was unreal'],
  ['xien', 'Xiên que vỉa hè', 'Street skewers', ['dat', 'tam', 'yen'], 'Ngồi ghế nhựa, ăn xiên, kể chuyện đi phượt', 'Plastic stools, skewers and road-trip stories'],
  ['chay', 'Lần đầu ăn chay', 'First time vegetarian', ['yen', 'tam', 'quynh'], 'Không ngờ đồ chay ngon vậy', 'Didn’t expect vegetarian food to be this good'],
]

/** Extra Explore posts: [dish, table title, district, people (host first), caption, replies as [who, text]]. */
type MorePost = [dish: string, title: string, area: string, who: string[], caption: string, replies: [string, string][]]
const morePosts: MorePost[] = [
  ['pho', 'Phở bò 6 giờ sáng', 'Bến Thành', ['huy', 'linh', 'khoa'], 'Dậy sớm vì tô phở này là đáng 🥹 nước dùng ngọt thanh #phởbò #ănsáng #saigon', [['linh', 'Lần sau rủ mình nữa nha @huy'], ['khoa', 'Quán này đỉnh thật']]],
  ['banhmi', 'Bánh mì và tập nói tiếng Anh', 'Tân Định', ['son', 'ngan', 'tu'], 'Vừa ăn bánh mì vừa luyện speaking, @ngan nói hay xỉu #bánhmì #englishclub', [['ngan', 'Hehe cảm ơn @son 🫶'], ['tu', 'Tuần sau mình mang thêm bạn nhé']]],
  ['oc', 'Ốc đêm Chợ Lớn', 'Chợ Lớn', ['duy', 'maichi', 'tam', 'kiet'], 'Ốc hương xào bơ tỏi là chân ái. Cả bàn gọi thêm 3 dĩa #ốc #ănđêm #chợlớn', [['maichi', 'Ốc len xào dừa mới là số 1!'], ['kiet', 'Đi lại liền'], ['tam', '@duy chỉ quán chuẩn ghê']]],
  ['caphe', 'Cà phê làm việc', 'Thảo Điền', ['thao', 'quynh'], 'Hai đứa ngồi làm việc 3 tiếng, nói chuyện được 5 phút 😂 #càphê #cowork #thảođiền', [['quynh', 'Năng suất nhất tuần luôn']]],
  ['lau', 'Lẩu nấm chay', 'Phú Nhuận', ['yen', 'lan', 'tam'], 'Lẩu nấm thanh mà ngọt, ai bảo đồ chay nhạt đâu #lẩu #chay #phúnhuận', [['lan', 'Nước chấm tương là bí quyết'], ['tam', 'Tháng sau làm thêm bàn nha @yen']]],
  ['comtam', 'Cơm tấm trưa thứ hai', 'Bình Thạnh', ['minh', 'vy', 'phuc'], 'Thứ hai đỡ buồn nhờ sườn nướng than #cơmtấm #ăntrưa #saigon', [['vy', 'Sườn to bằng mặt 😭']]],
  ['trasua', 'Trà sữa và board game', 'Phú Mỹ Hưng', ['an', 'trang', 'kiet', 'nhi'], 'Chơi Ma Sói tới 11 giờ đêm, @trang là sói mà cả bàn không ai đoán ra #trasữa #boardgame', [['trang', 'Diễn sâu mà 😎'], ['nhi', 'Lần sau phải lật mặt bạn'], ['kiet', 'Tuần này chơi tiếp không?']]],
  ['banhxeo', 'Bánh xèo miền Trung', 'Gò Vấp', ['son', 'maichi', 'hoa'], 'Bánh xèo giòn rụm, cuốn với rau rừng y như ở quê #bánhxèo #miềntrung', [['hoa', 'Nhớ nhà ghê'], ['maichi', '@son quê Quảng Ngãi mà làm tour ẩm thực luôn đi']]],
  ['nuong', 'Đồ nướng và nhạc indie', 'Bình Thạnh', ['long', 'dat', 'khoa'], 'Nướng, nghe Vũ, kể chuyện tình cũ. Combo hoàn hảo #đồnướng #indie #saigon', [['dat', 'Playlist của @long chuẩn quá'], ['khoa', 'Gửi playlist đi bạn ơi']]],
  ['che', 'Chè và chuyện crush', 'Tân Định', ['baoanh', 'vy', 'quynh'], 'Ba ly chè, ba câu chuyện crush, không ai có kết có hậu 🥲 #chè #tâmsự', [['vy', 'Có hậu mà, chỉ là chưa tới thôi'], ['quynh', 'Kể tiếp phần 2 đi @baoanh']]],
  ['haisan', 'Hải sản cuối tuần', 'Thủ Đức', ['phuc', 'long', 'an', 'hoa'], 'Ghẹ rang me với tôm nướng muối ớt, no tới tối luôn #hảisản #cuốituần', [['an', 'Đáng từng đồng'], ['long', 'Lần sau thêm sò điệp nha']]],
  ['xien', 'Xiên que vỉa hè', 'Bình Thạnh', ['dat', 'tam', 'yen'], 'Ghế nhựa, xiên que, gió đêm. Sài Gòn là đây #xiênque #vỉahè #ănđêm', [['yen', 'Xiên phô mai là nhất']]],
  ['bundau', 'Bún đậu và chuyện nghỉ việc', 'Tân Định', ['linh', 'huy', 'ngan'], 'Bàn này có 2 người vừa nghỉ việc và 1 người sắp nghỉ 😅 #búnđậu #đổinghề', [['huy', 'Mình là người sắp nghỉ 🙋'], ['ngan', 'Cố lên @huy!']]],
  ['chay', 'Ăn chay lần đầu', 'Bến Thành', ['ngan', 'khoa', 'lan'], 'Lần đầu ăn chay mà thấy nhẹ bụng ghê, sẽ quay lại #chay #lầnđầu', [['khoa', 'Món nấm kho tiêu ngon nhất']]],
  ['pho', 'Phở khuya cho cú đêm', 'Bến Thành', ['dat', 'trang'], '1 giờ sáng, tô phở nóng và một người lạ nói chuyện hợp ghê #phởbò #ănđêm', [['trang', 'Cú đêm gặp cú đêm 🦉']]],
  ['banhmi', 'Chạy bộ rồi bánh mì', 'Thảo Điền', ['nhi', 'hoa', 'an'], 'Chạy 5km xong ăn 2 ổ bánh mì, coi như hoà 😂 #bánhmì #chạybộ #thảođiền', [['hoa', 'Hoà là thắng rồi'], ['an', '@nhi mai chạy tiếp không?']]],
]

/** Adds the extra posts above, by the test people already in the database. */
async function morePostsOnly() {
  const { rows } = await db.query(`select p.id, p.username from public.profiles p join auth.users u on u.id = p.id where u.${TAG}`)
  for (const r of rows) ids[r.username] = r.id
  if (!rows.length) throw new Error('No test people yet. Run the seed without --posts first.')
  await db.query('begin')
  let posts = 0
  let replies = 0
  for (const [i, [dish, title, area, who, caption, said]] of morePosts.entries()) {
    if (who.some((w) => !ids[w])) { problems.push(`post ${i}: someone isn't there`); continue }
    const spot = demoPlace(demoPlaceId(dish as never, area, 200 + i), dish as never, area, 'vi')
    // Hosted far ahead and a day apart (so nobody is busy or over two a day), filled, then moved back in time.
    const made = await as(who[0], 'host', {
      dish, title, city: 'Sài Gòn', area, place: spot.name, address: spot.address, at: Date.now() + (8 + i) * 24 * HOUR,
      seats: Math.max(2, who.length), pay: 'split', amount: 80_000, womenOnly: false, question: 'Hôm nay bạn thế nào?', lang: 'vi',
    })
    if (!made?.id) continue
    for (const guest of who.slice(1)) if (await asked(guest, made.id)) await as(who[0], 'decide', { id: made.id, person: ids[guest], yes: true })
    // From two hours to five days ago, so they stay in Explore for a while.
    const ago = (2 + i * 7) * HOUR
    await db.query('update public.meals set at = $2 where id = $1', [made.id, new Date(Date.now() - ago - 2 * HOUR)])
    const { rows: st } = await db.query(
      `insert into public.stories (meal, author, photo, caption, at) values ($1, $2, $3, $4, $5) returning id`,
      [made.id, ids[who[0]], `dish:${dish}`, caption, new Date(Date.now() - ago)],
    )
    posts++
    const fans = [...new Set([...who.slice(1), ...people.map((p) => p[0]).filter((_, j) => (i + j) % 3 === 0)])].filter((f) => ids[f] && f !== who[0])
    for (const [j, fan] of fans.entries())
      await db.query(`insert into public.story_reactions (story, person, reaction) values ($1, $2, $3) on conflict do nothing`, [st[0].id, ids[fan], j % 3 ? ['yum', 'fire', 'lol', 'clap'][j % 4] : 'love'])
    // Replies go through the app's own rule, so @mentions work the same way.
    for (const [who2, text] of said) {
      const named = [...text.matchAll(/@([a-z0-9._]+)/g)].map((m) => ids[m[1]]).filter(Boolean)
      if (await as(who2, 'reply', { story: st[0].id, text, mentions: named })) replies++
    }
  }
  const dry = process.argv.includes('--dry')
  await db.query(dry ? 'rollback' : 'commit')
  if (dry) console.log('Dry run: everything below was tried, then rolled back.')
  console.log(`Added ${posts} posts and ${replies} replies.`)
  if (problems.length) console.log(`Skipped ${problems.length}:\n  ` + problems.slice(0, 20).join('\n  '))
}

async function remove() {
  const { rows } = await db.query(`select count(*)::int n from auth.users where ${TAG}`)
  await db.query('begin')
  await db.query(`delete from public.meals where host in (select id from auth.users where ${TAG})`)
  await db.query(`delete from auth.users where ${TAG}`)
  await db.query('commit')
  console.log(`Removed ${rows[0].n} test people and everything they made.`)
}

async function seed() {
  const { rows: had } = await db.query(`select count(*)::int n from auth.users where ${TAG}`)
  if (had[0].n) throw new Error(`There are already ${had[0].n} test people. Run it with --remove first.`)
  await db.query('begin')

  // People: a login each (no phone, no email), then a profile saved through the app's own rule.
  for (const [i, [id, name, mascot, color, birthYear, gender, talk]] of people.entries()) {
    ids[id] = randomUUID()
    await db.query(
      `insert into auth.users (id, instance_id, aud, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
       values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', '{"provider":"seed","scooch_seed":true}', '{}', now(), now())`,
      [ids[id]],
    )
    await as(id, 'save', {
      name, mascot, color, birthYear, gender, talk, city: 'Sài Gòn', diets: [], agreed: true,
      foods: [...new Set(seeds.filter((s) => s[9].includes(id)).map((s) => s[0]))].slice(0, 6),
      languages: i % 3 === 0 ? ['vi', 'en'] : i % 4 === 1 ? ['vi', 'en', 'ko'] : ['vi'],
      prompts: [0, 3, 6].map((k) => { const [q, vi] = samplePrompts[(i + k) % samplePrompts.length]; return { q, a: vi } }),
      work: jobs[i % jobs.length][0], home: homes[i % homes.length], sign: signs[(i * 5) % 12], mbti: mbtis[(i * 7) % 16],
      spice: (i % 3) + 1, drinks: ((i + 1) % 3) + 1,
      picks: Array.from({ length: 5 }, (_, k) => ({ q: (i + k) % PAIRS, a: (i + k) % 2 })),
    })
  }

  // Tables ahead, Sài Gòn only (the one open city). Hours count from midnight today, Vietnam time.
  const vn = new Date(Date.now() + 7 * HOUR)
  const midnight = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - 7 * HOUR
  let tables = 0
  for (const [i, [dish, vi, en, city, area, hour, seats, pay, amount, who, askVi, askEn, women]] of seeds.entries()) {
    if (city !== 'Sài Gòn') continue
    let at = midnight + hour * HOUR
    while (at < Date.now() + HOUR) at += 24 * HOUR
    const lang = i === 11 ? 'en' : i % 4 === 1 || /practice|co-working/.test(en) ? 'both' : 'vi'
    const spot = demoPlace(demoPlaceId(dish, area, i), dish, area, 'vi')
    const made = await as(who[0], 'host', {
      dish, title: lang === 'en' ? en : vi, city, area, place: spot.name, address: spot.address, at, seats, pay, amount,
      womenOnly: !!women, question: lang === 'en' ? askEn : askVi, lang,
    })
    if (!made?.id) continue
    tables++
    for (const guest of who.slice(1)) {
      if (await asked(guest, made.id)) await as(who[0], 'decide', { id: made.id, person: ids[guest], yes: true })
    }
  }

  // Last week's meals, with photos and reactions, for Explore and the stories row.
  // Hosted a few weeks out (so nobody's busy), filled, then moved back in time.
  let stories = 0
  for (const [i, [dish, vi, , who, capVi]] of [...memories, ...moreMemories].entries()) {
    const area = ['Bến Thành', 'Tân Định', 'Bình Thạnh', 'Thảo Điền', 'Phú Nhuận', 'Gò Vấp'][i % 6]
    const spot = demoPlace(demoPlaceId(dish, area, 100 + i), dish, area, 'vi')
    const made = await as(who[0], 'host', {
      dish, title: vi, city: 'Sài Gòn', area, place: spot.name, address: spot.address, at: Date.now() + (21 * 24 + i * 5) * HOUR,
      seats: Math.max(2, who.length), pay: 'split', amount: 80_000, womenOnly: false, question: 'Hôm nay bạn thế nào?', lang: 'vi',
    })
    if (!made?.id) continue
    for (const guest of who.slice(1)) {
      if (await asked(guest, made.id)) await as(who[0], 'decide', { id: made.id, person: ids[guest], yes: true })
    }
    // Between a few hours and six days ago, so they stay in Explore for most of the week.
    const ago = (6 + i * 10) * HOUR
    await db.query('update public.meals set at = $2 where id = $1', [made.id, new Date(Date.now() - ago)])
    // The host posts the photo; a second person sometimes does too.
    const posters = who.length > 2 && i % 2 === 0 ? [who[0], who[1]] : [who[0]]
    for (const [k, poster] of posters.entries()) {
      const { rows } = await db.query(
        `insert into public.stories (meal, author, photo, caption, at) values ($1, $2, $3, $4, $5) returning id`,
        [made.id, ids[poster], `dish:${dish}`, k ? 'Bàn này vui ghê 🥰' : capVi, new Date(Date.now() - ago + (2 + k) * HOUR)],
      )
      stories++
      // Everyone else at the table, and a few others, react.
      const fans = [...who.filter((w) => w !== poster), ...people.map((p) => p[0]).filter((_, j) => (i + j) % 5 === 0)]
      for (const [j, fan] of [...new Set(fans)].entries())
        await db.query(`insert into public.story_reactions (story, person, reaction) values ($1, $2, $3) on conflict do nothing`, [rows[0].id, ids[fan], ['yum', 'fire', 'lol', 'love', 'clap'][j % 5]])
    }
  }

  const dry = process.argv.includes('--dry')
  await db.query(dry ? 'rollback' : 'commit')
  if (dry) console.log('Dry run: everything below was tried, then rolled back.')
  console.log(`Added ${people.length} test people, ${tables} Sài Gòn tables and ${stories} meal photos.`)
  if (problems.length) console.log(`Skipped ${problems.length}:\n  ` + problems.slice(0, 20).join('\n  '))
}

await db.connect()
try {
  await (process.argv.includes('--remove') ? remove() : process.argv.includes('--posts') ? morePostsOnly() : seed())
} catch (e) {
  await db.query('rollback').catch(() => {})
  console.error((e as Error).message)
  process.exitCode = 1
} finally {
  await db.end()
}
