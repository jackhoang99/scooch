/**
 * Every rule of Scooch, with no network, storage or screen code. Demo mode runs
 * these on the phone. For real users the same rules live in Postgres, in
 * supabase/migrations, and the two must be changed together.
 */
import { badgeIds, badgeLevels, BADGE_PINS } from './badges.ts'
import type { BadgeId, Pin } from './badges.ts'
import { areas, cities, cityMiddle, firstScene, inVietnam, metres } from './places.ts'
import type { City } from './places.ts'

export const dishes = ['pho', 'comtam', 'bundau', 'lau', 'nuong', 'oc', 'haisan', 'banhxeo', 'banhmi', 'xien', 'chay', 'caphe', 'trasua', 'matcha', 'che'] as const
export const mascots = ['cat', 'frog', 'fox', 'panda', 'bear', 'tiger', 'rabbit', 'koala', 'chick', 'pig', 'monkey', 'dog'] as const
export const colors = ['red', 'blue', 'green', 'yellow', 'pink'] as const
export const diets = ['vegetarian', 'no-beef', 'no-seafood', 'no-spice', 'halal'] as const
/** What you can send in a table's chat: the stickers, the mascots and the dishes. */
export const chatStickers = ['joy', 'clock', 'yum', 'ear', 'fire', 'heart', 'cat', 'frog', 'fox', 'panda', 'bear', 'tiger', 'rabbit', 'koala', 'chick', 'pig', 'monkey', 'dog', 'pho', 'comtam', 'bundau', 'lau', 'nuong', 'oc', 'haisan', 'banhxeo', 'banhmi', 'xien', 'chay', 'caphe', 'trasua', 'matcha', 'che'] as const
export type ChatSticker = (typeof chatStickers)[number]
export const stickers = ['joy', 'clock', 'yum', 'ear', 'fire', 'heart'] as const
export const pays = ['each', 'split', 'price', 'treat'] as const
/** Languages someone can hold a conversation in. */
export const languages = [
  'vi', 'en', 'ko', 'ja', 'zh', 'fr', 'de', 'es', 'th', 'yue', 'id', 'ms', 'tl', 'km', 'lo', 'my',
  'hmn', 'mn', 'hi', 'ta', 'bn', 'ur', 'ne', 'ru', 'uk', 'pl', 'cs', 'hu', 'ro', 'bg', 'el', 'it',
  'pt', 'nl', 'sv', 'no', 'da', 'fi', 'tr', 'ar', 'he', 'fa', 'sw', 'vsl',
] as const
/** What a table will mostly speak. "both" makes it a language exchange. */
export const tableLangs = ['vi', 'en', 'both'] as const
export const reactions = ['yum', 'fire', 'lol', 'love', 'clap'] as const
/** What kind of table it is, so people know before they scooch in. */
export const vibes = ['chill', 'deep', 'romantic', 'lively', 'quiet', 'foodie'] as const
/** Private feedback after a meal, besides the sticker. Some for the host, some for anyone at the table. */
export const hostNotes = ['welcoming', 'great-place', 'kept-it-going', 'well-organised', 'started-late', 'hard-to-find', 'too-loud'] as const
export const guestNotes = ['friendly', 'good-listener', 'fun', 'on-time', 'came-late', 'on-phone', 'talked-over'] as const
/** Why a host called a table off. */
export const cancelReasons = ['sick', 'emergency', 'place-closed', 'too-few', 'plans-changed', 'other'] as const
export const signs = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'] as const
/** No longer asked for or shown. Kept so older versions of the app can still save it. */
export const mbtis = ['INTJ', 'INTP', 'ENTJ', 'ENTP', 'INFJ', 'INFP', 'ENFJ', 'ENFP', 'ISTJ', 'ISFJ', 'ESTJ', 'ESFJ', 'ISTP', 'ISFP', 'ESTP', 'ESFP'] as const
/** Banks for VietQR, by NAPAS bank id (BIN). Scooch never touches money: it only draws the host's own QR. */
export const banks = {
  VCB: ['Vietcombank', '970436'], TCB: ['Techcombank', '970407'], MB: ['MB Bank', '970422'], ACB: ['ACB', '970416'],
  VPB: ['VPBank', '970432'], BIDV: ['BIDV', '970418'], CTG: ['VietinBank', '970415'], TPB: ['TPBank', '970423'],
  VBA: ['Agribank', '970405'], STB: ['Sacombank', '970403'], VIB: ['VIB', '970441'], HDB: ['HDBank', '970437'],
  SHB: ['SHB', '970443'], MSB: ['MSB', '970426'], OCB: ['OCB', '970448'],
} as const
export type BankCode = keyof typeof banks
/** Where tablemates send their share. Only people seated at your table see it. */
export type Bank = { bank: BankCode; account: string; holder: string }
/** How many profile prompts there are to choose from; their words live in src/words.ts. */
export const PROMPTS = 24
/** How many "this or that" questions there are. Only older versions of the app still ask them. */
export const PAIRS = 8
export type Dish = (typeof dishes)[number]
export type Mascot = (typeof mascots)[number]
export type Color = (typeof colors)[number]
export type Diet = (typeof diets)[number]
export type Sticker = (typeof stickers)[number]
export type Pay = (typeof pays)[number]
export type Language = (typeof languages)[number]
export type TableLang = (typeof tableLangs)[number]
export type Reaction = (typeof reactions)[number]
export type Vibe = (typeof vibes)[number]
export type HostNote = (typeof hostNotes)[number]
export type GuestNote = (typeof guestNotes)[number]
/** Why a host took a guest off their table. Only the Scooch team sees it. */
export const removeReasons = ['no-answer', 'plans-changed', 'rude', 'unsafe', 'fake', 'other'] as const
export type RemoveReason = (typeof removeReasons)[number]
/** The ones about how someone behaved, which can go to the team as a report. */
export const badReasons: readonly RemoveReason[] = ['rude', 'unsafe', 'fake']
/** This many removals in this long, and a person on the Scooch team takes a look. Nobody is punished automatically. */
export const REMOVE_FLAG = { after: 3, within: 30 * 24 * 3600_000 }
export type CancelReason = (typeof cancelReasons)[number]
/** A table you were at or asking for that the host called off. */
export type Notice = { id: string; title: string; at: number; host: string; reason: CancelReason; note: string; when: number; /** The host took you off, and the table goes on. */ removed?: boolean }
/** "Tell me when a table like this opens." Empty lists mean any. */
export type Alert = { dishes: Dish[]; areas: string[] }
/** A reply under a post, Threads style. */
export type Reply = { id: string; by: string; text: string; at: number; reactions?: Record<string, Reaction> }
export type Gender = 'woman' | 'man' | 'other'
export type Prompt = { q: number; a: string }
export type Sign = (typeof signs)[number]
export type Mbti = (typeof mbtis)[number]
/** One "this or that" answer: which side of question q. */
export type Choice = { q: number; a: 0 | 1 }

export type Profile = {
  name: string
  /** Unique, so people with the same name can be told apart, and @mentioned. */
  username: string
  mascot: Mascot
  color: Color
  birthYear: number
  gender: Gender
  city: City
  foods: Dish[]
  /** Ticked in apps from before `avoid`. Kept so those still work. */
  diets: Diet[]
  /** What they don't eat, in their own words. Optional. */
  avoid: string
  /** 1 would rather listen, 3 never stops. */
  talk: 1 | 2 | 3
  languages: Language[]
  /** Up to three answered prompts, Hinge style. */
  prompts: Prompt[]
  /** What they do, in their own words. Optional. */
  work: string
  // The basics strip, Hinge style. All optional: empty, or 0 for not said.
  /** Where they grew up. */
  home: string
  sign: Sign | ''
  mbti: Mbti | ''
  /** 1 no chilli at all, 2 some, 3 bring all of it. */
  spice: 0 | 1 | 2 | 3
  /** 1 doesn't drink, 2 sometimes, 3 always up for a round. */
  drinks: 0 | 1 | 2 | 3
  /** Quick "this or that" answers. */
  picks: Choice[]
}
type Basics = 'avoid' | 'home' | 'sign' | 'mbti' | 'spice' | 'drinks' | 'picks'
/** Saving a profile the first time also means agreeing to the rules. Apps from before the basics may leave them out. */
export type ProfileInput = Omit<Profile, Basics | 'username'> & Partial<Pick<Profile, Basics | 'username'>> & { agreed?: boolean }
export type User = Profile & {
  id: string
  blocked: string[]
  /** Seats given up less than three hours before the meal. */
  cancels: number
  warned?: boolean
  pausedUntil?: number
  banned?: boolean
  /** People they'd happily eat with again. Two people who pick each other become food friends. */
  again?: string[]
  bank?: Bank | null
  /** The dish they show off on their profile, once they've tried enough of them. */
  signature?: Dish | null
  /** The ward drawn behind their profile, once they've picked one. */
  scene?: string
  /** Badges they chose to show on their profile, in their order. */
  pinned?: BadgeId[]
  /** When each late cancel happened, newest last: three in a month means a week off. */
  cancelTimes?: number[]
  /** Until when a late cancel pauses them. A pause that runs longer is for missed meals. */
  lateUntil?: number
  /** Tables called off under them. */
  notices?: Notice[]
  /** People who asked this person to be food friends. */
  friendAsks?: string[]
  alert?: (Alert & { city: City; since: number }) | null
  /** An email address they proved with a code. */
  email?: string | null
  /** The code on its way, in the demo, where it shows on screen instead of being mailed. */
  emailCode?: { email: string; code: string; at: number; tries: number } | null
}

export type Plan = {
  dish: Dish
  title: string
  city: City
  area: string
  place: string
  address: string
  at: number
  seats: number
  pay: Pay
  /** Đồng per person: the host's price, or what to expect to spend. */
  amount: number
  /** How long the meal is, in minutes. Two hours when missing. */
  mins?: number
  womenOnly: boolean
  /** An LGBTQ+ table. A sign of who'll feel at home, not a rule: anyone can join. Missing from older tables. */
  lgbtq?: boolean
  question: string
  lang: TableLang
  /** The Google Maps place the host picked, if they picked one. Only Google's id is kept for good. */
  placeId?: string | null
  /** Where the place is. Only people at the table see it, and it goes a week after the meal. */
  lat?: number | null
  lng?: number | null
  /** What kind of table it is. Optional. */
  vibe?: Vibe | null
}
/** Where someone is right now, shared with their table around the meal. */
export type Here = { lat: number; lng: number; at: number }
/** "late" messages say how many minutes late. "flag" marks contact details shared before meeting. */
export type Message = {
  id: string; from: string; text: string; at: number; kind: 'text' | 'card' | 'late' | 'sticker' | 'spot'; flag?: 'contact' | null
  /** The message this one answers, as it was quoted. Null once that message is gone. */
  reply?: Quote | null
  /** Each person's reaction to it, by person. */
  reactions?: Record<string, Reaction>
  /** Kept only: the id `reply` quotes. */
  replyTo?: string
  /** When someone pinned it to the top of the chat. */
  pinned?: number | null
}
/** How many of a chat's newest messages come with your list of tables: enough to count the unread ones up to "9+". */
export const CHAT_TAIL = 10
/** At most this many pinned messages a chat, as on Instagram; pinning another lets the oldest go. */
export const PINS = 3
/** A message quoted above a reply, the way Messenger shows it. */
export type Quote = { id: string; from: string; text: string; kind: string }
/** "plus" is a food friend brought along, from before only hosts could bring one: they take a stool too. */
type Ask = { from: string; answer: string; at: number; state: 'waiting' | 'declined' | 'standby'; plus?: string | null }
export type Table = Plan & {
  id: string
  host: string
  seated: string[]
  /** People who pressed "Chốt kèo": still coming. */
  confirmed: string[]
  /** A guest the host asked to take over, until they answer. */
  heir?: string | null
  asks: Ask[]
  /** Food friends the host asked along. */
  invites?: { person: string; state: 'waiting' | 'accepted' | 'declined' }[]
  chat: Message[]
  thanks: Record<string, Record<string, Sticker | 'absent'>>
  /** People someone chose not to give a sticker to, so they aren't asked again. It counts for nothing. */
  skips?: Record<string, string[]>
  /** Guests who say they've paid the host back. */
  paid?: string[]
  /** People at the table sharing where they are, by person. */
  spots?: Record<string, Here & { since?: number }>
  /** Who checked in at the table, and when. */
  arrived?: Record<string, number>
  /** When the meal was planned, if the host ended it early. `at` then moves back so the meal's length runs out when it was ended. */
  planned?: number
  /** Photos people at the table added, kept for them with the table. */
  album?: Photo[]
  /** Private feedback after the meal, from one person about another: a few notes and a line. */
  feedback?: Record<string, Record<string, { notes: string[]; text: string }>>
  /** When the host opened it. */
  opened?: number
  /** Planned with less than an hour to go, for friends the host invites, so it never closes for being empty. */
  quick?: boolean
  /** When each person last read the chat. */
  reads?: Record<string, number>
}
/** A photo in a table's album. */
export type Photo = { id: string; by: string; photo: string; at: number }
export type Story = {
  id: string
  /** A story shows in the row of faces for a day. Anything else is a post, in the feed for a week. */
  kind?: 'story'
  table: string
  by: string
  photo: string
  caption: string
  at: number
  hiddenBy: string[]
  reportedBy: string[]
  reactions: Record<string, Reaction>
  replies?: Reply[]
}
/** A message between two food friends. An invite names a table, and the answer is given on the message itself. */
type Dm = { id: string; from: string; to: string; text: string; at: number; table?: string; kind?: 'sticker' | 'spot'; spot?: { lat: number; lng: number }; replyTo?: string; reactions?: Record<string, Reaction>; pinned?: number | null }
/** What a friend sees. A sticker's text is its name; a place someone sent has no text. `invite` is the table it asks them to, and where that stands; 'over' once it can't be answered any more. */
export type FriendMessage = {
  id: string; from: string; text: string; at: number
  kind: 'text' | 'sticker' | 'spot'
  /** Where they were when they sent it. It doesn't follow them. */
  spot: { lat: number; lng: number } | null
  invite: { table: string | null; state: InviteState; dish: Dish | null; at: number | null; area: string | null } | null
  /** The message this one answers. */
  reply: Quote | null
  /** Each person's reaction, by person. */
  reactions: Record<string, Reaction>
  /** When it was pinned to the top of the chat. */
  pinned: number | null
}
export type InviteState = 'waiting' | 'accepted' | 'declined' | 'over'

