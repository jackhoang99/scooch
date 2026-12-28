import { router } from 'expo-router'
import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { stickers } from '../shared/core'
import type { Person } from '../shared/core'
import { alwaysThere } from '../shared/badges'
import { stickerArt } from './art'
import { INK } from './badgeArt'
import { Cover, sceneOf } from './Cover'
import { BriefcaseIcon, CakeIcon, ChatCircleDotsIcon, HouseIcon, SealCheckIcon, SparkleIcon, TranslateIcon } from './icons'
import { useStore } from './store'
import { Face, wornBy } from './Face'
import type { Worn } from './Face'
import { Chatter, Chillies, Glasses, Pass } from './signupArt'
import { Stagger } from './motion'
import { BadgeLine, BadgesEarned } from './BadgesEarned'
import { FriendMark, useIsFriend } from './FriendMark'
import { c, paint, sheet } from './theme'
import { searchFor } from './Post'
import { TheirPosts } from './TheirPosts'
import { Btn, Pic, T } from './ui'
import { gen } from './when'
import { avoids, dishName, drinkName, inTopics, languageName, promptGroups, prompts, signName, speaksOf, spiceName, stickerName, talkName, topicOf } from './words'

const QUIET = '#5A6284'

/** Turned up to this share of their meals, or null before the first one. */
export const showUp = (p: Person) => (p.meals + p.absent ? Math.round((p.meals / (p.meals + p.absent)) * 100) : null)

/**
 * The table pass others see when they open someone. Edit profile draws this same one from what you're changing,
 * so it's always what people will get, only without the meal numbers, which aren't yours to edit.
 */
export function ProfilePass({ person: p, worn = wornBy(p), height = 214, editing }: { person: Person; /** Another frame to try on. */ worn?: Worn | null; /** Of the street. */ height?: number; editing?: boolean }) {
  const { t } = useStore()
  const face = Math.round(height * (worn ? 0.76 : 0.62))
  const avoid = avoids(p, t)
  const tastes: [string, ReactNode][] = [
    ...(p.spice ? [[t(...spiceName[p.spice]), <Chillies key="s" n={p.spice} />] as [string, ReactNode]] : []),
    ...(p.drinks ? [[t(...drinkName[p.drinks]), <Glasses key="d" n={p.drinks} />] as [string, ReactNode]] : []),
    [t(...talkName[p.talk]), <Chatter key="t" n={p.talk} />],
  ]
  const icon = { size: 20, color: INK, weight: 'bold' } as const
  const basics: [ReactNode, string][] = [
    [<CakeIcon key="c" {...icon} />, t(`Sinh ${p.birthYear}`, `Born ${p.birthYear}`)],
    ...(p.work ? [[<BriefcaseIcon key="w" {...icon} />, p.work] as [ReactNode, string]] : []),
    ...(speaksOf(p).length ? [[<TranslateIcon key="l" {...icon} />, speaksOf(p).map((l) => t(...languageName[l])).join(', ')] as [ReactNode, string]] : []),
    ...(p.home ? [[<HouseIcon key="h" {...icon} />, p.home] as [ReactNode, string]] : []),
    ...(p.sign ? [[<SparkleIcon key="z" {...icon} />, t(...signName[p.sign])] as [ReactNode, string]] : []),
  ]
  return (
    <Pass>
      <View style={[s.street, { height }]}>
        <Cover area={sceneOf(p)} color={p.color} zoom={0.86} foot={52} mark={0.8} />
        <Face person={p} size={face} worn={worn} live />
      </View>
      <View style={{ paddingVertical: 12, gap: 12 }}>
        <View style={{ alignItems: 'center', paddingHorizontal: 14 }}>
          {!editing && <View style={{ alignItems: 'center' }}><FriendMark id={p.id} badge onWhite /></View>}
          <T kind="big" color={INK} numberOfLines={2} style={{ textAlign: 'center', fontSize: p.name.length > 14 ? 24 : 32, lineHeight: p.name.length > 14 ? 34 : 44 }}>{p.name}</T>
          {!!p.username && <T kind="bold" color={QUIET}>{`@${p.username}`}</T>}
        </View>
        {/* The facts about them, in one line you slide along. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.basics} contentContainerStyle={s.basicsRow}>
          {basics.map(([art, words], i) => (
            <Fragment key={i}>
              {i > 0 && <View style={s.rule} />}
              <View style={s.basic}>{art}<T kind="bold" color={INK} style={{ fontSize: 15 }}>{words}</T></View>
            </Fragment>
          ))}
        </ScrollView>
        {/* What they're like to eat with, always in sight. */}
        <View style={{ flexDirection: 'row', gap: 6, marginHorizontal: 12 }}>
          {tastes.map(([label, art]) => (
            <View key={label} accessible accessibilityLabel={label} style={[s.taste, tastes.length === 1 && s.alone]}>{art}<T kind="bold" color={INK} numberOfLines={2} style={{ fontSize: 12.5, lineHeight: 16, textAlign: 'center' }}>{label}</T></View>
          ))}
        </View>
        {!!avoid && <T kind="bold" color={INK} style={{ textAlign: 'center', paddingHorizontal: 14, fontSize: 15, lineHeight: 21 }}><T kind="bold" color={QUIET} style={{ fontSize: 15 }}>{t('Kiêng: ', 'Doesn’t eat: ')}</T>{avoid}</T>}
        {!editing && <Facts person={p} rate={showUp(p)} />}
        {!editing && alwaysThere(p) && <View style={{ alignItems: 'center' }}><Always /></View>}
      </View>
    </Pass>
  )
}

