import type { Two } from './words'

/**
 * The cards for the table games. Everyone here just met, so nothing asks about
 * looks, love, money, politics or religion, and nothing needs a long history together.
 */
export type Game = 'likely' | 'either' | 'lie'

export const likely: Two[] = [
  ['gọi món siêu cay', 'order the spiciest thing on the menu'],
  ['ăn hết phần của người khác', 'finish everyone else’s food'],
  ['lạc đường dù đang mở bản đồ', 'get lost with the map open'],
  ['bắt chuyện với người ngồi bàn bên', 'make friends with the next table'],
  ['ngủ quên mất chuyến bay', 'sleep through a flight'],
  ['bỏ việc đi mở quán cà phê', 'quit their job to open a café'],
  ['hát karaoke không cần mời', 'grab the karaoke mic first'],
  ['sống sót một tuần trong rừng', 'survive a week in the jungle'],
  ['nhận nuôi thêm một con mèo', 'come home with another cat'],
  ['nổi tiếng trên TikTok vì một chuyện ngớ ngẩn', 'go viral for something silly'],
  ['chụp 20 tấm hình trước khi ăn', 'take 20 photos before eating'],
  ['biết quán ngon trong mọi con hẻm', 'know a great place in every alley'],
  ['đặt vé đi Đà Lạt lúc nửa đêm', 'book a trip to Đà Lạt at midnight'],
  ['khóc khi xem phim hoạt hình', 'cry at a cartoon'],
  ['trả lời tin nhắn sau ba ngày', 'text back three days later'],
  ['thắng một cuộc thi ăn', 'win an eating contest'],
  ['nói được năm thứ tiếng', 'speak five languages'],
  ['mặc cả thắng người bán ở chợ Bến Thành', 'get the best deal at Bến Thành market'],
  ['dậy lúc 5 giờ sáng đi tập', 'be at the gym by 5am'],
  ['kể chuyện ma làm cả bàn sợ', 'tell the best ghost story'],
  ['mang áo mưa ngay cả khi trời nắng', 'carry a raincoat on a sunny day'],
  ['làm tổ trưởng của chuyến đi này', 'end up planning the group trip'],
  ['nấu được một bữa cho mười người', 'cook dinner for ten'],
  ['chạy xe ôm cho cả nhóm về', 'make sure everyone gets home'],
]

export const either: [Two, Two][] = [
  [['Biển', 'Beach'], ['Núi', 'Mountains']],
  [['Đà Lạt se lạnh', 'Chilly Đà Lạt'], ['Phú Quốc đầy nắng', 'Sunny Phú Quốc']],
  [['Ăn một món cả đời', 'One dish for life'], ['Không bao giờ ăn lại món cũ', 'Never the same dish twice']],
  [['Bỏ điện thoại một tuần', 'No phone for a week'], ['Bỏ cà phê một tháng', 'No coffee for a month']],
  [['Đọc được suy nghĩ', 'Read minds'], ['Tàng hình', 'Be invisible']],
  [['Về quá khứ', 'Visit the past'], ['Tới tương lai', 'Visit the future']],
  [['Nói chuyện với động vật', 'Talk to animals'], ['Nói mọi thứ tiếng', 'Speak every language']],
  [['Kẹt xe một tiếng', 'An hour in traffic'], ['Đi bộ một tiếng dưới mưa', 'An hour walking in the rain']],
  [['Nấu cho cả nhà', 'Cook for everyone'], ['Rửa hết chén', 'Do all the dishes']],
  [['Có kế hoạch từng giờ', 'Plan every hour'], ['Tới đâu hay tới đó', 'See what happens']],
  [['Hát trước đám đông', 'Sing to a crowd'], ['Nhảy trước đám đông', 'Dance for a crowd']],
  [['Nhà giữa phố', 'A place downtown'], ['Nhà vườn ngoại ô', 'A garden out of town']],
  [['Biết mọi quán ngon', 'Know every great restaurant'], ['Nấu ngon hơn mọi quán', 'Cook better than all of them']],
  [['Tết ở nhà', 'Tết at home'], ['Tết đi chơi xa', 'Tết travelling']],
  [['Phim ở rạp', 'Movie at the cinema'], ['Phim trên giường', 'Movie in bed']],
  [['Gọi điện', 'Call'], ['Nhắn tin', 'Text']],
  [['Xoài xanh muối ớt', 'Green mango and chilli salt'], ['Xoài chín', 'Ripe mango']],
  [['Mưa Sài Gòn', 'Saigon rain'], ['Nắng Sài Gòn', 'Saigon sun']],
  [['Thức tới sáng', 'Up all night'], ['Dậy đón bình minh', 'Up for sunrise']],
  [['Làm ít lương vừa', 'Less work, less pay'], ['Làm nhiều lương cao', 'More work, more pay']],
]

/** Nudges for people who can't think of anything about themselves. */
export const lieIdeas: Two[] = [
  ['Món lạ nhất từng ăn', 'The strangest thing you’ve eaten'],
  ['Việc làm đầu tiên', 'Your first job'],
  ['Chỗ xa nhất từng tới', 'The furthest you’ve been'],
  ['Một lần gặp người nổi tiếng', 'A time you met someone famous'],
  ['Tài lẻ ít ai biết', 'A hidden talent'],
  ['Chuyện hồi đi học', 'Something from school'],
  ['Thứ bạn sợ', 'Something you’re scared of'],
  ['Một lần đi lạc', 'A time you got lost'],
  ['Biệt danh hồi nhỏ', 'A childhood nickname'],
  ['Thứ bạn sưu tầm', 'Something you collect'],
  ['Con vật từng nuôi', 'A pet you’ve had'],
  ['Một lần thắng giải gì đó', 'Something you once won'],
]
