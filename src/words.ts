import type { FriendMessage, RemoveReason, CancelReason, Diet, Dish, GuestNote, HostNote, Language, Pay, Problem, Reaction, Sign, Sticker, TableLang, Vibe } from '../shared/core'

export type Lang = 'vi' | 'en'
/** Both languages sit side by side in the code, so neither gets forgotten. */
export type Two = readonly [vi: string, en: string]

export const dishName: Record<Dish, Two> = {
  pho: ['Phở, bún', 'Noodle soup'], comtam: ['Cơm tấm', 'Broken rice'], bundau: ['Bún đậu', 'Tofu & noodles'], lau: ['Lẩu', 'Hotpot'],
  nuong: ['Đồ nướng', 'Grill'], oc: ['Ốc', 'Snails'], haisan: ['Hải sản', 'Seafood'], banhxeo: ['Bánh xèo', 'Crispy pancake'],
  banhmi: ['Bánh mì', 'Bánh mì'], xien: ['Xiên que', 'Skewers'], chay: ['Đồ chay', 'Vegetarian'], caphe: ['Cà phê', 'Coffee'],
  trasua: ['Trà sữa', 'Milk tea'], matcha: ['Matcha', 'Matcha'], che: ['Chè, kem', 'Sweet treats'],
}
export const dietName: Record<Diet, Two> = {
  vegetarian: ['Ăn chay', 'Vegetarian'], 'no-beef': ['Không ăn bò', 'No beef'], 'no-seafood': ['Không hải sản', 'No seafood'],
  'no-spice': ['Không ăn cay', 'Nothing spicy'], halal: ['Halal', 'Halal'],
}
export const stickerName: Record<Sticker, Two> = {
  joy: ['Vui xỉu', 'So funny'], clock: ['Đúng giờ', 'On time'], yum: ['Sành ăn', 'Knows food'], ear: ['Biết lắng nghe', 'Good listener'],
  fire: ['Chuyện hay', 'Great stories'], heart: ['Muốn ăn cùng nữa', 'Again please'],
}
export const payName: Record<Pay, Two> = {
  each: ['Ai ăn nấy trả', 'Pay for your own'], split: ['Chia đều', 'Split evenly'], price: ['Giá mỗi người', 'Set price each'], treat: ['Chủ bàn bao', 'Host is paying'],
}
export const payNote: Record<Pay, Two> = {
  each: ['Món ai gọi người đó trả', 'Everyone covers what they order'], split: ['Cộng hết rồi chia đầu người', 'Add it up, divide by heads'],
  price: ['Bạn đặt giá, gặp nhau rồi trả', 'You name the price, paid in person'], treat: ['Hôm nay bạn mời cả bàn', 'This one is on you'],
}
export const talkName: Record<1 | 2 | 3, Two> = { 1: ['Thích nghe hơn', 'Rather listen'], 2: ['Tuỳ hôm', 'Depends on the day'], 3: ['Nói không ngừng', 'Never stop talking'] }

