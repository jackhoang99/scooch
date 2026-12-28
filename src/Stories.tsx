import AsyncStorage from '@react-native-async-storage/async-storage'
import { Image } from 'expo-image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Animated, Dimensions, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DishPic } from './DishPic'
import { reactions } from '../shared/core'
import type { Dish, Person, Reaction, StoryView } from '../shared/core'
import { buzz } from './AskSheet'
import { mascotArt } from './art'
import { Face, wornBy } from './Face'
import { FriendMark } from './FriendMark'
import { LockSimpleIcon, PlusIcon, XIcon } from './icons'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Pic, T } from './ui'
import { ago } from './when'
import { Toast } from './Toast'
import { dishName, reactionEmoji } from './words'
import { useFrame } from './frame'
import { Pop, Press } from './motion'

/** One person's stories, oldest first, the way they happened. */
export type Group = { author: Person; stories: StoryView[] }

const SHOW = 5000
/** Deep enough for white words on it. */
const NEW = '#D9301F'
const SEEN = 'scooch-seen-stories'

/** Stories apart from posts, which only belong in the feed. */
export const onlyStories = (list: StoryView[] = []) => list.filter((x) => x.kind === 'story')
export const onlyPosts = (list: StoryView[] = []) => list.filter((x) => x.kind !== 'story')

/** Stories grouped by who posted them: people with something you haven't seen come first. */
export function groupStories(list: StoryView[], seen: Set<string>): Group[] {
  const by = new Map<string, Group>()
  for (const x of list) {
    const g = by.get(x.author.id) ?? { author: x.author, stories: [] }
    g.stories.unshift(x)
    by.set(x.author.id, g)
  }
  const fresh = (g: Group) => g.stories.some((x) => !seen.has(x.id))
  return [...by.values()].sort((a, b) => Number(fresh(b)) - Number(fresh(a)))
}

/** Which stories this phone has already watched. Kept on the phone only. */
export function useSeen() {
  const [seen, setSeen] = useState<Set<string>>(new Set())
  useEffect(() => {
    void AsyncStorage.getItem(SEEN).then((v) => v && setSeen(new Set(JSON.parse(v) as string[])))
  }, [])
  const mark = useCallback((id: string) => {
    setSeen((old) => {
      if (old.has(id)) return old
      const next = new Set(old).add(id)
      // A week of stories is plenty to remember.
      void AsyncStorage.setItem(SEEN, JSON.stringify([...next].slice(-300)))
      return next
    })
  }, [])
  return { seen, mark }
}

/** A face inside its story ring, in the frame they're wearing. */
const RowFace = ({ person: p }: { person: Pick<Person, 'mascot' | 'color' | 'pins' | 'tasted'> }) =>
  wornBy(p) ? <View style={s.face}><Face person={p} size={50} /></View> : <View style={[s.face, { backgroundColor: c.stool[p.color] }]}><Pic art={mascotArt[p.mascot]} size={46} /></View>

