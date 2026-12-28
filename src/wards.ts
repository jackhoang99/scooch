import type { Two } from './words.ts'

/**
 * What to know about each Sài Gòn ward: the old wards in it (July 2025), one line of its history, and what it's known for.
 * Mostly from Báo Công giáo và Dân tộc's series on ward names and other news and guide pages, read in December 2026.
 * From general knowledge, not looked up: Phú Nhuận's old wards and its railway, the Thủ Thiêm ferry, and the planes over Tân Sơn Hòa.
 * Where sources disagree on a year or a story, the line leaves it out or says it's a story. Other cities have none yet.
 */
export const wardInfo: Record<string, { about: Two; history: Two; known: Two }> = {
  'Bến Thành': {
    about: ['Phạm Ngũ Lão, Nguyễn Thái Bình, Bến Thành và một phần Cầu Ông Lãnh, quận 1 cũ.', 'Phạm Ngũ Lão, Nguyễn Thái Bình, Bến Thành and part of Cầu Ông Lãnh, in old District 1.'],
    history: ['Tên có từ ngôi chợ cạnh bến sông vào thành Phiên An, đầu thế kỷ 19. Chợ dời về chỗ hiện nay đầu những năm 1910.', 'Named after an early 1800s market by the river landing (bến) for the Phiên An citadel (thành). It moved to today’s spot in the early 1910s.'],
    known: ['Chợ Bến Thành và tháp đồng hồ.', 'Bến Thành market and its clock tower.'],
  },
  'Xuân Hòa': {
    about: ['Phường Võ Thị Sáu và một phần phường 4, quận 3 cũ.', 'Võ Thị Sáu and part of Ward 4, in old District 3.'],
    history: ['Tên một ngôi làng xưa, đã có trên bản đồ Sài Gòn năm 1882.', 'The name of an old village, already on the 1882 map of Sài Gòn.'],
    known: ['Hồ Con Rùa và Bảo tàng Chứng tích Chiến tranh.', 'Turtle Lake and the War Remnants Museum.'],
  },
  'An Đông': {
    about: ['Phường 5, 7 và 9, quận 5 cũ.', 'Wards 5, 7 and 9 of old District 5.'],
    history: ['Đầu thế kỷ 19 là thôn Tân An Đông. Chợ An Đông có từ thời Pháp, xây lại lớn như nay năm 1991.', 'It was Tân An Đông village in the early 1800s. The market dates from French times and was rebuilt, much bigger, in 1991.'],
    known: ['Chợ An Đông và hàng chè Thái trên đường Nguyễn Tri Phương.', 'An Đông market, and the chè Thái dessert shops on Nguyễn Tri Phương street.'],
  },
  'An Khánh': {
    about: ['Thủ Thiêm, An Lợi Đông, Thảo Điền, An Khánh và một phần An Phú, bên kia sông.', 'Thủ Thiêm, An Lợi Đông, Thảo Điền, An Khánh and part of An Phú, across the river.'],
    history: ['Tên làng thời Pháp, ghép từ Bình Khánh và các làng An Lợi. Trước kia qua đây phải đi phà Thủ Thiêm.', 'A French-era village name, joining Bình Khánh with the An Lợi villages. People used to cross here on the Thủ Thiêm ferry.'],
    known: ['Thảo Điền ven sông và đình An Khánh.', 'Riverside Thảo Điền and the An Khánh communal house.'],
  },
  'Chợ Lớn': {
    about: ['Phường 11, 12, 13 và 14, quận 5 cũ.', 'Wards 11, 12, 13 and 14 of old District 5.'],
    history: ['Thế kỷ 18 có ngôi chợ đông nhất vùng nên gọi là “chợ lớn”. Sau đó thành tên cả một thành phố của người Hoa.', 'In the 1700s its market was the busiest around, so people called it the “big market”. It later named a whole Chinese city.'],
    known: ['Chùa Bà Thiên Hậu, há cảo và mì vịt tiềm.', 'Thiên Hậu temple, dumplings and braised duck noodles.'],
  },
  'Cầu Ông Lãnh': {
    about: ['Nguyễn Cư Trinh, Cầu Kho, Cô Giang và một phần Cầu Ông Lãnh, quận 1 cũ.', 'Nguyễn Cư Trinh, Cầu Kho, Cô Giang and part of Cầu Ông Lãnh, in old District 1.'],
    history: ['“Ông Lãnh” là Lãnh binh Nguyễn Ngọc Thăng, vị tướng đánh Pháp. Trương Vĩnh Ký viết rằng ông cho xây cây cầu gỗ ở đây.', '“Ông Lãnh” was Nguyễn Ngọc Thăng, a commander who fought the French. The scholar Trương Vĩnh Ký wrote that he built the wooden bridge here.'],
    known: ['Đình Nhơn Hòa thờ ông Lãnh, phá lấu và súp cua đường Cô Giang.', 'The Nhơn Hòa communal house that honours him, and Cô Giang street’s offal stew and crab soup.'],
  },
  'Hòa Hưng': {
    about: ['Phường 12, 13, 15 và một phần phường 14, quận 10 cũ.', 'Wards 12, 13, 15 and part of Ward 14, in old District 10.'],
    history: ['Tên làng Hòa Hưng thuộc Gia Định xưa. Đình làng từ thế kỷ 19, nay gọi là đình Chí Hòa.', 'Named after Hòa Hưng village in old Gia Định. Its 1800s communal house is now called Chí Hòa.'],
    known: ['Cư xá Bắc Hải và công viên Lê Thị Riêng.', 'The Bắc Hải quarter and Lê Thị Riêng park.'],
  },
  'Tân Định': {
    about: ['Tân Định và Đa Kao, quận 1 cũ.', 'Tân Định and Đa Kao, in old District 1.'],
    history: ['Ghép từ hai làng Xuân Hòa và Phú Hòa. Nhà thờ xong năm 1876, chợ xây năm 1926.', 'Two villages, Xuân Hòa and Phú Hòa, made into one. The church was finished in 1876 and the market built in 1926.'],
    known: ['Nhà thờ màu hồng và bánh xèo đường Đinh Công Tráng.', 'The pink church, and bánh xèo on Đinh Công Tráng street.'],
  },
  'Tân Hưng': {
    about: ['Tân Phong, Tân Hưng, Tân Kiểng và Tân Quy, quận 7 cũ.', 'Tân Phong, Tân Hưng, Tân Kiểng and Tân Quy, in old District 7.'],
    history: ['Từng là đầm lầy thưa người. Khu Phú Mỹ Hưng bắt đầu thành hình từ những năm 1990.', 'Once thinly settled swamp. Phú Mỹ Hưng began to rise here in the 1990s.'],
    known: ['Phố Hàn Quốc quanh Sky Garden, đường Phạm Văn Nghị.', 'The Korean streets around Sky Garden and Phạm Văn Nghị.'],
  },
  'Chợ Quán': {
    about: ['Phường 1, 2 và 4, quận 5 cũ.', 'Wards 1, 2 and 4 of old District 5.'],
    history: ['Tên có từ ngôi chợ nhiều hàng quán, trên đất các làng Tân Kiểng, Nhơn Giang và Bình Yên.', 'Named after a market full of food stalls (quán), on the land of three old villages: Tân Kiểng, Nhơn Giang and Bình Yên.'],
    known: ['Nhà thờ Chợ Quán, một trong những họ đạo lâu đời nhất Sài Gòn.', 'Chợ Quán church, one of the oldest parishes in Sài Gòn.'],
  },
  'Thạnh Mỹ Tây': {
    about: ['Phường 19, 22 và 25, quận Bình Thạnh cũ: Thị Nghè, Văn Thánh, Hàng Xanh.', 'Wards 19, 22 and 25 of old Bình Thạnh: Thị Nghè, Văn Thánh, Hàng Xanh.'],
    history: ['Phần bờ tây sông của vùng Thạnh Mỹ xưa. Tên Bình Thạnh là ghép từ Bình Hòa và Thạnh Mỹ Tây.', 'The west bank of the old Thạnh Mỹ area. The name Bình Thạnh joins Bình Hòa and Thạnh Mỹ Tây.'],
    known: ['Landmark 81, cao 461 m, khánh thành năm 2018.', 'Landmark 81: 461 metres tall, opened in 2018.'],
  },
  'Tân Sơn Hòa': {
    about: ['Phường 1, 2 và 3, quận Tân Bình cũ.', 'Wards 1, 2 and 3 of old Tân Bình.'],
    history: ['Năm 1930, người Pháp lấy phần lớn làng Tân Sơn Nhất làm sân bay. Đất còn lại nhập với một phần Chí Hòa thành Tân Sơn Hòa.', 'In 1930 the French took most of Tân Sơn Nhất village for an airfield. The rest joined part of Chí Hòa to make Tân Sơn Hòa.'],
    known: ['Bún chả quanh chợ Phạm Văn Hai, và máy bay bay ngang đầu.', 'Bún chả around Phạm Văn Hai market, and planes low overhead.'],
  },
  'Nhiêu Lộc': {
    about: ['Phường 9, 11, 12 và 14, quận 3 cũ.', 'Wards 9, 11, 12 and 14 of old District 3.'],
    history: ['Tên theo con kênh. Người ta kể ông Đặng Lộc, giữ chức Nhiêu học, đã khơi kênh cho ghe thuyền qua lại.', 'Named after its canal. The story goes that Đặng Lộc, who held the title Nhiêu học, cleared it for boats.'],
    known: ['Kênh Nhiêu Lộc, Ga Sài Gòn và bún riêu.', 'The Nhiêu Lộc canal, Sài Gòn railway station and bún riêu.'],
  },
  'Cầu Kiệu': {
    about: ['Phường 1, 2, 7 và một phần phường 15, quận Phú Nhuận cũ.', 'Wards 1, 2, 7 and part of Ward 15, in old Phú Nhuận.'],
    history: ['Thế kỷ 19, hai bên cầu là rẫy trồng củ kiệu, nên dân quen gọi là cầu Kiệu.', 'In the 1800s, fields of kiệu (pickling shallots) grew on both sides of the bridge, so people called it Cầu Kiệu.'],
    known: ['Phố ẩm thực Phan Xích Long, hơn 200 hàng quán.', 'Phan Xích Long food street, with over 200 places to eat and drink.'],
  },
  'Phú Nhuận': {
    about: ['Phường 8, 10, 11, 13 và một phần phường 15, quận Phú Nhuận cũ.', 'Wards 8, 10, 11, 13 and part of Ward 15, in old Phú Nhuận.'],
    history: ['Tên lấy từ câu “Phú nhuận ốc, đức nhuận thân”: giàu làm đẹp nhà, đức làm đẹp người.', 'From an old saying: wealth makes a house beautiful, virtue makes a person beautiful.'],
    known: ['Đường tàu chạy ngang phố.', 'The railway that runs right across its streets.'],
  },
}
