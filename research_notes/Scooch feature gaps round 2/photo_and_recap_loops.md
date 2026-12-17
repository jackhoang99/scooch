# Photo, memory and recap loops from social/photo apps that Scooch could adapt

Scope: mechanics Scooch does NOT have yet. Scooch already has: an Explore city feed of meal photos (7 days, reactions, 😋 double-tap, link to the host's next table, tablemates can take photos down), stickers instead of ratings, meal-count milestones, show-up %, a profile strength meter, sharing to Zalo/Messenger, and pushes for asks, accepts, chat and reminders. It deliberately avoids daily streaks. Research done 2026-12-16 with about 18 search/fetch calls. Many figures are company-reported; caveats are given inline.

## 1. Recaps: monthly/yearly "Wrapped"-style recaps (dishes, districts, people met)

### Takeaway
Annual recaps are the best-evidenced sharing loop in consumer apps. Spotify Wrapped 2025 got 500M+ shares in its first day, and Strava's Year in Sport is a close template for an activity-plus-people app: it has "Top Cities", "Top Training Partner", rarity cards, and one share button per card. A Scooch "Năm ăn uống" (year of eating) recap with dishes, districts, tablemates and "Top tablemate" fits both models, and so does a lighter monthly version.

### Cited Findings
- Spotify Wrapped 2025 had over 200M "engaged users" (people who viewed at least one story) in its first 24 hours, up 19% YoY. In 2024 the same milestone took 62 hours. — [TechCrunch](https://techcrunch.com/?p=3072762); [Music Business Worldwide](https://www.musicbusinessworldwide.com/spotify-wrapped-campaign-hit-200m-engaged-users-in-24-hours-a-19-yoy-increase)
- Wrapped 2025 got 500M+ shares in day 1, up 41% YoY. Spotify counts native shares, screenshots and downloads as shares. — [TechCrunch](https://techcrunch.com/?p=3072762)
- For the full campaign, Spotify's Q4 2025 earnings reported 300M+ engaged users and 630M+ social shares. Coverage also tied Wrapped to a record 751M MAU. — [Music Week](https://www.musicweek.com/digital/read/spotify-wrapped-2025-was-biggest-ever-with-200-million-engaged-users/093178); [Hypebeast](https://hypebeast.com/2026/2/spotify-wrapped-drives-record-751-million-monthly-users). (Attribution of the MAU record to Wrapped is the press's framing; I did not verify causality.)
- Wrapped 2025 added social comparison mechanics. "Wrapped Party" was Spotify's first live, multiplayer feature, with real-time stat comparisons among friends. It also added "listening age" and "Wrapped group" (an archetype users compare). The changes answered criticism that 2024 lacked detailed stats. — [TechCrunch](https://techcrunch.com/?p=3072762)
- **Strava Year in Sport:** it is subscriber-only and in-app only, and requires at least 3 activities in the year. Cards include Top Sports, a "Top X%" rank badge, days/time active by month, longest streak of consecutive active *weeks*, Top Cities, Top Fans, Top Training Partner, Social Competition (vs mutual followers), Trophy Case and Persona. "Rare" and "Legendary" cards are earned for top 10% / top 2%. Each card has its own share button (to Instagram, TikTok, messaging), and users can toggle their profile picture and comparisons before sharing. Private activities are excluded from the people cards. Stats refresh within 24h of new uploads or kudos. — [Strava Support](https://support.strava.com/hc/en-us/articles/22067973274509-Your-Year-in-Sport)
- Strava's public trend report (a separate, press-facing artifact) counted about 14B kudos in 2025 (+20% YoY) across 180M+ users. — [BikeRadar](https://www.bikeradar.com/news/strava-year-in-sport-2025)
- Locket "Rollcall" is a *weekly* recap. Every Sunday a Live Activity on the Lock Screen prompts users to share favorite photos from the past week. It drove 1M+ shares in week one, and over 25% of active users now post a Rollcall weekly. Planned additions include "favorite places visited" and prompts to recall the week's events. — [TechCrunch, Nov 2025](https://techcrunch.com/2025/11/03/lockets-social-app-is-picking-up-steam-with-gen-alpha)

### Inferences
- **Scooch Year Recap (December, timed to Tết or year end).** Cards could cover: meals shared; new people met; districts eaten in (a map of HCMC/Hanoi quận); top dishes or cuisines; earliest and latest meal; the "Top tablemate" (most meals shared, shown only if mutual and both opted in); stickers received (the most-given sticker becomes the user's "persona", e.g. "The Storyteller"); show-up rate as a positive brag ("100% showed up"); and a "Top X% of eaters in Đà Nẵng"-style rank. One share button per card, as a 9:16 image ready for Zalo, Messenger, IG Story and TikTok, with a deep link to "host a table" or "join a table".
- **Monthly mini-recap** (3 cards, on the 1st of the month) and possibly a **weekly "Rollcall"-style prompt** on Sunday evening asking users to pick their favorite food photo of the week. Locket's 25% weekly participation suggests that a calendar-anchored, low-effort ritual works without streaks.
- Copy Strava's privacy pattern. Exclude private tables and people who opted out from the people cards, and let users toggle faces and names before sharing. This matters more for strangers than for friends.
- Copy Spotify's "group" comparison. A "Wrapped Party" equivalent would let a table compare recaps, or a group chat see "who ate the most bún bò".
- Build notes: a precomputed server-side job writes recap rows per user. The client renders full-screen story cards; react-native-view-shot captures them to an image, and the native share sheet sends it. Scooch needs enough data first: Strava gates at 3 or more activities, so Scooch could gate at 3 or more meals.

### Gaps
- No public causal data on retention lift from Wrapped (only engagement and shares). No data found on recap performance for small apps; Wrapped's scale benefits from network effects and a once-a-year cultural moment.

## 2. Shared memories: group photo albums per event, and "one year ago" resurfacing

### Takeaway
The per-event shared album is standard in event apps (Partiful's photo roll, Evite Photo Share), and it fits directly on a Scooch table page. "On this day" memories work, but Google's experience shows they need hide-person and hide-date controls from day one. Strangers who met once at a table are a higher-risk case than family photos.

### Cited Findings
- Partiful party pages include a "photo roll". Guests can add photos straight to the event page, and hosts use it to build a shared album during and after the party, then text-blast the link to guests. — [Partiful FAQ](https://info.getpartiful.com/faq/ap); [App Store listing](https://apps.apple.com/app/id1662982304). (Limits, moderation and retention details were not documented publicly.)
- Evite has a similar "Photo Share" on the invitation page. — [Evite Support](https://support.evite.com/products/invitations/create-and-edit/photo-share)
- **Google Photos Memories harm and mitigation:** Google says some memories are "intensely sad, upsetting, or painful", for example an ex-partner or a loved one who has died. Controls to hide faces were added shortly after "Rediscover this Day" launched because surfaced photos were "sometimes unwelcome". User research supported letting people hide dates as well as faces. — [Google Blog](https://blog.google/products/photos/new-memories-features-look-back/); [People + AI Research (Google)](https://medium.com/people-ai-research/a-snapshot-of-ai-powered-reminiscing-in-google-photos-5a05d2f2aa46)
- Hiding a person removes them from Memories and auto-made collages but not from the library. Group photos can still resurface, so a date-hide is also needed. — [9to5Google](https://9to5google.com/2024/05/01/google-photos-hide-face-from-memory/); [Tom's Guide](https://www.tomsguide.com/computing/mobile-apps/google-photos-is-giving-you-better-control-over-who-shows-up-in-your-memories-heres-how-it-works)
- Snap monetizes Memories through storage plans for users with more than 5GB of Memories, and added templates that turn saved Memories into content. — [Snap Q2 2025 results via Business Wire](https://www.businesswire.com/news/home/20250805426633/en). No Memories engagement metric was published.
- Snap Map passed 400M MAU in May 2025. — [Snap Newsroom](https://newsroom.snap.com/2025-snap-map-mau)
- Locket says it is considering AI for collages and photo memories, while ruling out AI-generated photos. — [TechCrunch](https://techcrunch.com/2025/11/03/lockets-social-app-is-picking-up-steam-with-gen-alpha)

### Inferences
- **Per-table private album.** Scooch's Explore feed is public and expires in 7 days. A gap is a *permanent, tablemates-only* album on each past table, which acts as a memory without being a public post. Any tablemate can add photos, and any tablemate can remove a photo they appear in (this extends Scooch's existing takedown rule). Partiful-style, the host or the app sends a "photos are up" push the next morning, which also re-engages people who didn't post.
- **"One year ago" memory card.** An example: "Một năm trước, bạn ăn phở ở Quận 3 với Linh, Minh và 3 người khác", with a "Host another table there" or "Invite them again" CTA. Make it opt-in or easy to dismiss. Never show people who blocked you, were reported, or were hidden. Add "hide this person/date from memories", copying Google's controls. Show only on the user's own device; never push faces of others to a lock screen or widget.
- **Personal map ("places I've eaten").** This is Snap Map-inspired but private and retrospective (no live location), and it doubles as a recap card.

### Gaps
- No public metrics on how much "on this day" lifts return visits (Google, Apple, Facebook and Snap don't publish it). No data on Partiful photo roll usage rates.

## 3. Home-screen widgets for upcoming plans and friends' photos (Locket's growth; Expo feasibility)

### Takeaway
Locket proved that a widget can replace push notifications as a re-engagement surface: 91M+ lifetime installs, profitable, 100K+ subscribers. As of 2026, Expo has a first-party stable `expo-widgets` (SDK 56+), so a Scooch "next table" countdown widget or Live Activity is now feasible without ejecting. A photo widget of strangers' faces is riskier and better limited to your own album.

### Cited Findings
- Locket launched on 1 Jan 2022 as a gift from Matt Moss to his long-distance girlfriend. Friends' photos appear directly in a home screen widget. It hit #1 on the US App Store, and 2M users signed up within about 2 weeks, driven by organic TikTok (one UK user's video passed 5M views in a day). Moss says no paid influencers or ads were used. — [TechCrunch, Jan 2022](https://techcrunch.com/2022/01/11/locket-an-app-for-sharing-photos-to-friends-homescreens-hits-the-top-of-the-app-store); [Appfigures](https://appfigures.com/resources/insights/20220114?f=5)
- By Nov 2025: "north of 91 million lifetime installs" (Appfigures), 100K+ subscribers, a 15-person team, profitable since 2024. The widget updating with friends' new photos acts "instead of push notifications" and pulls users back into the app to post. Rollcall uses iOS Live Activities on the Lock Screen every Sunday. — [TechCrunch, Nov 2025](https://techcrunch.com/2025/11/03/lockets-social-app-is-picking-up-steam-with-gen-alpha)
- Locket also launched "Celebrity Lockets" in 2025 to fuel growth. — [TechCrunch, Aug 2025](https://techcrunch.com/2025/08/06/photo-sharing-app-locket-is-banking-on-a-new-celebrity-focused-feature-to-fuel-its-growth)
- Locket is especially popular in Vietnam; its founder was profiled by VnExpress. — [VnExpress International](https://e.vnexpress.net/news/tech/personalities/how-a-gift-for-his-girlfriend-changes-locket-founder-matt-moss-s-life-5106478.html). (I found no Vietnam-specific usage figures.)
- **Expo:** `expo-widgets` was an alpha in SDK 55 (March 2026) and became stable in SDK 56. Widgets are written as React components using Expo UI (SwiftUI under the hood). Continuous Native Generation handles the Widget Extension target, App Group and scaffolding. Live Activities are supported. SDK 56 added configurable widgets chosen from the widget gallery. The v59 docs describe Android support via `@expo/ui/jetpack-compose`, but the "latest" page lists only iOS, so Android status should be checked against Scooch's SDK. Install with `npx expo install expo-widgets`. — [Expo docs](https://docs.expo.dev/versions/latest/sdk/widgets/); [Expo docs v59](https://docs.expo.dev/versions/v59.0.0/sdk/widgets/); [Expo blog](https://expo.dev/blog/home-screen-widgets-and-live-activities-in-expo)
- One unverified claim, from a dev blog without a primary source, says Duolingo's streak widget raised "user commitment" 60%. — [DEV Community](https://dev.to/assindo/why-streaks-work-the-psychology-behind-habit-streaks-and-how-to-use-them-without-burning-out-42n0). Treat it as anecdotal.

### Inferences
- **Highest-value Scooch widget: "Your next table".** It would show the restaurant, time, a countdown and "3/6 joined", tap to open the chat. With no upcoming plan, it shows "2 tables near you tonight" or a recent photo from the user's own album. Low privacy risk and a strong show-up-rate tie-in.
- **Live Activity on meal day.** It runs from about 2h before the meal until the end: countdown, address and "who's here" check-ins. This supports Scooch's show-up % goal and replaces some reminder pushes (Locket's "replace pushes with ambient surfaces" lesson).
- **Locket-style friends' photo widget:** only for mutual "regulars" (see section 4), never for strangers. It is lower priority.
- Vietnam's familiarity with Locket means a "food Locket" concept would be instantly legible to users.

### Gaps
- No published retention lift from widgets (Locket and Duolingo give no numbers). Android widget maturity in Expo is not fully confirmed for Scooch's SDK version.

## 4. Light social graph: kudos/thanks, follow, "people you ate with", re-inviting tablemates

### Takeaway
The strongest evidence is that social ties predict retention (Duolingo: friend-followers are 5.6x more likely to finish a course; Friend Streak users are 22% more likely to do the daily lesson). The competitor model for strangers is Timeleft's mutual-opt-in "Connect" after dinner. Scooch lacks a persistent "People you've eaten with" list, mutual "want to eat again", and one-tap re-invites.

### Cited Findings
- Timeleft (dinner with strangers, 250+ cities) lets you choose whom to connect with after dinner. Connecting works if both say they'd like to see each other again, and you can then message in-app, remove a connection or report. Its "Connect" feature is pitched as staying in touch "with people you clicked with". It also reveals an after-party bar where all of that night's diners meet. — [Axios Denver](https://www.axios.com/local/denver/2024/08/28/timeleft-app-denver-dinner-friends); [App Store](https://apps.apple.com/us/app/id6466442949?l=en-us)
- Duolingo reports learners who follow friends are "5.6x more likely" to finish their course (correlational). — [Duolingo Blog](https://blog.duolingo.com/friends-quests/)
- Duolingo Friend Streak (up to 5 friends) makes learners with at least one Friend Streak "22% more likely to complete their daily lesson" (correlational). 57% of users have at least one friend. The biggest funnel hurdle was sending the *first invite*, so the team optimized that step. — [Duolingo Blog](https://blog.duolingo.com/product-lessons-friend-streak/)
- Strava kudos is a one-tap appreciation: about 14B were given in 2025 (+20% YoY). "Top Fans" and "Top Training Partner" turn the social graph into recap content. — [BikeRadar](https://www.bikeradar.com/news/strava-year-in-sport-2025); [Strava Support](https://support.strava.com/hc/en-us/articles/22067973274509-Your-Year-in-Sport)
- Beli (a restaurant-ranking social app) shows a "Friend Score" for restaurants and a taste "Match Score" with friends. It grew mostly by word of mouth and campus ambassadors, and once forced new users to invite four people before signing up. — [App Store](https://apps.apple.com/us/app/-/id1478375386); [Startup Signals](https://startupsignals.substack.com/p/beli-your-food-diary-and-dining-advisor); [Wikipedia](https://en.wikipedia.org/wiki/Beli_(app))
- Instagram "close friends"-style audience scoping and collab posts: I found no recent adoption numbers. Instagram said teens create Notes at 10x the rate of non-teens. — [Social Media Today](https://www.socialmediatoday.com/news/instagram-expands-notes-to-reels-and-feed-posts/721812/). Instagram Notes launched Dec 2022 as short text or emoji statuses above the DM inbox. — [Meta Newsroom](https://about.fb.com/news/2022/12/sharing-features-on-instagram-notes/)

### Inferences
- **"Bạn cùng bàn" (People you've eaten with)** would be a private list of every past tablemate, with the date, dish and stickers exchanged. A **mutual "Ăn lại nhé" (eat again)** toggle 24h after the meal would create a "regular" connection only when both tap it (Timeleft pattern; no rejection signal leaks).
- **Re-invite:** when hosting, show "Invite your regulars first" with a 1-hour head start before the table goes public. This builds on the existing "link to host's next table". **Follow host:** get notified when a favorite host opens a table (one-way and lighter than friendship).
- **Thanks/kudos for hosts:** a one-tap "cảm ơn" (thanks) to the host, separate from stickers, that feeds a "Top fans" recap card.
- **Instagram Notes-style status:** a 24h "Craving: bún chả tonight, anyone?" bubble visible only to regulars. It's a low-effort way to spark ad hoc tables.
- **Collab posts:** let a meal photo be co-authored by multiple tablemates so it appears on each profile. This builds on Explore's "people who were at the table" rule.
- **Taste match:** a Beli-like "you and Linh both love ốc" could seed matching, though it's lower priority.
- Safety: all graph features must respect blocks and reports, and never expose who declined "eat again".

### Gaps
- No public data on Timeleft Connect conversion or rebooking rates. No causal data isolating friend features from user selection bias.

## 5. Collectibles: dish passport, food bingo, badges, stamp cards

### Takeaway
Evidence for badges is positive but modest and confounded. Meta-analyses (mostly in education) show small-to-moderate effects when badges are bundled with other game elements. Rarity and recap integration (Strava's Rare/Legendary cards) make them shareable. A "dish/district passport" fits Scooch's food identity, but it should reward variety and meeting people, not volume.

### Cited Findings
- Kim & Castelli (2021) meta-analysis (badges, leaderboards, points) in education: moderate effect on behavioral outcomes, d = 0.48. — [PMC8037535](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8037535/)
- Meta-analysis of 35 interventions (about 2,500 participants): small but significant effect on intrinsic motivation, g = 0.257. — [Springer, 2023](https://link.springer.com/article/10.1007/s11423-023-10337-7)
- Sailer & Homner (2020): more rigorous designs showed more stable effects on cognitive outcomes than on motivational or behavioral ones. Effects of individual elements like badges are hard to isolate. — [Springer, Educ Psych Review](https://link.springer.com/article/10.1007/s10648-019-09498-w)
- Systematic review of online programs: 12 of 15 experimental studies found significant engagement gains, but the studies were too heterogeneous to pool. — [PMC5376078](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5376078/)
- Strava's "Trophy Case", "Crowns" and Rare/Legendary recap cards (top 10% / top 2%) are achievements packaged for sharing. — [Strava Support](https://support.strava.com/hc/en-us/articles/22067973274509-Your-Year-in-Sport)
- Beli users treat ranking as "a competitive sport", and Beli uses weekly ranking streaks (one user reported a 27-week streak). — [AOL / Food & Wine coverage](https://www.aol.com/news/beli-app-turning-dining-competitive-165033302.html); [NYU News](https://nyunews.com/culture/dining/2023/10/16/beli-app?print=true)

### Inferences
- **Dish passport / "Hộ chiếu ẩm thực" (food passport):** stamps for categories (phở, bún, cơm tấm, lẩu, ốc, chay, bánh mì…) and districts (quận). A stamp is earned when a table's dish tag or location matches. Completing a row ("Ăn khắp Quận 1–5") unlocks a profile frame. This is clearly different from the existing meal-count milestones because it rewards breadth.
- **Seasonal bingo cards** (monthly 3x3): "eat with someone from another city", "try a vegetarian table", "host your first table", "eat in a new district", "give 3 stickers". Bingo is finite and resets monthly, so there is no loss aversion.
- **Social badges** (connectors, not volume): "Met 10 new people", "First host", "Regular at 3 tables". Avoid volume leaderboards among strangers, which may encourage flakey over-booking that harms show-up %.
- Feed stamps and badges into the annual recap ("You collected 14/20 dishes").

### Gaps
- No rigorous consumer-app study isolating badges' effect on retention. No public data on food-passport mechanics (e.g., Yelp badges or Google Maps Local Guides levels) was retrieved in this pass.

## 6. Healthy alternatives to streaks: weekly goals, seasonal and community challenges (and streak harms)

### Takeaway
Research shows that broken streaks cause users to disengage, and repair options soften this. The healthier patterns are weekly cadence (Strava counts consecutive active *weeks*; Locket Rollcall is weekly), cooperative goals with one partner (Duolingo Friends Quests), and finite seasonal challenges. Scooch's stance against daily streaks is supported.

### Cited Findings
- Silverman, Barasch et al., "On or Off Track: How (Broken) Streaks Affect Consumer Decisions" (Journal of Consumer Research, 2023): users who break streaks are more likely to disengage entirely, and the effect diminished when participants could repair their streak. — [CU Boulder](https://www.colorado.edu/business/news/2023/04/20/research-streaks-marketing-tech-barasch); [INSEAD Knowledge](https://knowledge.insead.edu/marketing/consumer-streaks-are-motivating-key-keeping-them-alive)
- Practitioner critique (not clinical): streaks can shift motivation toward "anxiety, dread, and a sense of obligation". — [Yu-kai Chou](https://yukaichou.com/gamification-analysis/streak-design-gamification-motivation-burnout/); [The Decision Lab, "Streak Creep"](https://thedecisionlab.com/fr-CA/insights/consumer-insights/streak-creep-the-perils-of-too-much-gamification). I found no peer-reviewed 2024 or later study directly measuring streak-induced anxiety.
- **Duolingo Friends Quests:** each week (Tuesdays) a learner is auto-paired with a mutual-follow friend who did at least one lesson that week. They get a random shared goal (e.g., XP total) with 5 days to finish, can send preset "nudges" or gift a boost, and earn a reward that counts toward the Monthly Goal. Users can opt out in settings. Duolingo published no quest-specific retention numbers. — [Duolingo Blog](https://blog.duolingo.com/friends-quests/)
- Duolingo leagues (weekly, with randomly selected cohorts) are widely credited with DAU growth. DAU grew 4.5x over four years, but that came from several features together; the largest lever in Duolingo's model was current-user retention. — [Lenny's Newsletter](https://www.lennysnewsletter.com/p/how-duolingo-reignited-user-growth); [Duolingo Blog, growth model](https://blog.duolingo.com/growth-model-duolingo/)
- Strava measures streaks in consecutive *active weeks* in Year in Sport. Users with year-long streaks were about 4x more likely to log 3 or more sport types. — [Strava Support](https://support.strava.com/hc/en-us/articles/22067973274509-Your-Year-in-Sport); [Garmin Rumors on Strava report](https://garminrumors.com/strava-releases-2025-year-in-sport-trend-report/)
- **Strava clubs:** new clubs nearly quadrupled in 2025 to 1M total. Hiking clubs grew 5.8x and running clubs 3.5x, and club-organized events grew about 1.5x YoY. Running clubs became a social-meeting trend (Brazil saw 800% growth in club creation). — [BikeRadar](https://www.bikeradar.com/news/strava-year-in-sport-2025); [Running Insight](https://www.runninginsight.com/movement-is-in-running-is-cool-and-community-rules); [MKT Esportivo](https://www.mktesportivo.com/2025/08/criacao-de-clubes-de-corrida-no-brasil-cresce-800-em-um-ano-no-strava/)
- **BeReal cautionary tale:** a once-daily synchronized prompt peaked around 73.5M MAU (Aug 2022), then fell to about 23M by Jan 2024. Voodoo bought it in 2024 for €500M, claiming 40M active users with half active 6 or more days a week. Figures conflict across sources. — [Wikipedia](https://en.wikipedia.org/wiki/BeReal); [Fast Company](https://www.fastcompany.com/91142485/voodoo-bereal-monetization); [TechCrunch](https://techcrunch.com/2024/06/15/deal-dive-bereal-got-its-best-case-scenario-exit)

### Inferences
- **Weekly or monthly goal, not daily:** "1 bữa/tuần" (one meal a week) or "2 tables this month" with a gentle weekly ring, and a "consecutive weeks eaten with someone" counter that allows skip weeks (e.g., one free pause per month, following the streak-repair finding).
- **Buddy quest:** pair two regulars weekly with a shared goal ("both join a table this week" or "co-host one"), Duolingo-style. Make it opt-out, with preset nudges only.
- **Seasonal community challenges:** for example "Tháng ăn chay" (vegetarian month), a "Mid-Autumn mooncake tables" challenge, or a city-wide goal ("Saigon shares 1,000 tables in December") with a progress bar on Explore. The reward is collective (a city badge), not individual leaderboards.
- **Clubs/series:** recurring tables run by a host ("Thứ Năm ăn ốc", Thursday snail night) that people can join or follow, like Strava clubs and run clubs. This is a structural way to get repeat attendance without streaks.
- Avoid BeReal's daily synchronous prompt. A weekly Sunday "Rollcall"-style prompt is better evidenced (Locket's 25% weekly participation).

### Gaps
- No public experiment readouts isolating Friends Quests, leagues or weekly goals on retention. No peer-reviewed quantitative study of streak anxiety from 2024–2026 was found.
