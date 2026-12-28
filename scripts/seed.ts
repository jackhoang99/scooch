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
 *   node --env-file=.env scripts/seed.ts --more    add a fresh week of tables ahead and another round of Explore posts, by the test people already there
 *                                                  (add --dry to try it and roll back)
 *   node --env-file=.env scripts/seed.ts --daily   top up: tables for today and the next three days, three new posts and two stories.
 *                                                  Safe to run again: it only adds what's missing (add --dry to try it and roll back).
 *                                                  .github/workflows/daily-test-content.yml runs this every morning
 *   node --env-file=.env scripts/seed.ts --eaten <username>
 *                                                  sit a real account at past meals hosted by test people, so its Plans has an Eaten list
 *                                                  (add --dry to try it and roll back; --remove takes these meals out with the test people)
 *
 *   node --env-file=.env scripts/seed.ts --fill <username>
 *                                                  the same past meals, plus stickers, food friends, chats, seats at tables ahead and an invite,
 *                                                  so someone new sees every page with something on it. Sends no notifications. Once per account
 *                                                  (add --dry to try it and roll back; --remove takes it all out with the test people)
 *
 * (Not npm scripts: package.json scripts count towards the app's native fingerprint.)
 *
 * Every test person is tagged scooch_seed in auth.users, so removing them is exact:
 * their tables, seats, asks, messages and stories go with them.
 * Needs SUPABASE_DB_PASSWORD in .env.
 */
import { randomUUID } from 'node:crypto'
import pg from 'pg'
import { mbtis, signs, stickers, PAIRS } from '../shared/core.ts'
import { demoPlace, demoPlaceId } from '../src/demoPlaces.ts'
import { sampleData } from '../src/demo.ts'

const { people, seeds, memories, answersFor, homes, jobs } = sampleData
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
  ['caphe', 'Cà phê làm việc', 'An Khánh', ['thao', 'quynh'], 'Hai đứa ngồi làm việc 3 tiếng, nói chuyện được 5 phút 😂 #càphê #cowork #thảođiền', [['quynh', 'Năng suất nhất tuần luôn']]],
  ['lau', 'Lẩu nấm chay', 'Xuân Hòa', ['yen', 'lan', 'tam'], 'Lẩu nấm thanh mà ngọt, ai bảo đồ chay nhạt đâu #lẩu #chay #xuânhòa', [['lan', 'Nước chấm tương là bí quyết'], ['tam', 'Tháng sau làm thêm bàn nha @yen']]],
  ['comtam', 'Cơm tấm trưa thứ hai', 'Thạnh Mỹ Tây', ['minh', 'vy', 'phuc'], 'Thứ hai đỡ buồn nhờ sườn nướng than #cơmtấm #ăntrưa #saigon', [['vy', 'Sườn to bằng mặt 😭']]],
  ['trasua', 'Trà sữa và board game', 'Tân Hưng', ['an', 'trang', 'kiet', 'nhi'], 'Chơi Ma Sói tới 11 giờ đêm, @trang là sói mà cả bàn không ai đoán ra #trasữa #boardgame', [['trang', 'Diễn sâu mà 😎'], ['nhi', 'Lần sau phải lật mặt bạn'], ['kiet', 'Tuần này chơi tiếp không?']]],
  ['banhxeo', 'Bánh xèo miền Trung', 'Hòa Hưng', ['son', 'maichi', 'hoa'], 'Bánh xèo giòn rụm, cuốn với rau rừng y như ở quê #bánhxèo #miềntrung', [['hoa', 'Nhớ nhà ghê'], ['maichi', '@son quê Quảng Ngãi mà làm tour ẩm thực luôn đi']]],
  ['nuong', 'Đồ nướng và nhạc indie', 'Thạnh Mỹ Tây', ['long', 'dat', 'khoa'], 'Nướng, nghe Vũ, kể chuyện tình cũ. Combo hoàn hảo #đồnướng #indie #saigon', [['dat', 'Playlist của @long chuẩn quá'], ['khoa', 'Gửi playlist đi bạn ơi']]],
  ['che', 'Chè và chuyện crush', 'Tân Định', ['baoanh', 'vy', 'quynh'], 'Ba ly chè, ba câu chuyện crush, không ai có kết có hậu 🥲 #chè #tâmsự', [['vy', 'Có hậu mà, chỉ là chưa tới thôi'], ['quynh', 'Kể tiếp phần 2 đi @baoanh']]],
  ['haisan', 'Hải sản cuối tuần', 'Cầu Ông Lãnh', ['phuc', 'long', 'an', 'hoa'], 'Ghẹ rang me với tôm nướng muối ớt, no tới tối luôn #hảisản #cuốituần', [['an', 'Đáng từng đồng'], ['long', 'Lần sau thêm sò điệp nha']]],
  ['xien', 'Xiên que vỉa hè', 'Thạnh Mỹ Tây', ['dat', 'tam', 'yen'], 'Ghế nhựa, xiên que, gió đêm. Sài Gòn là đây #xiênque #vỉahè #ănđêm', [['yen', 'Xiên phô mai là nhất']]],
  ['bundau', 'Bún đậu và chuyện nghỉ việc', 'Tân Định', ['linh', 'huy', 'ngan'], 'Bàn này có 2 người vừa nghỉ việc và 1 người sắp nghỉ 😅 #búnđậu #đổinghề', [['huy', 'Mình là người sắp nghỉ 🙋'], ['ngan', 'Cố lên @huy!']]],
  ['chay', 'Ăn chay lần đầu', 'Bến Thành', ['ngan', 'khoa', 'lan'], 'Lần đầu ăn chay mà thấy nhẹ bụng ghê, sẽ quay lại #chay #lầnđầu', [['khoa', 'Món nấm kho tiêu ngon nhất']]],
  ['pho', 'Phở khuya cho cú đêm', 'Bến Thành', ['dat', 'trang'], '1 giờ sáng, tô phở nóng và một người lạ nói chuyện hợp ghê #phởbò #ănđêm', [['trang', 'Cú đêm gặp cú đêm 🦉']]],
  ['banhmi', 'Chạy bộ rồi bánh mì', 'An Khánh', ['nhi', 'hoa', 'an'], 'Chạy 5km xong ăn 2 ổ bánh mì, coi như hoà 😂 #bánhmì #chạybộ #thảođiền', [['hoa', 'Hoà là thắng rồi'], ['an', '@nhi mai chạy tiếp không?']]],
]