/** The row of faces at the top of Explore. */
export function StoryRow({ groups, seen, onOpen, onAdd, canAdd, opens, hint }: { /** A line beside your own face, while nobody has a story up. */ hint?: string; /** When posting opens, shown while it's locked. */ opens?: string; groups: Group[]; seen: Set<string>; onOpen: (i: number) => void; /** Posting from a live table. Left out where you can only look. */ onAdd?: () => void; canAdd?: boolean }) {
  const { me, t } = useStore()
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
      {onAdd && (
        <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel={canAdd ? t('Thêm vào tin của bạn', 'Add to your story') : t('Chưa đăng tin được', 'Your story is locked') + (opens ? `. ${opens}` : '')} style={s.bubble}>
          <View style={[s.ring, canAdd ? { borderColor: c.ink } : { borderColor: c.soft, borderStyle: 'dashed' }]}>
            <View style={!canAdd && { opacity: 0.4 }}><RowFace person={me!} /></View>
            <View style={[s.plus, !canAdd && { backgroundColor: c.soft }]}>{canAdd ? <PlusIcon size={14} color={c.white} weight="bold" /> : <LockSimpleIcon size={13} color={c.white} weight="fill" />}</View>
          </View>
          <T kind="small" numberOfLines={1} color={canAdd ? c.ink : c.soft} style={s.name}>{(!canAdd && opens) || t('Tin của bạn', 'Your story')}</T>
        </Pressable>
      )}
      {hint && <T color={c.soft} style={{ width: 210, alignSelf: 'center', marginBottom: 20 }}>{hint}</T>}
      {groups.map((g, i) => {
        // Your own is never news to you.
        const fresh = g.author.id !== me?.id && g.stories.some((x) => !seen.has(x.id))
        return (
          <Pressable key={g.author.id} onPress={() => onOpen(i)} accessibilityRole="button" accessibilityLabel={`${g.author.name}${fresh ? t(', có tin mới', ', new') : t(', đã xem', ', seen')}`} style={s.bubble}>
            {/* New: a red ring and the word. Watched: no ring, and faded back. */}
            <View style={[s.ring, { borderColor: fresh ? NEW : 'transparent' }]}>
              <View style={!fresh && { opacity: 0.5 }}><RowFace person={g.author} /></View>
              {fresh && <View style={s.new}><T kind="bold" color="#FFFFFF" maxFontSizeMultiplier={1.1} style={{ fontSize: 11.5, lineHeight: 15 }}>{t('Mới', 'New')}</T></View>}
            </View>
            <View style={s.who}>
              <T kind={fresh ? 'bold' : 'small'} numberOfLines={1} color={fresh ? c.ink : c.soft} style={[s.name, { flexShrink: 1 }, fresh && { fontSize: 13.5, lineHeight: 19 }]}>{g.author.name}</T>
              <FriendMark id={g.author.id} />
            </View>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

/** Full screen, one photo at a time: tap the right side for the next, the left to go back, hold to pause. */
export function StoryViewer({ groups, start, urls, seen, onSeen, onClose, onMenu, onPerson }: {
  groups: Group[]
  seen: Set<string>
  start: number | null
  urls: Record<string, string>
  onSeen: (id: string) => void
  onClose: () => void
  onMenu: (x: StoryView) => void
  onPerson: (p: Person) => void
}) {
  const { t, lang, call } = useStore()
  const { go } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { width } = useFrame()
  // Opening a person starts at their first story you haven't seen. The viewer is remounted for each opening.
  const [at, setAt] = useState<[number, number]>(() => (start !== null && groups[start] ? [start, Math.max(0, groups[start].stories.findIndex((y) => !seen.has(y.id)))] : [0, 0]))
  const progress = useRef(new Animated.Value(0)).current
  // Which story is on, as a number the bars can follow: every bar reads its own slice of "story + progress",
  // so the ones behind are always full and the ones ahead always empty, with nothing switching between animated and fixed.
  const base = useRef(new Animated.Value(at[1])).current
  const position = useRef(Animated.add(base, progress)).current
  const held = useRef(0)
  const open = start !== null
  const group = open ? groups[at[0]] : undefined
  const x = group?.stories[at[1]]

  const next = () => {
    const [g, i] = at
    if (groups[g] && i + 1 < groups[g].stories.length) setAt([g, i + 1])
    else if (g + 1 < groups.length) setAt([g + 1, 0])
    else onClose()
  }
  // The timer outlives a redraw, so it reaches the current `next` through this.
  const onward = useRef(next)
  onward.current = next
  const back = () => setAt(([g, i]) => (i > 0 ? [g, i - 1] : g > 0 ? [g - 1, groups[g - 1].stories.length - 1] : [g, 0]))

  const run = useCallback(
    (from: number) => {
      Animated.timing(progress, { toValue: 1, duration: SHOW * (1 - from), easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => finished && onward.current())
    },
    [progress],
  )
  useEffect(() => {
    if (!x) return
    onSeen(x.id)
    progress.setValue(0)
    base.setValue(at[1])
    run(0)
    return () => progress.stopAnimation()
  }, [x?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // A quick tap moves on; holding pauses until you let go.
  const pressIn = () => {
    held.current = Date.now()
    progress.stopAnimation()
  }
  const pressOut = (pageX: number) => {
    // Measured from the story's own left edge: on the web it sits centred in a wider page.
    const side = pageX - (Dimensions.get('window').width - w) / 2
    if (Date.now() - held.current < 220) return side < w / 3 ? back() : next()
    progress.stopAnimation((v) => run(v))
  }

  const react = (r: Reaction) => {
    if (!x) return
    buzz()
    void go(() => call('react', { story: x.id, reaction: x.mine === r ? null : r }))
  }
  const dish = x?.photo.startsWith('dish:') ? (x.photo.slice(5) as Dish) : null
  const w = Math.min(width, 560)

  return (
    <Modal visible={open && !!x} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {group && x && (
        <View style={[s.screen, { paddingTop: top + 8, paddingBottom: bottom + 10 }]}>
          <View style={{ width: w, flex: 1, alignSelf: 'center' }}>
            <Pressable accessible={false} onPressIn={pressIn} onPressOut={(e) => pressOut(e.nativeEvent?.pageX ?? width)} style={s.stage}>
              {dish ? (
                <View style={[StyleSheet.absoluteFill, s.center, { backgroundColor: c.sky }]}><DishPic dish={dish} size={w * 0.7} live /></View>
              ) : (
                <Image source={urls[x.photo] ? { uri: urls[x.photo], cacheKey: x.photo } : undefined} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />
              )}
              <View style={s.shadeTop} pointerEvents="none" />
              <View style={s.bars} pointerEvents="none">
                {group.stories.map((y, i) => (
                  <View key={y.id} style={s.bar}>
                    {/* Grows from the left by scaling, which runs on the animation thread, rather than by width, which doesn't. */}
                    <Animated.View style={[s.fill, { width: '100%', transformOrigin: 'left', transform: [{ scaleX: position.interpolate({ inputRange: [i, i + 1], outputRange: [0, 1], extrapolate: 'clamp' }) }] }]} />
                  </View>
                ))}
              </View>
              <View style={s.head}>
                <Pressable onPress={() => (onClose(), onPerson(x.author))} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${x.author.name}`, `See ${x.author.name}’s profile`)} style={s.author}>
                  {wornBy(x.author) ? <Face person={x.author} size={38} /> : <View style={[s.small, { backgroundColor: c.stool[x.author.color] }]}><Pic art={mascotArt[x.author.mascot]} size={26} /></View>}
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><T kind="bold" color={'#FFFFFF'} numberOfLines={1} style={{ flexShrink: 1 }}>{x.author.name}</T><FriendMark id={x.author.id} color="#FFFFFF" /><T kind="bold" color={'#FFFFFF'}>{`·  ${ago(x.at, lang)}`}</T></View>
                    <T kind="small" color={'#FFFFFF'} numberOfLines={1} style={{ opacity: 0.85 }}>{`${t(...dishName[x.table.dish])} · ${x.table.title} · ${x.table.area}`}</T>
                  </View>
                </Pressable>
                <Pressable onPress={() => (onClose(), onMenu(x))} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Tuỳ chọn', 'Options')}>
                  <T kind="bold" color={'#FFFFFF'}>•••</T>
                </Pressable>
                <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Đóng', 'Close')}>
                  <XIcon size={24} color={'#FFFFFF'} weight="bold" />
                </Pressable>
              </View>
              {x.caption ? (
                <View style={s.caption} pointerEvents="none">
                  <T kind="bold" color={'#FFFFFF'} style={{ fontSize: 17, lineHeight: 24 }}>{x.caption}</T>
                </View>
              ) : null}
            </Pressable>
            <View style={s.foot}>
              <View style={s.reacts}>
                {reactions.map((r) => (
                  <Press key={r} onPress={() => react(r)} depth={0.85} accessibilityRole="button" accessibilityState={{ selected: x.mine === r }} style={[s.react, x.mine === r && { backgroundColor: '#FFFFFF' }]}>
                    <Pop when={x.mine === r} big={1.6}><T style={{ fontSize: 22 }}>{reactionEmoji[r]}</T></Pop>
                    {(x.reactions[r] ?? 0) > 0 && <T kind="bold" color={x.mine === r ? '#101A3A' : '#FFFFFF'} style={{ fontSize: 13 }}>{x.reactions[r]}</T>}
                  </Press>
                ))}
              </View>
            </View>
          </View>
        </View>
      )}
      {/* Covers everything, so it carries its own. */}
      <Toast />
    </Modal>
  )
}

const s = sheet(() => ({
  row: { gap: 12, paddingHorizontal: 6, paddingVertical: 4 },
  bubble: { width: 74, alignItems: 'center', gap: 8 },
  ring: { width: 74, height: 74, borderRadius: 26, borderWidth: 3, padding: 3 },
  face: { width: 62, height: 62, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  plus: { position: 'absolute', right: -2, bottom: -2, width: 24, height: 24, borderRadius: 12, backgroundColor: c.ink, borderWidth: 2, borderColor: c.white, alignItems: 'center', justifyContent: 'center' },
  new: { position: 'absolute', bottom: -10, alignSelf: 'center', backgroundColor: NEW, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 1, borderWidth: 2, borderColor: c.paper },
  who: { flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: 78 },
  name: { maxWidth: 74, textAlign: 'center' },
  screen: { flex: 1, backgroundColor: '#05070F' },
  stage: { flex: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: '#1B2340' },
  center: { alignItems: 'center', justifyContent: 'center' },
  shadeTop: { position: 'absolute', left: 0, right: 0, top: 0, height: 130, backgroundColor: 'rgba(5,7,15,0.35)' },
  bars: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  fill: { height: 3, backgroundColor: '#FFFFFF' },
  head: { position: 'absolute', top: 24, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  author: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  small: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingTop: 40, backgroundColor: 'rgba(5,7,15,0.4)' },
  foot: { gap: 10, paddingTop: 12, paddingHorizontal: 4 },
  reacts: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  react: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 46, paddingHorizontal: 12, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.14)' },
}))