export const problemText: Record<Problem | 'offline' | 'oops' | 'location' | 'too-late', Two> = {
  'sign-in': ['Bạn cần đăng nhập và tạo hồ sơ trước.', 'Sign in and create your profile first.'],
  'bad-input': ['Có chỗ chưa đúng. Xem lại rồi thử lần nữa nhé.', 'Something in there isn’t right. Check it and try again.'],
  'too-young': ['Scooch dành cho người đã đủ 18 tuổi.', 'Scooch is for people who are already 18.'],
  gone: ['Bàn này không còn nữa.', 'This table is no longer here.'],
  full: ['Bàn vừa kín chỗ mất rồi.', 'The table just filled up.'],
  past: ['Giờ này đã qua hoặc sát quá. Chọn giờ muộn hơn nhé.', 'That time has passed or is too soon. Pick a later one.'],
  'too-late': ['Trễ mất rồi. Bàn ngừng nhận người 1 tiếng trước giờ ăn.', 'Too late to join. Tables stop taking requests 1 hour before they start.'],
  'women-only': ['Bàn này chỉ dành cho nữ, nên mình không gửi lời xin ngồi được. Còn nhiều bàn khác nhé!', 'This table is for women only, so your request can’t be sent. Plenty of other tables are open to you!'],
  clash: ['Hai bữa phải cách nhau ít nhất 4 tiếng.', 'Meals need to be at least 4 hours apart from your other plans.'],
  'meal-over': ['Bữa ăn kết thúc rồi nên không đăng được nữa. Ảnh vẫn thêm được vào album của bàn.', 'The meal is over, so you can’t post it now. You can still add photos to the table’s album.'],
  'day-full': ['Mỗi ngày tối đa 2 bữa thôi. Chọn ngày khác nhé.', 'Two meals a day is the limit. Pick another day.'],
  taken: ['Tên người dùng hoặc email này đã thuộc về một tài khoản Scooch khác. Thử cái khác nhé.', 'That username or email already belongs to another Scooch account. Try a different one.'],
  'wrong-code': ['Mã chưa đúng. Xem lại email nhé.', 'That code isn’t right. Check the email again.'],
  'code-expired': ['Mã đã hết hạn. Gửi mã mới nhé.', 'That code ran out. Send a new one.'],
  'not-yours': ['Chỉ người trong bàn mới làm được việc này.', 'Only people at the table can do that.'],
  'too-fast': ['Từ từ thôi, thử lại sau vài giây.', 'Easy there. Try again in a few seconds.'],
  'too-many': ['Bạn đang mở tối đa số bàn rồi. Chờ một bàn ăn xong rồi mở tiếp nhé.', 'You have as many tables open as you can. Open another once one of them is over.'],
  banned: ['Tài khoản này đã bị khoá vì vi phạm quy tắc của Scooch.', 'This account was closed for breaking Scooch’s rules.'],
  paused: ['Bạn đang tạm nghỉ vì huỷ sát giờ hoặc bùng kèo. Hết hạn thì xin ghế lại được nhé.', 'You’re on a short break after a late cancel or a missed meal. You can join tables again when it ends.'],
  'agree-first': ['Đồng ý với quy tắc của Scooch trước nhé.', 'Agree to Scooch’s rules first.'],
  'not-open': ['Scooch chưa mở ở thành phố này. Sắp rồi!', 'Scooch isn’t open in this city yet. Soon!'],
  offline: ['Chưa kết nối được. Kiểm tra mạng rồi thử lại.', 'Can’t connect. Check your internet and try again.'],
  oops: ['Có lỗi từ phía Scooch, chưa làm được việc này. Thử lại nhé.', 'Something went wrong on our side, so that didn’t go through. Try again.'],
  'too-late-cancel': ['Còn chưa tới 1 tiếng nên không huỷ bàn được nữa. Nếu bạn không đi được, hãy nhờ người khác làm chủ bàn.', 'It’s less than an hour away, so the table can’t be cancelled. If you can’t make it, ask someone else to host.'],
  location: ['Scooch chưa được xem vị trí. Bật trong Cài đặt của máy nhé.', 'Scooch can’t see your location. Turn it on in your phone’s Settings.'],
}

export const cards: Two[] = [
  ['Món nào bạn ăn ba ngày liền vẫn không chán?', 'What could you eat three days in a row?'],
  ['Quán ruột mà bạn ngại chia sẻ vì sợ đông?', 'Which favourite spot do you keep secret so it won’t get busy?'],
  ['Lần gần nhất bạn cười đau bụng là vì chuyện gì?', 'What last made you laugh until it hurt?'],
  ['Nếu được nghỉ làm một tháng có lương, tuần đầu bạn làm gì?', 'You get a month off with pay. What happens in week one?'],
  ['Món nào ai cũng khen mà bạn không hiểu nổi?', 'Which dish does everyone love that you just don’t get?'],
  ['Điều nhỏ xíu nào dạo này làm bạn vui?', 'What tiny thing has made you happy lately?'],
  ['Bạn từng mê điều gì hồi bé mà giờ kể ra thấy quê?', 'What were you obsessed with as a kid that’s embarrassing now?'],
  ['Phở Bắc hay phở Nam? Bảo vệ ý kiến trong 30 giây.', 'Northern or southern phở? Defend it in 30 seconds.'],
  ['Ai trong bàn này có vẻ nấu ăn ngon nhất? Chỉ tay nào.', 'Who here looks like the best cook? Point on three.'],
  ['Lời khuyên dở nhất bạn từng nghe theo?', 'What’s the worst advice you ever followed?'],
]

