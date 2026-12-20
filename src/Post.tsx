import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useRef } from 'react'
import { Pressable, Share, StyleSheet, View } from 'react-native'
import type { StyleProp, TextStyle } from 'react-native'
import { handle, hashtags } from '../shared/core'
import type { Dish, Person, Reaction, StoryView } from '../shared/core'
import { buzz } from './AskSheet'
import { dishArt, mascotArt } from './art'
import { CaretRightIcon, ChatCircleIcon, DotsThreeIcon, MapPinIcon, PaperPlaneTiltIcon } from './icons'
import { ReactButtons, ReactionChips } from './Reactions'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Pic, T } from './ui'
import { ago, when } from './when'
import { dishName } from './words'

/** Someone's @username. Older servers may not send one, so fall back to the name. */
export const userOf = (p: Pick<Person, 'name'> & { username?: string }) => p.username || handle(p.name)

/** A round mascot face, the avatar of a post or reply. */
export const Face = ({ person, size = 40 }: { person: Pick<Person, 'mascot' | 'color'>; size?: number }) => (
  <View style={[s.face, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.stool[person.color] }]}>
    <Pic art={mascotArt[person.mascot]} size={size * 0.8} still />
  </View>
)

/** Opens search for a #tag or an @name, Threads style. */
export const searchFor = (q: string, tab?: 'recent') => router.push({ pathname: '/search', params: { q, ...(tab ? { tab } : {}) } })

