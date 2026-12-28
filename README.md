# Scooch

**Find a table with an empty stool, and ask for it.** A phone app for eating with new people in Vietnam, in Vietnamese and English.

Someone picks a dish, a place, a time and something to talk about. You see their table from above, tap an empty stool, answer one question, and the host decides. *Scooch* is what you say when you squeeze in, or "cho ngồi ké với!"

![Browsing tables as cards, on a map of the wards, and as a list](docs/tables.webp)

## How it works

**Ask for a seat.** Tap a stool and answer the host's question. Your stool stays dashed until they say yes.

![A table with two empty stools, answering the host’s question, and having a seat](docs/ask.webp)

**Or host.** Search for the place and the results open in a sheet with a photo of each one; tap a place for its photos, opening hours and Google reviews, or to check it in Google Maps. The table builds itself as you choose the dish, the topic and how many stools. People ask, and you say "Scooch over" or "Next time". Close the form halfway and it waits on your phone for a week.

![Choosing a dish, picking a time and seeing who wants a seat](docs/host.webp)

**Then eat.** From half an hour before your meal until it ends, or from when you check in early, the app is about that meal, the way a ride app is during a ride. Opening it lands on your table: who's here, check-in, the chat, three icebreaker games to play on one phone (Most likely to, This or that, Two truths and a lie), the album, posting a photo and safety numbers. The tab bar shrinks to Your table and Explore, so this week's stories are still one tap away, and "See all of Scooch" shows everything else until you next open the app. The table gets a group chat with a dice that draws icebreakers. From an hour and a half before the meal, one tap tells the table "On my way", "10 min late" or "I'm here". From an hour before, when the countdown says "Almost time!", you check in at the table (and the app switches to your table) (the host can check in someone whose phone died), and nobody who checked in can be marked as a no-show. On an iPhone, each meal gets its own countdown on the lock screen and in the Dynamic Island from a day before (hours and minutes, seconds in the last minute), and tapping it opens the table. If everyone's done early, the host can end the meal for the whole table (everyone gets a push, and stickers open right away). When the meal ends, a "That's a wrap!" screen plays once: the table drops in, confetti falls and the meal's numbers count up (who showed up, messages, photos), then it offers stickers and a photo for Explore. Afterwards you give each person a sticker instead of a star rating, and the table keeps its own photo album: up to 12 photos each, added until a week after, seen only by the people who were there.

![The table’s chat, checking in at the meal, and giving a sticker afterwards](docs/eat.webp)

**Come back.** Two people who both say "I'd eat with them again" become food friends. Friends get a chat of their own, and a host can invite one to their table: the friend gets a notification and an invite in the chat, and the stool is theirs once they accept, with no question to answer. Hosts can edit a table before it starts: the words, the stools and the language at any time, the time only while nobody else has a seat.

![A profile, a journey with its streak and badges, and a page for two food friends](docs/friends.webp)