/** Everything a host gets to see before saying yes: the pass, then their badges and answers. */
export function PersonCard({ person: p, leave, from, onAnswer }: { person: Person; /** Closes whatever this is in, before another page opens. */ leave: () => void; /** Opened from your chat with them or the page about the two of you, so there's no need for a way there. */ from?: 'chat' | 'bond'; /** Your own profile: opens the prompts, to answer one that's missing. */ onAnswer?: () => void }) {
  const { t, me } = useStore()
  // Let the sheet slide away first: iPhones won't open a page over one that's closing.
  const then = (go: () => void) => (leave(), setTimeout(go, 400))
  const got = stickers.filter((x) => p.stickers[x])
  return (
    <Stagger style={{ gap: 12 }}>
      <View style={{ paddingTop: 14 }}>
        <ProfilePass person={p} />
      </View>
      {me?.friends.some((f) => f.id === p.id) && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {from !== 'chat' && <Btn icon={<ChatCircleDotsIcon size={20} color={c.white} weight="fill" />} label={t('Nhắn tin', 'Message')} onPress={() => then(() => router.push(`/friend/${p.id}`))} style={{ flex: 1, minHeight: 50, paddingHorizontal: 8 }} />}
          {from !== 'bond' && <Btn tone="white" label={t('Xem tình bạn', 'Friendship')} onPress={() => then(() => router.push(`/bond/${p.id}`))} style={{ flex: 1, minHeight: 50, paddingHorizontal: 8 }} />}
        </View>
      )}
      <TheirPosts key={`posts${p.id}`} person={p} onOpen={(q, city) => then(() => searchFor(q, 'recent', city))} />
      <BadgesEarned key={p.id} person={p} />
      {/* Under the same headings as when they were written, one answer each. On your own, a topic you haven't answered waits for you; on anyone else's it isn't there. */}
      {promptGroups.map(([topic], i) => {
        const x = p.prompts.find((y) => topicOf(y.q) === i)
        if (!x && !onAnswer) return null
        return (
          <View key={topic[0]} style={{ gap: 8, paddingTop: 10 }}>
            <T kind="title" accessibilityRole="header" style={{ fontSize: 19, lineHeight: 28 }}>{t(...topic)}</T>
            {x ? <Prompt q={t(...prompts[x.q])} a={x.a} /> : (
              <Pressable onPress={onAnswer} accessibilityRole="button" accessibilityLabel={`${t(...topic)}: ${t('Chưa trả lời', 'Not answered yet')}`} style={({ pressed }) => [s.unsaid, pressed && { opacity: 0.7 }]}>
                <T kind="bold" color={c.soft} style={{ flex: 1 }}>{t('Chưa trả lời', 'Not answered yet')}</T>
                <T kind="bold">{t('Trả lời', 'Answer')}</T>
              </Pressable>
            )}
          </View>
        )
      })}
      {got.length > 0 && (
        <View style={s.prompt}>
          <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{t('Sticker cả bàn tặng', 'Stickers from tables')}</T>
          <View style={s.wrap}>
            {got.map((x) => (
              <View key={x} style={s.sticker}>
                <Pic art={stickerArt[x]} size={34} />
                <T kind="bold" style={{ fontSize: 14 }}>{`${t(...stickerName[x])} ×${p.stickers[x]}`}</T>
              </View>
            ))}
          </View>
        </View>
      )}
    </Stagger>
  )
}