/** The test people already in the database, by username. */
async function known() {
  const { rows } = await db.query(`select p.id, p.username from public.profiles p join auth.users u on u.id = p.id where u.${TAG}`)
  for (const r of rows) ids[r.username] = r.id
  if (!rows.length) throw new Error('No test people yet. Run the seed without --posts first.')
}

/** Adds the extra posts above, by the test people already in the database. */
async function morePostsOnly() {
  await known()
  await db.query('begin')
  const { posts, replies } = await addPosts(morePosts, 200, 8)
  const dry = process.argv.includes('--dry')
  await db.query(dry ? 'rollback' : 'commit')
  if (dry) console.log('Dry run: everything below was tried, then rolled back.')
  console.log(`Added ${posts} posts and ${replies} replies.`)
  if (problems.length) console.log(`Skipped ${problems.length}:\n  ` + problems.slice(0, 20).join('\n  '))
}

/** Posts made as past meals: hosted `ahead` days out (so nobody's busy), filled, moved back in time, then posted, liked and replied to. */
async function addPosts(list: MorePost[], placeFrom: number, ahead: number) {
  let posts = 0
  let replies = 0
  const meals: { meal: string; dish: string; who: string[]; at: number }[] = []
  for (const [i, [dish, title, area, who, caption, said]] of list.entries()) {
    if (who.some((w) => !ids[w])) { problems.push(`post ${i}: someone isn't there`); continue }
    const spot = demoPlace(demoPlaceId(dish as never, area, placeFrom + i), dish as never, area, 'vi')
    // Hosted far ahead and a day apart (so nobody is busy or over two a day), filled, then moved back in time.
    const made = await as(who[0], 'host', {
      dish, title, city: 'Sài Gòn', area, place: spot.name, address: spot.address, at: Date.now() + (ahead + i) * 24 * HOUR,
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
    meals.push({ meal: made.id, dish, who, at: Date.now() - ago })
    const fans = [...new Set([...who.slice(1), ...people.map((p) => p[0]).filter((_, j) => (i + j) % 3 === 0)])].filter((f) => ids[f] && f !== who[0])
    for (const [j, fan] of fans.entries())
      await db.query(`insert into public.story_reactions (story, person, reaction) values ($1, $2, $3) on conflict do nothing`, [st[0].id, ids[fan], j % 3 ? ['yum', 'fire', 'lol', 'clap'][j % 4] : 'love'])
    // Replies go through the app's own rule, so @mentions work the same way.
    for (const [who2, text] of said) {
      const named = [...text.matchAll(/@([a-z0-9._]+)/g)].map((m) => ids[m[1]]).filter(Boolean)
      if (await as(who2, 'reply', { story: st[0].id, text, mentions: named })) replies++
    }
  }
  return { posts, replies, meals: meals }
}

/** A table ahead: [dish, title, district, people (host first, then guests already in), days from today, hour (Vietnam time), seats, pay, amount, extras]. */
type Ahead = [dish: string, title: string, area: string, who: string[], day: number, hour: number, seats: number, pay: string, amount: number, extra?: { vibe?: string; lang?: string; womenOnly?: boolean; lgbtq?: boolean; mins?: number; question?: string }]
const aheadTables: Ahead[] = [
  ['pho', 'Phở sáng trước giờ làm', 'Tân Định', ['khoa', 'minh'], 0, 7, 4, 'each', 70_000, { vibe: 'chill', mins: 60, question: 'Bạn ăn phở với gì?' }],
  ['oc', 'Ốc đêm cho người mới quen', 'Chợ Lớn', ['duy', 'kiet', 'tam'], 1, 20, 6, 'split', 150_000, { vibe: 'lively' }],
  ['caphe', 'Cà phê luyện tiếng Anh', 'An Khánh', ['thao'], 1, 9, 4, 'each', 60_000, { lang: 'both', vibe: 'chill', question: 'What do you want to get better at in English?' }],
  ['lau', 'Lẩu Thái cuối tuần', 'Xuân Hòa', ['yen', 'lan'], 2, 19, 6, 'split', 180_000, { vibe: 'foodie' }],
  ['banhmi', 'Bánh mì và đi bộ phố cổ', 'Bến Thành', ['son'], 2, 8, 3, 'each', 40_000, { mins: 90, question: 'Góc phố Sài Gòn bạn thích nhất?' }],
  ['trasua', 'Trà sữa cho hội chị em', 'Tân Hưng', ['vy', 'baoanh'], 2, 15, 5, 'each', 55_000, { womenOnly: true, vibe: 'chill' }],
  ['nuong', 'Đồ nướng và nhạc sống', 'Thạnh Mỹ Tây', ['long', 'dat'], 3, 19, 6, 'split', 200_000, { vibe: 'lively', mins: 180 }],
  ['matcha', 'Matcha và sketchbook', 'Tân Định', ['quynh'], 3, 14, 3, 'each', 75_000, { vibe: 'quiet', question: 'Bạn hay vẽ gì?' }],
  ['comtam', 'Cơm tấm trưa văn phòng', 'Thạnh Mỹ Tây', ['phuc', 'an'], 4, 12, 4, 'each', 50_000, { mins: 60 }],
  ['chay', 'Ăn chay thử một lần', 'Hòa Hưng', ['tu'], 4, 18, 4, 'split', 120_000, { lgbtq: true, vibe: 'deep', question: 'Một điều bạn muốn thử năm nay?' }],
  ['haisan', 'Hải sản bờ sông', 'Cầu Ông Lãnh', ['hoa', 'nhi', 'ngan'], 5, 18, 6, 'split', 250_000, { vibe: 'foodie', mins: 180 }],
  ['che', 'Chè khuya và chuyện phim', 'Xuân Hòa', ['trang'], 5, 21, 4, 'each', 35_000, { vibe: 'chill', question: 'Phim gần nhất làm bạn khóc?' }],
  ['bundau', 'Bún đậu cho dân startup', 'An Khánh', ['linh', 'huy'], 6, 12, 5, 'treat', 0, { lang: 'both', question: 'Bạn đang làm dự án gì?' }],
  ['xien', 'Xiên que và board game', 'Hòa Hưng', ['maichi'], 6, 19, 5, 'price', 90_000, { vibe: 'lively', question: 'Board game ruột của bạn?' }],
  ['banhxeo', 'Bánh xèo miền Tây', 'Thạnh Mỹ Tây', ['lan', 'yen'], 7, 18, 4, 'split', 100_000, { vibe: 'foodie' }],
]

/** Another round of Explore posts, different from the ones above. */
const morePosts2: MorePost[] = [
  ['matcha', 'Matcha chiều thứ bảy', 'Tân Định', ['quynh', 'vy'], 'Matcha latte ít ngọt và hai tiếng ngồi vẽ, chiều nay đẹp ghê 🍵 #matcha #chiềuthứbảy', [['vy', 'Tranh của @quynh xịn quá']]],
  ['lau', 'Lẩu mắm ngày mưa', 'Xuân Hòa', ['lan', 'phuc', 'nhi'], 'Mưa Sài Gòn mà có nồi lẩu mắm thì hết buồn #lẩumắm #ngàymưa', [['phuc', 'Nồi thứ hai vẫn hết sạch 😂'], ['nhi', 'Lần sau nhớ rủ']]],
  ['oc', 'Ốc và bóng đá', 'Chợ Lớn', ['kiet', 'duy', 'long'], 'Coi bóng đá, ăn ốc, la hét như chưa từng được la #ốc #bóngđá', [['duy', 'Bàn bên cạnh nhìn hoài 😅'], ['long', 'Tuần sau trận lớn, đặt bàn đi @kiet']]],
  ['caphe', 'Cà phê muối buổi sáng', 'Bến Thành', ['thao', 'son'], 'Lần đầu uống cà phê muối, mặn mặn ngọt ngọt mà ghiền #càphêmuối #buổisáng', [['son', 'Chỗ này còn bán bánh flan ngon nữa']]],
  ['banhmi', 'Bánh mì và tiếng Hàn', 'Tân Hưng', ['huy', 'ngan', 'an'], 'Hôm nay học được 10 từ tiếng Hàn và ăn hết 3 ổ bánh mì #bánhmì #tiếnghàn', [['ngan', '감사합니다 @huy 😆'], ['an', 'Từ nào khó nhất?']]],
  ['nuong', 'Nướng ngói Đà Lạt', 'Hòa Hưng', ['dat', 'tam', 'yen', 'trang'], 'Nướng ngói khói nghi ngút, như đang ở Đà Lạt #đồnướng #nướngngói', [['trang', 'Ba chỉ bò mềm tan'], ['yen', 'Mùi khói còn trên áo luôn'], ['tam', '@dat chọn quán đỉnh']]],
  ['comtam', 'Cơm tấm khuya', 'Xuân Hòa', ['minh', 'khoa'], '11 giờ đêm, dĩa cơm tấm sườn bì chả và câu chuyện về nghề code #cơmtấm #ănkhuya', [['khoa', 'Code xong ăn là chuẩn']]],
  ['che', 'Chè Thái và chuyện du lịch', 'Thạnh Mỹ Tây', ['baoanh', 'hoa', 'maichi'], 'Chè Thái sầu riêng và kế hoạch đi Phú Quốc tháng sau ✈️ #chè #dulịch', [['hoa', 'Cho mình đi ké với'], ['maichi', 'Lên lịch luôn đi @baoanh']]],
  ['pho', 'Phở gà Hà Nội giữa Sài Gòn', 'Tân Định', ['linh', 'tu'], 'Phở gà chuẩn vị Hà Nội, có cả quẩy giòn #phởgà #hànội', [['tu', 'Nhớ Hà Nội quá']]],
  ['trasua', 'Trà sữa và chuyện học bổng', 'Cầu Ông Lãnh', ['nhi', 'an', 'quynh'], 'Ba đứa săn học bổng, hứa với nhau năm sau đi du học hết #trasữa #duhọc', [['an', 'Cố lên cả nhà 💪'], ['quynh', '@nhi nộp hồ sơ chưa?']]],
]

/** Past meals for a real account: [dish, title, district, test people (host first), days ago, hour (Vietnam time)]. */
const eatenFor: [string, string, string, string[], number, number][] = [
  ['oc', 'Ốc đêm Chợ Lớn', 'Chợ Lớn', ['duy', 'kiet'], 2, 20],
  ['caphe', 'Cà phê sáng thứ bảy', 'An Khánh', ['thao'], 4, 9],
  ['lau', 'Lẩu nấm ngày mưa', 'Xuân Hòa', ['yen', 'lan'], 5, 19],
  ['banhmi', 'Bánh mì và tiếng Anh', 'Tân Định', ['son', 'ngan'], 7, 8],
  ['nuong', 'Nướng cuối tuần', 'Thạnh Mỹ Tây', ['long', 'dat', 'khoa'], 9, 19],
  ['matcha', 'Matcha và sketchbook', 'Tân Định', ['quynh'], 11, 15],
  ['comtam', 'Cơm tấm trưa', 'Thạnh Mỹ Tây', ['minh', 'phuc'], 13, 12],
  ['che', 'Chè khuya Xuân Hòa', 'Xuân Hòa', ['trang', 'vy'], 16, 21],
]

/** Tables ahead for a real account to sit at: the same shape as aheadTables, with what's been said in the chat. */
const fillAhead: { table: Ahead; said: [string, string][]; invite?: boolean }[] = [
  { table: ['matcha', 'Matcha và chuyện nghề', 'Tân Định', ['quynh', 'vy'], 1, 15, 4, 'each', 75_000, { vibe: 'chill', question: 'Công việc mơ ước của bạn?' }], said: [['quynh', 'Mình tới sớm giữ bàn cạnh cửa sổ nha'], ['vy', 'Tuyệt, mình mang theo sổ vẽ 🎨']] },
  { table: ['oc', 'Ốc tối cuối năm', 'Chợ Lớn', ['duy', 'kiet'], 2, 19, 5, 'split', 150_000, { vibe: 'lively', question: 'Món ốc bạn mê nhất?' }], said: [['duy', 'Quán này ốc hương trứng muối ngon lắm'], ['kiet', 'Đói từ giờ luôn 😂']] },
  { table: ['banhmi', 'Bánh mì sáng và đi dạo', 'Bến Thành', ['son', 'ngan'], 4, 9, 4, 'each', 40_000, { vibe: 'chill', question: 'Góc phố Sài Gòn bạn thích nhất?' }], said: [['son', 'Ăn xong mình đi dạo một vòng nha']] },
  { table: ['caphe', 'Cà phê luyện tiếng Anh', 'An Khánh', ['thao'], 5, 10, 4, 'each', 60_000, { vibe: 'chill', lang: 'both', question: 'What do you want to get better at in English?' }], said: [], invite: true },
]
/** Test people who become food friends, and what they write. The last one only asks, so there's a request to answer. */
const fillFriends: [string, string[]][] = [
  ['thao', ['Hôm bữa cà phê vui ghê!', 'Cuối tuần này mình mở bàn luyện tiếng Anh, qua chơi nha ☕']],
  ['quynh', ['Mình vừa tìm được quán matcha mới ở Tân Định 🍵']],
  ['trang', ['Chè hôm đó ngon thiệt, bữa nào đi nữa nha']],
  ['minh', []],
]

/** Seats a real account at past meals hosted by test people: hosted ahead, asked for and let in by the rules, then moved back in time. */
async function eatenOnly() {
  const fill = process.argv.includes('--fill')
  const username = process.argv[process.argv.indexOf(fill ? '--fill' : '--eaten') + 1]
  if (!username || username.startsWith('--')) throw new Error('Say whose: --eaten <username> or --fill <username>')
  await known()
  const { rows: who } = await db.query(`select id from public.profiles where username = $1`, [username])
  if (!who.length) throw new Error(`No one called @${username}.`)
  ids['@me'] = who[0].id
  await db.query('begin')
  const { rows: before } = await db.query('select coalesce(max(id), 0) as id from net.http_request_queue')
  if (fill) {
    const { rows: had } = await db.query(
      `select 1 from public.seats s join public.meals m on m.id = s.meal where s.person = $1 and m.host = any($2) and m.title = any($3)`,
      [ids['@me'], Object.entries(ids).filter(([k]) => k !== '@me').map(([, v]) => v), eatenFor.map((x) => x[1])],
    )
    if (had.length) throw new Error(`@${username} already has these meals.`)
  }
  const made4me: string[] = []
  const vn = new Date(Date.now() + 7 * HOUR)
  const midnight = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - 7 * HOUR
  let eaten = 0
  for (const [i, [dish, title, area, people, daysAgo, hour]] of eatenFor.entries()) {
    if (people.some((w) => !ids[w])) { problems.push(`eaten ${i}: someone isn't there`); continue }
    const spot = demoPlace(demoPlaceId(dish as never, area, 500 + i), dish as never, area, 'vi')
    // Hosted a couple of weeks out, a day apart, so nobody is busy then.
    const made = await as(people[0], 'host', {
      dish, title, city: 'Sài Gòn', area, place: spot.name, address: spot.address, at: Date.now() + (12 + i) * 24 * HOUR,
      seats: people.length + 2, pay: 'split', amount: 90_000, womenOnly: false, question: 'Hôm nay bạn thế nào?', lang: 'vi',
    })
    if (!made?.id) continue
    let ok = true
    for (const guest of [...people.slice(1), '@me']) {
      if (!(await asked(guest, made.id))) { ok = guest !== '@me' && ok; continue }
      const before = problems.length
      await as(people[0], 'decide', { id: made.id, person: ids[guest], yes: true })
      if (guest === '@me' && problems.length !== before) ok = false
    }
    if (!ok) continue
    await db.query('update public.meals set at = $2 where id = $1', [made.id, new Date(midnight - daysAgo * 24 * HOUR + hour * HOUR)])
    eaten++
    made4me.push(made.id)
    if (fill) {
      await db.query('update public.seats set confirmed_at = $2, arrived_at = $2 where meal = $1', [made.id, new Date(midnight - daysAgo * 24 * HOUR + hour * HOUR)])
      for (const [j, w] of people.entries()) await as(w, 'thank', { id: made.id, person: ids['@me'], sticker: stickers[(i + j) % stickers.length] })
    }
  }
  if (fill) {
    for (const [friend, words] of fillFriends) {
      await as(friend, 'befriend', { person: ids['@me'], yes: true })
      if (!words.length) continue
      await as('@me', 'befriend', { person: ids[friend], yes: true })
      for (const text of words) await as(friend, 'tell', { person: ids['@me'], text })
    }
    let seated = 0
    for (const [i, { table: [dish, title, area, who, day, hour, seats, pay, amount, extra = {}], said, invite }] of fillAhead.entries()) {
      const spot = demoPlace(demoPlaceId(dish as never, area, 900 + i), dish as never, area, 'vi')
      const made = await as(who[0], 'host', {
        dish, title, city: 'Sài Gòn', area, place: spot.name, address: spot.address, at: midnight + (day * 24 + hour) * HOUR, seats, pay, amount,
        womenOnly: false, question: extra.question, lang: extra.lang ?? 'vi', mins: 120, vibe: extra.vibe ?? null,
      })
      if (!made?.id) continue
      made4me.push(made.id)
      if (invite) { await as(who[0], 'invite', { id: made.id, person: ids['@me'] }); continue }
      for (const guest of [...who.slice(1), '@me']) if (await asked(guest, made.id)) await as(who[0], 'decide', { id: made.id, person: ids[guest], yes: true })
      for (const [w, text] of said) await as(w, 'say', { id: made.id, text })
      const { rows } = await db.query('select 1 from public.seats where meal = $1 and person = $2', [made.id, ids['@me']])
      seated += rows.length
    }
    console.log(`Seated at ${seated} tables ahead, with ${fillFriends.length} friends or requests.`)
    // Nobody's phone should buzz for sample data: drop what these rules queued, before it can leave.
    const { rows: tokens } = await db.query('select token from public.push_tokens where person = $1', [ids['@me']])
    const { rowCount } = await db.query(
      `delete from net.http_request_queue where id > $1 and exists (select 1 from unnest($2::text[]) x where position(x in convert_from(body, 'utf8')) > 0)`,
      [before[0].id, [...made4me, ...tokens.map((x) => x.token)]],
    )
    const { rows: left } = await db.query('select count(*)::int n from net.http_request_queue where id > $1', [before[0].id])
    console.log(`Cancelled ${rowCount} notifications (${left[0].n} others waiting).`)
  }
  const dry = process.argv.includes('--dry')
  await db.query(dry ? 'rollback' : 'commit')
  if (dry) console.log('Dry run: everything below was tried, then rolled back.')
  console.log(`Seated @${username} at ${eaten} past meals.`)
  if (problems.length) console.log(`Skipped ${problems.length}:\n  ` + problems.slice(0, 30).join('\n  '))
}

/** A fresh week of tables ahead, some with guests already in, and another round of posts. */
async function moreEverything() {
  await known()
  await db.query('begin')
  // Hours count from midnight today, Vietnam time.
  const vn = new Date(Date.now() + 7 * HOUR)
  const midnight = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - 7 * HOUR
  let tables = 0
  let seated = 0
  for (const [i, [dish, title, area, who, day, hour, seats, pay, amount, extra = {}]] of aheadTables.entries()) {
    if (who.some((w) => !ids[w])) { problems.push(`table ${i}: someone isn't there`); continue }
    let at = midnight + (day * 24 + hour) * HOUR
    while (at < Date.now() + 2 * HOUR) at += 24 * HOUR
    const spot = demoPlace(demoPlaceId(dish as never, area, 300 + i), dish as never, area, 'vi')
    const made = await as(who[0], 'host', {
      dish, title, city: 'Sài Gòn', area, place: spot.name, address: spot.address, at, seats, pay, amount,
      womenOnly: !!extra.womenOnly, lgbtq: !!extra.lgbtq, question: extra.question ?? 'Hôm nay bạn thế nào?', lang: extra.lang ?? 'vi',
      mins: extra.mins ?? 120, vibe: extra.vibe ?? null,
    })
    if (!made?.id) continue
    tables++
    for (const guest of who.slice(1)) {
      if (!(await asked(guest, made.id))) continue
      const before = problems.length
      await as(who[0], 'decide', { id: made.id, person: ids[guest], yes: true })
      if (problems.length === before) seated++
    }
  }
  const { posts, replies } = await addPosts(morePosts2, 400, 9)
  const dry = process.argv.includes('--dry')
  await db.query(dry ? 'rollback' : 'commit')
  if (dry) console.log('Dry run: everything below was tried, then rolled back.')
  console.log(`Added ${tables} tables ahead (${seated} guests already in), ${posts} posts and ${replies} replies.`)
  if (problems.length) console.log(`Skipped ${problems.length}:\n  ` + problems.slice(0, 30).join('\n  '))
}

/** What a guest writes on their own photo from the same meal. */
const guestWords = ['Bàn này vui ghê 🥰', 'Ăn xong không muốn về', 'Quen thêm mấy bạn mới 🙌', 'No căng bụng 😵', 'Lần sau đi tiếp nha', 'Tối nay vui quá trời', 'Đồ ăn 10 điểm']
const DAILY = { days: 4, tables: 3, posts: 3, stories: 2 }

/**
 * Once a day: keeps test tables on the board for today and the next three days,
 * and adds a few posts and stories. It counts what's there first, so a missed day
 * catches up and running it twice adds nothing.
 */
async function daily() {
  await known()
  await db.query('begin')
  // Two runs at once would both see the same gaps.
  await db.query(`select pg_advisory_xact_lock(hashtext('scooch-daily'))`)
  const vn = new Date(Date.now() + 7 * HOUR)
  const midnight = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()) - 7 * HOUR
  const today = Math.floor((midnight + 7 * HOUR) / (24 * HOUR))
  const testers = Object.values(ids)
  const { rows: ahead } = await db.query('select title, at from public.meals where host = any($1) and at > now()', [testers])
  const titles = new Set(ahead.map((x) => x.title))
  const hosted: string[] = []
  let seated = 0
  for (let d = 0; d < DAILY.days; d++) {
    const from = midnight + d * 24 * HOUR
    let have = ahead.filter((x) => x.at.getTime() >= from && x.at.getTime() < from + 24 * HOUR).length
    // A different place to start each day, then on through the list until the day has enough.
    for (let k = 0; k < aheadTables.length && have < DAILY.tables; k++) {
      const n = ((today + d) * DAILY.tables + k) % aheadTables.length
      const [dish, title, area, who, , hour, seats, pay, amount, extra = {}] = aheadTables[n]
      const at = from + hour * HOUR
      if (at < Date.now() + 2 * HOUR || titles.has(title) || who.some((w) => !ids[w])) continue
      const spot = demoPlace(demoPlaceId(dish as never, area, 600 + today + n), dish as never, area, 'vi')
      const made = await as(who[0], 'host', {
        dish, title, city: 'Sài Gòn', area, place: spot.name, address: spot.address, at, seats, pay, amount,
        womenOnly: !!extra.womenOnly, lgbtq: !!extra.lgbtq, question: extra.question ?? 'Hôm nay bạn thế nào?', lang: extra.lang ?? 'vi',
        mins: extra.mins ?? 120, vibe: extra.vibe ?? null,
      })
      if (!made?.id) continue
      hosted.push(made.id)
      titles.add(title)
      have++
      for (const guest of who.slice(1)) {
        if (!(await asked(guest, made.id))) continue
        const before = problems.length
        await as(who[0], 'decide', { id: made.id, person: ids[guest], yes: true })
        if (problems.length === before) seated++
      }
    }
  }

  // Posts: skip if today's are up, and never repeat one people can still see.
  const { rows: recent } = await db.query(`select caption, at > now() - interval '20 hours' as fresh from public.stories where author = any($1) and at > now() - interval '7 days'`, [testers])
  let posts = 0
  let replies = 0
  let stories = 0
  if (!recent.some((x) => x.fresh)) {
    const shown = new Set(recent.map((x) => x.caption))
    const all = [...morePosts, ...morePosts2]
    const start = (today * DAILY.posts) % all.length
    const pick = [...all.slice(start), ...all.slice(0, start)].filter((x) => !shown.has(x[4])).slice(0, DAILY.posts)
    const added = await addPosts(pick, 700 + today, 10)
    posts = added.posts
    replies = added.replies
    hosted.push(...added.meals.map((x) => x.meal))
    // Then a guest from the same meal puts up a photo of their own.
    for (const [i, x] of added.meals.slice(0, DAILY.stories).entries()) {
      await db.query('insert into public.stories (meal, author, photo, caption, at, is_story) values ($1, $2, $3, $4, $5, true)', [
        x.meal, ids[x.who[1]], `dish:${x.dish}`, guestWords[(today * DAILY.stories + i) % guestWords.length], new Date(x.at - 20 * 60_000),
      ])
      stories++
    }
  }

  // Real people with "tell me when a table opens" on shouldn't get a push about a test table.
  if (hosted.length) await db.query(`delete from net.http_request_queue where convert_from(body, 'utf8') ~ $1`, [hosted.join('|')])

  const dry = process.argv.includes('--dry')
  await db.query(dry ? 'rollback' : 'commit')
  if (dry) console.log('Dry run: everything below was tried, then rolled back.')
  console.log(`Added ${hosted.length - posts} tables ahead (${seated} guests already in), ${posts} posts, ${stories} stories and ${replies} replies.`)
  if (problems.length) console.log(`Skipped ${problems.length}:\n  ` + problems.slice(0, 30).join('\n  '))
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
      prompts: answersFor(i).map(([q, vi]) => ({ q, a: vi })),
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
    const area = ['Bến Thành', 'Tân Định', 'Thạnh Mỹ Tây', 'An Khánh', 'Xuân Hòa', 'Hòa Hưng'][i % 6]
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
  await (process.argv.includes('--remove') ? remove() : process.argv.includes('--eaten') || process.argv.includes('--fill') ? eatenOnly() : process.argv.includes('--daily') ? daily() : process.argv.includes('--more') ? moreEverything() : process.argv.includes('--posts') ? morePostsOnly() : seed())
} catch (e) {
  await db.query('rollback').catch(() => {})
  console.error((e as Error).message)
  process.exitCode = 1
} finally {
  await db.end()
}
