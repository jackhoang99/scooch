import { Nope, emptyDb, reads, run, tidy } from '../shared/core.ts'
import type { Action, Args, Db, Plan, Profile, Result } from '../shared/core.ts'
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
]
type Seed = [dish: Plan['dish'], vi: string, en: string, city: Plan['city'], area: string, hour: number, seats: number, pay: Plan['pay'], amount: number, who: string[], askVi: string, askEn: string, women?: true]
const seeds: Seed[] = [
  ['bundau', 'Bún đậu, nghỉ việc và những chuyện khó nói', 'Tofu noodles, quitting jobs and other hard talks', 'Sài Gòn', 'Tân Định', 12, 5, 'split', 70_000, ['linh', 'huy', 'ngan'], 'Bạn đang muốn bỏ cái gì?', 'What are you thinking of quitting?'],
  ['oc', 'Ăn ốc nói mò về vũ trụ', 'Snails and wild guesses about space', 'Sài Gòn', 'Chợ Lớn', 19, 6, 'each', 120_000, ['duy', 'maichi', 'son', 'tu'], 'Có người ngoài hành tinh không?', 'Are we alone out there?'],
  ['caphe', 'Một ly cà phê, hỏi gì cũng được về nghề thiết kế', 'One coffee, ask me anything about design work', 'Sài Gòn', 'Thảo Điền', 15.5, 2, 'treat', 0, ['thao'], 'Bạn muốn hỏi gì nhất?', 'What do you want to ask most?'],
  ['lau', 'Hội con gái ăn lẩu, xả stress', 'Girls’ hotpot night, stress left at the door', 'Sài Gòn', 'Phú Nhuận', 18.5, 6, 'split', 180_000, ['vy', 'baoanh', 'ngan'], 'Tuần này của bạn mấy điểm?', 'Your week, out of ten?', true],
  ['comtam', 'Cơm tấm với dân làm startup', 'Broken rice with startup people', 'Sài Gòn', 'Bình Thạnh', 36, 6, 'each', 55_000, ['minh', 'khoa', 'vy'], 'Bạn đang làm gì hay ho?', 'What are you building?'],
  ['banhxeo', 'Dân miền Trung xa nhà, tụ lại', 'From central Vietnam, far from home', 'Sài Gòn', 'Gò Vấp', 42.5, 5, 'price', 90_000, ['son', 'maichi'], 'Quê bạn ở đâu?', 'Where is home?'],
  ['chay', 'Ăn chay lần đầu cho biết', 'First-timers try vegetarian', 'Sài Gòn', 'Bến Thành', 35.5, 4, 'each', 65_000, ['ngan', 'khoa'], 'Sao bạn muốn thử?', 'Why try it now?'],
  ['pho', 'Phở sáng sớm rồi đi dạo Hồ Gươm', 'Early phở, then a walk around the lake', 'Hà Nội', 'Hoàn Kiếm', 31, 4, 'each', 60_000, ['tu', 'thao'], 'Bạn dậy sớm nổi không?', 'Can you really get up that early?'],
  ['nuong', 'Đồ nướng và nhạc indie Việt', 'Grill and Vietnamese indie music', 'Hà Nội', 'Cầu Giấy', 19, 6, 'split', 160_000, ['khoa', 'linh', 'duy'], 'Bài nào đang nghe đi nghe lại?', 'What song is on repeat?'],
  ['che', 'Chè rồi kể chuyện crush', 'Something sweet and crush stories', 'Hà Nội', 'Tây Hồ', 16, 4, 'each', 35_000, ['baoanh', 'vy'], 'Có crush chưa?', 'Got a crush?'],
  ['haisan', 'Hải sản bên biển cho người mới đến', 'Seafood by the beach for newcomers', 'Đà Nẵng', 'An Thượng', 18.5, 6, 'split', 200_000, ['huy', 'maichi', 'minh'], 'Bạn đến Đà Nẵng vì gì?', 'What brought you to Đà Nẵng?'],
  ['banhmi', 'Bánh mì và tập nói tiếng Anh', 'Bánh mì and English practice', 'Đà Nẵng', 'Hải Châu', 12, 5, 'each', 30_000, ['son', 'ngan'], 'Vì sao bạn học tiếng Anh?', 'Why are you learning English?'],
]

export function makeDemo(saved: string | null, lang: Lang, save: (db: string) => void, changed: () => void) {
  let db: Db = emptyDb()
  try {
    if (saved) db = JSON.parse(saved)
  } catch {
    // A demo that can't be read is simply started again.
  }
  const l = (vi: string, en: string) => (lang === 'vi' ? vi : en)
  const as = <K extends Action>(id: string, action: K, args: Args<K>) => run(db, id, Date.now(), action, args)

  for (const [id, name, mascot, color, birthYear, gender, talk] of people)
    db.users[id] ??= { id, name, mascot, color, birthYear, gender, talk, city: 'Sài Gòn', foods: seeds.filter((s) => s[9].includes(id)).map((s) => s[0]), diets: [], blocked: [] }

  // Keep every city stocked with tables that are still ahead.
  const now = Date.now()
  tidy(db, now)
  for (const t of Object.values(db.tables)) if (t.at < now && !t.seated.includes(ME)) delete db.tables[t.id]
  for (const [i, [dish, vi, en, city, area, hour, seats, pay, amount, who, askVi, askEn, women]] of seeds.entries()) {
    if (Object.values(db.tables).some((x) => x.id.startsWith(`sample-${i}-`) && x.at > now)) continue
    const start = new Date(now).setHours(0, 0, 0, 0)
    let at = start + hour * HOUR
    while (at < now + 40 * 60_000 || db.tables[`sample-${i}-${at}`]) at += 24 * HOUR
    // A new id each time, so a table you ate at stays in your history.
    const id = `sample-${i}-${at}`
    db.tables[id] = {
      id, host: who[0], dish, title: l(vi, en), city, area, at, seats, pay, amount, womenOnly: !!women, question: l(askVi, askEn),
      place: l('Quán Ví Dụ', 'Example Kitchen'), address: l(`12 đường Ví Dụ, ${area}`, `12 Example Street, ${area}`),
      seated: [...who], asks: [], chat: [], thanks: {},
    }
  }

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
    const result = as(ME, action, args)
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
    if (action === 'say' && (args as Args<'say'>).kind !== 'card') {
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