/** One question and its answer, set big on a plain white card. */
const Prompt = ({ q, a }: { q: string; a: string }) => (
  <View style={s.prompt}>
    <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{q}</T>
    <T kind="title" style={{ fontSize: 25, lineHeight: 36 }}>{a}</T>
  </View>
)

/** Meals, turning up, and giving up seats late: the numbers a host checks first. */
function Facts({ person: p, rate }: { person: Person; rate: number | null }) {
  const { t } = useStore()
  return (
    <View style={s.facts}>
      <Fact big={String(p.meals)} small={t('bữa đã ăn', p.meals === 1 ? 'meal eaten' : 'meals eaten')} />
      <Fact big={rate === null ? '–' : `${rate}%`} small={t('có mặt đúng hẹn', 'showed up')} warn={rate !== null && rate < 85} />
      <Fact big={String(p.lateCancels)} small={t('lần huỷ sát giờ', 'late cancels')} warn={p.lateCancels > 1} />
    </View>
  )
}
const Fact = ({ big, small, warn }: { big: string; small: string; warn?: boolean }) => (
  <View style={s.fact}>
    <T kind="title" color={warn ? '#C42A1C' : INK} style={{ fontSize: 22, lineHeight: 30 }}>{big}</T>
    <T kind="small" color={QUIET} style={{ textAlign: 'center', fontSize: 13, lineHeight: 17 }}>{small}</T>
  </View>
)

/** The perk of the "Always there" badge: hosts see it next to a request. */
function Always() {
  const { t } = useStore()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <SealCheckIcon size={17} color={c.good} weight="fill" />
      <T kind="bold" color={c.good} style={{ fontSize: 13.5 }}>{t('Luôn có mặt', 'Always shows up')}</T>
    </View>
  )
}

/**
 * Everyone at a table, whoever hosts on a narrow side to the left, their guests on the wider side to the right.
 * Up to three guests share a line; four sit two and two, and so do more than one friend, whose labels need the room.
 * Face, name and @ only. A tap opens the rest.
 */
