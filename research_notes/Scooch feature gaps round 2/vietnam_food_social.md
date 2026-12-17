# Vietnam food and social apps: what Scooch lacks to feel native

Research date: 2026-12-16. About 15 tool calls. Many sources are company pages (MoMo, Grab) or secondary summaries. Where I could not confirm something, it is marked as a gap.

## Payment: how Vietnamese split bills, VietQR / chia tiền helper, legal limits

### Takeaway
In Vietnam people mostly split a bill by bank transfer or QR scan: one person pays, then the others scan that person's QR. MoMo already ships a "Chia tiền với QR" flow that any bank app can pay into, with a list of who has paid. Scooch can copy this without ever holding money. It would generate a VietQR image (bank BIN + account + amount + memo) from the host's bank details and track paid/unpaid in the table. If Scooch held funds or acted as the payment middleman, it would need a State Bank of Vietnam licence for intermediary payment services under Decree 52/2024.

### Cited Findings
- In a 2023 Vietnam survey, bank transfer or QR scan was the most chosen way to pay at food service outlets, by about 61.4% of respondents. — [Statista (via search summary)](https://statista.com/statistics/1361425/vietnam-leading-payment-methods-at-food-service-outlets)
- Visa's 2023 report: Vietnamese went an average of 11 days in a row without cash, and 85% use QR codes to pay. SBV: QR payments rose 151% by count in Jan–May 2023 year on year. — [VnExpress International, May 2024](https://e.vnexpress.net/news/business/economy/restaurants-refusal-to-accept-digital-payments-sparks-debate-4746299.html)
- Some restaurants still refuse transfers or QR. Reasons given: scams and overwritten QR codes, payments that don't arrive, time spent checking receipts, older owners, busy staff. There is no overall percentage. — [VnExpress International, May 2024](https://e.vnexpress.net/news/business/economy/restaurants-refusal-to-accept-digital-payments-sparks-debate-4746299.html)
- MoMo "Chia tiền với QR" (launched 4 Dec 2024):
  - How it works: go to Nhận tiền, then Tạo mã, and enter the amount, number of people and a note. MoMo works out each person's share and makes a QR code.
  - Anyone can pay it from any bank or e-wallet app.
  - The host sees who has paid in "Danh sách đã thu" and can send reminders to MoMo contacts.
  - [MoMo announcement](https://www.momo.vn/tin-tuc/thong-bao/ra-mat-tinh-nang-chia-tien-voi-qr-nhan-tu-moi-app-6952)
- Other MoMo group-money features:
  - Bill-split "Chia tiền" from contacts (since 2022)
  - Payment-request links ("link nhận tiền")
  - "Quỹ Nhóm" group fund: contributions from 1.000đ, non-MoMo users can contribute, up to 3 co-managers
  - [MoMo Quỹ nhóm](https://www.momo.vn/quy-nhom); [MoMo blog on chia tiền](https://www.momo.vn/tai-chinh/blog/app-chia-tien-5307); [MoMo promo "rủ nhau chia tiền ăn trưa"](https://www.momo.vn/tin-tuc/khuyen-mai/sai-gon-oi-ru-nhau-chia-tien-an-trua-momo-khao-4638). These are company sources. Limits and fees may have changed.
- VietQR is NAPAS's interbank QR standard. Scanning it pays into any NAPAS member bank account. — [NAPAS](https://en.napas.com.vn/napas-fastfund-247-with-vietqr-code-service)
- Developer tooling exists for building VietQR images from parameters:
  - vietqr.io "Quick Link" (`genQuickLink`: bank BIN, account number/name, amount, memo, template) — [npm vietqr](https://npmjs.com/package/vietqr); [vietqr-io API GitHub](https://github.com/vietqr-io/vietqr-api)
  - SePay image URL `qr.sepay.vn/img?acc=&bank=&amount=&des=` — [SePay docs](https://developer.sepay.vn/en/tien-ich-khac/tao-qr-code)
  - These are third-party services, not official NAPAS APIs.
- Bank-app deep links ("deep_link", "is_auto_fill") are listed per bank in ZaloPay's docs. Some bank apps let a link prefill the transfer. — [ZaloPay docs](https://docs.zalopay.vn/docs/guides/payment-acceptance/zalopay-emvco-qr/intro)
- Legal rules:
  - Decree 52/2024/NĐ-CP on non-cash payments took effect 1 Jul 2024. It replaces Decrees 101/2012 and 80/2016.
  - It covers intermediary payment services: e-wallets, payment gateways, collection/disbursement support.
  - These services need an SBV licence. Licence conditions include management experience and qualifications and an approved technical solution.
  - [Thuvienphapluat – Decree 52](https://thuvienphapluat.vn/van-ban/Tien-te-Ngan-hang/Decree-52-2024-ND-CP-regulations-on-cashless-payments-613117.aspx?tab=1); [Deloitte alert](https://www2.deloitte.com/content/dam/Deloitte/vn/Documents/tax/vn-tax-alert-decree-52-non-cash-payment-vi.pdf)
  - Implementing rules: Circular 40/2024/TT-NHNN, amended by Circular 41/2025 (including in-person ID checks for e-wallet holders). — [vbpl Circular 41/2025](https://vbpl.vn/TW/Lists/vbpq/Attachments/183319/Thông tư số 41-2025-TT-NHNN.docx)
  - A VnEconomy headline says e-wallet providers need minimum capital of 50 billion VND. I did not verify this in the body text. — [VnEconomy](https://vneconomy.vn/to-chuc-cung-ung-vi-dien-tu-phai-co-von-toi-thieu-50-ty-dong.htm)

### Inferences
- **Feature: "Mã QR của host" / "Chia tiền" card in the table chat after "Chốt kèo"**
  - The host saves bank + account once.
  - Scooch renders a VietQR with the per-person amount, using the amount already agreed upfront, and a memo like "SCOOCH <table code> <name>".
  - Each guest taps "Đã chuyển" (I've paid), and the host confirms.
  - The money moves bank to bank, so Scooch never touches funds. This most likely avoids Decree 52 licensing, but a Vietnamese lawyer should confirm.
- Add a "pay the shop directly / tiền mặt OK" field to a table. Some quán are cash-only, and street-food hosts need to warn guests.
- Offer "Mở app ngân hàng" deep links and "Lưu ảnh QR". On a single phone, Vietnamese users often save the QR image and import it into their bank app.
- Don't build a wallet, escrow, or pre-paid deposits for no-shows. That would put Scooch inside licensed intermediary payment territory. Instead, link out to MoMo/ZaloPay or show VietQR.

### Gaps
- I found no survey on how Vietnamese friends split restaurant bills (who pays first, "khao" culture, even vs itemized split). Only anecdotes and MoMo marketing.
- I did not confirm whether showing a user's own VietQR counts as a regulated activity. Generating a static QR from user-supplied details appears to be common in non-licensed apps, but I found no legal opinion.
- I found no ZaloPay or bank-app group-split feature details.

## Places: map links, place pages, photos/menus/price, quán quen

### Takeaway
Vietnamese diners find restaurants through social video and posts (TikTok, Facebook, Google Maps reviews, delivery apps). Online reviews are powerful but contested: fake review and extortion cases were in the news in 2025–26. The legacy review site Foody.vn still exists under Sea/ShopeeFood. A Scooch place page with photos, price band, a Google Maps link and "who has eaten here" would match how people choose.

### Cited Findings
- A May 2026 article says diners' decisions are more and more driven by TikTok, Facebook, Instagram, Google Maps and food delivery apps. — [Vietnam.vn](https://www.vietnam.vn/en/ai-van-tim-quan-theo-michelin)
- About 61% of customers read reviews before choosing a restaurant, and 34% rely entirely on them (ReviewInc, cited). 50,000 of 329,500 F&B businesses closed in H1 2025 (iPOS). In April 2025, Hai Phong police arrested fanpage admins who flooded a burger shop with 1-star reviews to extort a "media protection package". — [VnExpress International, 17 May 2026](https://e.vnexpress.net/news/life/trend/restaurant-owners-face-growing-pressure-from-online-reviews-5073473.html)
- A 2024 academic study surveyed 391 people aged 18–25 in Hanoi on how TikTok affects where they choose to eat. I could not access its results. — [VJOL / Banking Academy journal](https://vjol.info.vn/tckinhteluatvanganhang-hvnh/article/view/128350)
- A Nielsen 2023 figure (cited secondhand): over 40% of Vietnamese Gen Z bought something after watching online food content. — [Báo Quốc tế](https://baoquocte.vn/sang-tao-noi-dung-am-thuc-loi-di-moi-cua-gen-y-gen-z-327873.html)
- Gen Z focus groups say TikTok is gradually replacing Google for pre-purchase searches. — [Brands Vietnam / Mibrand](https://www.brandsvietnam.com/congdong/topic/343706-mibrand-tiktok-dang-dan-tro-thanh-kenh-tim-kiem-thong-tin-cua-gen-z)
- Foody (Foody Corp, majority-owned by Sea since 2017) is still on the App Store as "Foody – Find, Reserve, Deliver". Its delivery arm Now was renamed ShopeeFood in Aug 2021. — [App Store](https://apps.apple.com/vn/app/id570435154); [Tuổi Trẻ News](https://tuoitrenews.vn/news/business/20210810/vietnams-food-delivery-service-now-rebranded-as-shopeefood/62512.html)
- ShopeeFood tops online food orders in one 2025 survey, while Grab leads by market share (headline only). — [Tuổi Trẻ News, Jul 2025](https://news.tuoitre.vn/print/shopeefood-tops-vietnams-online-food-delivery-orders-in-survey-grab-leads-by-market-share-103250709133722885.htm)
- Grab and ShopeeFood are moving beyond delivery into dine-in and pickup:
  - GrabFood "Dine Out" deals — [Grab Dine Out](https://www.grab.com/vn/en/food/dine-out/)
  - ShopeeFood "Đặt trước, lấy tại quán" (order ahead, pick up at the shop) — [Tiền Phong](https://tienphong.vn/shopeefood-trien-khai-tinh-nang-dat-truoc-lay-tai-quan-them-lua-chon-dat-mon-tien-loi-cho-nguoi-dung-post1867817.tpo)
- "Review Map" is a Vietnamese app that gathers food videos from TikTok, YouTube, Instagram and Facebook onto a map. This shows demand for "video + map" discovery. — [App Store](https://apps.apple.com/app/id6753316204)

### Inferences
- **Place page:** let a table's place carry:
  - a Google Maps link (most universal)
  - a pasted TikTok/Facebook review link ("xem review")
  - 1–3 photos
  - a price band (dưới 50k / 50–100k / 100k+)
  - cash/QR accepted
  - Scooch history: "3 tables ate here, ⭐ stickers"
- **"Quán quen":** let users save favourite places and let hosts reopen a table at the same quán in one tap. Turning repeat tables into regulars builds Scooch's own trusted review layer, which is valuable given distrust of fanpage reviews.
- Offer a "Đặt xe tới quán" (book a ride to the place) link via Grab/Be/Xanh SM deep links. I could not verify which deep-link schemes are documented.
- Grab/ShopeeFood "dine-out" vouchers might later let tables get partner deals. That's a partnership idea, not a gap with a source.

### Gaps
- I found no data on Google Maps vs Grab/Be map usage for finding restaurants in Vietnam.
- I found no Lemon8 Vietnam usage figures.
- I did not confirm whether Foody.vn review pages are still active or maintained in 2026.

## Social habits: Zalo groups and mini apps, TikTok/Lemon8, Gen Z engagement

### Takeaway
Zalo is the default group-coordination layer. It had about 79.6M MAU at end 2025 and 81.3M in H1 2026. Mini Apps are an established channel, so Scooch should treat Zalo as the place where tables continue, not just a share target. Social video (TikTok) drives food discovery for Gen Z.

### Cited Findings
- Zalo: 79.6M monthly active users and about 2.1B messages a day at end 2025. Reported at 81.3M MAU and 2.2B messages a day in H1 2026. — [Znews (2025)](https://znews.vn/gan-80-trieu-nguoi-dung-zalo-moi-thang-trong-nam-2025-post1623499.html); [Znews (H1 2026)](https://znews.vn/zalo-dat-81-3-trieu-nguoi-dung-voi-2-2-ty-tin-nhan-moi-ngay-post1673857.html)
- An earlier report said Zalo is used by 85% of Vietnamese. — [VietNamNet](https://vietnamnet.vn/en/zalo-used-by-85-of-vietnamese-surpassing-global-apps-2406688.html)
- At end 2025 there were 1,205 government/utility Mini Apps on Zalo. I did not find a consumer Mini App user figure. — [Znews](https://znews.vn/gan-80-trieu-nguoi-dung-zalo-moi-thang-trong-nam-2025-post1623499.html); brand-side commentary on Mini App strategy at [Brands Vietnam](https://www.brandsvietnam.com/congdong/topic/345207-zalo-va-chien-luoc-voi-mini-app-goc-nhin-tu-chuyen-gia)
- Q&Me 2024: the top six apps (Facebook, TikTok, Zalo, Messenger, YouTube…) take about three-quarters of mobile app usage. — [Q&Me](https://qandme.net/kr/report/vietnam-mobile-app-popularity-2024.html)
- MoMo markets group money around eating together ("rủ nhau chia tiền ăn trưa") and group trips. This shows "đi ăn cùng" is a mainstream social frame. — [MoMo](https://www.momo.vn/tin-tuc/khuyen-mai/sai-gon-oi-ru-nhau-chia-tien-an-trua-momo-khao-4638)
- GrabFood "Đặt đơn nhóm" (group order):
  - The host starts a shared cart and invites others.
  - Each member adds at least one item.
  - Fees are split evenly.
  - Tiered discounts grow as more people join ("Nhóm càng đông, deal càng đậm" — the bigger the group, the better the deal).
  - The host can set an ordering deadline.
  - [Grab VN](https://www.grab.com/vn/campaign/gioi-thieu-tinh-nang-dat-don-nhom-group-order-cua-grabfood/); [Grab VN campaign](https://www.grab.com/vn/campaign/dat-don-nhom/)

### Inferences
- **"Tạo nhóm Zalo cho bàn" / "Mở bằng Zalo"** after Chốt kèo: export the table (time, place link, QR, members) to a Zalo group, or build a Zalo Mini App version of the table page so invitees can view and join without installing Scooch. This lowers friction for the many people who live in Zalo.
- **"Nhóm càng đông" mechanics:** Grab has taught users that "more people = better deal". Scooch nights or partner quán could unlock a perk when a table fills (e.g. free trà đá or dessert at 6/6 stools).
- **Share as video/image:** generate a vertical "story card" for the table/meal (dish photo, place, stickers) for TikTok/Facebook/Zalo Story, not just a link. "Check-in" posts are how Vietnamese youth broadcast where they ate. This inference is not backed by a sourced stat.
- **"Order deadline" pattern:** a "chốt danh sách lúc…" (close the list at…) cutoff on tables mirrors Grab's group-order deadline.

### Gaps
- I found no reliable source on Lemon8 traction in Vietnam.
- I found no quantified Gen Z study on "check-in" behaviour or food tours.
- I did not research Vietnamese Facebook groups such as "Review đồ ăn Sài Gòn" or "Hội tìm bạn đi ăn" (sizes, rules). Search returned nothing usable.

## Language-exchange meetups in HCMC/Hanoi: format and recruitment

### Takeaway
HCMC's long-running exchanges share a format:
- free entry, but you buy a drink (about 50–60k)
- a fixed weekly slot
- a host who groups people by level
- structured games
They recruit via Meetup.com, Facebook pages and event listings such as Saigoneer and Luma.

### Cited Findings
- Mundo Lingo Saigon: a free weekly social every Tuesday at 7pm in the centre, for ages 18+. The venue moves between bars (La Fenêtre Soleil, Rogue Saigon). Listings use numbered editions ("Saigon #63", "#138"). — [Saigoneer listing](https://saigoneer.com/saigon-events/16302-mundo-lingo-saigon-138-rogue-saigon); [Meetup Mundo Lingo](https://www.meetup.com/Mundo-Lingo-Saigon/events/rkwwvqyznblb); [Oi Vietnam](https://oivietnam.com/?p=14454)
- HCMC Language & Culture Meetup:
  - Weekly "Coffee Talk English" sessions.
  - The Vietnamese practice session is 2 hours and free, but attendees buy a drink (about 50–60k VND).
  - Agenda: quick intros, then grouping by level, then games ("pass the word", "draw and guess").
  - Some listings date from late 2025.
  - [Meetup group](https://www.meetup.com/ho-chi-minh-city-language-culture-meetup); [event](https://www.meetup.com/ho-chi-minh-city-language-culture-meetup/events/310675551)
- Luma is also used for weekly Saigon socials. — [Luma](https://luma.com/3am9lj4h)
- A Korean newcomer in HCMC said friendships "form naturally around shared activities" at Meetup language exchanges. — [Vietcetera, ~Jul 2025](https://vietcetera.com/en/4-apps-to-make-friends-in-vietnam-and-what-the-locals-say-about-them)

### Inferences
Features to borrow:
- **Recurring tables** ("every Tuesday 7pm"), with numbered editions to build ritual.
- **Language-level tags** beyond "English OK": "muốn luyện tiếng Anh", "learning Vietnamese", beginner/fluent.
- **A host "game card" deck** with levels (an extension of the icebreaker dice).
- **Group/organizer pages**, so a recurring organizer can run tables under one brand.
- **Event listings export** (Luma/Facebook event/Saigoneer-style) to recruit outside the app.
- **"Buy one drink" minimum-spend norm** as a table money option (in addition to each pays/host pays/split).

### Gaps
- I did not cover Hanoi language-exchange specifics (e.g. Hanoi Kids, café-based clubs).
- I found no attendance numbers.

## Vietnamese "find a friend to eat with" apps: past attempts and failures

### Takeaway
I found no clearly Vietnamese "eat with strangers" app that achieved traction. The visible players in HCMC are foreign:
- Timeleft (dinners with strangers)
- Meetup
- Bumble BFF
- TripBFF
Complaints are about weak matching, mismatched expectations about venue and "tier", confusion between dating and friend modes, and safety.

### Cited Findings
- **Timeleft in HCMC** (Vietcetera, ~Jul 2025):
  - One user formed a lasting group after five dinners.
  - Another was disappointed by a modest venue and seating that felt like "lower-tier" diners.
  - Another felt people were "thrown together" with weak matching and questioned paying to meet people when bars exist.
- **Bumble BFF:** friend vs dating mode confusion led to a mismatched meetup.
- **TripBFF:** persistent flirting and safety concerns.
- [Vietcetera](https://vietcetera.com/en/4-apps-to-make-friends-in-vietnam-and-what-the-locals-say-about-them)
- Apps that showed up in Vietnam App Store searches near this space include LunchWme, EatChat and Chewzer. I could not verify their traction or status. — [LunchWme](https://apps.apple.com/my/app/lunchwme/id1641548876); [EatChat](https://apps.apple.com/us/app/eatchat/id1503648906?l=vi); [Chewzer](https://apps.apple.com/vn/app/chewzer/id1597228405?l=vi)
- GrabFood created a "Một Người Ăn" (eating alone) collection for solo diners. This shows how common solo eating is. — [Grab press](https://www.grab.com/vn/press/others/abfood-ra-mat-bo-suu-tap-mot-nguoi-an-giup-viec-dat-do-an-de-dang-va-tiet-kiem-hon-cho-mot-nguoi/)

### Inferences
- Make intent explicit and unmistakable: a "chỉ kết bạn, không hẹn hò" (friends only, not dating) badge and norm on the table and profile, to avoid Bumble-style mode confusion.
- Show venue and vibe clearly before joining (price band, photos, "quán vỉa hè" vs "nhà hàng"), to avoid Timeleft-style expectation mismatch.
- Scooch's free, host-led, dish-first model contrasts with Timeleft's paid, algorithmic seating. That is worth stating in positioning.
- **Safety extras:**
  - "Share my table with a friend" (live table details to a trusted Zalo contact)
  - public-venue-only rule
  - optional verified phone/CCCD badge
  - I did not research Vietnamese verification norms.

### Gaps
- I found no Vietnamese-language press on local "tìm bạn ăn" startups or their failures. The search for "ăn cùng" apps returned only delivery and booking apps (Foody, PasGo, Grab Dine Out).
- I did not verify Timeleft's current status in HCMC as of late 2026.