export const languageName: Record<Language, Two> = {
  vi: ['Tiếng Việt', 'Vietnamese'], en: ['Tiếng Anh', 'English'], ko: ['Tiếng Hàn', 'Korean'], ja: ['Tiếng Nhật', 'Japanese'], zh: ['Tiếng Trung', 'Chinese'],
  fr: ['Tiếng Pháp', 'French'], de: ['Tiếng Đức', 'German'], es: ['Tiếng Tây Ban Nha', 'Spanish'], th: ['Tiếng Thái', 'Thai'],
}
export const tableLangName: Record<TableLang, Two> = { vi: ['Nói tiếng Việt', 'In Vietnamese'], en: ['Nói tiếng Anh', 'In English'], both: ['Trao đổi Việt–Anh', 'Vietnamese–English exchange'] }
export const reactionName: Record<Reaction, Two> = { yum: ['Ngon quá', 'Yum'], fire: ['Đỉnh', 'Fire'], lol: ['Haha', 'Haha'], love: ['Yêu thích', 'Love'], clap: ['Vỗ tay', 'Clap'] }
export const reactionEmoji: Record<Reaction, string> = { yum: '😋', fire: '🔥', lol: '😂', love: '❤️', clap: '👏' }

/** Profile prompts. Their order matters: profiles store the number, so new ones go at the end. PROMPTS in shared/core.ts counts them. */
export const prompts: Two[] = [
  ['Món mình có thể ăn mỗi ngày', 'A dish I could eat every day'],
  ['Quán ruột mà mình sẽ dẫn bạn tới', 'My go-to spot I’d take you to'],
  ['Chuyện mình kể hoài không chán', 'A story I never get tired of telling'],
  ['Dạo này mình đang mê', 'Lately I’m obsessed with'],
  ['Chủ đề làm mình nói không ngừng', 'Get me talking about'],
  ['Mình đang muốn học', 'Something I want to learn'],
  ['Cuối tuần lý tưởng của mình', 'My ideal weekend'],
  ['Một điều bất ngờ về mình', 'A surprising thing about me'],
  ['Món mình không bao giờ ăn', 'A food I’ll never eat'],
  ['Hỏi mình về', 'Ask me about'],
  ['Mình mới chuyển tới đây vì', 'I moved here because'],
  ['Bạn ăn chung lý tưởng là người', 'The ideal table mate is someone who'],
  ['Món mình nấu ngon nhất', 'The dish I cook best'],
  ['Hai sự thật và một lời nói dối', 'Two truths and a lie'],
  ['Red flag của mình ở bàn ăn', 'My red flag at the table'],
  ['Green flag mình tìm ở bạn ăn', 'A green flag in a table mate'],
  ['Mình sẽ cãi tới cùng rằng', 'I’ll argue to the end that'],
  ['Bài tủ karaoke của mình', 'My karaoke song'],
  ['Niềm vui nhỏ của mình', 'My simple pleasures'],
  ['Mình biết tụi mình hợp nếu', 'We’ll get along if'],
  ['Bữa ăn nhớ nhất đời', 'My most memorable meal'],
  ['Thứ mình luôn mang theo', 'Something I always carry'],
  ['Chủ đề mình nghe cả ngày không chán', 'A topic I could listen to for hours'],
  ['Chuyến đi gần nhất của mình', 'My most recent trip'],
]

