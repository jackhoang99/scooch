# Launching Scooch

What has to happen before Scooch goes public, beyond the code. The research behind it is in `reports/Stranger meetup apps for Scooch.md`.

## 1. Questions for a Vietnamese lawyer

This is not legal advice. It lists what to ask, based on law-firm summaries of the rules, not the decrees themselves.

1. **Is Scooch a "social network" under Decree 147/2024?** People post profiles, chat in groups and share meal photos to a city feed. If it is, an onshore network needs a licence once it passes **10,000 visits a month or 1,000 regular users**, a server in Vietnam, and must answer takedown requests **within 24 hours**. Who should hold it: a Vietnamese company, or an offshore one that notifies the ministry once it passes 100,000 Vietnamese visits a month?
2. **Account verification.** Decree 147 asks for a Vietnamese mobile number, or a personal ID number for people without one. Scooch signs people in by phone number only. Is a foreign number enough for expats, or is an ID number fallback needed?
3. **Data location.** Decree 53/2022 asks domestic companies to keep users' personal data in Vietnam. Scooch's database is in Singapore. Does that work for the chosen company structure, or does it need a copy or a host in Vietnam?
4. **Personal Data Protection Law (2025, in force 1 January 2026) and Decree 356/2025.** Gender (for women-only tables), diets and the location in "Tell a friend" may count as sensitive. Scooch now asks for consent at sign-up. Is that wording enough? Does Scooch need a data protection officer, an impact assessment, and a breach-report process?
5. **Photos of people.** Meal photos can show faces. Any table mate can take one down. Is that enough, or must everyone in a photo agree before it is posted?
6. **Automatic bans.** Accounts close automatically after repeated no-shows. Is notice and an appeal route needed?

## 2. What the app now does for the App Store and Google Play

| Requirement | Where |
|---|---|
| Report content and people (Apple 1.2, Google UGC) | Report on any person at a table, any flagged chat message, any photo. Moderators review in "Reports to review". |
| Block people | Reporting blocks both ways. Blocked people listed under You. |
| Filter objectionable content | Rude words get stars in chat, prompts, titles and captions. Contact details before a meal are flagged, with a "Does this bother you?" prompt and a warning to the sender. |
| Terms accepted before posting | The last sign-up step needs the rules and privacy box ticked. The database refuses a first profile without it. |
| Account deletion in the app (Apple 5.1.1(v)) | You → Delete account. |
| Account deletion on the web (Google) | `web/index.html#delete` |
| Child safety standards (Google) | `web/index.html#child-safety` |
| Published contact | `src/contact.ts`, shown under You → Rules, privacy and help |

**Still to do:** host `web/index.html` on a real domain, and replace `support@scooch.example` in `src/contact.ts` and `web/index.html` with a monitored address. Promise only response times someone can keep: the app says reports are reviewed within 24 hours.

## 3. One city first

Timeleft opened about 325 cities in 2024 and shut about 100 of them. Its rule of thumb is that a city needs 50 or more people a week to last. Scooch opens **Sài Gòn only**:

- `open_cities` in the database holds the cities taking tables. Opening Hà Nội later is one line in the Supabase SQL editor, with no app update:
  ```sql
  insert into open_cities values ('Hà Nội');
  ```
- People in a closed city can still sign up. They see how many others are waiting, which tells you where to go next.
- **Scooch nights:** Wednesday and Saturday dinners at 19:00 and Sunday lunch at 11:30 are suggested first when hosting, so people pile into the same evenings.

**Before opening:**

1. Pick two or three districts to start: Bến Thành, Phú Nhuận and Thảo Điền.
2. Recruit 20 to 30 founding hosts by hand: friends, café owners, language-exchange organisers, newcomers' groups. Ask each to host on a Scooch night for the first four weeks.
3. Seed each Scooch night with at least five tables before announcing anything.
4. Count meals that happened each week, not sign-ups. Open the next district, or city, when Scooch nights fill reliably for a month.
5. Share every table to Zalo and Messenger from its page. That is the cheapest way to fill the first tables.

## 4. Things that need accounts only you can set up

- **Text messages:** a provider such as Twilio in Supabase, then remove the test numbers from `supabase/config.toml`.
- **Push notifications:** `npx eas login` and `npx eas init`, then a development build.
- **Links that open the app:** shared links use `scooch://` today, so they only work where the app is installed. A domain with universal and app links makes them open the store for everyone else, with a preview card in Zalo.
- **Photo cleanup:** stories disappear from the database after 9 days, but the photo files stay in storage. Add a scheduled job that deletes those files.
