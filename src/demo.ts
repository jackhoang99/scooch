import { MEAL, Nope, PAIRS, banks, emptyDb, handle, mbtis, reactions, reads, run, signs, tidy } from '../shared/core.ts'
import type { BankCode, Vibe } from '../shared/core.ts'
import type { Action, Args, Db, Plan, Profile, Result } from '../shared/core.ts'
import { areaMiddle } from '../shared/places.ts'
import { demoPlace, demoPlaceId, lookUpDemoPlaces } from './demoPlaces.ts'
import type { Lang } from './words.ts'

/**
 * Demo mode: the same rules as the server, running on this phone with made-up
 * people and places. The sample people answer so every step can be tried alone.
 */
const ME = 'me'
const HOUR = 3600_000
type P = [id: string, name: string, mascot: Profile['mascot'], color: Profile['color'], birthYear: number, gender: Profile['gender'], talk: 1 | 2 | 3]
const people: P[] = [
  ['linh', 'Linh', 'cat', 'red', 2001, 'woman', 3], ['khoa', 'Khoa', 'frog', 'blue', 1999, 'man', 2], ['baoanh', 'Bảo Anh', 'rabbit', 'pink', 2003, 'woman', 2],
  ['minh', 'Minh', 'bear', 'yellow', 1997, 'man', 1], ['thao', 'Thảo', 'fox', 'green', 2000, 'woman', 3], ['duy', 'Duy', 'tiger', 'blue', 2002, 'man', 3],
  ['ngan', 'Ngân', 'panda', 'pink', 1998, 'woman', 1], ['huy', 'Huy', 'dog', 'red', 2001, 'man', 2], ['maichi', 'Mai Chi', 'chick', 'green', 2004, 'woman', 3],
  ['tu', 'Tú', 'koala', 'yellow', 1996, 'other', 2], ['vy', 'Vy', 'pig', 'blue', 2002, 'woman', 2], ['son', 'Sơn', 'monkey', 'green', 1999, 'man', 3],
  ['an', 'An', 'dog', 'green', 2000, 'man', 2], ['quynh', 'Quỳnh', 'rabbit', 'yellow', 1998, 'woman', 3], ['phuc', 'Phúc', 'bear', 'red', 2001, 'man', 1],
  ['trang', 'Trang', 'cat', 'blue', 2003, 'woman', 2], ['long', 'Long', 'tiger', 'yellow', 1995, 'man', 3], ['hoa', 'Hoa', 'chick', 'pink', 1999, 'woman', 2],
  ['kiet', 'Kiệt', 'monkey', 'red', 2002, 'man', 2], ['nhi', 'Nhi', 'panda', 'green', 2004, 'woman', 3], ['dat', 'Đạt', 'frog', 'yellow', 1997, 'man', 1],
  ['yen', 'Yến', 'koala', 'pink', 2000, 'woman', 2], ['tam', 'Tâm', 'fox', 'red', 1994, 'other', 3], ['lan', 'Lan', 'pig', 'green', 2001, 'woman', 1],
]
type Seed = [dish: Plan['dish'], vi: string, en: string, city: Plan['city'], area: string, hour: number, seats: number, pay: Plan['pay'], amount: number, who: string[], askVi: string, askEn: string, women?: true]
const seeds: Seed[] = [
  ['bundau', 'Bún đậu, nghỉ việc và những chuyện khó nói', 'Tofu noodles, quitting jobs and other hard talks', 'Sài Gòn', 'Tân Định', 12, 5, 'split', 70_000, ['linh', 'huy', 'ngan'], 'Bạn đang muốn bỏ cái gì?', 'What are you thinking of quitting?'],
  ['oc', 'Ăn ốc nói mò về vũ trụ', 'Snails and wild guesses about space', 'Sài Gòn', 'Chợ Lớn', 19, 6, 'each', 120_000, ['duy', 'maichi', 'son', 'tu'], 'Có người ngoài hành tinh không?', 'Are we alone out there?'],
  ['caphe', 'Một ly cà phê, hỏi gì cũng được về nghề thiết kế', 'One coffee, ask me anything about design work', 'Sài Gòn', 'An Khánh', 15.5, 2, 'treat', 0, ['thao'], 'Bạn muốn hỏi gì nhất?', 'What do you want to ask most?'],
  ['lau', 'Hội con gái ăn lẩu, xả stress', 'Girls’ hotpot night, stress left at the door', 'Sài Gòn', 'Xuân Hòa', 18.5, 6, 'split', 180_000, ['vy', 'baoanh', 'ngan'], 'Tuần này của bạn mấy điểm?', 'Your week, out of ten?', true],
  ['comtam', 'Cơm tấm với dân làm startup', 'Broken rice with startup people', 'Sài Gòn', 'Thạnh Mỹ Tây', 36, 6, 'each', 55_000, ['minh', 'khoa', 'vy'], 'Bạn đang làm gì hay ho?', 'What are you building?'],
  ['banhxeo', 'Dân miền Trung xa nhà, tụ lại', 'From central Vietnam, far from home', 'Sài Gòn', 'Hòa Hưng', 42.5, 5, 'price', 90_000, ['son', 'maichi'], 'Quê bạn ở đâu?', 'Where is home?'],
  ['chay', 'Ăn chay lần đầu cho biết', 'First-timers try vegetarian', 'Sài Gòn', 'Bến Thành', 35.5, 4, 'each', 65_000, ['ngan', 'khoa'], 'Sao bạn muốn thử?', 'Why try it now?'],
  ['pho', 'Phở sáng sớm rồi đi dạo Hồ Gươm', 'Early phở, then a walk around the lake', 'Hà Nội', 'Hoàn Kiếm', 31, 4, 'each', 60_000, ['tu', 'thao'], 'Bạn dậy sớm nổi không?', 'Can you really get up that early?'],
  ['nuong', 'Đồ nướng và nhạc indie Việt', 'Grill and Vietnamese indie music', 'Hà Nội', 'Cầu Giấy', 19, 6, 'split', 160_000, ['khoa', 'linh', 'duy'], 'Bài nào đang nghe đi nghe lại?', 'What song is on repeat?'],
  ['che', 'Chè rồi kể chuyện crush', 'Something sweet and crush stories', 'Hà Nội', 'Tây Hồ', 16, 4, 'each', 35_000, ['baoanh', 'vy'], 'Có crush chưa?', 'Got a crush?'],
  ['haisan', 'Hải sản bên biển cho người mới đến', 'Seafood by the beach for newcomers', 'Đà Nẵng', 'An Thượng', 18.5, 6, 'split', 200_000, ['huy', 'maichi', 'minh'], 'Bạn đến Đà Nẵng vì gì?', 'What brought you to Đà Nẵng?'],
  ['banhmi', 'Bánh mì và tập nói tiếng Anh', 'Bánh mì and English practice', 'Đà Nẵng', 'Hải Châu', 12, 5, 'each', 30_000, ['son', 'ngan'], 'Vì sao bạn học tiếng Anh?', 'Why are you learning English?'],
  // More tables for testing: later today, tomorrow and the days after, so every filter has something to show.
  ['trasua', 'Trà sữa và board game', 'Bubble tea and board games', 'Sài Gòn', 'Tân Hưng', 20, 6, 'each', 60_000, ['an', 'trang', 'kiet'], 'Game ruột của bạn là gì?', 'What’s your go-to board game?'],
  ['xien', 'Xiên que vỉa hè, kể chuyện đi phượt', 'Street skewers and road-trip stories', 'Sài Gòn', 'Thạnh Mỹ Tây', 21, 5, 'split', 80_000, ['long', 'phuc'], 'Chuyến đi nhớ nhất của bạn?', 'Your most memorable trip?'],
  ['pho', 'Phở khuya cho cú đêm', 'Late-night phở for night owls', 'Sài Gòn', 'Bến Thành', 22.5, 4, 'each', 70_000, ['dat'], 'Sao giờ này còn thức?', 'Why are you still up?'],
  ['che', 'Chè và tập nói tiếng Việt', 'Chè and Vietnamese practice', 'Sài Gòn', 'Tân Định', 16.5, 4, 'each', 30_000, ['tam'], 'Bạn biết câu tiếng Việt nào?', 'Which Vietnamese phrase do you know?'],
  ['banhmi', 'Chạy bộ sáng rồi ăn bánh mì', 'Morning run, then bánh mì', 'Sài Gòn', 'An Khánh', 30.5, 4, 'each', 30_000, ['nhi', 'hoa'], 'Bạn chạy được bao xa?', 'How far do you run?'],
  ['caphe', 'Cà phê làm việc, mang laptop theo', 'Coffee co-working, bring a laptop', 'Sài Gòn', 'Tân Định', 33, 4, 'each', 45_000, ['quynh', 'kiet'], 'Bạn đang làm dự án gì?', 'What are you working on?'],
  ['lau', 'Lẩu nấm, cả bàn ăn chay', 'Mushroom hotpot, all vegetarian', 'Sài Gòn', 'Xuân Hòa', 43, 6, 'split', 150_000, ['yen', 'tam', 'lan'], 'Món chay bạn mê nhất?', 'Your favourite vegetarian dish?'],
  ['bundau', 'Bún đậu và phim Việt', 'Tofu noodles and Vietnamese films', 'Sài Gòn', 'Xuân Hòa', 60, 5, 'split', 75_000, ['trang', 'yen'], 'Phim Việt hay nhất bạn từng xem?', 'Best Vietnamese film you’ve seen?'],
  ['haisan', 'Hải sản cuối tuần, bàn lớn', 'Weekend seafood, big table', 'Sài Gòn', 'Cầu Ông Lãnh', 67, 8, 'split', 250_000, ['long', 'an', 'phuc', 'hoa', 'dat'], 'Bạn ăn cay được tới đâu?', 'How spicy can you go?'],
  ['nuong', 'Đồ nướng và chuyện tiền bạc', 'Grill and money talk', 'Sài Gòn', 'Hòa Hưng', 91.5, 6, 'split', 140_000, ['phuc', 'quynh', 'minh'], 'Mẹo tiết kiệm hay nhất bạn biết?', 'Best money tip you know?'],
  ['oc', 'Hội chị em ăn ốc', 'Girls’ snail night', 'Sài Gòn', 'Chợ Lớn', 115, 6, 'split', 110_000, ['lan', 'nhi', 'quynh'], 'Một điều vui trong tuần của bạn?', 'One good thing from your week?', true],
  ['banhxeo', 'Bánh xèo cho người mới vào Sài Gòn', 'Bánh xèo for people new to Sài Gòn', 'Sài Gòn', 'Thạnh Mỹ Tây', 139, 5, 'each', 80_000, ['hoa', 'an'], 'Bạn vào Sài Gòn bao lâu rồi?', 'How long have you been in Sài Gòn?'],
  ['bundau', 'Bún đậu mắm tôm, ai dám thử?', 'Shrimp-paste tofu noodles: who’s brave?', 'Hà Nội', 'Đống Đa', 36, 5, 'each', 50_000, ['kiet', 'tam'], 'Bạn dám thử mắm tôm không?', 'Brave enough for shrimp paste?'],
  ['caphe', 'Cà phê trứng và sách', 'Egg coffee and books', 'Hà Nội', 'Ba Đình', 39.5, 4, 'each', 40_000, ['lan', 'dat'], 'Cuốn sách gần nhất bạn đọc?', 'The last book you read?'],
  ['xien', 'Xiên nướng ngắm hoàng hôn', 'Skewers at sunset', 'Đà Nẵng', 'Sơn Trà', 41.5, 6, 'split', 90_000, ['nhi', 'long', 'an'], 'Hoàng hôn đẹp nhất bạn từng thấy?', 'The best sunset you’ve seen?'],
]

