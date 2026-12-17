# Friend-finding and dating app features that Scooch does not yet have (round 2)

Scope: Bumble BFF (incl. Sept 2025 relaunch / Geneva merge), Hinge, Tinder, Yubo, Wink, Lex, Pie, plus Timeleft (the closest food-meetup analogue). Features Scooch already has were excluded. Research done December 2026. About 17 searches/fetches. Most sources are company newsrooms, help centres, TechCrunch and App Store listings. Stats are self-reported by the companies unless noted.

## Verification: selfie, ID, blue checks, and how they would fit a mascot-avatar app

### Takeaway
The industry has moved from optional photo badges to **mandatory liveness selfies** (Tinder Face Check, US-wide from late Oct 2025, vendor FaceTec) and **optional government-ID badges** (Bumble ID Verification, March 2025, vendor Veriff). Bumble BFF says every match has passed selfie verification. For an app with no profile photos (Scooch), the useful patterns are the ones that **don't need a public face photo**: a liveness check that only proves "a real, unique person" (Tinder's check also tests for duplicate accounts), Yubo/Yoti-style **facial age estimation** where the selfie is deleted right away, and an ID check that shows only a badge. Matching a selfie to profile photos is not possible when there are no photos.

### Cited Findings
- **Tinder Face Check:** new users record a short video selfie in the app. It confirms (a) the person is real and physically present and (b) their face matches their profile photos. Powered by FaceTec liveness biometrics. Announced Oct 22, 2025 as mandatory for new US users, after launches in Canada and California — [Match Group / TechCrunch](https://techcrunch.com/2025/10/22/tinder-will-require-new-users-in-the-us-to-verify-their-identity-with-a-selfie); [BiometricUpdate](https://www.biometricupdate.com/202510/match-group-making-face-liveness-mandatory-for-us-tinder-users)
- Face Check data handling: the video is deleted after review, but an encrypted FaceMap and FaceVector are kept for the life of the account (deleted when the account is closed). Critics note this is still biometric collection — [Bitdefender](https://www.bitdefender.com/en-us/blog/hotforsecurity/tinder-face-check-us-states-what-it-means-for-you)
- Tinder (Yoel Roth) reports about 60% less exposure to bad actors after Face Check. Company figure, not independently checked — [DatingNews](https://www.datingnews.com/apps-and-sites/tinder-reports-60-fewer-bad-actor-encounters-following-face-check-rollout/amp/); [Bitdefender](https://www.bitdefender.com/en-us/blog/hotforsecurity/tinder-face-check-us-states-what-it-means-for-you)
- Sources disagree on rollout timing: "more US states in coming months" ([Bitdefender](https://www.bitdefender.com/en-us/blog/hotforsecurity/tinder-face-check-us-states-what-it-means-for-you)) versus all US accounts by early November 2025 ([AOL](https://www.aol.com/articles/tinder-users-must-start-logging-180600311.html)). Tinder's safety page says Face Check is in "select markets" — [Tinder Safety](https://tinder.com/safety-tips/)
- **Bumble ID Verification (Mar 17, 2025):** users upload a government ID plus a selfie. Veriff compares the two, and a badge appears on the profile. Users can filter to verified profiles and can ask a match to verify. Launch markets were reported as 11 or 12 (US, UK, Canada, India, Australia...); the reports conflict — [TechCrunch](https://techcrunch.com/2025/03/17/bumble-heightens-safety-measures-with-new-id-verification-feature/); [BiometricUpdate (Veriff)](https://www.biometricupdate.com/202503/bumble-adds-veriff-id-verification); [Bumble BFF help: ID verification](https://bumble.com/nl/bff/help/id-verification)
- **Bumble BFF:** Bumble says "every person you match with has passed selfie verification". A review calls it mandatory selfie verification. The App Store lists Account Verification, Reporting and Blocking, and a Safety Center — [DatingNews](https://www.datingnews.com/apps-and-sites/bumbles-friendship-app-redefines-growth-beyond-dating-with-the-friennaissance/); [App Store BFF](https://apps.apple.com/us/app/1478573199)
- **Yubo + Yoti facial age estimation:** the user enters a date of birth, and a live in-app selfie video is analysed to check the face fits the declared age. If it doesn't match, the user is asked for a new live image (reviewed by a Yubo safety specialist) or an ID check through the Yoti Digital ID app. Re-verification can be triggered when someone livestreams or behaves suspiciously (bots, impersonators). Yoti says the image is deleted right after the estimate and that it is "not facial recognition". About 87% pass on the first attempt, and Yoti has run more than 290M checks for Yubo. Vendor-reported — [Yoti/Yubo case study PDF (Dec 2024)](https://yoti.com/wp-content/uploads/2024/12/FINAL-Yubo_Case-Study_101224.pdf); [BiometricUpdate](https://www.biometricupdate.com/202412/yoti-facial-age-estimation-helps-yubo-build-trust-with-users); [TechCrunch 2022](https://techcrunch.com/2022/09/14/yubo-is-about-to-verify-the-age-of-all-its-users-using-facial-age-estimation/)
- **Wink / Soda:** a "verified accounts only" search filter sits behind the paid Wink Plus tier. Wink's spin-off Soda markets itself as "a community where everyone has to be verified" — [Common Sense Media](https://www.commonsensemedia.org/app-reviews/wink-make-new-snap-friends); [App Store Soda](https://apps.apple.com/gb/app/id6465895427)

### Inferences
- **Gap for Scooch: "Real person" liveness badge.** Run a one-off video-selfie liveness and uniqueness check (FaceTec, Yoti, Veriff, or similar). Show only a badge on the mascot profile and never show the face. This keeps the no-photo privacy model and still stops fake or duplicate accounts. Hosts could then set "verified askers only" on a table (compare Bumble's verified filter and request-to-verify). Women-only tables are the strongest case: Scooch's women-only tables currently rest on self-declared gender, and verification could back them up. Phone OTP alone doesn't prove a unique human.
- **Gap: Age estimation without storing a face (Yoti-style).** This fits a mascot app better than Tinder's model of a stored face vector, and it supports an 18+ guarantee for meetups at bars.
- **Gap: Optional ID badge (Veriff-style) for hosts.** Hosts invite strangers to a physical place, so asking hosts (not guests) for a stronger badge is a natural tier.
- **Gap: "Ask to verify" button** in the asker/host flow. Bumble lets matches request it.
- Tinder's face-to-photo match doesn't carry over, because Scooch has no photos. Liveness, uniqueness and age are the parts that do.

### Gaps
- I found no published prices for FaceTec, Veriff or Yoti, and nothing on Vietnam availability or Vietnamese legal requirements for biometrics (Decree 13/2023 on personal data likely applies; not researched).
- I could not confirm whether Bumble BFF's selfie verification is mandatory before matching or only before being shown. Sources say "every match passed", but this is Bumble's own marketing.

## Keeping in touch after meeting

### Takeaway
The clearest gap: Timeleft, the most direct food-meetup competitor, has a **post-dinner "choose who you want to connect with"** step that leads to in-app messaging, plus a **same-night after-party bar** for everyone who dined that night. Hinge's **"We Met"** asks a few days later, privately, whether you met and whether you'd see them again. Bumble BFF (after absorbing Geneva) and Pie/Lex now have **persistent groups** with chat and calendars, so the community outlives a single event.

### Cited Findings
- **Timeleft post-dinner connections:** after dinner you choose who you want to connect with. Then you can message in the app, or remove a connection and report a user — [App Store Timeleft](https://apps.apple.com/us/app/-/id6466442949)
- **Timeleft after-party:** after dinner the app reveals a bar where everyone in the city who had a Timeleft dinner that night can meet — [Axios DC](https://www.axios.com/local/washington-dc/2024/08/18/timeleft-app-dinner-friends-dc)
- Timeleft's other formats: weekly dinners, drinks, coffee, group runs, women-only tables, and a "multi-booking" option to book several events at once. 250+ cities in 55 countries (App Store), up from 185 cities in 2024 (Axios) — [App Store Timeleft](https://apps.apple.com/us/app/-/id6466442949); [Axios Denver](https://www.axios.com/local/denver/2024/08/28/timeleft-app-denver-dinner-friends)
- **Hinge "We Met":** a few days after matches exchange numbers, Hinge privately asks whether you went on a date and whether you'd want to see them again. You can update the answer later from Matches, and you can report a disrespectful date through the same flow. Answers are never shared with the match and are used only for the algorithm and safety. At launch (Oct 2018), 90% of beta users said their date was great and 72% said they'd go on a second — [Hinge Help: What is We Met](https://help.hinge.co/hc/en-us/articles/360010692913-What-is-We-Met); [TechCrunch 2018](https://techcrunch.com/2018/10/16/hinge-is-first-dating-app-to-actually-measure-real-world-success)
- **Bumble BFF Groups tab (relaunch Sept 18, 2025):** create or join groups, group chat rooms, plan hangouts, and an in-app calendar to create and track events. Groups range from small circles to thousands of members. Geneva shut down and its members moved over with groups and messages intact. Group *discovery* was promised for Feb 2026 (sources disagree on whether it shipped then). All BFF features are free — [TechCrunch](https://techcrunch.com/2025/09/18/bumble-bffs-revamped-app-is-here-focusing-on-friend-groups-and-community-building); [App Store BFF](https://apps.apple.com/us/app/1478573199); [DatingScout review](https://www.datingscout.com/bumble-for-friends/review)
- **Pie:** the feed shows which of your contacts (and friends-of-friends) are attending an event, not just which events exist. A newer "communities" feature gives social groups a permanent home as an alternative to group texts and Facebook Groups. Matching uses a personality quiz; attendees are placed into groups of about 6 and added to a group chat before the event. There is also a Creator Fund that pays community members to host — [TechCrunch Mar 2025](https://techcrunch.com/2025/03/04/andy-dunns-new-app-pie-uses-ai-to-help-you-make-friends); [Wharton Baker Retail](https://bakerretail.wharton.upenn.edu/news/social-media-app-leverages-ai-to-help-users-make-real-world-friends/); [App Store Pie](https://apps.apple.com/us/app/-/id1509667820)
- **Lex:** users can join or create interest groups with chat, and create or browse local events through an events tag on the feed — [App Store Lex](https://apps.apple.com/us/app/-/id1436964232); [Lex blog](https://www.lex.lgbt/blog/lex-your-ultimate-queer-social-app)

### Inferences
- **Gap: Mutual "would eat with again" after a table.** Like Hinge We Met, ask each diner privately after the meal. Only **mutual** yeses create a lasting "table-mate" link. This works with no DMs: the link could unlock "notify me when they host or join a table", or a "re-seat this table" option, rather than private chat. It keeps Scooch's no-DM stance while solving "how do I see these people again".
- **Gap: Follow a host / "notify me when X opens a table".** No source covers this directly for these apps, but Pie's "see which friends are attending" feed is the nearest analogue. A "table-mates going" badge on browse cards would be Pie-like.
- **Gap: Re-run or recurring table.** The host clicks "same again next week" and past diners get first dibs. This is related to Timeleft's weekly cadence and multi-booking.
- **Gap: Persistent "crew" or group after a table.** BFF/Geneva, Pie and Lex all keep groups alive past an event. For Scooch this could be an opt-in "keep this table's chat open" switch after the meal (with the existing filters and moderation), or a small "supper club" that hosts can create.
- **Gap: City-wide "after-table" spot (Timeleft after-party).** On a busy night, suggest a single café or bar where everyone who dined can drop in. It's cheap to run and builds network effects.
- **Gap: Post-meal private feedback that includes a safety report.** We Met combines "would you meet again" with "report a disrespectful date". Scooch's stickers are public and positive, so a private check-in fills the safety gap.

### Gaps
- I couldn't fetch the Timeleft App Store page directly (rate-limited); the feature text comes from search snippets of the listing.
- I found no source on a "follow host" feature in any of the target apps.

## Interest matching, compatibility hints, voice and video prompts

### Takeaway
Hinge leads on rich profile media (30-second **voice prompts**, since Oct 2021; 30-second **video prompts** and **prompt polls**, since Sept 2022) and on AI conversation help (**Convo Starters**, Dec 2025: suggested topics built from a person's prompts). Bumble uses **interest badges** with a filter (max 5 shown) and **lifestyle badges** on BFF. Hinge **Match Note** (Feb 2025) lets people privately share sensitive context before chatting. Pie and Timeleft match groups through a **personality quiz**.

### Cited Findings
- **Hinge Voice Prompts (Oct 2021):** a 30-second audio answer to a prompt, shown under the first photo — [Hinge press](https://hinge.co/press/voiceprompts); [PR Newswire](https://prnewswire.com/news-releases/love-at-first-listen-hinges-new-voice-prompts-bring-daters-profiles-to-life-301409404.html)
- **Hinge Video Prompts and Prompt Polls (Sept 2022):** a 30-second vertical video recorded in the app, shown near the top of the profile. A Prompt Poll lets the viewer pick from options the profile owner wrote. Limit: one video prompt, one poll and one voice prompt, alongside 3 written prompts and 6 photos — [TechCrunch](https://techcrunch.com/2022/09/20/hinge-gives-users-new-video-prompts-and-polls/amp/); [Hinge press](https://hinge.co/press/video-prompts-prompt-polls/)
- **Hinge Convo Starters (Dec 8, 2025; tested earlier in 2025):** when you view a profile, tailored topic ideas for a first message appear under that person's prompts and photos. Hinge says its AI tools don't give pre-written lines to copy and paste — [TechCrunch](https://techcrunch.com/2025/12/08/hinges-new-ai-feature-helps-daters-start-better-convos-moving-beyond-boring-small-talk); [Hinge 2025 product evolution](https://hinge.co/newsroom/hinge-2025-product-evolution)
- **Hinge Prompt Feedback (Jan 2025):** AI gives tips to make prompt answers more personal, and users rate the tips — [Hinge 2025 product evolution](https://hinge.co/newsroom/hinge-2025-product-evolution)
- **Hinge "Your World" prompts (June 2025):** 10 new prompts co-written with Esther Perel, such as "I could stay up all night talking about..." and "I'm in my element when..." — [Hinge newsroom](https://hinge.co/newsroom/your-world-prompts-with-esther-perel)
- **Hinge Match Note (Feb 26, 2025):** a private note shared only with matches before chatting (identity, lifestyle, needs). It was inspired by LGBTQIA+ and neurodivergent daters. About two in three of more than 2,000 testers said it helped them show up authentically — [Hinge press](https://hinge.co/press/match-note); [Fast Company](https://fastcompany.com/91284805/hinge-match-note-trans-and-neurodivergent-daters)
- **Hinge chat-specific notifications:** users choose alerts only for chosen conversations — [Hinge 2025 product evolution](https://hinge.co/newsroom/hinge-2025-product-evolution)
- **Bumble Interest Badges:** users pick interests, other users can filter by them, and up to 5 show at once. BFF also has "lifestyle badges" and profile prompts — [Bumble Buzz: filter by interest badges](https://bumble.com/the-buzz/filter-by-interest-badges); [App Store BFF](https://apps.apple.com/us/app/1478573199)
- **Bumble AI Profile Guidance (Feb 26, 2026, global):** step-by-step personalised feedback on bio and prompts while you build a profile, plus AI Photo Feedback in the US. **Suggest a Date** (testing in Canada) lets a member signal "ready to meet offline" — [Bumble IR](https://ir.bumble.com/news/news-details/2026/Bumble-Announces-Two-New-Features-For-Confidence-and-Clarity-in-Dating-2026-36eaJ_omGR/default.aspx)
- **Tinder Double Date (June 2025):** pair with up to 3 friends and browse other pairs who share at least one preference. Free, and tested in select markets — [Tinder Help](https://www.help.tinder.com/hc/en-us/articles/34712866048653-Double-Date); [TechCrunch](https://techcrunch.com/2025/06/16/you-can-now-arrange-a-double-date-with-friends-on-tinder)
- **Pie / Timeleft quiz matching:** a personality quiz ("What is your ideal night?") is used to form groups of 5–6 — [Axios DC](https://www.axios.com/local/washington-dc/2024/08/18/timeleft-app-dinner-friends-dc); [Wharton](https://bakerretail.wharton.upenn.edu/news/social-media-app-leverages-ai-to-help-users-make-real-world-friends/)
- **Wink:** swipe matching on shared interests (music, hobbies) — [Common Sense Media](https://www.commonsensemedia.org/app-reviews/wink-make-new-snap-friends)

### Inferences
- **Gap: Food-specific interest tags plus "you both like X" on the quick-glance profile.** Examples: cuisines, spice tolerance, diet (vegetarian, halal), budget, "street food vs sit-down". Show overlap between asker and host ("You both love bún chả, both vegetarian"). Bumble's 5-badge cap is a useful constraint. Scooch has languages, job and prompts, but no structured tags or overlap highlight.
- **Gap: Voice prompt (about 30 seconds).** This fits a no-photo, mascot-avatar app very well. It adds humanity and trust without a face, and Hinge's 30-second cap is a proven format. Hearing a Vietnamese or English voice also lets askers judge table-language comfort. Video prompts would break the no-face principle, so leave them out or keep them optional and hidden.
- **Gap: Prompt poll on a table.** The host posts "Which should we order: A / B / C?" and askers vote. It's an easy icebreaker before the meal and needs no DMs.
- **Gap: Private "good to know" note shown only to seated diners (Match Note-style).** Examples: "I'm hard of hearing, please face me", "I don't drink", "first time doing this, a bit shy". Scooch reveals the address only once someone is seated; this would be the social equivalent.
- **Gap: Convo-starter topics built from overlapping prompts** in the table chat (complements the existing dice). Following Hinge, suggest topics rather than lines.
- **Gap: "Bring a friend" / pair-asks (Tinder Double Date)**, where two friends ask for 2 stools together. This lowers the nerves of a first meetup.
- **Gap: Profile coaching.** Scooch has a strength meter. Hinge and Bumble now add AI feedback on prompt answers, so a light "make this more specific" nudge is the next step.

### Gaps
- I found no source showing Bumble BFF uses a "you both like" overlap highlight specifically. Bumble's interest filter is documented for the dating app.
- I found no 2025–2026 data on how voice prompts affect match or response rates.

## Safety: share my date, location, emergency, safety centre

### Takeaway
Both Tinder (**Share My Date**, Apr 2024) and Bumble (**Share Date**, Mar 2025) let users send meeting details to a trusted friend through a link, and the details can be edited. Tinder integrated **Noonlight** (2020): a timeline of upcoming dates and a discreet alarm that sends dispatchers, and its help page still exists. Bumble and Tinder both run a public **Safety Center**. Hinge added a pre-send **"Are You Sure?"** check plus a "Did This Bother You?" prompt, and is open about removing content.

### Cited Findings
- **Tinder Share My Date (Apr 2024):** share location, date, time and the match's photo through one link to friends and family. Links can be created up to 30 days ahead and edited — [TechCrunch](https://techcrunch.com/2024/04/21/tinder-gets-a-share-my-date-feature-for-users-to-send-date-plans-to-their-curious-friends); [Tinder Safety](https://tinder.com/safety-tips/)
- **Bumble Share Date (Mar 2025):** share date details with a trusted contact and update them live, for example if the date is extended — [TechCrunch](https://techcrunch.com/2025/03/17/bumble-heightens-safety-measures-with-new-id-verification-feature/); [Bumble Buzz](https://bumble.com/the-buzz/bumble-dating-features)
- **Tinder + Noonlight (from Jan 28, 2020: US, UK, France, Germany):** users log a date in a Timeline and can trigger an alarm. Noonlight's certified dispatchers check in and alert emergency responders if needed, passing on Timeline context. Only data the user chooses to share goes to Noonlight. The help page still describes connecting and disconnecting. I found no source on whether it is still live in 2026 — [Tinder Help: Noonlight](https://www.help.tinder.com/hc/en-us/articles/360039260031-Noonlight); [TechCrunch 2020](https://techcrunch.com/2020/01/23/match-group-invests-in-noonlight-to-power-new-safety-features-in-tinder-and-other-dating-apps)
- **Bumble Safety Center** — [safety.bumble.com](https://safety.bumble.com/); **Tinder Safety page** (photo verification, Face Check, Share My Date, block/report, tips) — [Tinder Safety](https://tinder.com/safety-tips/)
- **Hinge "Are You Sure?" (early 2025):** a pre-send pause on possibly offensive messages. **"Did This Bother You?"** asks about received messages (Scooch already has the latter). **Comment Filter:** users keep a personal list of blocked words and emojis on incoming likes, with AI filtering added in Mar 2025. **Moderation transparency (Sept 2025):** only the violating item is removed, and the user is told what was flagged and why and can replace it. The account stays in good standing — [Hinge 2025 product evolution](https://hinge.co/newsroom/hinge-2025-product-evolution)
- **Yubo:** re-verification is triggered by risky activity such as livestreaming or suspicious behaviour — [BiometricUpdate](https://www.biometricupdate.com/202412/yoti-facial-age-estimation-helps-yubo-build-trust-with-users)

### Inferences
- **Gap: "Share my table" link to a trusted contact.** Share the venue (once seated), time, and the host's mascot name and verification status. It should be editable and should expire after the meal. Zalo is the obvious channel, since Scooch already shares to Zalo and Messenger.
- **Gap: Arrival and "I'm home" check-in** after the meal. A lighter version of the Noonlight timeline, with a discreet "get help" button linking to local emergency numbers (113 police, 115 ambulance in Vietnam). A full Noonlight-style dispatch service isn't available in Vietnam as far as I found.
- **Gap: Pre-send "Are you sure?"** in the table chat. Scooch filters rude words, which is a block; Hinge's nudge asks before sending.
- **Gap: Personal mute list** (each user's own words and emojis) on top of the global filter.
- **Gap: Moderation transparency:** tell users exactly which item was removed and why, and let them fix it.
- **Gap: In-app Safety Center** with meetup tips (public venues, own transport, paying your own share, scam patterns).

### Gaps
- I couldn't confirm whether Tinder's Noonlight integration is still active in 2026, or whether any similar dispatch service operates in Vietnam.

## Engagement loops without harmful streaks

### Takeaway
I found little evidence of healthy, non-streak loops in these apps. Wink uses a classic **7-day messaging streak that pays in-app gems**, which is the harmful pattern. Hinge's loops point toward quality (chat caps, "Your Turn" reminders, prompt refreshes). Bumble and Pie lean on **groups, calendars, events and paying hosts** (Pie Creator Fund) as the recurring hook.

### Cited Findings
- **Wink:** earn free gems by messaging every day for a 7-day conversation streak. There are also limits on skips and friend requests, and a paid tier — [Common Sense Media](https://www.commonsensemedia.org/app-reviews/wink-make-new-snap-friends)
- **Hinge chat cap:** limits how many chats one person can have open at once, so users don't simply collect them — [TechCrunch Jun 2025](https://techcrunch.com/2025/06/03/hinge-cmo-jackie-jantos-hopes-to-help-make-gen-zers-less-lonely)
- Hinge references "Your Turn Limits" (a nudge when it's your turn to reply). The product-evolution page links to it but doesn't describe it — [Hinge 2025 product evolution](https://hinge.co/newsroom/hinge-2025-product-evolution)
- **Pie Creator Fund:** pays community members to host meetups — [TechCrunch 2025](https://techcrunch.com/2025/03/04/andy-dunns-new-app-pie-uses-ai-to-help-you-make-friends)
- **Bumble BFF calendar** for upcoming hangouts, and group chats that stay open between events — [TechCrunch](https://techcrunch.com/2025/09/18/bumble-bffs-revamped-app-is-here-focusing-on-friend-groups-and-community-building)
- Hinge's fresh prompt sets ("Your World", June 2025) show that refreshing the prompt library is a recurring engagement lever — [Hinge newsroom](https://hinge.co/newsroom/your-world-prompts-with-esther-perel)

### Inferences
- **Gap: Weekly "tables near you this week" digest** plus a monthly personal recap ("3 tables, 2 new dishes, 9 people met"). This is a recap, not a streak. It reuses Scooch's milestones.
- **Gap: Rotating "question of the week" / seasonal prompt packs** (Tết, mid-autumn), following Hinge's prompt refreshes.
- **Gap: Host perks or recognition** (Pie Creator Fund analogue). Examples: a "Featured host" spotlight in browse for reliable hosts with a high show-up rate, partner-venue discounts. Reward reliability, not volume.
- **Gap: Calendar export / "my upcoming tables"** view, as in BFF.
- Avoid Wink-style daily streaks with currency rewards. Hinge's caps and turn-based nudges are the better fit for a no-DM, meal-centred app.

### Gaps
- I found no reliable source on "spotlight" or weekly-recap features in Bumble BFF, Pie or Lex, and no 2025–2026 data on how well non-streak engagement loops work in friendship apps.
- Geneva's pre-shutdown feature set (e.g. group roles, rooms) wasn't fetched in detail; only the migration into BFF is confirmed.
