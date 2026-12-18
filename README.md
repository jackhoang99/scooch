# Scooch

**Find a table with an empty stool, and ask for it.** A phone app for eating with new people in Vietnam, in Vietnamese and English.

Someone picks a dish, a place, a time and something to talk about. You see their table from above, tap an empty stool, answer one question, and the host decides. *Scooch* is what you say when you squeeze in, or "cho ngồi ké với!"

![Three tables to browse, each with its topic, price and empty stools](docs/tables.webp)

## How it works

**Ask for a seat.** Tap a stool and answer the host's question. Your stool stays dashed until they say yes.

![Answering a question, waiting, and getting the seat](docs/ask.webp)

**Or host.** The table builds itself as you choose the dish, the topic and how many stools. People ask, and you say "Scooch over" or "Next time". Close the form halfway and it waits on your phone for a week.

![Choosing a dish, setting a topic and letting someone in](docs/host.webp)

**Then eat.** The table gets a group chat with a dice that draws icebreakers. Afterwards you give each person a sticker instead of a star rating.

**Come back.** Follow a host you liked to hear when they open their next table. Two people who both say "I'd eat with them again" become food friends. Hosts can repeat a table a week later, and can edit one before it starts: the words, the stools and the language at any time, the time only while nobody else has a seat.

**Browse your way.** Swipe tables as cards, scan them as a list, or see them on a map that counts the tables in each district, filtered to today, this weekend, the food you like, under 70k, small tables, English, women only or hosts you follow. Search by dish, district, topic or host (accents optional: "pho" finds phở), and tap the bookmark to save a table for later. Saved tables wait in Plans; the list stays on your phone, so hosts never see who saved them. Light or dark follows your phone, or pick one under You → Settings → Appearance. Small sounds mark the moments that matter (a chime when you're in, a ding for good news); turn them off under You → Settings → Sounds.

Sounds: SINE kit by Yasuhiro Tsuchiya, from [SND](https://snd.dev).

![The same app in Vietnamese: a women-only table, the chat and the stickers](docs/vietnamese.webp)

## Made for feeling safe

- The place and address only appear once the host has given you a seat.
- Women can open tables that only women can see.
- There are no private messages, only the table's chat.
- "Tell a friend" shares where you are and when you should be done.
- Reporting someone blocks you both at once and takes you off any table you shared.
- Touch and hold any chat message to copy it or report it.
- It's for adults, and not turning up shows on your profile. Hosts with three or more meals, no no-shows and no late cancels get a "Reliable host" badge.
- After a meal, "Something felt off?" sends a private report that only Scooch reads. It blocks you both, and you aren't asked to give that person a sticker.

Money is agreed up front: pay for your own, split evenly, a set price, or the host treats. Nobody pays in the app.

## Maps, places and your journey

- **Places from Google Maps.** Hosts search Google Maps for the place and see its stars, number of reviews and price, or type it in by hand. Google's terms don't allow copying its places into our database, so the search is live and a table keeps only Google's place id and the coordinates (gone a week after the meal).
- **Ratings.** Anyone who can see a table sees the place's Google rating. Only people with a seat learn which place it is.
- **Map and distance.** Browse tables as cards or on a map, or sort them by "Near me". Before you have a seat, pins and distances only point to the neighbourhood.
- **Sharing where you are.** From an hour before the meal until it ends, people at the table can choose to show each other where they are while the app is open. It stops by itself.
- **Your journey.** Your profile opens a page with a weekly streak that forgives one quiet week, this month's meals, a map and list of where you've eaten, and badges with levels, a few of them secret. It rewards trying new dishes and districts, meeting people and turning up, never just eating more. There is no leaderboard.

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
- **Notifications.** Scooch never asks for notification permission on first launch. It asks the first time it obviously helps: after you ask for a seat, host a table or follow someone. It explains first, and waits a week if you say "Not now".

- **Google Maps.** In Google Cloud, enable Places API (New), Maps SDK for Android and Maps SDK for iOS. Put a server key in Supabase (`supabase secrets set GOOGLE_MAPS_KEY=...`), deploy the function (`supabase functions deploy places`), and put the app keys, limited to the app's bundle id, in `.env` as `GOOGLE_MAPS_IOS_KEY` and `GOOGLE_MAPS_ANDROID_KEY`. Each person gets 200 Google calls a day. Text Search and Place Details with ratings are billed at Google's Enterprise rate, after a free monthly allowance.

- **Text messages.** Add a provider such as Twilio under Authentication → Sign In / Providers → Phone, then delete the test numbers from `supabase/config.toml` and run `supabase config push`.
- **Push notifications.** Run `npx eas login` and `npx eas init` once, which adds the project id to `app.json`. Push needs a development or store build; Expo Go can't receive it on Android.
- **Identity.** Phone numbers are checked, but age and gender are still what people say. A real ID check means adding an eKYC provider.
- **Legal.** `docs/launch.md` lists the questions for a Vietnamese lawyer: Decree 147/2024 (social network licence), Decree 53/2022 (data in Vietnam), and the 2025 Personal Data Protection Law.
- **Web page and contact.** Host `web/index.html` (rules, child safety, deleting an account) on a real domain, and replace `support@scooch.example` in it and in `src/contact.ts`.
- **Photo cleanup.** Meal stories leave the database after 9 days, but their files stay in storage until a cleanup job removes them.
- **VietQR.** Scooch only draws the host's own bank QR and never holds money, to stay outside Decree 52/2024 payment licensing. Have the lawyer confirm that.
- **Demo videos.** `docs/demo/` has an English and a Vietnamese walkthrough.
- **Launch plan.** Only Sài Gòn takes tables. Open another city with `insert into open_cities values ('Hà Nội');`. See `docs/launch.md`.