/** Each sample table's vibe, by its place in the list, so Discover shows them all. */
const sampleVibes: (Vibe | null)[] = [
  'deep', 'deep', 'quiet', 'lively', 'chill', 'chill', 'foodie', 'quiet', 'lively', 'romantic', 'foodie', null,
  'lively', 'chill', 'chill', null, null, 'quiet', 'foodie', null, 'foodie', 'deep', 'lively', null, 'foodie', 'quiet', 'romantic',
]

/** Sample answers for each topic in turn, with the prompt each one answers (see promptGroups in src/words.ts). */
const samplePrompts: [q: number, vi: string, en: string][][] = [
  [
    [10, 'Mình vừa chuyển vào Sài Gòn được 3 tháng, đang tìm bạn ăn', 'I moved to Sài Gòn three months ago and need people to eat with'],
    [6, 'Chạy bộ sáng chủ nhật rồi đi ăn sáng', 'Sunday morning runs, then breakfast'],
    [13, 'Mình từng ăn 9 tô phở một ngày, mình biết nấu ăn, mình chưa từng trễ hẹn', 'I once ate 9 bowls of phở in a day, I can cook, I’ve never been late'],
    [18, 'Ly cà phê sữa đá đầu tiên trong ngày', 'The first iced coffee of the day'],
  ],
  [
    [1, 'Quán bún bò ở Bình Thạnh, không ai biết, mình sẽ dẫn bạn đi', 'A bún bò spot in Bình Thạnh nobody knows about. I’ll take you'],
    [12, 'Thịt kho trứng, công thức của bà ngoại', 'Braised pork and eggs, my grandma’s recipe'],
    [0, 'Cơm tấm sườn bì, sáng trưa chiều gì cũng được', 'Broken rice with pork, morning, noon or night'],
  ],
  [
    [16, 'Phở Nam ngon hơn phở Bắc, ai cãi mình cũng chịu', 'Southern phở beats northern phở, fight me'],
    [5, 'Tiếng Hàn, để xem phim không cần phụ đề', 'Korean, to watch dramas without subtitles'],
    [11, 'Gọi món giỏi, mình nghe theo hết', 'Orders well. I’ll follow their lead'],
  ],
]
/** One answer per topic, for the nth sample person. */
const answersFor = (n: number) => samplePrompts.map((list) => list[n % list.length])
const homes = ['Huế', 'Hà Nội', 'Cần Thơ', 'Đà Lạt', 'Nha Trang', 'Hải Phòng', 'Vũng Tàu', 'Quy Nhơn']
const jobs: [string, string][] = [['Thiết kế UI', 'UI designer'], ['Kế toán', 'Accountant'], ['Sinh viên năm cuối', 'Final-year student'], ['Dev ở một startup', 'Developer at a startup'], ['Giáo viên tiếng Anh', 'English teacher'], ['Bán cà phê', 'Runs a coffee cart']]
type Memory = [dish: Plan['dish'], vi: string, en: string, who: string[], capVi: string, capEn: string]
const memories: Memory[] = [
  ['lau', 'Lẩu thái chua cay, nói chuyện nghề', 'Sour hotpot and work talk', ['ngan', 'linh', 'vy', 'thao'], 'Nồi lẩu thứ hai luôn 🥵 bàn này vui quá #lẩuthái #saigon', 'Second pot of hotpot already, this table was so fun #lẩuthái #saigon'],
  ['oc', 'Ốc và chuyện vũ trụ', 'Snails and space', ['duy', 'son', 'maichi'], 'Ăn 6 dĩa ốc và vẫn chưa ai biết người ngoài hành tinh có thật không #ốc #chợlớn', 'Six plates of snails and still no answer on aliens #ốc #chợlớn'],
  ['caphe', 'Cà phê sáng với dân thiết kế', 'Morning coffee with designers', ['thao', 'khoa', 'minh'], 'Ai cũng có một câu chuyện về khách hàng khó tính #càphê', 'Everyone had a story about a difficult client #càphê'],
  ['banhxeo', 'Bánh xèo và công việc đầu tiên', 'Crispy pancakes and first jobs', ['huy', 'linh', 'vy'], 'Cuốn rau mãi mới quen tay, cả bàn cười nghiêng ngả #bánhxèo #saigon', 'Took me ages to learn the lettuce wrap, the whole table was laughing #bánhxèo #saigon'],
  ['che', 'Chè đêm khuya', 'Late-night sweets', ['baoanh', 'vy', 'son'], 'Ba loại chè cho ba người, chia nhau hết @vy #chè', 'Three kinds of chè for three people, and we shared them all @vy #chè'],
]