**Browse your way.** Swipe tables as cards, scan them as a list, or see them on a map that counts the tables in each ward, filtered to today, this weekend, the food you like, under 70k, small tables, English, women only or tables with your food friends. Search by dish, ward, topic or host (accents optional: "pho" finds phở), and tap the bookmark to save a table for later. Saved tables wait in Plans; the list stays on your phone, so hosts never see who saved them. Light or dark follows your phone, or pick one under You → Settings → Appearance. Small sounds mark the moments that matter (a chime when you're in, a ding for good news); turn them off under You → Settings → Sounds.

Sounds: SINE kit by Yasuhiro Tsuchiya, from [SND](https://snd.dev).

![The same app in Vietnamese: a table, the chat and the journey](docs/vietnamese.webp)

## Made for feeling safe

- The place and address only appear once the host has given you a seat.
- Women can open tables that only women can join. Everyone sees them, but only women can ask for a stool.
- Food friends can send each other stickers and where they are right now, once.
- The table's chat takes stickers and live location. Location opens an hour before the meal, and each share stops by itself after an hour, or when the meal ends.
- Inside a meal you've eaten (and after handing out stickers), "Add friend" sends a request the other person can accept.
- A host can't cancel a table with guests in its last hour, but can still hand it to someone else.
- A host can cancel the table, or ask a guest to take over as host. It changes hands only when the guest says yes, and the old host keeps their stool.
- A host can remove a guest before the meal and has to pick a reason. The guest hears they lost the stool, never why. Removing three guests in 30 days, or being removed by three hosts for bad behaviour, puts the account in the moderators' reports. Nothing is punished automatically.
- The three dots on a post: see the profile or table, share and report; on your own, edit the caption or delete it. A photo from a meal is either a post (Explore's feed, until its author deletes it, one per person per meal) or a story (the row of faces, for 24 hours, up to ten per meal). Both are added from the table, which shows a lock and the opening time until it starts and stops taking them when the meal ends.
- Hosts say how long the meal will be, from 1 to 4 hours, and everything after the meal counts from then.
- In Explore, a face or a name opens that person's profile. Posts and comments take one reaction per person from the smiley (or by holding the heart).
- Private messages are only between food friends: two people who ate together and both picked "I'd eat with them again". Reporting one ends the chat and blocks you both.
- "Tell a friend" shares where you are and when you should be done.
- Reporting someone blocks you both at once and takes you off any table you shared.
- Touch and hold any chat message to copy it or report it.
- It's for adults, and not turning up shows on your profile. Hosts with three or more meals, no no-shows and no late cancels get a "Reliable host" badge.
- After a meal, "Something felt off?" sends a private report that only Scooch reads. It blocks you both, and you aren't asked to give that person a sticker.

Money is agreed up front: pay for your own, split evenly, a set price, or the host treats. Nobody pays in the app.

## Maps, places and your journey

- **Places from Google Maps.** Hosts search Google Maps for the place and see its stars, number of reviews and price, or type it in by hand. Google's terms don't allow copying its places into our database, so the search is live and a table keeps only Google's place id and the coordinates (gone a week after the meal).
- **Ratings.** Only people with a seat see the place's Google rating, along with which place it is.
- **Map and distance.** Browse tables as cards or on a map, or sort them by "Near me". Before you have a seat, pins and distances only point to the neighbourhood.
- **Sharing where you are.** From an hour before the meal until it ends, people at the table can choose to show each other where they are while the app is open. It stops by itself after an hour.
- **Food friends.** Your profile opens a page of your food friends, with requests on top and people you've eaten with ready to add (nobody can add someone they haven't shared a table with). Each has a page for the two of you: how close you are by meals shared (new friends, table regulars at 3, close friends at 6, like family at 10), your next table together, small facts like where it began and the dish you share most, and every meal so far. It never ranks friends or takes a level away.
- **Your journey.** Your profile opens a page with a weekly streak that forgives one quiet week, this month's meals (tap for past months, years and all time), a map of the wards you've eaten in (tap one and its restaurants slide in beside it), and badges with levels, a few of them secret. It rewards trying new dishes and wards, meeting people and turning up, never just eating more. There is no leaderboard. The page shows the three nearest badges with how to earn them and what they give, and new ones are revealed when a meal wraps up. Every badge comes with a title and a frame for your mascot that improves each level: the first of the three you pin is the one you wear, everywhere your profile shows. Three also unlock something to use: trying 3 dishes lets you show a signature dish, hosting 5 meals lets you have 8 tables open instead of 5, and five meals with no no-shows or late cancels puts an "Always shows up" tick on your requests. No badge gets anyone a stool sooner.

## Try it

You need Node 22.18 or newer.

```bash
npm install
npx expo start
```

Scan the code with [Expo Go](https://expo.dev/go) on your phone, or press `w` for the browser. This is **demo mode**: it needs no server, the people and places are made up, and they answer you after a few seconds.

## Run it for real

The real app runs on [Supabase](https://supabase.com), project **Scooch** in Singapore. Put its address and publishable key in `.env`, which git ignores:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://dqdnetkmeqokfjeilazd.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
SUPABASE_DB_PASSWORD=...        # only for changing the database and running its tests
```

With those set, `npx expo start` signs in with a phone number instead of running the demo. Without them it is the demo again.

**How it fits together.** Every rule is a Postgres function in `supabase/migrations`, the same rules as `shared/core.ts` that the demo uses, so the two must change together. The app only calls those functions (`act_host`, `act_ask` and so on). Row level security is on for every table with no policies, so nobody can read a table directly, and each function returns only what that person may see. The database nudges open apps over Supabase Realtime, each person on their own private channel, and sends push notifications through Expo.

```bash
npm run db:push      # apply new migrations
npm run test:db      # check the rules against the real database, then roll everything back
```

To try database changes before they reach the real project, run a local copy in Docker. Other local Supabase projects may already use the default ports, so pass the database port `supabase start` prints:

```bash
supabase start -x studio,imgproxy,edge-runtime,logflare,vector,mailpit,supavisor,postgres-meta,postgrest,kong
DB_PORT=54322 npm run test:db:local
supabase db reset --local   # after changing a migration
```

**Phone sign-in.** One account per phone number, so closing an account keeps that number out. Until a text provider is set up, only these test numbers work, all with code `123456`: `090 000 0001`, `090 000 0002`, `090 000 0003`.

**Moderators** see "Reports to review" on their profile tab, where they can dismiss a report or close the account. Make someone a moderator in the Supabase SQL editor:

```sql
insert into admins (person) select id from auth.users where phone = '84900000001';
```

### Before the App Store

- **Builds.** `eas.json` has a `preview` profile (an installable test build, an APK on Android) and `production`, whose build numbers EAS counts up by itself. Run `npx eas build --profile production --platform all`, then `npx eas submit`. For a development build, first add `expo-dev-client` with `npx expo install expo-dev-client`. `app.json` already tells Apple that Scooch uses no non-exempt encryption, so there's no export question on each upload.
- **Keys.** `.env.example` lists every key the app and the scripts read. The Twilio values in `.env` are still placeholders.
- **Notifications.** Push notifications cover asking for a seat, getting in or waitlisted, being turned down, a guest dropping out, the table being called off, chat messages, running late, reminders a day and two hours before, and stickers after the meal. While the app is open, the same moments drop in as a banner instead. Scooch never asks for notification permission on first launch. It asks the first time it obviously helps: after you ask for a seat or host a table. It explains first, and waits a week if you say "Not now".

- **Google Maps.** In Google Cloud, enable Places API (New), Maps SDK for Android and Maps SDK for iOS. Put a server key in Supabase (`supabase secrets set GOOGLE_MAPS_KEY=...`), deploy the function (`supabase functions deploy places`), and put the app keys, limited to the app's bundle id, in `.env` as `GOOGLE_MAPS_IOS_KEY` and `GOOGLE_MAPS_ANDROID_KEY`. Each person gets 200 Google calls a day. Text Search and Place Details with ratings are billed at Google's Enterprise rate, after a free monthly allowance.

- **Text messages.** Add a provider such as Twilio under Authentication → Sign In / Providers → Phone, then delete the test numbers from `supabase/config.toml` and run `supabase config push`.
- **Lock-screen countdown.** It is an iPhone Live Activity made with `expo-widgets` (`src/widgets/MealCountdown.tsx`), which adds a widget extension and the App Group `group.com.jackhoang99.scooch`. `patches/` adds an hours-and-minutes countdown and a label-free progress bar to `@expo/ui`; `npm install` applies it. EAS creates their signing on the next build. Expo Go and Android don't show it.
- **Push notifications.** Run `npx eas login` and `npx eas init` once, which adds the project id to `app.json`. Push needs a development or store build; Expo Go can't receive it on Android.
- **Identity.** Phone numbers are checked, but age and gender are still what people say. A real ID check means adding an eKYC provider.
- **Legal.** `docs/launch.md` lists the questions for a Vietnamese lawyer: Decree 147/2024 (social network licence), Decree 53/2022 (data in Vietnam), and the 2025 Personal Data Protection Law.
- **Web page and contact.** Host `web/index.html` (rules, child safety, deleting an account) on a real domain, and replace `support@scooch.example` in it and in `src/contact.ts`.
- **Photo cleanup.** Meal stories leave the database after 9 days, but their files stay in storage until a cleanup job removes them.
- **VietQR.** Scooch only draws the host's own bank QR and never holds money, to stay outside Decree 52/2024 payment licensing. Have the lawyer confirm that.
- **Demo videos.** `docs/demo/` has an English and a Vietnamese walkthrough.
- **Launch plan.** Only Sài Gòn takes tables. Open another city with `insert into open_cities values ('Hà Nội');`. See `docs/launch.md`.