export type Db = {
  users: Record<string, User>
  tables: Record<string, Table>
  stories: Story[]
  /** Guests taken off a table by its host. Missing from older demos. */
  removals?: { host: string; guest: string; why: RemoveReason; note: string; table: string; at: number }[]
  /** Chats between food friends. Missing from older demos. */
  dms?: Dm[]
  /** When someone last read their chat with a friend, keyed `reader>friend`. */
  friendReads?: Record<string, number>
  reports: { by: string; about: string; why: string; table: string; at: number }[]
  /** Cities taking tables. The real app opens one city at a time. */
  openCities?: City[]
}
export const emptyDb = (): Db => ({ users: {}, tables: {}, stories: [], reports: [] })

/** What other people may know about someone. Gender and blocks stay private. */
export type Person = Pick<Profile, 'name' | 'username' | 'mascot' | 'color' | 'birthYear' | 'foods' | 'diets' | 'avoid' | 'talk' | 'languages' | 'prompts' | 'work' | 'home' | 'sign' | 'mbti' | 'spice' | 'drinks' | 'picks'> & {
  id: string
  meals: number
  absent: number
  lateCancels: number
  stickers: Partial<Record<Sticker, number>>
  /** How many different dishes they've eaten here, for their food level. Missing from older servers. */
  tasted?: number
  signature?: Dish | null
  /** The ward drawn behind their profile. Missing from older servers. */
  scene?: string
  /** All their languages. The server keeps `languages` to the first nine, the ones older apps can name. */
  speaks?: Language[]
  /** Badges they chose to show, with the level each has reached now. Missing from older servers. */
  pins?: Pin[]
  /** Every badge they've earned, best first. Missing from older servers. */
  earned?: Pin[]
}
export type TableView = Omit<Plan, 'place' | 'address' | 'placeId' | 'lat' | 'lng'> & {
  id: string
  host: Person
  people: Person[]
  mine: 'host' | 'seated' | 'waiting' | 'standby' | 'declined' | 'expired' | 'none'
  /** When your request runs out if the host hasn't answered. */
  expires?: number | null
  over: boolean
  /** Only people at the table learn where it is and can read the chat. */
  where: { place: string; address: string; placeId: string | null; lat: number | null; lng: number | null } | null
  /** The host picked a place on Google Maps, so it has a rating to show. Says nothing about where. */
  rated: boolean
  /** Table mates sharing where they are, from an hour before until the meal ends. */
  spots: (Here & { person: string })[]
  /** You're sharing where you are with this table. */
  sharing: boolean
  chat: Message[] | null
  /** When everyone else at the table last read the chat, by person: "Seen by". Only people at the table see it. */
  seen?: Record<string, number>
  /** Who has confirmed they're still coming. Only people at the table see it. */
  confirmed: string[]
  asks: { person: Person; answer: string; at: number; state: 'waiting' | 'standby'; plus: Person | null; expires?: number }[]
  /** People on the waitlist. */
  standby: number
  toThank: string[]
  /** Your food friends at this table. */
  friends: string[]
  /** The host's QR details, for guests at a table where the bill gets paid back to the host. */
  payTo: Bank | null
  /** Guests who said they've paid the host back. Only people at the table see it. */
  paid: string[]
  /** The food friend you brought, if you're asking with one. */
  plus: string | null
  /** For the host: food friends asked to this table, and what they said. Missing from older servers. */
  invites?: { person: Person; state: 'waiting' | 'accepted' | 'declined' }[]
  /** Who the host asked to take over as host. Only those two see it. Missing from older servers. */
  heir?: string | null
  /** The host asked you along and is waiting for your answer. */
  invited?: boolean
  /** Who checked in at the table. Only people at the table see it. Missing from a server or saved copy older than check-ins. */
  arrived?: string[]
  /** When the meal ends: its length after it starts, or earlier if the host ended it. */
  ends?: number
  /** The host ended it early. */
  ended?: boolean
  /** The table's shared photos, oldest first. Only people at the table see them. Missing from older servers. */
  album?: Photo[]
}
/** One meal that happened, as the person who was there remembers it. */
export type Eaten = { id: string; dish: Dish; city: City; area: string; place: string; at: number; hosted: boolean; lang: TableLang; people: number }
/** Dishes, districts and people from meals that happened, and the meals themselves, newest first. */
export type Passport = { dishes: Dish[]; areas: string[]; people: number; top: { id: string; name: string; meals: number } | null; history: Eaten[] }
/** A comment. `mine` is whether you wrote it, `reacted` what you left on it. Reactions are missing from older servers. */
export type ReplyView = { id: string; text: string; at: number; author: Person; mine: boolean; reactions?: Partial<Record<Reaction, number>>; reacted?: Reaction | null }
export type StoryView = {
  id: string
  /** Missing from older servers, where everything is a post. */
  kind?: 'post' | 'story'
  photo: string
  caption: string
  at: number
  author: Person
  table: { id: string; title: string; dish: Dish; area: string }
  reactions: Partial<Record<Reaction, number>>
  mine: Reaction | null
  /** People who were at the meal may take it down. */
  canHide: boolean
  /** The host's next table, so a story leads somewhere. */
  next: { id: string; title: string; at: number } | null
  /** How many replies it has. Missing from older servers. */
  replies?: number
}
/** A post with its replies, and who can be @mentioned in it. */
/** What a search found: posts, people, and the hashtags people use most. */
export type SearchView = { posts: StoryView[]; people: Person[]; tags: { tag: string; posts: number }[] }
/** Hashtags in some words, lowercased, without the #. A tag runs until a space or ASCII punctuation, so #bánhmì works. */
export const hashtags = (text: string) => [...new Set([...text.matchAll(/#([^\s!-/:-@[-^`{-~]+)/gu)].map((m) => m[1].toLowerCase()))]
export type Thread = { story: StoryView; replies: ReplyView[]; people: Person[] }

const problems = {
  'sign-in': 1, 'bad-input': 1, 'too-young': 1, gone: 1, full: 1, 'past': 1, clash: 1, 'not-yours': 1, 'too-fast': 1, 'too-many': 1, banned: 1,
  paused: 1, 'agree-first': 1, 'not-open': 1, 'day-full': 1, taken: 1, 'wrong-code': 1, 'code-expired': 1, 'women-only': 1, 'too-late-cancel': 1, 'meal-over': 1,
}
export type Problem = keyof typeof problems
export class Nope extends Error {
  problem: Problem
  constructor(problem: Problem) {
    super(problem)
    this.problem = problem
  }
}
export const isProblem = (x: unknown): x is Problem => typeof x === 'string' && x in problems

const HOUR = 3600_000
const DAY = 24 * HOUR
/** A meal counts as over two hours after it starts. */
export const MEAL = 2 * HOUR
/** How long a host can say the meal will be, in minutes. */
/** Different dishes for each level of the Dish hunter badge. The signature dish the first one unlocked is no longer in the app; its rules stay for older versions. */
export const FOOD_LEVELS = [3, 7, dishes.length] as const
/** 0 to 3, from how many different dishes someone has eaten. */
export const foodLevel = (tasted = 0) => FOOD_LEVELS.filter((n) => tasted >= n).length
/** Tables someone can have open at once, and once they've hosted `after` meals that happened. */
export const OPEN_TABLES = { normal: 5, more: 8, after: 5 }
export const lengths = [60, 90, 120, 180, 240]
/** How long this table's meal is. Tables from before hosts could choose last two hours. */
export const lasts = (x: { mins?: number }) => (x.mins ? x.mins * 60_000 : MEAL)
const overAt = (t: Table) => t.at + lasts(t)
const lengthOf = (x: unknown) => {
  if (!lengths.includes(x as number)) throw new Nope('bad-input')
  return x as number
}
/** Tables stay readable this long after the meal, for thanks and goodbyes. */
const KEEP = 7 * DAY
/** Giving up a seat closer to the meal than this is a late cancel: it shows on your profile and pauses you for a day. */
export const LATE_CANCEL = 4 * HOUR
/** A late cancel pauses joining and hosting for a day; the third in a month, for a week. */
export const LATE_PAUSE = { day: DAY, week: 7 * DAY, after: 3, within: 30 * DAY }
/** At most two meals a day, at least four hours apart. */
export const PER_DAY = 2
export const GAP = 4 * HOUR
/** A request runs out after a day without an answer, or an hour before the meal. */
export const ASK_TTL = DAY
export const ASK_CUTOFF = HOUR
/** Who a notice says called a table off when nobody joined and it closed by itself. */
export const BY_ITSELF = 'Scooch'
/** Messages between food friends go after thirty days. */
export const DM_KEEP = 30 * DAY
/** When an ask runs out. */
export const expiresAt = (askedAt: number, mealAt: number) => Math.min(askedAt + ASK_TTL, mealAt - ASK_CUTOFF)
/** The day in Vietnam (UTC+7), for the daily limit. */
const vnDay = (ms: number) => Math.floor((ms + 7 * HOUR) / DAY)
/** A name as an @handle: "Bảo Anh" is @baoanh. */
export const handle = (name: string) => (name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').replace(/[^A-Za-z0-9]/g, '').toLowerCase().slice(0, 15) || 'friend').padEnd(2, '0')
/** An email address, roughly: something@somewhere.tld. The inbox proves the rest. */
export const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/
/** A code to prove an email lasts ten minutes, and five wrong tries need a new one. */
export const EMAIL_CODE_TTL = 10 * 60_000
/** Usernames: lowercase letters, numbers, dots and underscores, 2 to 20. */
export const USERNAME = /^[a-z0-9._]{2,20}$/
/** The username made from a name, or with the smallest number that's free. */
const freeUsername = (db: Db, base: string, who: string) => {
  const taken = new Set(Object.values(db.users).filter((u) => u.id !== who).map((u) => u.username))
  let n = 1, u = base
  while (taken.has(u)) u = base + ++n
  return u
}
/** A post stays until its author takes it down. A story is gone a day after it goes up, and you can add this many from one meal. */
export const STORY_DAY = DAY
export const STORY_MAX = 10
/** Sharing where you are works from an hour before the meal until it ends. */
export const SHARE_FROM = HOUR
/** A host can't cancel a table with guests from this long before the meal: people are on their way. */
export const CANCEL_CUTOFF = HOUR
/** Live location stops by itself this long after you start sharing it. */
export const SHARE_FOR = HOUR
/** A shared spot older than this is stale, so it stops showing. */
export const SPOT_FRESH = 15 * 60_000
/** Checking in works from half an hour before the meal until it ends. */
/** When a table's meal ends, for the app: the server's answer, or its length after the start. */
export const endOf = (x: { at: number; ends?: number; mins?: number }) => x.ends ?? x.at + lasts(x)
export const HERE_FROM = 60 * 60_000
/** Photos go in the album from the start of the meal until a week after, up to this many each. */
export const ALBUM_ADD = 7 * DAY
export const ALBUM_MAX = 12
/** No-show rules: a warning first, then a pause, then the account closes. */
export const FLAKE = { pauseAfter: 5, pauseRate: 0.2, pauseDays: 14, banAfter: 6, banRate: 0.34 }

const text = (x: unknown, min: number, max: number) => {
  if (typeof x !== 'string') throw new Nope('bad-input')
  const s = x.replace(/\s+/g, ' ').trim()
  if (s.length < min || s.length > max) throw new Nope('bad-input')
  return s
}
const one = <T>(x: unknown, of: readonly T[]) => {
  if (!of.includes(x as T)) throw new Nope('bad-input')
  return x as T
}
const some = <T>(x: unknown, of: readonly T[]) => {
  if (!Array.isArray(x)) throw new Nope('bad-input')
  return of.filter((o) => x.includes(o))
}
const whole = (x: unknown, min: number, max: number) => {
  if (!Number.isInteger(x) || (x as number) < min || (x as number) > max) throw new Nope('bad-input')
  return x as number
}
let n = 0
const newId = (now: number) => now.toString(36) + (n++ % 1296).toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 7)

// ── The chat filter. The same lists are in the database. ─────────────────────

const rude = ['đm', 'đmm', 'dmm', 'vcl', 'vkl', 'đụ', 'địt', 'lồn', 'cặc', 'buồi', 'đĩ', 'fuck', 'fucking', 'cunt', 'bitch', 'motherfucker']
/** Phone numbers, bank accounts, links and "add me on Zalo": how scams leave the app. */
const contact = /(\+?84|0)[\s.-]?\d(?:[\s.-]?\d){7,9}|\d{9,16}|https?:\/\/|www\.|\.(com|vn|net|me)\b|\b(zalo|telegram|tele|whatsapp|wechat|stk|momo)\b|số tài khoản|chuyển khoản|\bbank\b/i
const rudeWord = new RegExp(`(^|[^\\p{L}])(${rude.join('|')})(?=$|[^\\p{L}])`, 'giu')
/** Stars over rude words, and a flag on contact details shared before people have met. */
export const screen = (s: string, beforeMeal: boolean) => ({
  text: s.replace(rudeWord, (_, pre: string, word: string) => pre + '*'.repeat(word.length)),
  flag: beforeMeal && contact.test(s) ? ('contact' as const) : null,
})
/** The app warns before sending something the filter would flag. */
export const looksLikeContact = (s: string) => contact.test(s)

// ── Who someone is to everyone else ─────────────────────────────────────────

type Ctx = { db: Db; id: string; now: number }
const me = ({ db, id }: Ctx) => {
  const u = db.users[id]
  if (!u) throw new Nope('sign-in')
  if (u.banned) throw new Nope('banned')
  return u
}
const active = (c: Ctx) => {
  const u = me(c)
  if (u.pausedUntil && u.pausedUntil > c.now) throw new Nope('paused')
  return u
}

const profile = (p: ProfileInput, now: number): Omit<Profile, 'username'> => {
  const year = new Date(now).getFullYear()
  const birthYear = whole(p?.birthYear, 1930, year)
  // Only the year is asked, so wait until the birthday has surely passed.
  if (year - birthYear < 19) throw new Nope('too-young')
  if (!Array.isArray(p.prompts) || p.prompts.length > 3) throw new Nope('bad-input')
  const prompts = p.prompts.map((x) => ({ q: whole(x?.q, 0, PROMPTS - 1), a: text(x?.a, 1, 120) }))
  if (new Set(prompts.map((x) => x.q)).size !== prompts.length) throw new Nope('bad-input')
  const langs = some(p.languages, languages)
  if (!langs.length) throw new Nope('bad-input')
  // Profiles saved before the basics existed simply leave them empty.
  const picks = p.picks ?? []
  if (!Array.isArray(picks) || picks.length > PAIRS) throw new Nope('bad-input')
  const chosen = picks.map((x) => ({ q: whole(x?.q, 0, PAIRS - 1), a: whole(x?.a, 0, 1) as 0 | 1 }))
  if (new Set(chosen.map((x) => x.q)).size !== chosen.length) throw new Nope('bad-input')
  return {
    name: text(p.name, 1, 20),
    mascot: one(p.mascot, mascots),
    color: one(p.color, colors),
    birthYear,
    gender: one(p.gender, ['woman', 'man', 'other'] as const),
    city: one(p.city, cities),
    foods: some(p.foods, dishes),
    diets: some(p.diets, diets),
    avoid: p.avoid === undefined || p.avoid === '' ? '' : screen(text(p.avoid, 0, 80), false).text,
    talk: one(p.talk, [1, 2, 3] as const),
    languages: langs,
    prompts: prompts.map((x) => ({ ...x, a: screen(x.a, false).text })),
    work: p.work === undefined || p.work === '' ? '' : screen(text(p.work, 0, 40), false).text,
    home: p.home === undefined || p.home === '' ? '' : screen(text(p.home, 1, 30), false).text,
    sign: p.sign === undefined || p.sign === '' ? '' : one(p.sign, signs),
    mbti: p.mbti === undefined || p.mbti === '' ? '' : one(p.mbti, mbtis),
    spice: p.spice === undefined ? 0 : one(p.spice, [0, 1, 2, 3] as const),
    drinks: p.drinks === undefined ? 0 : one(p.drinks, [0, 1, 2, 3] as const),
    picks: chosen,
  }
}

/**
 * Someone missed a meal when enough of the table says so: two people, or the
 * only other person at a table for two, and never fewer than half the others.
 */
const missed = (marks: number, others: number) => marks >= Math.min(2, others) && marks * 2 >= others

/** Meals eaten, stickers and no-shows for everyone, in one pass. */
const records = ({ db, now }: Ctx) => {
  const all: Record<string, { meals: number; absent: number; stickers: Partial<Record<Sticker, number>>; dishes: Set<Dish> }> = {}
  for (const t of Object.values(db.tables)) {
    if (now < overAt(t) || t.seated.length < 2) continue
    for (const id of t.seated) {
      const r = (all[id] ??= { meals: 0, absent: 0, stickers: {}, dishes: new Set() })
      const said = t.seated.filter((o) => o !== id).map((o) => t.thanks[o]?.[id])
      if (missed(said.filter((s) => s === 'absent').length, t.seated.length - 1)) r.absent++
      else {
        r.meals++
        r.dishes.add(t.dish)
      }
      for (const s of said) if (s && s !== 'absent') r.stickers[s] = (r.stickers[s] ?? 0) + 1
    }
  }
  return all
}
/**
 * Every badge someone has earned, highest level first, then the ones fewer people have (the end of the list), and the
 * ones they show off, the worn one first. Until they choose, that's the best three. One that's no longer earned (a no-show, say) drops off.
 */
const badgesOf = (c: Ctx, id: string, rec: ReturnType<typeof records>): { pins: Pin[]; earned: Pin[] } => {
  if (!c.db.users[id]) return { pins: [], earned: [] }
  const got = levelsOf(c, id, rec)
  const earned = [...badgeIds].reverse().filter((b) => got[b] > 0).sort((a, b) => got[b] - got[a]).map((b) => ({ id: b, level: got[b] }))
  const pins = c.db.users[id].pinned?.flatMap((b) => earned.find((x) => x.id === b) ?? []) ?? earned.slice(0, BADGE_PINS)
  return { pins, earned }
}
const levelsOf = (c: Ctx, id: string, rec: ReturnType<typeof records>) =>
  badgeLevels({ city: c.db.users[id].city, passport: passport(c, id), stickers: rec[id]?.stickers ?? {}, friends: friendsOf(c.db, id).length, absent: rec[id]?.absent ?? 0, lateCancels: c.db.users[id].cancels ?? 0 })
const person = (c: Ctx, id: string, rec: ReturnType<typeof records>): Person => {
  const u = c.db.users[id]
  const { meals, absent, stickers: got } = rec[id] ?? { meals: 0, absent: 0, stickers: {} }
  const food = { tasted: rec[id]?.dishes.size ?? 0, signature: u?.signature ?? null, scene: u?.scene ?? firstScene(u?.city ?? 'Sài Gòn', id), ...badgesOf(c, id, rec) }
  const basics = { avoid: u?.avoid ?? '', home: u?.home ?? '', sign: u?.sign ?? '', mbti: u?.mbti ?? '', spice: u?.spice ?? 0, drinks: u?.drinks ?? 0, picks: u?.picks ?? [] }
  if (!u) return { id, name: '…', username: '', mascot: 'koala', color: 'blue', birthYear: 2000, foods: [], diets: [], talk: 2, languages: [], prompts: [], work: '', ...basics, meals, absent, lateCancels: 0, stickers: got, ...food }
  const { name, mascot, color, birthYear, foods, diets: d, talk, languages: l, prompts, work } = u
  return { id, name, username: u.username ?? '', mascot, color, birthYear, foods, diets: d, talk, languages: l ?? ['vi'], prompts: prompts ?? [], work: work ?? '', ...basics, meals, absent, lateCancels: u.cancels ?? 0, stickers: got, ...food }
}

/** After a no-show counts: a warning, then two weeks off, then the account closes. */
const judge = (c: Ctx, id: string) => {
  const u = c.db.users[id]
  const r = records(c)[id]
  if (!u || !r || !r.absent) return
  const total = r.meals + r.absent
  u.warned = true
  if (total >= FLAKE.banAfter && r.absent / total > FLAKE.banRate) ban(c, id, 'flake rate')
  else if (total >= FLAKE.pauseAfter && r.absent / total > FLAKE.pauseRate) {
    u.pausedUntil = c.now + FLAKE.pauseDays * DAY
  }
}

/** Two people who both said they'd eat together again. */
const friendsOf = (db: Db, id: string) => (db.users[id]?.again ?? []).filter((o) => db.users[o]?.again?.includes(id) && !apart(db, id, o))
/** Meals that happened, with whoever was really there. */
const ateTogether = (c: Ctx, a: string, b: string) =>
  Object.values(c.db.tables).some((t) => c.now >= overAt(t) && t.seated.includes(a) && t.seated.includes(b))
const passport = (c: Ctx, id: string): Passport => {
  const dishesEaten = new Set<Dish>()
  const areasSeen = new Set<string>()
  const met: Record<string, number> = {}
  const history: Eaten[] = []
  for (const t of Object.values(c.db.tables)) {
    if (c.now < overAt(t) || t.seated.length < 2 || !t.seated.includes(id)) continue
    const said = t.seated.filter((o) => o !== id).map((o) => t.thanks[o]?.[id])
    if (missed(said.filter((x) => x === 'absent').length, t.seated.length - 1)) continue
    dishesEaten.add(t.dish)
    areasSeen.add(t.area)
    history.push({ id: t.id, dish: t.dish, city: t.city, area: t.area, place: t.place, at: t.planned ?? t.at, hosted: t.host === id, lang: t.lang ?? 'vi', people: t.seated.length })
    for (const o of t.seated) if (o !== id && c.db.users[o] && !apart(c.db, id, o)) met[o] = (met[o] ?? 0) + 1
  }
  const [topId, meals] = Object.entries(met).sort((a, b) => b[1] - a[1])[0] ?? []
  return {
    dishes: dishes.filter((d) => dishesEaten.has(d)),
    areas: [...areasSeen],
    people: Object.keys(met).length,
    top: topId && meals! >= 2 ? { id: topId, name: c.db.users[topId].name, meals: meals! } : null,
    history: history.sort((a, b) => b.at - a.at),
  }
}
/** At their limit of open tables, which goes up once they've hosted a few meals. */
const hostFull = (c: Ctx) =>
  Object.values(c.db.tables).filter((t) => t.host === c.id && t.at > c.now).length >= (passport(c, c.id).history.filter((e) => e.hosted).length >= OPEN_TABLES.after ? OPEN_TABLES.more : OPEN_TABLES.normal)
/** Lowercase without Vietnamese accents, so "banh mi" finds "Bánh mì". */
const fold = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
const apart = (db: Db, a: string, b: string) => !!(db.users[a]?.blocked.includes(b) || db.users[b]?.blocked.includes(a))
/** Everyone can see a women-only table, but only women can ask for a stool. */
export const allowed = (t: { womenOnly: boolean }, gender?: Gender) => !t.womenOnly || gender === 'woman'
const visible = (c: Ctx, t: Table) => {
  if (t.seated.includes(c.id)) return true
  return !t.seated.some((o) => apart(c.db, c.id, o))
}
const find = (c: Ctx, id: unknown) => {
  const t = typeof id === 'string' && Object.hasOwn(c.db.tables, id) ? c.db.tables[id] : undefined
  if (!t || !visible(c, t)) throw new Nope('gone')
  return t
}
const atTable = (c: Ctx, id: unknown) => {
  const t = find(c, id)
  if (!t.seated.includes(c.id)) throw new Nope('not-yours')
  return t
}
/** Another meal of theirs less than four hours away. */
const busy = (c: Ctx, who: string, at: number, except?: string) =>
  Object.values(c.db.tables).some((t) => t.id !== except && t.seated.includes(who) && Math.abs(t.at - at) < GAP)
/** They already have two meals that day. */
const dayFull = (c: Ctx, who: string, at: number, except?: string) =>
  Object.values(c.db.tables).filter((t) => t.id !== except && t.seated.includes(who) && vnDay(t.at) === vnDay(at)).length >= PER_DAY
/** Free for a meal at this time: not too close to another, and not their third that day. */
const free = (c: Ctx, who: string, at: number, except?: string) => {
  if (dayFull(c, who, at, except)) throw new Nope('day-full')
  if (busy(c, who, at, except)) throw new Nope('clash')
}
const expired = (c: Ctx, a: Ask, t: Table) => a.state === 'waiting' && c.now >= expiresAt(a.at, t.at)
const isOpen = (db: Db, city: City) => !db.openCities || db.openCities.includes(city)

const view = (c: Ctx, t: Table, rec = records(c)): TableView => {
  const { place, address, placeId, lat, lng, spots, seated, asks, chat, thanks, skips, host, confirmed, paid, arrived, album, planned, feedback, invites, heir, quick: _, ...open } = t
  const inside = seated.includes(c.id)
  const over = c.now >= overAt(t)
  const around = inside && sharingOpen(c, t)
  const mineAsk = asks.find((a) => a.from === c.id || a.plus === c.id)
  const mineGone = !!mineAsk && expired(c, mineAsk, t)
  const hostBank = c.db.users[host]?.bank
  const friends = friendsOf(c.db, c.id)
  return {
    ...open,
    // Ending early moves `at` back; people still see the time it was planned for.
    at: planned ?? t.at,
    ends: overAt(t),
    mins: lasts(t) / 60_000,
    ended: planned !== undefined,
    lang: t.lang ?? 'vi',
    host: person(c, host, rec),
    people: seated.map((id) => person(c, id, rec)),
    mine: host === c.id ? 'host' : inside ? 'seated' : mineGone ? 'expired' : (mineAsk?.state ?? 'none'),
    expires: mineAsk && mineAsk.state === 'waiting' && !mineGone ? expiresAt(mineAsk.at, t.at) : null,
    vibe: t.vibe ?? null,
    lgbtq: t.lgbtq === true,
    over,
    where: inside ? { place, address, placeId: placeId ?? null, lat: lat ?? null, lng: lng ?? null } : null,
    rated: !!placeId,
    spots: around
      ? Object.entries(spots ?? {})
          .filter(([p, x]) => seated.includes(p) && c.now - x.at < SPOT_FRESH && c.now - (x.since ?? x.at) < SHARE_FOR)
          .map(([person, x]) => ({ person, lat: x.lat, lng: x.lng, at: x.at }))
      : [],
    sharing: around && !!spots?.[c.id] && c.now - (spots[c.id].since ?? spots[c.id].at) < SHARE_FOR,
    chat: inside ? chat.map(({ replyTo, ...m }) => ({ ...m, reply: quote(chat.find((y) => y.id === replyTo)), reactions: m.reactions ?? {}, pinned: m.pinned ?? null })) : null,
    seen: inside ? Object.fromEntries(Object.entries(t.reads ?? {}).filter(([p]) => p !== c.id)) : undefined,
    confirmed: inside ? (confirmed ?? []).filter((id) => seated.includes(id)) : [],
    asks:
      host === c.id && c.now < t.at
        ? asks
            .filter((a) => a.state !== 'declined' && !expired(c, a, t) && c.db.users[a.from])
            .map((a) => ({
              person: person(c, a.from, rec), answer: a.answer, at: a.at, state: a.state as 'waiting' | 'standby', expires: expiresAt(a.at, t.at),
              plus: a.plus && c.db.users[a.plus] ? person(c, a.plus, rec) : null,
            }))
        : [],
    standby: asks.filter((a) => a.state === 'standby').length,
    // Nobody is asked to thank someone they've blocked.
    toThank: inside && over ? seated.filter((id) => id !== c.id && c.db.users[id] && !thanks[c.id]?.[id] && !skips?.[c.id]?.includes(id) && !apart(c.db, c.id, id)) : [],
    friends: seated.filter((id) => friends.includes(id)),
    payTo: inside && host !== c.id && (t.pay === 'split' || t.pay === 'price') && hostBank ? hostBank : null,
    paid: inside ? (paid ?? []).filter((id) => seated.includes(id)) : [],
    plus: mineAsk?.from === c.id ? (mineAsk.plus ?? null) : null,
    invites: host === c.id ? (invites ?? []).filter((x) => c.db.users[x.person]).map((x) => ({ person: person(c, x.person, rec), state: seated.includes(x.person) ? ('accepted' as const) : x.state })) : [],
    heir: heir && c.now < t.at && (host === c.id || heir === c.id) ? heir : null,
    invited: !inside && c.now < t.at && !!invites?.some((x) => x.person === c.id && x.state === 'waiting'),
    arrived: inside ? Object.keys(arrived ?? {}).filter((id) => seated.includes(id)) : [],
    album: inside ? (album ?? []).filter((x) => seated.includes(x.by) || x.by === host) : [],
  }
}

/** From an hour before the meal until it ends. */
const sharingOpen = (c: Ctx, t: Table) => c.now >= t.at - SHARE_FROM && c.now <= overAt(t)

/** A place picked on Google Maps: its id and where it is, which must be in the table's city. */
const placeOf = (a: Plan, city: City) => {
  if ((a.placeId ?? null) === null && (a.lat ?? null) === null && (a.lng ?? null) === null) return { placeId: null, lat: null, lng: null }
  const placeId = (a.placeId ?? null) === null ? null : text(a.placeId, 1, 300)
  if (placeId !== null && !/^[\w-]+$/.test(placeId)) throw new Nope('bad-input')
  const { lat, lng } = a
  if (typeof lat !== 'number' || typeof lng !== 'number' || !inVietnam(lat, lng)) throw new Nope('bad-input')
  if (metres(cityMiddle[city], { lat, lng }) > 60_000) throw new Nope('bad-input')
  return { placeId, lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 }
}

const leaveTable = (c: Ctx, t: Table, who: string) => {
  if (t.spots) delete t.spots[who]
  t.seated = t.seated.filter((id) => id !== who)
  t.confirmed = (t.confirmed ?? []).filter((id) => id !== who)
  t.asks = t.asks.filter((a) => a.from !== who)
  t.invites = (t.invites ?? []).filter((x) => x.person !== who)
  if (t.heir === who) t.heir = null
  for (const a of t.asks) if (a.plus === who) a.plus = null
}
/** Block someone, and leave every coming table you'd share: nobody should have to sit with someone they just reported. */
const part = (c: Ctx, who: string) => {
  const u = c.db.users[c.id]
  if (!u.blocked.includes(who)) u.blocked.push(who)
  for (const x of Object.values(c.db.tables)) {
    if (x.at <= c.now) continue
    if (x.host === c.id) leaveTable(c, x, who)
    else if (x.seated.includes(who) || x.host === who) leaveTable(c, x, c.id)
    refill(c, x)
  }
}
/** Somewhere on Earth, to the nearest metre or so. */
const point = (lat: unknown, lng: unknown) => {
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new Nope('bad-input')
  return { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 }
}
/** Their chat with a food friend, oldest first. */
/** One reaction a person, as on Messenger: a new one replaces theirs, null takes it back. */
const react = (m: { reactions?: Record<string, Reaction> }, who: string, r: unknown) => {
  const { [who]: _, ...rest } = m.reactions ?? {}
  m.reactions = r === null || r === undefined ? rest : { ...rest, [who]: one(r, reactions) }
}
/** Pin a message to the top of its chat, or take it down. Past the limit, the oldest pin goes. */
const pin = (all: { pinned?: number | null }[], m: { pinned?: number | null }, on: unknown, now: number) => {
  if (on !== true) return void (m.pinned = null)
  if (m.pinned) return
  m.pinned = now
  const up = all.filter((y) => y.pinned).sort((a, b) => a.pinned! - b.pinned!)
  for (const y of up.slice(0, Math.max(0, up.length - PINS))) y.pinned = null
}
const dmsWith = (c: Ctx, who: string) => (c.db.dms ?? []).filter((m) => (m.from === c.id && m.to === who) || (m.from === who && m.to === c.id))
const friend = (c: Ctx, who: unknown) => {
  if (typeof who !== 'string' || !friendsOf(c.db, c.id).includes(who)) throw new Nope('gone')
  return who
}
/** A message as quoted above a reply. */
const quote = (m?: { id: string; from: string; text: string; kind?: string }): Quote | null => (m ? { id: m.id, from: m.from, text: m.text, kind: m.kind ?? 'text' } : null)
const dmView = (c: Ctx, m: Dm): FriendMessage => {
  const base = {
    id: m.id, from: m.from, text: m.text, at: m.at, kind: m.kind ?? ('text' as const), spot: m.spot ?? null,
    reply: quote(m.replyTo ? (c.db.dms ?? []).find((y) => y.id === m.replyTo) : undefined),
    reactions: m.reactions ?? {},
    pinned: m.pinned ?? null,
  }
  if (m.table === undefined) return { ...base, invite: null }
  const t = c.db.tables[m.table]
  const x = t?.invites?.find((y) => y.person === m.to)
  const state: InviteState = !t || !x ? 'over' : t.seated.includes(m.to) ? 'accepted' : x.state === 'waiting' && c.now >= t.at ? 'over' : x.state
  return { ...base, invite: { table: t?.id ?? null, state, dish: t?.dish ?? null, at: t?.at ?? null, area: t?.area ?? null } }
}
const sendDm = (c: Ctx, to: string, words: string, more: Pick<Dm, 'table' | 'kind' | 'spot'> = {}) => {
  const dm: Dm = { id: newId(c.now), from: c.id, to, text: words, at: c.now, ...more }
  c.db.dms = [...(c.db.dms ?? []), dm]
  const old = dmsWith(c, to)
  if (old.length > 300) c.db.dms = c.db.dms.filter((m) => m.id !== old[0].id)
}

/**
 * A pattern worth a look: a host who keeps removing people, or a guest several hosts removed for how they behaved.
 * Goes to the team once, then again only after that many more.
 */
const flag = (c: Ctx, who: string, side: 'host' | 'guest') => {
  const why = side === 'host' ? 'Automatic: removes guests often' : 'Automatic: removed by several hosts'
  const last = c.db.reports.findLast((r) => r.by === 'scooch' && r.about === who && r.why === why)?.at ?? 0
  const recent = (c.db.removals ?? []).filter((r) => r[side] === who && r.at > Math.max(last, c.now - REMOVE_FLAG.within) && (side === 'host' || badReasons.includes(r.why)))
  // The same host removing one guest again and again says nothing new about the guest.
  const n = side === 'host' ? recent.length : new Set(recent.map((r) => r.host)).size
  if (n >= REMOVE_FLAG.after) c.db.reports.push({ by: 'scooch', about: who, why, table: '', at: c.now })
}

/** Stools an ask needs: one, or two with a friend. */
const need = (a: Ask) => (a.plus ? 2 : 1)
/** Can this ask sit down now? Both people free and nobody blocked. */
const fits = (c: Ctx, t: Table, a: Ask) =>
  [a.from, ...(a.plus ? [a.plus] : [])].every((p) => c.db.users[p] && !busy(c, p, t.at) && !dayFull(c, p, t.at) && !t.seated.some((id) => apart(c.db, id, p)))
const seat = (t: Table, a: Ask) => {
  t.asks = t.asks.filter((x) => x !== a)
  t.seated.push(a.from, ...(a.plus ? [a.plus] : []))
}
/** A stool came free: the first person on the waitlist who can still make it gets it. */
const refill = (c: Ctx, t: Table) => {
  if (c.now >= t.at) return
  for (const a of t.asks.filter((x) => x.state === 'standby')) {
    if (t.seated.length >= t.seats) return
    if (t.seated.length + need(a) > t.seats || !fits(c, t, a)) continue
    seat(t, a)
  }
}
/** Quitting a table less than four hours before: it shows, and joining or hosting pauses for a day, or a week after the third in a month. */
const lateCancel = (c: Ctx, who: string) => {
  const u = c.db.users[who]
  if (!u) return
  u.cancels = (u.cancels ?? 0) + 1
  u.cancelTimes = [...(u.cancelTimes ?? []), c.now].slice(-10)
  const recent = u.cancelTimes.filter((x) => c.now - x < LATE_PAUSE.within).length
  const until = c.now + (recent >= LATE_PAUSE.after ? LATE_PAUSE.week : LATE_PAUSE.day)
  u.lateUntil = until
  if (!u.pausedUntil || u.pausedUntil < until) u.pausedUntil = until
}
/** Take a table away and tell everyone who had a seat, or was waiting for one, why. */
const callOff = (c: Ctx, t: Table, reason: CancelReason, note: string, by = c.db.users[t.host].name) => {
  const told = [...t.seated, ...t.asks.filter((x) => x.state !== 'declined').flatMap((x) => [x.from, ...(x.plus ? [x.plus] : [])])].filter((p) => p !== t.host)
  // A table that closed by itself is news to its host too.
  if (by === BY_ITSELF) told.push(t.host)
  for (const p of new Set(told)) {
    const u = c.db.users[p]
    if (!u) continue
    u.notices = [...(u.notices ?? []), { id: newId(c.now), title: t.title, at: t.at, host: by, reason, note, when: c.now }].slice(-10)
  }
  delete c.db.tables[t.id]
}
const ban = (c: Ctx, who: string, why: string) => {
  const u = c.db.users[who]
  if (!u || u.banned) return
  u.banned = true
  c.db.reports.push({ by: 'scooch', about: who, why, table: '', at: c.now })
  for (const t of Object.values(c.db.tables)) {
    if (t.at <= c.now) continue
    if (t.host === who) callOff(c, t, 'other', '')
    else if (t.seated.includes(who) || t.asks.some((a) => a.from === who)) {
      leaveTable(c, t, who)
      refill(c, t)
    }
  }
}

const tally = (by: Record<string, Reaction> = {}) => {
  const counts: Partial<Record<Reaction, number>> = {}
  for (const r of Object.values(by)) counts[r] = (counts[r] ?? 0) + 1
  return counts
}
const storyView = (c: Ctx, s: Story, rec: ReturnType<typeof records>): StoryView => {
  const t = c.db.tables[s.table]
  const next = Object.values(c.db.tables)
    .filter((x) => x.host === t.host && x.at > c.now && x.seated.length < x.seats && !x.seated.includes(c.id) && visible(c, x))
    .sort((a, b) => a.at - b.at)[0]
  return {
    id: s.id, kind: s.kind ?? 'post', photo: s.photo, caption: s.caption, at: s.at,
    author: person(c, s.by, rec),
    table: { id: t.id, title: t.title, dish: t.dish, area: t.area },
    reactions: tally(s.reactions),
    mine: s.reactions[c.id] ?? null,
    canHide: s.by === c.id || t.seated.includes(c.id),
    next: next ? { id: next.id, title: next.title, at: next.at } : null,
    replies: (s.replies ?? []).filter((r) => c.db.users[r.by] && !apart(c.db, c.id, r.by)).length,
  }
}
const storyFor = (c: Ctx, id: unknown) => {
  const s = c.db.stories.find((x) => x.id === id)
  const t = s && c.db.tables[s.table]
  if (!s || !t || s.hiddenBy.length || s.reportedBy.length >= 3 || s.reportedBy.includes(c.id) || (s.kind === 'story' && c.now > s.at + STORY_DAY)) throw new Nope('gone')
  if (apart(c.db, c.id, s.by) || (t.womenOnly && c.db.users[c.id]?.gender !== 'woman' && !t.seated.includes(c.id))) throw new Nope('gone')
  return { s, t }
}

/** Does a table match someone's "tell me when" alert? */
const matches = (t: Table, a: Alert & { city: City }) =>
  t.city === a.city && (!a.dishes.length || a.dishes.includes(t.dish)) && (!a.areas.length || a.areas.includes(t.area))
/** What people said about you after meals: counted notes and a few lines, never who. */
const feedbackFor = (c: Ctx, id: string) => {
  const notes: Record<string, number> = {}
  const lines: { text: string; at: number }[] = []
  for (const t of Object.values(c.db.tables)) {
    for (const [from, about] of Object.entries(t.feedback ?? {})) {
      const f = about[id]
      if (!f || from === id || apart(c.db, id, from)) continue
      for (const n of f.notes) notes[n] = (notes[n] ?? 0) + 1
      if (f.text) lines.push({ text: f.text, at: t.at })
    }
  }
  return { notes, lines: lines.sort((a, b) => b.at - a.at).slice(0, 5).map((x) => x.text) }
}
/** Who can be @mentioned under a post: its author, the people at that meal, and whoever replied. */
const threadPeople = (c: Ctx, s: Story, t: Table) =>
  [...new Set([s.by, ...t.seated, ...(s.replies ?? []).map((r) => r.by)])].filter((p) => p !== c.id && c.db.users[p] && !apart(c.db, c.id, p))

export const actions = {
  me(c: Ctx) {
    const u = me(c)
    const paused = u.pausedUntil && u.pausedUntil > c.now ? u.pausedUntil : null
    return {
      ...u, ...person(c, u.id, records(c)), admin: false as boolean,
      standing: (paused ? 'paused' : u.warned ? 'warned' : 'ok') as 'ok' | 'warned' | 'paused',
      pausedUntil: paused,
      blockedPeople: u.blocked.filter((b) => c.db.users[b]).map((b) => ({ id: b, name: c.db.users[b].name })),
      again: (u.again ?? []).filter((o) => c.db.users[o]),
      friends: friendsOf(c.db, u.id).map((o) => person(c, o, records(c))),
      /** People you ate with who asked to be food friends, waiting for your answer. Missing from older servers. */
      friendAsks: (u.friendAsks ?? []).filter((o) => c.db.users[o] && !apart(c.db, u.id, o) && !friendsOf(c.db, u.id).includes(o)).map((o) => person(c, o, records(c))),
      passport: passport(c, u.id),
      bank: u.bank ?? null,
      pauseWhy: !paused ? null : u.lateUntil && u.lateUntil >= paused ? ('late' as const) : ('absent' as const),
      /** Late cancels in the last month: the third in a month means a week off. */
      lateRecent: (u.cancelTimes ?? []).filter((x) => c.now - x < LATE_PAUSE.within).length,
      notices: u.notices ?? [],
      alert: u.alert ?? null,
      /** Open tables that match the alert and opened after it was set. */
      alertTables: u.alert
        ? Object.values(c.db.tables).filter((t) => (t.opened ?? 0) >= u.alert!.since && t.at > c.now && t.seated.length < t.seats && !t.seated.includes(u.id) && visible(c, t) && allowed(t, u.gender) && matches(t, u.alert!)).map((t) => t.id)
        : [],
      feedback: feedbackFor(c, u.id),
      email: u.email ?? null,
    }
  },
  /**
   * Start proving an email address. Real accounts get the code by email from the email
   * edge function, which keeps these same rules; the demo has no mail, so it hands the code back.
   */
  emailCode(c: Ctx, a: { email: string }) {
    const u = me(c)
    const email = typeof a?.email === 'string' ? a.email.trim().toLowerCase() : ''
    if (email.length > 254 || !EMAIL.test(email)) throw new Nope('bad-input')
    if (Object.values(c.db.users).some((x) => x.id !== u.id && x.email === email)) throw new Nope('taken')
    if (u.emailCode && c.now - u.emailCode.at < 60_000) throw new Nope('too-fast')
    const code = String(100000 + Math.floor(Math.random() * 900000))
    u.emailCode = { email, code, at: c.now, tries: 0 }
    return { email, demo: code }
  },
  emailVerify(c: Ctx, a: { code: string }) {
    const u = me(c)
    const x = u.emailCode
    if (!x || c.now - x.at > EMAIL_CODE_TTL || x.tries >= 5) throw new Nope('code-expired')
    if (a?.code !== x.code) {
      x.tries++
      throw new Nope('wrong-code')
    }
    u.email = x.email
    u.emailCode = null
    return { email: x.email }
  },
  /** Clear the "your table was called off" notes once read. */
  seen(c: Ctx) {
    me(c).notices = []
  },
  /** "Tell me when a table like this opens", or null to stop. */
  alert(c: Ctx, a: { city?: City; dishes?: Dish[]; areas?: string[] }) {
    const u = me(c)
    if (!a || a.city === undefined) {
      u.alert = null
      return
    }
    const city = one(a.city, cities)
    u.alert = { city, dishes: some(a.dishes ?? [], dishes), areas: some(a.areas ?? [], areas[city] as readonly string[]), since: c.now }
  },
  save(c: Ctx, a: ProfileInput) {
    const p: Omit<Profile, 'username'> = profile(a, c.now)
    const old = c.db.users[c.id]
    if (old?.banned) throw new Nope('banned')
    if (!old && a.agreed !== true) throw new Nope('agree-first')
    // Women-only tables rely on this answer, so it can't be switched later.
    if (old && old.gender !== p.gender) throw new Nope('bad-input')
    // Nor who people know you as: name, username and birth year stay as they were when you joined.
    if (old && (old.name !== p.name || old.birthYear !== p.birthYear || (a.username && old.username && a.username !== old.username))) throw new Nope('bad-input')
    let username = old?.username ?? freeUsername(c.db, handle(p.name), c.id)
    if (a.username !== undefined && a.username !== '') {
      if (typeof a.username !== 'string') throw new Nope('bad-input')
      username = a.username.trim().toLowerCase()
      if (!USERNAME.test(username)) throw new Nope('bad-input')
      if (Object.values(c.db.users).some((u) => u.id !== c.id && u.username === username)) throw new Nope('taken')
    }
    // An app from before it leaves it out, which keeps what was there.
    if (old && a.avoid === undefined) p.avoid = old.avoid ?? ''
    c.db.users[c.id] = { ...old, ...p, username, id: c.id, blocked: old?.blocked ?? [], cancels: old?.cancels ?? 0 }
  },
  /** Is this username free? For the profile form, as you type, even before there's a profile. */
  nameFree(c: Ctx, a: { username: string }) {
    const u = typeof a?.username === 'string' ? a.username.toLowerCase() : ''
    return { free: USERNAME.test(u) && !Object.values(c.db.users).some((x) => x.id !== c.id && x.username === u) }
  },
  /** Your own bank details for VietQR, or null to remove them. */
  bank(c: Ctx, a: { bank: Bank | null }) {
    const u = me(c)
    if (a?.bank === null) {
      u.bank = null
      return
    }
    const account = text(a?.bank?.account, 4, 19)
    if (!/^[0-9A-Za-z]+$/.test(account)) throw new Nope('bad-input')
    const holder = text(a.bank.holder, 2, 50).toUpperCase()
    u.bank = { bank: one(a.bank.bank, Object.keys(banks) as BankCode[]), account, holder }
  },
  /** The dish to show on your profile, or null for none: one you've eaten, from food level 1. */
  signature(c: Ctx, a: { dish: Dish | null }) {
    const u = me(c)
    if (a?.dish === null) {
      u.signature = null
      return
    }
    const dish = one(a?.dish, dishes)
    const eaten = records(c)[c.id]?.dishes
    if (!eaten?.has(dish) || foodLevel(eaten.size) < 1) throw new Nope('bad-input')
    u.signature = dish
  },
  /** The ward to have behind your profile, from any city. */
  scene(c: Ctx, a: { area: string }) {
    const u = me(c)
    u.scene = one(a?.area, cities.flatMap((x) => [...areas[x]] as string[]))
  },
  /** The badges to show on your profile, up to three, in order. Only ones you've earned. */
  pins(c: Ctx, a: { ids: BadgeId[] }) {
    const u = me(c)
    // Checked against the list, then kept in the order they were picked.
    if (some(a?.ids, badgeIds).length !== a.ids.length) throw new Nope('bad-input')
    const ids = [...a.ids]
    if (ids.length > BADGE_PINS) throw new Nope('bad-input')
    const got = levelsOf(c, c.id, records(c))
    if (ids.some((b) => !got[b])) throw new Nope('bad-input')
    u.pinned = ids
  },
  /** "I'd eat with them again." Private: nobody learns who didn't pick them. */
  again(c: Ctx, a: { person: string; yes: boolean }) {
    const u = me(c)
    if (typeof a?.person !== 'string' || a.person === c.id || !ateTogether(c, c.id, a.person)) throw new Nope('bad-input')
    const set = new Set(u.again ?? [])
    if (a.yes === true) set.add(a.person)
    else set.delete(a.person)
    u.again = [...set]
  },

  /** Tables you could still join in a city, soonest first, plus all of yours. */
  tables(c: Ctx, a: { city: City }) {
    me(c)
    const city = one(a?.city, cities)
    const rec = records(c)
    const all = Object.values(c.db.tables).sort((x, y) => x.at - y.at)
    const today = new Date(c.now).toDateString()
    const tonight = all.filter((t) => t.city === city && new Date(t.at).toDateString() === today && overAt(t) > c.now && visible(c, t))
    const cityOpen = isOpen(c.db, city)
    return {
      open: all
        .filter((t) => t.city === city && t.at > c.now && t.seated.length < t.seats && !t.seated.includes(c.id) && visible(c, t))
        .slice(0, 60)
        .map((t) => view(c, t, rec)),
      mine: all
        .filter((t) => t.seated.includes(c.id) || (t.at > c.now && visible(c, t) && t.asks.some((x) => (x.from === c.id || x.plus === c.id) && x.state !== 'declined')))
        .map((t) => ({ ...view(c, t, rec), chat: t.seated.includes(c.id) ? t.chat.slice(-CHAT_TAIL) : null })),
      tonight: { tables: tonight.length, people: tonight.reduce((n, t) => n + t.seated.length, 0) },
      cityOpen,
      /** People in a city that isn't open yet, waiting for it. */
      waiting: cityOpen ? 0 : Object.values(c.db.users).filter((u) => u.city === city && !u.banned).length,
    }
  },
  table: (c: Ctx, a: { id: string }) => (me(c), view(c, find(c, a?.id))),

  host(c: Ctx, a: Plan) {
    active(c)
    const city = one(a?.city, cities)
    if (!isOpen(c.db, city)) throw new Nope('not-open')
    const at = whole(a.at, 0, Number.MAX_SAFE_INTEGER)
    if (at < c.now + 15 * 60_000) throw new Nope('past')
    if (at > c.now + 30 * DAY) throw new Nope('bad-input')
    free(c, c.id, at)
    if (hostFull(c)) throw new Nope('too-many')
    const womenOnly = a.womenOnly === true
    if (womenOnly && c.db.users[c.id].gender !== 'woman') throw new Nope('bad-input')
    const pay = one(a.pay, pays)
    const id = newId(c.now)
    c.db.tables[id] = {
      id, host: c.id, city, at, pay, womenOnly,
      lgbtq: a.lgbtq === true && !womenOnly,
      dish: one(a.dish, dishes),
      title: screen(text(a.title, 3, 60), false).text,
      area: one(a.area, areas[city] as readonly string[]),
      place: text(a.place, 2, 60),
      address: text(a.address, 5, 120),
      seats: whole(a.seats, 2, 8),
      amount: pay === 'treat' ? 0 : whole(a.amount, 10_000, 5_000_000),
      question: screen(text(a.question, 3, 120), false).text,
      lang: a.lang === undefined ? 'vi' : one(a.lang, tableLangs),
      mins: a.mins === undefined ? 120 : lengthOf(a.mins),
      vibe: a.vibe === undefined || a.vibe === null ? null : one(a.vibe, vibes),
      ...placeOf(a, city),
      seated: [c.id], confirmed: [c.id], asks: [], chat: [], thanks: {}, opened: c.now, quick: at < c.now + ASK_CUTOFF,
    }
    return { id }
  },
  /** Ask for a stool. When the table is full, the host can still put you on the waitlist. */
  ask(c: Ctx, a: { id: string; answer: string; plus?: string | null }) {
    active(c)
    const t = find(c, a?.id)
    const answer = screen(text(a.answer, 1, 200), false).text
    if (!allowed(t, c.db.users[c.id].gender)) throw new Nope('women-only')
    // Asks close an hour before: the host has no time left to answer.
    if (c.now >= t.at - ASK_CUTOFF) throw new Nope('past')
    // A request that ran out can be sent again.
    t.asks = t.asks.filter((x) => !((x.from === c.id || x.plus === c.id) && expired(c, x, t)))
    // Only the host can bring a food friend, by inviting them.
    if ((a.plus ?? null) !== null) throw new Nope('bad-input')
    if (t.seated.includes(c.id) || t.asks.some((x) => x.from === c.id || x.plus === c.id)) throw new Nope('bad-input')
    free(c, c.id, t.at)
    t.asks.push({ from: c.id, answer, at: c.now, state: 'waiting', plus: null })
  },
  /** The host asks a food friend along. They get it in their chat, and the stool is theirs only once they say yes. */
  invite(c: Ctx, a: { id: string; person: string }) {
    active(c)
    const t = atTable(c, a?.id)
    if (t.host !== c.id) throw new Nope('not-yours')
    if (c.now >= t.at) throw new Nope('past')
    const who = friend(c, a.person)
    const u = c.db.users[who]
    if (!allowed(t, u.gender)) throw new Nope('women-only')
    // Asked once per table: a no stays a no.
    if (t.seated.includes(who) || t.invites?.some((x) => x.person === who)) throw new Nope('bad-input')
    if (u.banned || t.seated.some((o) => apart(c.db, o, who))) throw new Nope('bad-input')
    if (t.seated.length + (t.invites ?? []).filter((x) => x.state === 'waiting').length >= t.seats) throw new Nope('full')
    t.invites = [...(t.invites ?? []), { person: who, state: 'waiting' }]
    sendDm(c, who, t.title, { table: t.id })
  },
  /** The friend's answer to an invite. */
  answer(c: Ctx, a: { id: string; yes: boolean }) {
    me(c)
    const t = find(c, a?.id)
    const x = t.invites?.find((y) => y.person === c.id && y.state === 'waiting')
    if (!x || t.seated.includes(c.id)) throw new Nope('gone')
    if (c.now >= t.at) throw new Nope('past')
    if (a.yes !== true) {
      x.state = 'declined'
      return
    }
    active(c)
    if (!allowed(t, c.db.users[c.id].gender)) throw new Nope('women-only')
    free(c, c.id, t.at)
    if (t.seated.length >= t.seats) throw new Nope('full')
    x.state = 'accepted'
    t.asks = t.asks.filter((y) => y.from !== c.id)
    t.seated.push(c.id)
  },
  /**
   * Ask someone you ate with to be food friends. Unlike the quiet pick after a meal, they hear about it
   * and can say yes. "No" takes your ask back, or puts theirs away.
   */
  befriend(c: Ctx, a: { person: string; yes: boolean }) {
    const u = me(c)
    if (typeof a?.person !== 'string' || a.person === c.id || !ateTogether(c, c.id, a.person) || apart(c.db, c.id, a.person)) throw new Nope('bad-input')
    const them = c.db.users[a.person]
    if (!them) throw new Nope('gone')
    const without = (list: string[] | undefined, who: string) => (list ?? []).filter((x) => x !== who)
    u.friendAsks = without(u.friendAsks, a.person)
    them.friendAsks = without(them.friendAsks, c.id)
    u.again = without(u.again, a.person)
    if (a.yes !== true) return
    u.again.push(a.person)
    if (!them.again?.includes(c.id)) them.friendAsks.push(c.id)
  },
  /** Stickers you got in the last two weeks, newest first, without who gave them. Here a sticker counts from when the meal ended. */
  gotStickers(c: Ctx) {
    me(c)
    const out: { meal: string; title: string; dish: Dish; sticker: Sticker; at: number }[] = []
    for (const t of Object.values(c.db.tables)) {
      const at = overAt(t)
      if (c.now - at > 14 * DAY) continue
      for (const by of Object.keys(t.thanks)) {
        const x = t.thanks[by][c.id]
        if (x && x !== 'absent') out.push({ meal: t.id, title: t.title, dish: t.dish, sticker: x, at })
      }
    }
    return out.sort((a, b) => b.at - a.at)
  },
  /** Notes people left about you after meals, newest first, never who. Which meal only if at least two others sat there, or it would give them away. Here a note counts from when the meal ended. */
  gotFeedback(c: Ctx) {
    me(c)
    const out: { notes: string[]; text: string; at: number; meal?: string }[] = []
    for (const t of Object.values(c.db.tables))
      for (const [from, about] of Object.entries(t.feedback ?? {})) {
        const f = about[c.id]
        if (f && from !== c.id && !apart(c.db, c.id, from)) out.push({ notes: f.notes, text: f.text, at: overAt(t), ...(t.seated.filter((x) => x !== c.id).length >= 2 ? { meal: t.id } : {}) })
      }
    return out.sort((a, b) => b.at - a.at).slice(0, 30)
  },
  /** Your food friends, each with the last thing said. */
  friendChats(c: Ctx) {
    me(c)
    const rec = records(c)
    return friendsOf(c.db, c.id).map((o) => {
      const last = dmsWith(c, o).at(-1)
      return { person: person(c, o, rec), last: last ? dmView(c, last) : null }
    })
  },
  friendChat(c: Ctx, a: { person: string }) {
    me(c)
    const who = friend(c, a?.person)
    return { person: person(c, who, records(c)), messages: dmsWith(c, who).map((m) => dmView(c, m)), seen: c.db.friendReads?.[`${who}>${c.id}`] ?? null }
  },
  /** You've read your chat with a friend up to now: they see "Seen". */
  readFriend(c: Ctx, a: { person: string }) {
    me(c)
    const who = friend(c, a?.person)
    c.db.friendReads = { ...c.db.friendReads, [`${c.id}>${who}`]: c.now }
  },
  /** React to a message in a friend chat, or take your reaction back with null. */
  reactFriend(c: Ctx, a: { person: string; message: string; reaction: Reaction | null }) {
    me(c)
    const who = friend(c, a?.person)
    const m = dmsWith(c, who).find((y) => y.id === a.message)
    if (!m) throw new Nope('gone')
    react(m, c.id, a.reaction)
  },
  /** Pin a message to the top of a friend chat, or unpin it. */
  pinFriend(c: Ctx, a: { person: string; message: string; pin: boolean }) {
    me(c)
    const who = friend(c, a?.person)
    const all = dmsWith(c, who)
    const m = all.find((y) => y.id === a.message)
    if (!m) throw new Nope('gone')
    pin(all, m, a.pin, c.now)
  },
  /** Say something to a food friend. They've met, so swapping a Zalo is fine here. */
  /** Words, a sticker by name, or where you are right now. */
  tell(c: Ctx, a: { person: string; text?: string; kind?: 'text' | 'sticker' | 'spot'; lat?: number; lng?: number; reply?: string | null }) {
    me(c)
    const who = friend(c, a?.person)
    if ((c.db.dms ?? []).filter((m) => m.from === c.id && c.now - m.at < 10_000).length >= 6) throw new Nope('too-fast')
    if (a.kind === 'sticker') sendDm(c, who, one(a.text, chatStickers), { kind: 'sticker' })
    else if (a.kind === 'spot') sendDm(c, who, '', { kind: 'spot', spot: point(a.lat, a.lng) })
    else sendDm(c, who, screen(text(a.text, 1, 500), false).text)
    // An answer to an earlier message quotes it. One that's gone, or from another chat, is just a message.
    const said = dmsWith(c, who).at(-1)
    if (said && a.reply && dmsWith(c, who).some((y) => y.id === a.reply && y.id !== said.id)) said.replyTo = a.reply
  },
  /** Report a food friend from your chat. It blocks you both, which ends the chat. */
  reportFriend(c: Ctx, a: { person: string; why: string }) {
    me(c)
    const who = friend(c, a?.person)
    c.db.reports.push({ by: c.id, about: who, why: text(a.why, 1, 500), table: '', at: c.now })
    part(c, who)
  },
  decide(c: Ctx, a: { id: string; person: string; yes: boolean }) {
    const t = atTable(c, a?.id)
    if (t.host !== c.id) throw new Nope('not-yours')
    if (c.now >= t.at) throw new Nope('past')
    const ask = t.asks.find((x) => x.from === a.person && x.state !== 'declined')
    if (!ask) throw new Nope('gone')
    // Unanswered for a day, or too close to the meal: the request has run out.
    if (expired(c, ask, t)) throw new Nope('past')
    if (a.yes !== true) {
      ask.state = 'declined'
      return
    }
    if (!fits(c, t, ask)) throw new Nope('clash')
    // Not enough stools: they wait in line and get the next ones.
    if (t.seated.length + need(ask) > t.seats) {
      ask.state = 'standby'
      return
    }
    seat(t, ask)
  },
  /**
   * The host changes a table before it starts. The words, stools and language
   * any time; the time only while nobody else has a seat, so nobody's plans move under them.
   */
  edit(c: Ctx, a: { id: string; title: string; question: string; seats: number; lang: TableLang; at?: number; mins?: number }) {
    active(c)
    const t = atTable(c, a?.id)
    if (t.host !== c.id) throw new Nope('not-yours')
    if (c.now >= t.at) throw new Nope('past')
    const seats = whole(a.seats, 2, 8)
    if (seats < t.seated.length) throw new Nope('bad-input')
    const title = screen(text(a.title, 3, 60), false).text
    const question = screen(text(a.question, 3, 120), false).text
    const lang = one(a.lang, tableLangs)
    let at = t.at
    if (a.at !== undefined && a.at !== t.at) {
      if (t.seated.length > 1) throw new Nope('bad-input')
      at = whole(a.at, 0, Number.MAX_SAFE_INTEGER)
      if (at < c.now + 15 * 60_000) throw new Nope('past')
      if (at > c.now + 30 * DAY) throw new Nope('bad-input')
      free(c, c.id, at, t.id)
    }
    let mins = t.mins
    if (a.mins !== undefined && a.mins !== lasts(t) / 60_000) {
      if (t.seated.length > 1) throw new Nope('bad-input')
      mins = lengthOf(a.mins)
    }
    if (at !== t.at) t.quick = at < c.now + ASK_CUTOFF
    Object.assign(t, { title, question, seats, lang, at, mins })
    refill(c, t)
  },
  /** Take back a request, give up a seat, or, as the host, call the meal off and say why. */
  leave(c: Ctx, a: { id: string; reason?: CancelReason; note?: string }) {
    const t = find(c, a?.id)
    if (c.now >= t.at) throw new Nope('past')
    if (t.host === c.id) {
      const reason = a.reason === undefined ? 'other' : one(a.reason, cancelReasons)
      const note = a.note === undefined || a.note === '' ? '' : screen(text(a.note, 0, 200), false).text
      const guests = t.seated.length > 1
      if (guests && t.at - c.now < CANCEL_CUTOFF) throw new Nope('too-late-cancel')
      // Calling off a table people are counting on: on the day it shows, and within four hours it pauses you too.
      if (guests && t.at - c.now < LATE_CANCEL) lateCancel(c, c.id)
      else if (guests && t.at - c.now < DAY) c.db.users[c.id].cancels = (c.db.users[c.id].cancels ?? 0) + 1
      callOff(c, t, reason, note)
    } else if (t.seated.includes(c.id)) {
      if (t.at - c.now < LATE_CANCEL) lateCancel(c, c.id)
      leaveTable(c, t, c.id)
      refill(c, t)
    } else if (t.asks.some((x) => (x.from === c.id || x.plus === c.id) && x.state !== 'declined')) leaveTable(c, t, c.id)
  },
  /** The host asks a guest to take over the table, or with nobody named takes that back. Nothing changes until they say yes. */
  offerHost(c: Ctx, a: { id: string; person: string | null }) {
    me(c)
    const t = atTable(c, a?.id)
    if (t.host !== c.id) throw new Nope('not-yours')
    if (c.now >= t.at) throw new Nope('past')
    if (a.person !== null && (a.person === c.id || !t.seated.includes(a.person))) throw new Nope('bad-input')
    t.heir = a.person
  },
  /** The guest's answer. On a yes they're the host, and the old host stays on as a guest. */
  takeHost(c: Ctx, a: { id: string; yes: boolean }) {
    me(c)
    const t = atTable(c, a?.id)
    if (t.heir !== c.id) throw new Nope('gone')
    if (c.now >= t.at) throw new Nope('past')
    if (a.yes === true) {
      active(c)
      if (hostFull(c)) throw new Nope('too-many')
      t.host = c.id
      // The host sits first.
      t.seated = [c.id, ...t.seated.filter((p) => p !== c.id)]
      if (!t.confirmed.includes(c.id)) t.confirmed.push(c.id)
    }
    t.heir = null
  },
  /**
   * The host takes a guest off before the meal, and says why. The guest hears they lost the stool, not the reason.
   * A bad reason can go straight to the Scooch team as a report, which also blocks.
   */
  remove(c: Ctx, a: { id: string; person: string; reason: RemoveReason; note?: string; report?: boolean }) {
    active(c)
    const t = atTable(c, a?.id)
    if (t.host !== c.id) throw new Nope('not-yours')
    if (c.now >= t.at) throw new Nope('past')
    const who = a.person
    if (who === c.id || !t.seated.includes(who)) throw new Nope('bad-input')
    const reason = one(a.reason, removeReasons)
    // "Something else" has to say what.
    const note = reason === 'other' || a.note ? text(a.note, reason === 'other' ? 3 : 1, 300) : ''
    const report = a.report === true && badReasons.includes(reason)
    leaveTable(c, t, who)
    // They can't ask for the stool back, but the host can still invite them.
    t.asks.push({ from: who, answer: '', at: c.now, state: 'declined', plus: null })
    const u = c.db.users[who]
    if (u) u.notices = [...(u.notices ?? []), { id: newId(c.now), title: t.title, at: t.at, host: c.db.users[c.id].name, reason: 'other' as const, note: '', when: c.now, removed: true }].slice(-10)
    c.db.removals = [...(c.db.removals ?? []), { host: c.id, guest: who, why: reason, note, table: t.id, at: c.now }]
    if (report) {
      c.db.reports.push({ by: c.id, about: who, why: note ? `${reason}: ${note}` : reason, table: t.id, at: c.now })
      part(c, who)
    }
    flag(c, c.id, 'host')
    if (badReasons.includes(reason)) flag(c, who, 'guest')
    refill(c, t)
  },
  /** A guest says they've sent the host their share. */
  paid(c: Ctx, a: { id: string; yes: boolean }) {
    const t = atTable(c, a?.id)
    if (t.host === c.id || (t.pay !== 'split' && t.pay !== 'price')) throw new Nope('bad-input')
    const set = new Set(t.paid ?? [])
    if (a.yes === false) set.delete(c.id)
    else set.add(c.id)
    t.paid = [...set]
  },
  /** "Chốt kèo": still coming. The app no longer asks; kept for phones on an older version. */
  confirm(c: Ctx, a: { id: string }) {
    const t = atTable(c, a?.id)
    if (c.now >= t.at) throw new Nope('past')
    t.confirmed = [...new Set([...(t.confirmed ?? []), c.id])]
  },
  /**
   * "I'm here": check in at the table, from half an hour before until the meal ends.
   * The host can check in someone whose phone died. Nobody who checked in can be marked as a no-show.
   */
  here(c: Ctx, a: { id: string; person?: string }) {
    const t = atTable(c, a?.id)
    const who = a.person === undefined || a.person === c.id ? c.id : a.person
    if (who !== c.id && t.host !== c.id) throw new Nope('not-yours')
    if (!t.seated.includes(who)) throw new Nope('bad-input')
    if (c.now < t.at - HERE_FROM || c.now >= overAt(t)) throw new Nope('past')
    t.arrived = { ...t.arrived, [who]: t.arrived?.[who] ?? c.now }
    t.confirmed = [...new Set([...(t.confirmed ?? []), who])]
  },
  /**
   * The host ends the meal early, once it has started: everyone gets the wrap-up and the stickers now.
   * Every rule about "after the meal" counts from when it ends, so the start moves back by the meal's length.
   */
  end(c: Ctx, a: { id: string }) {
    const t = atTable(c, a?.id)
    if (t.host !== c.id) throw new Nope('not-yours')
    if (c.now < t.at || c.now >= overAt(t)) throw new Nope('past')
    t.planned = t.planned ?? t.at
    t.at = c.now - lasts(t)
  },
  /** Add photos to the table's album: everyone at the table sees them, for good. */
  addPhotos(c: Ctx, a: { id: string; photos: string[] }) {
    active(c)
    const t = atTable(c, a?.id)
    if (c.now < t.at || c.now > overAt(t) + ALBUM_ADD) throw new Nope('past')
    if (!Array.isArray(a.photos) || a.photos.length < 1 || a.photos.length > ALBUM_MAX) throw new Nope('bad-input')
    const mine = (t.album ?? []).filter((x) => x.by === c.id).length
    if (mine + a.photos.length > ALBUM_MAX) throw new Nope('too-many')
    const added = a.photos.map((p, i) => ({ id: newId(c.now + i), by: c.id, photo: text(p, 1, 400), at: c.now }))
    t.album = [...(t.album ?? []), ...added]
    return { ids: added.map((x) => x.id) }
  },
  /** Take a photo out of the album: your own, or any of them if you're the host. */
  unphoto(c: Ctx, a: { id: string; photo: string }) {
    const t = atTable(c, a?.id)
    const x = (t.album ?? []).find((y) => y.id === a.photo)
    if (!x) throw new Nope('gone')
    if (x.by !== c.id && t.host !== c.id) throw new Nope('not-yours')
    t.album = (t.album ?? []).filter((y) => y !== x)
  },
  /** Running late tells the whole table, from half an hour before to half an hour after. */
  late(c: Ctx, a: { id: string; minutes: number }) {
    const t = atTable(c, a?.id)
    const minutes = whole(a.minutes, 5, 60)
    if (c.now < t.at - 30 * 60_000 || c.now > t.at + 30 * 60_000) throw new Nope('past')
    t.chat.push({ id: newId(c.now), from: c.id, text: String(minutes), at: c.now, kind: 'late', flag: null })
  },

  /** Share where you are with the table, or stop. Only around the meal, and only seated people see it. */
  spot(c: Ctx, a: { id: string; lat?: number; lng?: number; off?: boolean; /** A background update: move a share that's on, never start one. */ keep?: boolean }) {
    const t = atTable(c, a?.id)
    if (a.off === true) {
      if (t.spots) delete t.spots[c.id]
      return
    }
    if (!sharingOpen(c, t)) throw new Nope('past')
    if (a.keep === true && !t.spots?.[c.id]) return
    // Sharing lasts an hour from when it started; after that it has to be turned on again.
    const since = t.spots?.[c.id]?.since ?? c.now
    if (c.now - since >= SHARE_FOR) {
      delete t.spots![c.id]
      return
    }
    t.spots = { ...t.spots, [c.id]: { ...point(a.lat, a.lng), at: c.now, since } }
  },

  say(c: Ctx, a: { id: string; text: string; kind?: 'text' | 'card' | 'sticker' | 'spot'; reply?: string | null }) {
    const t = atTable(c, a?.id)
    const last = t.chat.filter((m) => m.from === c.id && c.now - m.at < 10_000)
    if (last.length >= 6) throw new Nope('too-fast')
    const kind = a.kind === 'card' || a.kind === 'sticker' || a.kind === 'spot' ? a.kind : 'text'
    // "Here's where I am" only goes out while you're really sharing.
    if (kind === 'spot' && !t.spots?.[c.id]) throw new Nope('bad-input')
    const said = kind === 'card' ? { text: text(a.text, 1, 500), flag: null } : kind === 'sticker' ? { text: one(a.text, chatStickers), flag: null } : kind === 'spot' ? { text: 'live', flag: null } : screen(text(a.text, 1, 500), c.now < t.at)
    const replyTo = kind !== 'spot' && a.reply && t.chat.some((y) => y.id === a.reply) ? a.reply : undefined
    t.chat.push({ id: newId(c.now), from: c.id, text: said.text, at: c.now, kind, flag: said.flag, ...(replyTo && { replyTo }) })
    if (t.chat.length > 300) t.chat.shift()
  },
  /** React to a message in a table's chat, or take your reaction back with null. */
  reactMessage(c: Ctx, a: { id: string; message: string; reaction: Reaction | null }) {
    const t = atTable(c, a?.id)
    const m = t.chat.find((y) => y.id === a.message)
    if (!m) throw new Nope('gone')
    react(m, c.id, a.reaction)
  },
  /** Pin a message to the top of the table's chat, or unpin it. Anyone at the table can. */
  pinMessage(c: Ctx, a: { id: string; message: string; pin: boolean }) {
    const t = atTable(c, a?.id)
    const m = t.chat.find((y) => y.id === a.message)
    if (!m) throw new Nope('gone')
    pin(t.chat, m, a.pin, c.now)
  },
  /** You've read a table's chat up to now: the others see you in "Seen by". */
  readChat(c: Ctx, a: { id: string }) {
    const t = atTable(c, a?.id)
    t.reads = { ...t.reads, [c.id]: c.now }
  },
  thank(c: Ctx, a: { id: string; person: string; sticker: Sticker | 'absent' }) {
    const t = atTable(c, a?.id)
    if (c.now < overAt(t) || a.person === c.id || !t.seated.includes(a.person)) throw new Nope('bad-input')
    const mine = (t.thanks[c.id] ??= {})
    if (mine[a.person]) throw new Nope('bad-input')
    const sticker = one(a.sticker, [...stickers, 'absent'] as const)
    if (sticker === 'absent' && t.arrived?.[a.person]) throw new Nope('bad-input')
    mine[a.person] = sticker
    if (sticker === 'absent') {
      // One mark isn't the table's word: judge at the mark that settles it, not on every mark.
      const marks = t.seated.filter((o) => o !== a.person && t.thanks[o]?.[a.person] === 'absent').length
      const others = t.seated.length - 1
      if (missed(marks, others) && !missed(marks - 1, others)) judge(c, a.person)
    }
  },
  /** No sticker for this person, and don't ask again. They're never told. */
  skipThank(c: Ctx, a: { id: string; person: string }) {
    const t = atTable(c, a?.id)
    if (c.now < overAt(t) || a.person === c.id || !t.seated.includes(a.person) || t.thanks[c.id]?.[a.person] || apart(c.db, c.id, a.person)) throw new Nope('bad-input')
    t.skips = { ...t.skips, [c.id]: [...new Set([...(t.skips?.[c.id] ?? []), a.person])] }
  },
  /** Private feedback besides the sticker: a few notes and an optional line. Only the person it's about sees it, without names. */
  feedback(c: Ctx, a: { id: string; person: string; notes: string[]; text?: string }) {
    const t = atTable(c, a?.id)
    if (c.now < overAt(t) || a.person === c.id || !t.seated.includes(a.person)) throw new Nope('bad-input')
    const mine = ((t.feedback ??= {})[c.id] ??= {})
    if (mine[a.person]) throw new Nope('bad-input')
    const notes = some(a.notes, t.host === a.person ? hostNotes : guestNotes)
    const line = a.text === undefined || a.text === '' ? '' : screen(text(a.text, 0, 300), false).text
    if (!notes.length && !line) throw new Nope('bad-input')
    mine[a.person] = { notes, text: line }
  },

  /** Report someone you can see at a table. They are blocked both ways at once. */
  report(c: Ctx, a: { id: string; person: string; why: string }) {
    me(c)
    const t = find(c, a?.id)
    const known = t.seated.includes(a.person) || (t.host === c.id && t.asks.some((x) => x.from === a.person))
    if (a.person === c.id || !known) throw new Nope('bad-input')
    c.db.reports.push({ by: c.id, about: a.person, why: text(a.why, 1, 500), table: t.id, at: c.now })
    part(c, a.person)
  },
  unblock(c: Ctx, a: { person: string }) {
    const u = me(c)
    u.blocked = u.blocked.filter((b) => b !== a?.person)
  },
  /** Delete the account, future plans and everything written in chats. */
  forget(c: Ctx) {
    me(c)
    for (const t of Object.values(c.db.tables)) {
      if (t.host === c.id && t.at > c.now) callOff(c, t, 'other', '')
      else {
        if (t.at > c.now) {
          leaveTable(c, t, c.id)
          refill(c, t)
        }
        t.chat = t.chat.filter((m) => m.from !== c.id)
        delete t.thanks[c.id]
        if (t.skips) delete t.skips[c.id]
        if (t.feedback) delete t.feedback[c.id]
        if (t.spots) delete t.spots[c.id]
      }
    }
    c.db.removals = (c.db.removals ?? []).filter((r) => r.host !== c.id && r.guest !== c.id)
    c.db.dms = (c.db.dms ?? []).filter((m) => m.from !== c.id && m.to !== c.id)
    c.db.stories = c.db.stories.filter((s) => s.by !== c.id)
    for (const s of c.db.stories) {
      if (s.replies) s.replies = s.replies.filter((r) => r.by !== c.id)
      for (const r of s.replies ?? []) if (r.reactions) delete r.reactions[c.id]
      delete s.reactions[c.id]
    }
    for (const u of Object.values(c.db.users)) {
      if (u.again?.includes(c.id)) u.again = u.again.filter((o) => o !== c.id)
      if (u.friendAsks?.includes(c.id)) u.friendAsks = u.friendAsks.filter((o) => o !== c.id)
    }
    delete c.db.users[c.id]
  },

  // ── Stories: what people ate, posted by people who were there ─────────────

  stories(c: Ctx, a: { city: City }) {
    me(c)
    const city = one(a?.city, cities)
    const rec = records(c)
    const out: StoryView[] = []
    let posts = 0
    for (const s of [...c.db.stories].sort((x, y) => y.at - x.at)) {
      if (c.db.tables[s.table]?.city !== city) continue
      try {
        storyFor(c, s.id)
      } catch {
        continue
      }
      // Every story that's still up, and the newest posts. Older ones are on people's profiles and in search.
      if (s.kind !== 'story' && ++posts > 60) continue
      out.push(storyView(c, s, rec))
    }
    return out
  },
  /**
   * Search posts and people, like Threads: "#tag" finds posts with a hashtag starting so (#lau finds #lẩuthái),
   * "@name" finds people by username and their posts, anything else matches
   * captions, table titles, names and usernames. With nothing typed, it lists
   * the hashtags used most this week.
   */
  /** `dish` instead of looking at the words: every post from a table that had it. */
  search(c: Ctx, a: { city: City; q: string; dish?: Dish }): SearchView {
    me(c)
    const city = one(a?.city, cities)
    const dish = a?.dish === undefined ? null : one(a.dish, dishes)
    const q = (typeof a?.q === 'string' ? a.q : '').trim().toLowerCase().slice(0, 60)
    const rec = records(c)
    const seen = c.db.stories.filter((s) => {
      if (s.kind === 'story' || c.db.tables[s.table]?.city !== city) return false
      try {
        storyFor(c, s.id)
        return true
      } catch {
        return false
      }
    })
    if (dish) return { posts: seen.filter((s) => c.db.tables[s.table].dish === dish).sort((x, y) => y.at - x.at).slice(0, 60).map((s) => storyView(c, s, rec)), people: [], tags: [] }
    const n: Record<string, number> = {}
    // With nothing typed these are this week's topics; a search looks through every post.
    const lately = !q || q === '#' || q === '@'
    for (const s of seen) if (!lately || c.now - s.at < 7 * DAY) for (const h of hashtags(s.caption)) n[h] = (n[h] ?? 0) + 1
    const tags = Object.entries(n).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([tag, posts]) => ({ tag, posts }))
    if (lately) return { posts: [], people: [], tags: tags.slice(0, 10) }
    const word = fold(q.replace(/^[#@]/, ''))
    const who = Object.values(c.db.users).filter((u) => {
      if (u.banned || (u.id !== c.id && apart(c.db, c.id, u.id))) return false
      const name = (u.username ?? '').toLowerCase()
      return q.startsWith('@') ? name.startsWith(word) : q.startsWith('#') ? false : name.includes(word) || fold(u.name).includes(word)
    })
    const ids = new Set(who.map((u) => u.id))
    const posts = seen.filter((s) => {
      if (q.startsWith('#')) return hashtags(s.caption).some((h) => fold(h).startsWith(word))
      if (q.startsWith('@')) return ids.has(s.by)
      return fold(s.caption).includes(word) || fold(c.db.tables[s.table].title).includes(word) || ids.has(s.by)
    })
    return {
      posts: posts.sort((x, y) => y.at - x.at).slice(0, 60).map((s) => storyView(c, s, rec)),
      people: who.sort((x, y) => (x.username ?? '').localeCompare(y.username ?? '')).slice(0, 30).map((u) => person(c, u.id, rec)),
      tags: tags.filter((x) => fold(x.tag).startsWith(word)).slice(0, 10),
    }
  },
  /** While the meal is on: one post per person, or a story, of which there can be a few. */
  post(c: Ctx, a: { id: string; photo: string; caption: string; kind?: 'post' | 'story' }) {
    active(c)
    const t = atTable(c, a?.id)
    if (c.now < t.at) throw new Nope('past')
    if (c.now >= overAt(t)) throw new Nope('meal-over')
    const kind = one(a.kind ?? 'post', ['post', 'story'] as const)
    const had = c.db.stories.filter((s) => s.table === t.id && s.by === c.id && (s.kind ?? 'post') === kind).length
    if (had >= (kind === 'story' ? STORY_MAX : 1)) throw new Nope('bad-input')
    const caption = a.caption === undefined || a.caption === '' ? '' : screen(text(a.caption, 0, 200), false).text
    const id = newId(c.now)
    c.db.stories.push({ id, ...(kind === 'story' && { kind }), table: t.id, by: c.id, photo: text(a.photo, 1, 400), caption, at: c.now, hiddenBy: [], reportedBy: [], reactions: {} })
    return { id }
  },
  react(c: Ctx, a: { story: string; reaction: Reaction | null }) {
    me(c)
    const { s } = storyFor(c, a?.story)
    if (a.reaction === null) delete s.reactions[c.id]
    else s.reactions[c.id] = one(a.reaction, reactions)
  },
  /** Change the words on your own post. */
  caption(c: Ctx, a: { story: string; caption: string }) {
    active(c)
    const { s } = storyFor(c, a?.story)
    if (s.by !== c.id) throw new Nope('not-yours')
    s.caption = a.caption === '' ? '' : screen(text(a.caption, 0, 200), false).text
  },
  /** Anyone who was at the meal can take a story down: it may be their face. */
  unpost(c: Ctx, a: { story: string }) {
    me(c)
    const { s, t } = storyFor(c, a?.story)
    if (s.by !== c.id && !t.seated.includes(c.id)) throw new Nope('not-yours')
    s.hiddenBy.push(c.id)
  },
  /** A post with its replies, Threads style. */
  thread(c: Ctx, a: { story: string }): Thread {
    me(c)
    const { s, t } = storyFor(c, a?.story)
    const rec = records(c)
    return {
      story: storyView(c, s, rec),
      replies: (s.replies ?? []).filter((r) => c.db.users[r.by] && !apart(c.db, c.id, r.by)).map((r) => ({ id: r.id, text: r.text, at: r.at, author: person(c, r.by, rec), mine: r.by === c.id, reactions: tally(r.reactions), reacted: r.reactions?.[c.id] ?? null })),
      people: threadPeople(c, s, t).map((p) => person(c, p, rec)),
    }
  },
  /** Reply under a post. @name mentions someone who can see it. */
  reply(c: Ctx, a: { story: string; text: string; mentions?: string[] }) {
    active(c)
    const { s } = storyFor(c, a?.story)
    const replies = (s.replies ??= [])
    if (replies.filter((r) => r.by === c.id && c.now - r.at < 10_000).length >= 3) throw new Nope('too-fast')
    if (replies.length >= 200) throw new Nope('too-many')
    const id = newId(c.now)
    replies.push({ id, by: c.id, text: screen(text(a.text, 1, 300), false).text, at: c.now })
    return { id }
  },
  /** One reaction per person on a comment, like on a post. */
  reactReply(c: Ctx, a: { story: string; reply: string; reaction: Reaction | null }) {
    me(c)
    const { s } = storyFor(c, a?.story)
    const r = (s.replies ?? []).find((x) => x.id === a.reply && !apart(c.db, c.id, x.by))
    if (!r) throw new Nope('gone')
    r.reactions ??= {}
    if (a.reaction === null) delete r.reactions[c.id]
    else r.reactions[c.id] = one(a.reaction, reactions)
  },
  /** Take a reply down: your own, or any under your post. */
  unreply(c: Ctx, a: { story: string; reply: string }) {
    me(c)
    const { s } = storyFor(c, a?.story)
    const r = (s.replies ?? []).find((x) => x.id === a.reply)
    if (!r) throw new Nope('gone')
    if (r.by !== c.id && s.by !== c.id) throw new Nope('not-yours')
    s.replies = (s.replies ?? []).filter((x) => x !== r)
  },
  /** Report someone else's comment. Only Scooch reads it; the comment stays until a moderator looks. */
  reportReply(c: Ctx, a: { story: string; reply: string; why: string }) {
    me(c)
    const { s } = storyFor(c, a?.story)
    const r = (s.replies ?? []).find((x) => x.id === a?.reply)
    if (!r) throw new Nope('gone')
    if (r.by === c.id) throw new Nope('bad-input')
    c.db.reports.push({ by: c.id, about: r.by, why: `Comment: “${r.text}” · ${text(a.why, 1, 500)}`, table: s.table, at: c.now })
  },
  /** Hidden for you at once, and for everyone after three reports. */
  reportStory(c: Ctx, a: { story: string; why: string }) {
    me(c)
    const { s } = storyFor(c, a?.story)
    if (s.by === c.id) throw new Nope('bad-input')
    c.db.reports.push({ by: c.id, about: s.by, why: text(a.why, 1, 500), table: s.table, at: c.now })
    s.reportedBy.push(c.id)
  },

  /** Remember this phone for push notifications. The demo sends none. */
  /** Sign this phone up for notifications, or with `off`, stop them when someone logs out. */
  push(c: Ctx, a: { token: string; lang?: 'vi' | 'en'; off?: boolean }) {
    me(c)
    text(a?.token, 10, 200)
  },
  /** Moderators only, so never in the demo. */
  reports(c: Ctx): Report[] {
    me(c)
    throw new Nope('not-yours')
  },
  resolve(c: Ctx, a: { id: string; ban: boolean }): void {
    me(c)
    void a
    throw new Nope('not-yours')
  },
}

/** A report waiting for a moderator. */
export type Report = {
  id: string
  at: number
  why: string
  table: string | null
  by: string | null
  /** Raised by the app itself, from a pattern. Missing from older servers. */
  auto?: boolean
  about: { id: string; name: string; gone: boolean; banned: boolean; reports: number }
}

export type Actions = typeof actions
export type Action = keyof Actions
export type Args<K extends Action> = Parameters<Actions[K]>[1]
export type Result<K extends Action> = ReturnType<Actions[K]>
export type Me = Result<'me'>

/** Actions that only read, so nothing needs saving or announcing afterwards. */
export const reads: readonly Action[] = ['me', 'tables', 'table', 'reports', 'stories', 'thread', 'nameFree', 'search', 'friendChats', 'friendChat', 'gotStickers', 'gotFeedback']

export const run = <K extends Action>(db: Db, id: string, now: number, action: K, args: Args<K>): Result<K> => {
  if (!Object.hasOwn(actions, action)) throw new Nope('bad-input')
  if (args !== undefined && (typeof args !== 'object' || args === null)) throw new Nope('bad-input')
  db.stories ??= []
  return (actions[action] as (c: Ctx, a: Args<K>) => Result<K>)({ db, id, now }, args)
}

/** Addresses, coordinates and chats are only kept for a week after the meal; shared spots only until it ends. Tables nobody joined close an hour before. */
export const tidy = (db: Db, now: number) => {
  let changed = false
  if (db.dms?.some((m) => now - m.at > DM_KEEP)) {
    db.dms = db.dms.filter((m) => now - m.at <= DM_KEEP)
    changed = true
  }
  // Nobody can ask in the last hour, so a table with only its host in it by then closes by itself.
  for (const t of Object.values(db.tables))
    if (!t.quick && t.seated.length === 1 && t.at > now && t.at - now <= ASK_CUTOFF) {
      callOff({ db, id: t.host, now }, t, 'too-few', '', BY_ITSELF)
      changed = true
    }
  for (const t of Object.values(db.tables)) {
    if (now > overAt(t) + KEEP && (t.chat.length || t.address || t.lat != null)) {
      t.chat = []
      t.address = ''
      t.asks = []
      t.lat = null
      t.lng = null
      changed = true
    }
    // Where people were stops mattering once the meal is over.
    if (now > overAt(t) && t.spots && Object.keys(t.spots).length) {
      t.spots = {}
      changed = true
    }
  }
  return changed
}
