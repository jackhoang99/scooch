# Scooch

**Find a table with an empty stool, and ask for it.** A phone app for eating with new people in Vietnam, in Vietnamese and English.

Someone picks a dish, a place, a time and something to talk about. You see their table from above, tap an empty stool, answer one question, and the host decides. *Scooch* is what you say when you squeeze in, or "cho ngồi ké với!"

![Three tables to browse, each with its topic, price and empty stools](docs/tables.webp)

## How it works

**Ask for a seat.** Tap a stool and answer the host's question. Your stool stays dashed until they say yes.

![Answering a question, waiting, and getting the seat](docs/ask.webp)

**Or host.** The table builds itself as you choose the dish, the topic and how many stools. People ask, and you say "Scooch over" or "Next time".

![Choosing a dish, setting a topic and letting someone in](docs/host.webp)

**Then eat.** The table gets a group chat with a dice that draws icebreakers. Afterwards you give each person a sticker instead of a star rating.

![The same app in Vietnamese: a women-only table, the chat and the stickers](docs/vietnamese.webp)

## Made for feeling safe

- The place and address only appear once the host has given you a seat.
- Women can open tables that only women can see.
- There are no private messages, only the table's chat.
- "Tell a friend" shares where you are and when you should be done.
- Reporting someone blocks you both at once and takes you off any table you shared.
- It's for adults, and not turning up shows on your profile.

Money is agreed up front: pay for your own, split evenly, a set price, or the host treats. Nobody pays in the app.

## Try it

You need Node 22.18 or newer.

```bash
npm install
npx expo start
```

Scan the code with [Expo Go](https://expo.dev/go) on your phone, or press `w` for the browser. This is **demo mode**: it needs no server, the people and places are made up, and they answer you after a few seconds.

## Run it for real

```bash
npm run server
EXPO_PUBLIC_SERVER_URL=http://YOUR-COMPUTER-IP:4000 npx expo start
```

Now phones on the same network share real tables. The server saves to `data/scooch.json`; set `DATA_FILE` and `PORT` to change that.

Before opening it to the public it would still need:

- a host with `https`, and a proper database once it outgrows one file
- phone number or ID checks, since age and gender are only what people say they are
- someone to read the reports, which are saved but not shown anywhere yet
- push notifications, because updates only arrive while the app is open

## How it fits together

| Folder | What is in it |
| --- | --- |
| `shared` | Every rule of the app, used by both the server and demo mode |
| `server` | A small Node server. Phones send actions, and it tells them when something changed |
| `app` | The screens, with Expo Router |
| `src` | The table drawing, shared parts, words in both languages and demo mode |

`npm test` covers the rules, the server and the demo. `npm run check` checks types.

## Thanks to

- 3D icons: [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, MIT
- Line icons: [Phosphor](https://phosphoricons.com), MIT
- Fonts: Dela Gothic One and Lexend, SIL Open Font License
- The idea: a post about "Lunch With" on r/AppIdeas