/** Prompts in groups, like a dating app's prompt picker. Every prompt is in exactly one. */
export const promptGroups: [Two, number[]][] = [
  [['Về mình', 'About me'], [2, 3, 6, 7, 10, 13, 17, 18, 21, 23]],
  [['Ăn uống', 'Food'], [0, 1, 8, 12, 20]],
  [['Bắt chuyện', 'Let’s chat about'], [4, 5, 9, 16, 22]],
  [['Bạn ăn', 'Table mates'], [11, 14, 15, 19]],
]

export const signName: Record<Sign, Two> = {
  aries: ['Bạch Dương', 'Aries'], taurus: ['Kim Ngưu', 'Taurus'], gemini: ['Song Tử', 'Gemini'], cancer: ['Cự Giải', 'Cancer'],
  leo: ['Sư Tử', 'Leo'], virgo: ['Xử Nữ', 'Virgo'], libra: ['Thiên Bình', 'Libra'], scorpio: ['Bọ Cạp', 'Scorpio'],
  sagittarius: ['Nhân Mã', 'Sagittarius'], capricorn: ['Ma Kết', 'Capricorn'], aquarius: ['Bảo Bình', 'Aquarius'], pisces: ['Song Ngư', 'Pisces'],
}
export const spiceName: Record<1 | 2 | 3, Two> = { 1: ['Không cay', 'No chilli'], 2: ['Cay vừa', 'A little heat'], 3: ['Cay xé lưỡi', 'Bring all the chilli'] }
export const drinkName: Record<1 | 2 | 3, Two> = { 1: ['Không uống', 'Doesn’t drink'], 2: ['Thỉnh thoảng', 'Sometimes'], 3: ['Một hai ba dzô', 'Always up for a round'] }

/** "This or that": quick picks. Their order matters, as with prompts. PAIRS in shared/core.ts counts them. */
export const pairs: [Two, Two][] = [
  [['Phở Bắc', 'Northern phở'], ['Phở Nam', 'Southern phở']],
  [['Cà phê sữa đá', 'Iced milk coffee'], ['Trà sữa', 'Milk tea']],
  [['Ăn sáng sớm', 'Early breakfast'], ['Ăn khuya', 'Late-night food']],
  [['Quán vỉa hè', 'Street stall'], ['Nhà hàng máy lạnh', 'Air-con restaurant']],
  [['Mình gọi món cho cả bàn', 'I order for everyone'], ['Ai gọi nấy', 'Everyone picks their own']],
  [['Nước mắm', 'Fish sauce'], ['Tương ớt', 'Chilli sauce']],
  [['Chụp hình món trước', 'Photo first'], ['Ăn liền', 'Eat right away']],
  [['Tới sớm 10 phút', '10 minutes early'], ['Tới trễ “một xíu”', '“Just a bit” late']],
]

/** Food levels, from trying new dishes. See FOOD_LEVELS in shared/core.ts for how many each takes. */
export const foodLevelName: Two[] = [['Ham thử', 'Taster'], ['Thợ săn món', 'Dish hunter'], ['Bậc thầy món ăn', 'Food master']]

/** A few meals in, people earn a title. */
export const milestones: [number, Two][] = [[5, ['Khách quen', 'Regular']], [10, ['Dân sành ăn', 'Food lover']], [25, ['Trùm kèo', 'Table legend']], [50, ['Huyền thoại', 'Legend of the street']]]
export const milestone = (meals: number) => [...milestones].reverse().find(([n]) => meals >= n)?.[1] ?? null

/** "1 meal", "3 meals": English needs the s, Vietnamese doesn't. */
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

/** Who a table is for: the label, and what it means for someone thinking of joining. */
export const forName: Record<'women' | 'lgbtq', Two> = { women: ['Chỉ dành cho nữ', 'Girls only'], lgbtq: ['LGBTQ+', 'LGBTQ+'] }
export const forNote: Record<'women' | 'lgbtq', Two> = {
  women: ['Ai cũng thấy bàn này, nhưng chỉ nữ mới xin ngồi được', 'Everyone can see it, but only women can ask to join'],
  lgbtq: ['Không gian thân thiện với LGBTQ+, ai cũng ngồi cùng được', 'An LGBTQ+ friendly space, and everyone is welcome to join'],
}