/** The sample people, tables and past meals, also used by scripts/seed.ts to stock a test database. */
export const sampleData = { people, seeds, memories, answersFor, homes, jobs }

export function makeDemo(saved: string | null, lang: Lang, save: (db: string) => void, changed: () => void) {
  let db: Db = emptyDb()
  try {
    if (saved) db = JSON.parse(saved)
  } catch {
    // A demo that can't be read is simply started again.
  }
  const l = (vi: string, en: string) => (lang === 'vi' ? vi : en)
  const as = <K extends Action>(id: string, action: K, args: Args<K>) => run(db, id, Date.now(), action, args)

  /** Sample people, yesterday's meals and tables ahead. Run at start, and again once you have a profile. */
  const stock = () => {
    for (const [i, [id, name, mascot, color, birthYear, gender, talk]] of people.entries())
      db.users[id] = {
        ...db.users[id], cancels: db.users[id]?.cancels ?? 0, id, name, username: handle(name), mascot, color, birthYear, gender, talk, city: 'Sài Gòn',
        foods: seeds.filter((s) => s[9].includes(id)).map((s) => s[0]), diets: [], blocked: db.users[id]?.blocked ?? [],
        languages: i % 3 === 0 ? ['vi', 'en'] : i % 4 === 1 ? ['vi', 'en', 'ko'] : ['vi'],
        prompts: answersFor(i).map(([q, vi, en]) => ({ q, a: l(vi, en) })),
        work: l(...jobs[i % jobs.length]),
        home: homes[i % homes.length], sign: signs[(i * 5) % 12], mbti: mbtis[(i * 7) % 16], spice: ((i % 3) + 1) as 1 | 2 | 3, drinks: (((i + 1) % 3) + 1) as 1 | 2 | 3,
        picks: Array.from({ length: 5 }, (_, k) => ({ q: (i + k) % PAIRS, a: ((i + k) % 2) as 0 | 1 })),
        // Hosts can be paid back by VietQR. Made-up accounts.
        bank: { bank: Object.keys(banks)[i % 5] as BankCode, account: `00${1000000 + i * 7919}`, holder: name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'D').toUpperCase() },
        // Everyone you ate with yesterday would eat with you again. Pick them back to become food friends.
        again: db.users[ME] ? ['me'] : [],
      }

    // A profile made before usernames gets one from its name.
    if (db.users[ME] && !db.users[ME].username) db.users[ME].username = handle(db.users[ME].name)
    // Keep every city stocked with tables that are still ahead.
    const now = Date.now()
    tidy(db, now)
    // Yesterday's meals are rebuilt on every start; keep the stickers you already gave.
    const gave = Object.fromEntries(Object.values(db.tables).filter((t) => t.id.startsWith('memory-')).map((t) => [t.id, t.thanks[ME] ?? {}]))
    for (const t of Object.values(db.tables)) if ((t.at < now && !t.seated.includes(ME)) || t.id.startsWith('memory-')) delete db.tables[t.id]
    db.stories = (db.stories ?? []).filter((x) => db.tables[x.table])
    // Yesterday's meals, so the stories feed has something in it.
    for (const [i, [dish, vi, en, who, capVi, capEn]] of memories.entries()) {
      const id = `memory-${i}`
      const at = now - (20 + i * 9) * HOUR
      db.tables[id] = {
        id, host: who[0], dish, title: l(vi, en), city: 'Sài Gòn', area: 'Bến Thành', at, seats: who.length, pay: 'split', amount: 80_000, womenOnly: false,
        question: '…', lang: 'vi', place: '', address: '', seated: [...who], confirmed: [...who], asks: [], chat: [], thanks: {},
      }
      const spot = demoPlace(demoPlaceId(dish, 'Bến Thành', i), dish, 'Bến Thành', lang)
      Object.assign(db.tables[id], { place: spot.name, placeId: spot.placeId, lat: spot.lat, lng: spot.lng })
      // You were at the first two, so there are stickers to hand out and a passport to start.
      if (i < 2 && db.users[ME]) {
        db.tables[id].seated.push(ME)
        db.tables[id].seats++
        db.tables[id].thanks = Object.fromEntries(who.map((w) => [w, { [ME]: 'yum' as const }]))
        db.tables[id].thanks[ME] = gave[id] ?? {}
      }
      // The first two had someone add a story as well.
      if (i < 2) db.stories.push({ id: `memory-tale-${i}`, kind: 'story', table: id, by: who[0], photo: `dish:${dish}`, caption: l('Bàn này vui ghê 🥰', 'This table was so fun 🥰'), at: at + MEAL / 2, hiddenBy: [], reportedBy: [], reactions: {} })
      db.stories.push({
        id: `memory-story-${i}`, table: id, by: who[1], photo: `dish:${dish}`, caption: l(capVi, capEn), at: at + MEAL, hiddenBy: [], reportedBy: [],
        reactions: Object.fromEntries(people.slice(0, 3 + i * 2).map((p, j) => [p[0], reactions[j % reactions.length]])),
      })
    }
    for (const [i, [dish, vi, en, city, area, hour, seats, pay, amount, who, askVi, askEn, women]] of seeds.entries()) {
      // Demos saved before vibes existed get them too.
      for (const x of Object.values(db.tables)) if (x.id.startsWith(`sample-${i}-`) && x.vibe === undefined) x.vibe = sampleVibes[i] ?? null
      if (Object.values(db.tables).some((x) => x.id.startsWith(`sample-${i}-`) && x.at > now)) continue
      const start = new Date(now).setHours(0, 0, 0, 0)
      let at = start + hour * HOUR
      while (at < now + 40 * 60_000 || db.tables[`sample-${i}-${at}`]) at += 24 * HOUR
      // A new id each time, so a table you ate at stays in your history.
      const id = `sample-${i}-${at}`
      db.tables[id] = {
        id, host: who[0], dish, title: l(vi, en), city, area, at, seats, pay, amount, womenOnly: !!women, question: l(askVi, askEn),
        ...(({ name, address, placeId, lat, lng }) => ({ place: name, address, placeId, lat, lng }))(demoPlace(demoPlaceId(dish, area, i % 6), dish, area, lang)),
        mins: [120, 90, 180, 60][i % 4], vibe: sampleVibes[i] ?? null, lgbtq: i === 8 || i === 12,
        seated: [...who], confirmed: [who[0]], asks: [], chat: [], thanks: {}, lang: i === 11 ? 'en' : i % 4 === 1 || /practice|co-working/.test(en) ? 'both' : 'vi',
      }
    }
  }
  stock()
  lookUpDemoPlaces((table) => db.tables[table]?.placeId)

  const done = () => {
    save(JSON.stringify(db))
    changed()
  }
  // Sample people act a moment later. If the plan changed meanwhile, they just don't.
  const later = (ms: number, f: () => void) =>
    setTimeout(() => {
      try {
        f()
        done()
      } catch (e) {
        if (!(e instanceof Nope)) throw e
      }
    }, ms)

  return async <K extends Action>(action: K, args: Args<K>): Promise<Result<K>> => {
    const isNew = action === 'save' && !db.users[ME]
    const result = as(ME, action, args)
    if (isNew) stock()
    if (!reads.includes(action)) done()
    if (action === 'ask') {
      const { id } = args as Args<'ask'>
      const host = db.tables[id].host
      later(3500, () => {
        as(host, 'decide', { id, person: ME, yes: true })
        as(host, 'say', { id, text: l(`Vào bàn thôi ${db.users[ME].name}! Tới nơi cứ nhắn nha.`, `You’re in, ${db.users[ME].name}! Text us when you get there.`) })
      })
    }
    if (action === 'host') {
      const { id } = result as { id: string }
      const t = db.tables[id]
      const guests = people.filter((p) => !t.womenOnly || p[5] === 'woman').slice(1)
      const lines = [l('Cho mình ngồi ké với, mình đói lắm rồi!', 'Scooch over, I’m starving!'), l('Chủ đề này đúng gu mình luôn.', 'This topic is so me.'), l('Mình biết quán này, gọi món để mình!', 'I know this place, let me order!')]
      for (const [i, g] of guests.filter((_, i) => i % 3 === 1).slice(0, 3).entries()) later(2500 + i * 2500, () => as(g[0], 'ask', { id, answer: lines[i] }))
    }
    // A friend you ask along says yes if they're free, and friends write back.
    if (action === 'invite') {
      const { id, person } = args as Args<'invite'>
      later(3500, () => {
        try {
          as(person, 'answer', { id, yes: true })
        } catch {
          // They're already eating somewhere else then.
          as(person, 'answer', { id, yes: false })
        }
      })
    }
    if (action === 'befriend' && (args as Args<'befriend'>).yes) {
      const { person } = args as Args<'befriend'>
      later(3500, () => as(person, 'befriend', { person: ME, yes: true }))
    }
    if (action === 'offerHost') {
      const { id, person } = args as Args<'offerHost'>
      if (person) later(3500, () => as(person, 'takeHost', { id, yes: true }))
    }
    if (action === 'tell') {
      const { person } = args as Args<'tell'>
      const said = (db.dms ?? []).filter((m) => m.from === ME && m.to === person).length
      const reply = [l('Đi ăn tiếp không? 😋', 'Shall we eat again? 😋'), l('Haha ok luôn!', 'Haha, deal!')][said - 1]
      if (reply) later(2200, () => as(person, 'tell', { person: ME, text: reply }))
    }
    if (action === 'post') {
      const { id } = result as { id: string }
      for (const [i, [who]] of people.slice(0, 4).entries()) later(2500 + i * 1800, () => as(who, 'react', { story: id, reaction: reactions[i % reactions.length] }))
    }
    // Share where you are, and the others on their way share too: a few hundred metres off, then closer.
    if (action === 'spot' && !(args as Args<'spot'>).off) {
      const t = db.tables[(args as Args<'spot'>).id]
      const at = t.lat != null && t.lng != null ? { lat: t.lat, lng: t.lng } : areaMiddle[t.area]
      for (const [i, o] of t.seated.filter((p) => p !== ME && db.users[p] && !t.spots?.[p]).slice(0, 3).entries())
        later(1500 + i * 1200, () => as(o, 'spot', { id: t.id, lat: at.lat + (i - 1) * 0.004, lng: at.lng + 0.005 - i * 0.002 }))
    }
    if (action === 'say' && (args as Args<'say'>).kind !== 'card' && (args as Args<'say'>).kind !== 'spot') {
      const t = db.tables[(args as Args<'say'>).id]
      const mine = t.chat.filter((m) => m.from === ME).length
      const other = t.seated.find((s) => s !== ME && db.users[s] && t.chat.at(-2)?.from !== s)
      const reply = [l('Haha chốt luôn!', 'Haha, deal!'), l('Mình mặc áo xanh lá nha, dễ tìm.', 'I’ll be in a green shirt, easy to spot.')][mine - 1]
      if (other && reply) later(2200, () => as(other, 'say', { id: t.id, text: reply }))
    }
    // Screens must never hold the live data, or they would miss changes to it.
    return (result === undefined ? result : JSON.parse(JSON.stringify(result))) as Result<K>
  }
}
