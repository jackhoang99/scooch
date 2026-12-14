import type { Diet, Dish, Pay, Problem, Sticker } from '../shared/core'

export type Lang = 'vi' | 'en'
/** Both languages sit side by side in the code, so neither gets forgotten. */
export type Two = readonly [vi: string, en: string]

export const dishName: Record<Dish, Two> = {
  pho: ['Phở, bún', 'Noodle soup'], comtam: ['Cơm tấm', 'Broken rice'], bundau: ['Bún đậu', 'Tofu & noodles'], lau: ['Lẩu', 'Hotpot'],
  nuong: ['Đồ nướng', 'Grill'], oc: ['Ốc', 'Snails'], haisan: ['Hải sản', 'Seafood'], banhxeo: ['Bánh xèo', 'Crispy pancake'],
  banhmi: ['Bánh mì', 'Bánh mì'], xien: ['Xiên que', 'Skewers'], chay: ['Đồ chay', 'Vegetarian'], caphe: ['Cà phê', 'Coffee'],
  trasua: ['Trà sữa', 'Milk tea'], che: ['Chè, kem', 'Sweet treats'],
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

export const problemText: Record<Problem | 'offline', Two> = {
  'sign-in': ['Bạn cần tạo hồ sơ trước.', 'Create your profile first.'],
  'bad-input': ['Có chỗ chưa đúng. Xem lại rồi thử lần nữa nhé.', 'Something in there isn’t right. Check it and try again.'],
  'too-young': ['Scooch dành cho người đã đủ 18 tuổi.', 'Scooch is for people who are already 18.'],
  gone: ['Bàn này không còn nữa.', 'This table is no longer here.'],
  full: ['Bàn vừa kín chỗ mất rồi.', 'The table just filled up.'],
  past: ['Giờ này đã qua hoặc sát quá. Chọn giờ muộn hơn nhé.', 'That time has passed or is too soon. Pick a later one.'],
  clash: ['Trùng giờ với một bữa khác đã hẹn.', 'That clashes with another meal already planned.'],
  'not-yours': ['Chỉ người trong bàn mới làm được việc này.', 'Only people at the table can do that.'],
  'too-fast': ['Từ từ thôi, thử lại sau vài giây.', 'Easy there. Try again in a few seconds.'],
  'too-many': ['Mỗi người mở tối đa 5 bàn cùng lúc.', 'You can have up to 5 tables open at once.'],
  offline: ['Chưa kết nối được. Kiểm tra mạng rồi thử lại.', 'Can’t connect. Check your internet and try again.'],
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