/** A table's vibe: its name and what to expect. */
export const vibeName: Record<Vibe, Two> = {
  chill: ['Thư giãn', 'Chill'], deep: ['Tâm sự', 'Deep talk'], romantic: ['Lãng mạn', 'Romantic'],
  lively: ['Sôi động', 'Lively'], quiet: ['Nhẹ nhàng', 'Quiet'], foodie: ['Mê ăn', 'Foodie'],
}
export const vibeNote: Record<Vibe, Two> = {
  chill: ['Không áp lực, ăn rồi nói chuyện linh tinh', 'No pressure, good food and easy chat'],
  deep: ['Câu hỏi thật, chuyện thật, nghe nhiều hơn nói', 'Real questions, real stories, more listening'],
  romantic: ['Cho người độc thân muốn gặp ai đó đặc biệt', 'For singles hoping to meet someone special'],
  lively: ['Đông vui, cười nhiều, có khi lai rai', 'Loud, fun, lots of laughing, maybe a round'],
  quiet: ['Chỗ yên tĩnh, ít người, hợp người hướng nội', 'A calm spot, fewer people, introvert friendly'],
  foodie: ['Đến vì món ăn, gọi thử nhiều món', 'Here for the food: order lots and share'],
}
/** Private feedback notes after a meal. The first few are kind; the rest help someone get better. */
export const noteName: Record<HostNote | GuestNote, Two> = {
  welcoming: ['Đón tiếp chu đáo', 'Made us welcome'], 'great-place': ['Chọn quán ngon', 'Great find'], 'kept-it-going': ['Giữ chuyện vui', 'Kept it going'],
  'well-organised': ['Sắp xếp gọn', 'Well organised'], 'started-late': ['Bắt đầu trễ', 'Started late'], 'hard-to-find': ['Khó tìm chỗ', 'Hard to find'], 'too-loud': ['Quán ồn quá', 'Too loud to talk'],
  friendly: ['Thân thiện', 'Friendly'], 'good-listener': ['Biết lắng nghe', 'Good listener'], fun: ['Vui tính', 'Fun'], 'on-time': ['Đúng giờ', 'On time'],
  'came-late': ['Đến trễ', 'Came late'], 'on-phone': ['Hay xem điện thoại', 'On their phone'], 'talked-over': ['Hay nói chen', 'Talked over others'],
}
/** Notes that are about getting better, shown softly. */
export const softNotes = new Set<string>(['started-late', 'hard-to-find', 'too-loud', 'came-late', 'on-phone', 'talked-over'])
/** Why a host takes someone off the table. */
export const removeName: Record<RemoveReason, Two> = {
  'no-answer': ['Không trả lời tin nhắn', 'Not answering messages'], 'plans-changed': ['Bàn cần ít người hơn', 'I need fewer people'], rude: ['Thô lỗ', 'Rude or disrespectful'],
  unsafe: ['Thấy không an toàn', 'Made someone feel unsafe'], fake: ['Hồ sơ giả hoặc bán hàng', 'Fake profile or selling'], other: ['Lý do khác', 'Something else'],
}
export const reasonName: Record<CancelReason, Two> = {
  sick: ['Mình bị ốm', 'I’m unwell'], emergency: ['Có việc gấp', 'Something urgent came up'], 'place-closed': ['Quán đóng cửa', 'The place is closed'],
  'too-few': ['Chưa đủ người', 'Not enough people'], 'plans-changed': ['Kế hoạch thay đổi', 'My plans changed'], other: ['Lý do khác', 'Something else'],
}

/** A friend's message in one line, for lists, banners and reports. Never spells out where someone is. */
export const friendWords = (m: Pick<FriendMessage, 'kind' | 'text'>): Two => (m.kind === 'sticker' ? ['Sticker', 'Sticker'] : m.kind === 'spot' ? ['📍 Vị trí', '📍 Location'] : [m.text, m.text])