export function Seated({ people, host, onPerson }: { people: Person[]; host: string; onPerson: (p: Person) => void }) {
  const { t, me } = useStore()
  const isFriend = (p?: Person) => !!p && p.id !== me?.id && !!me?.friends.some((f) => f.id === p.id)
  const hosting = people.filter((p) => p.id === host)
  const guests = people.filter((p) => p.id !== host)
  // The line for "Food friend" is there for a whole row or not at all, so the names in it stay level.
  // The host sits level with the first line of guests.
  const across = guests.length === 4 || (guests.length > 2 && guests.filter(isFriend).length > 1) ? 2 : Math.min(3, guests.length)
  const top = [...hosting, ...guests.slice(0, across)].some(isFriend)
  const one = (p: Person, width: `${number}%`, friends: boolean) => (
    <Pressable key={p.id} onPress={() => onPerson(p)} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${p.name}`, `See ${p.name}’s profile`)} style={({ pressed }) => [s.seated, { width }, pressed && { opacity: 0.7 }]}>
      <View style={{ height: 80, justifyContent: 'center' }}><Face person={p} size={wornBy(p) ? 60 : 54} /></View>
      {friends && <View style={{ minHeight: 20, flexDirection: 'row', marginHorizontal: -10 }}><FriendMark id={p.id} badge tight /></View>}
      <T kind="bold" numberOfLines={1}>{p.name}</T>
      {p.username ? <T kind="small" color={c.soft} numberOfLines={1}>@{p.username}</T> : null}
    </Pressable>
  )
  return (
    <View style={{ flexDirection: 'row', marginHorizontal: -10 }}>
      <View style={s.side}>
        <View style={s.tag}><T kind="bold" color={INK} maxFontSizeMultiplier={1.2} style={{ fontSize: 12, lineHeight: 16 }}>{t('Chủ bàn', 'Host')}</T></View>
        {hosting.map((p) => one(p, '100%', top))}
      </View>
      <View style={{ width: 1.5, backgroundColor: c.line }} />
      <View style={[s.side, { flex: 2.5 }]}>
        <View style={[s.tag, { backgroundColor: c.well }]}><T kind="bold" color={c.soft} maxFontSizeMultiplier={1.2} style={{ fontSize: 12, lineHeight: 16 }}>{t('Khách', guests.length === 1 ? 'Guest' : 'Guests')}</T></View>
        {guests.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 14, alignSelf: 'stretch' }}>
            {guests.map((p, i) => one(p, `${100 / across}%`, i < across ? top : guests.slice(i - (i % across), i - (i % across) + across).some(isFriend)))}
          </View>
        ) : (
          <View style={{ flex: 1, justifyContent: 'center' }}><T kind="small" color={c.soft}>{t('Chưa có ai', 'Nobody yet')}</T></View>
        )}
      </View>
    </View>
  )
}

/** One line on someone, for lists: enough to decide whether to look closer. */
export function PersonGlance({ person: p, note, asking, tag, onPress }: { person: Person; note?: string; /** A yellow label over their name. */ tag?: string; /** They're asking for a stool, so say if they always turn up. */ asking?: boolean; onPress?: () => void }) {
  const { t, lang } = useStore()
  const rate = showUp(p)
  const friend = useIsFriend(p.id)
  const facts = [
    gen(p.birthYear, lang),
    speaksOf(p).map((l) => l.toUpperCase()).join('/'),
    rate === null ? t('mới', 'new') : t(`${p.meals} bữa · ${rate}% có mặt`, `${p.meals} ${p.meals === 1 ? 'meal' : 'meals'} · ${rate}% showed up`),
  ].filter(Boolean)
  // Too long for one line, it breaks between facts and never inside one.
  const line = facts.join(' · ').split(' · ').map((x) => x.replaceAll(' ', '\u00A0')).join(' · ')
  const inside = (
    <>
      <View style={wornBy(p) && { marginLeft: 6, marginRight: 8 }}><Face person={p} size={wornBy(p) ? 60 : 54} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        {/* What they are to this table and to you, together over the name, so the name and @ keep a line of their own. */}
        {(tag || friend) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            {tag && <View style={s.tag}><T kind="bold" color={INK} maxFontSizeMultiplier={1.2} style={{ fontSize: 12, lineHeight: 16 }}>{tag}</T></View>}
            <FriendMark id={p.id} badge />
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T kind="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</T>
          {p.username ? <T kind="small" color={c.soft} numberOfLines={1} style={{ flexShrink: 1 }}>@{p.username}</T> : null}
        </View>
        <T kind="small" color={rate !== null && rate < 85 ? c.danger : c.soft} numberOfLines={2}>{line}</T>
        <BadgeLine pins={p.pins} />
        {asking && alwaysThere(p) && <Always />}
        {!!note && <T numberOfLines={3}>{note}</T>}
      </View>
    </>
  )
  // Only a glance that opens something is a button.
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${p.name}`, `See ${p.name}’s profile`)} style={s.glance}>{inside}</Pressable>
  ) : (
    <View style={s.glance}>{inside}</View>
  )
}

const s = sheet(() => ({
  street: { borderTopLeftRadius: 15, borderTopRightRadius: 15, borderBottomWidth: 2.6, borderColor: INK, overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 12 },
  basics: { flexGrow: 0, backgroundColor: '#E8EDFB', borderRadius: 14, marginHorizontal: 12 },
  basicsRow: { alignItems: 'center', paddingHorizontal: 14, minHeight: 50 },
  basic: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  taste: { flex: 1, alignItems: 'center', gap: 4, backgroundColor: '#E8EDFB', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 4 },
  alone: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: 4 },
  rule: { width: 1.5, height: 22, backgroundColor: '#B4BCD6', marginHorizontal: 13 },
  facts: { flexDirection: 'row', marginHorizontal: 14, borderTopWidth: 2, borderStyle: 'dashed', borderColor: '#B4BCD6', paddingTop: 10 },
  fact: { flex: 1, paddingHorizontal: 4, alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  prompt: { backgroundColor: c.white, borderRadius: 26, padding: 22, gap: 10 },
  unsaid: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, borderRadius: 26, borderWidth: 2, borderStyle: 'dashed', borderColor: c.soft, backgroundColor: c.white, paddingHorizontal: 22 },
  sticker: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.well, borderRadius: 14, paddingVertical: 5, paddingLeft: 7, paddingRight: 12 },
  seated: { alignItems: 'center', paddingHorizontal: 1, gap: 2 },
  side: { flex: 1, alignItems: 'center', gap: 6 },
  tag: { backgroundColor: '#FFD65C', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 2 },
  glance: { flexDirection: 'row', alignItems: 'center', gap: 12 },
}))