/** Text with @mentions and #hashtags in blue, each opening search, Threads style. */
export function Mentions({ text, style, numberOfLines }: { text: string; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  const parts = text.split(/(@[A-Za-z0-9._]*[A-Za-z0-9_]|#[^\s!-/:-@[-^`{-~]+)/gu)
  return (
    <T style={style} numberOfLines={numberOfLines}>
      {parts.map((p, i) => (/^[@#]./u.test(p) ? <T key={i} color={c.link} onPress={() => searchFor(p.toLowerCase())} suppressHighlighting={false}>{p}</T> : p))}
    </T>
  )
}

/** A post's topic, shown as a pill by the name: its first #hashtag, or else the dish. */
export const topicOf = (x: StoryView, t: (vi: string, en: string) => string) => {
  const tag = hashtags(x.caption)[0]
  return tag ? { label: tag, q: `#${tag}` } : { label: t(...dishName[x.table.dish]), q: t(...dishName[x.table.dish]).toLowerCase() }
}

/** The phone's own share sheet, with who and what. */
export const sharePost = (x: StoryView, t: (vi: string, en: string) => string) => Share.share({ message: t(`${userOf(x.author)} trên Scooch: ${x.caption || x.table.title}`, `${userOf(x.author)} on Scooch: ${x.caption || x.table.title}`) }).catch(() => {})

/**
 * A post laid out the way Threads does it: the face on the left with a line
 * running down to the replies; the @name, a topic pill and the time on top;
 * the words, the photo and what people left on it; then like, react, reply and
 * share. The face and the name open their profile.
 */
export function Post({ story: x, url, onMenu, onPerson, open = true, line }: { story: StoryView; url?: string; onMenu: () => void; /** Show whose profile this is. */ onPerson: (p: Person) => void; open?: boolean; line?: boolean }) {
  const { t, lang, call } = useStore()
  const { go } = useDo()
  const last = useRef(0)
  const react = (r: Reaction | null) => void go(() => call('react', { story: x.id, reaction: r }))
  // Double tap the photo to like it, like everywhere else.
  const tap = () => {
    const now = Date.now()
    if (now - last.current < 300 && !x.mine) (buzz(), react('love'))
    else if (open) setTimeout(() => Date.now() - last.current >= 300 && router.push(`/thread/${x.id}`), 320)
    last.current = now
  }
  const toThread = open ? () => router.push(`/thread/${x.id}`) : undefined
  const share = () => sharePost(x, t)
  const dish = x.photo.startsWith('dish:') ? (x.photo.slice(5) as Dish) : null
  const replies = x.replies ?? 0
  const topic = topicOf(x, t)
  return (
    <View style={s.post}>
      <View style={s.side}>
        <Pressable onPress={() => onPerson(x.author)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${x.author.name}`, `See ${x.author.name}’s profile`)}><Face person={x.author} size={36} /></Pressable>
        {(line ?? replies > 0) && <View style={s.thread} />}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={s.top}>
          <Pressable onPress={() => onPerson(x.author)} hitSlop={6} style={{ flexShrink: 1 }}><T kind="bold" numberOfLines={1}>{userOf(x.author)}</T></Pressable>
          <CaretRightIcon size={12} color={c.soft} weight="bold" />
          <Pressable onPress={() => searchFor(topic.q)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t(`Chủ đề ${topic.label}`, `Topic ${topic.label}`)} style={{ flexShrink: 1 }}>
            <T numberOfLines={1} color={c.soft}>{topic.label}</T>
          </Pressable>
          <T color={c.soft} style={{ flexShrink: 0, marginLeft: 4, opacity: 0.8 }}>{ago(x.at, lang)}</T>
          <View style={{ flex: 1 }} />
          <Pressable onPress={onMenu} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Tuỳ chọn', 'Options')}><DotsThreeIcon size={22} color={c.soft} weight="bold" /></Pressable>
        </View>
        {x.caption ? <Mentions text={x.caption} /> : null}
        <Pressable onPress={() => router.push(`/table/${x.table.id}`)} hitSlop={4} style={s.place}>
          <MapPinIcon size={13} color={c.soft} weight="fill" />
          <T kind="small" color={c.soft} numberOfLines={1} style={{ flexShrink: 1 }}>{`${x.table.title} · ${x.table.area}`}</T>
        </Pressable>
        <Pressable onPress={tap} accessibilityLabel={x.caption || x.table.title} style={{ marginTop: 4 }}>
          {dish ? (
            <View style={[s.photo, { aspectRatio: 4 / 5, backgroundColor: c.ground[dish] }]}><Pic art={dishArt[dish]} size={170} /></View>
          ) : (
            <Image source={url ? { uri: url, cacheKey: x.photo } : undefined} style={[s.photo, { aspectRatio: 4 / 5, backgroundColor: c.line }]} contentFit="cover" transition={150} />
          )}
        </Pressable>
        <ReactionChips counts={x.reactions} mine={x.mine} onReact={react} />
        <View style={s.acts}>
          <ReactButtons mine={x.mine} counts={x.reactions} onReact={react} />
          {open && (
            <Pressable onPress={toThread} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('Trả lời', 'Reply')} style={s.act}>
              <ChatCircleIcon size={22} color={c.ink} />
              {replies > 0 && <T kind="small" color={c.ink}>{replies}</T>}
            </Pressable>
          )}
          <Pressable onPress={share} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('Chia sẻ', 'Share')} style={s.act}>
            <PaperPlaneTiltIcon size={21} color={c.ink} />
          </Pressable>
        </View>
        {x.next && (
          <Pressable onPress={() => router.push(`/table/${x.next!.id}`)} accessibilityRole="button" style={s.next}>
            <T kind="small" color={c.soft}>{t('Bàn tiếp theo của chủ bàn này', 'This host’s next table')}</T>
            <T kind="bold" numberOfLines={1}>{`${x.next.title} · ${when(x.next.at, lang)} →`}</T>
          </Pressable>
        )}
      </View>
    </View>
  )
}

const s = sheet(() => ({
  post: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  side: { alignItems: 'center', width: 36 },
  thread: { flex: 1, width: 2, backgroundColor: c.line, marginTop: 8, borderRadius: 1 },
  face: { alignItems: 'center', justifyContent: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 22 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  photo: { width: '100%', borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  acts: { flexDirection: 'row', alignItems: 'center', zIndex: 5, gap: 2, marginLeft: -8, marginTop: 2 },
  act: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 38, paddingHorizontal: 8, borderRadius: 19 },
  next: { padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.line, gap: 2, marginTop: 4 },
}))
