import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import type { FlatList } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MEAL, STORY_POST, endOf, reactions } from '../../shared/core'
import type { Dish, Reaction, StoryView } from '../../shared/core'
import { buzz } from '../../src/AskSheet'
import { dishArt, extra, mascotArt } from '../../src/art'
import { CameraIcon } from '../../src/icons'
import { usePhotoUrls } from '../../src/photos'
import { useData, useDo, usePull, useStore } from '../../src/store'
import { Head, useScrolled } from '../../src/Head'
import { useTop } from '../../src/top'
import { c, sheet } from '../../src/theme'
import { Bone } from '../../src/motion'
import { Btn, Chip, Chips, Field, Pic, Sheet, Stuck, T } from '../../src/ui'
import { ago, when } from '../../src/when'
import { reactionEmoji } from '../../src/words'
import { StoryRow, StoryViewer, groupStories, useSeen } from '../../src/Stories'
import { Image } from 'expo-image'
import { useFrame } from '../../src/frame'

/** What people ate this week, posted by people who were at the table. */
export default function Explore() {
  const { me, t, lang } = useStore()
  const { top } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const list = useTop<FlatList<StoryView>>('explore')
  const { data, problem } = useData('stories', { city: me!.city })
  const urls = usePhotoUrls(data?.map((x) => x.photo) ?? [])
  const [menu, setMenu] = useState<StoryView | null>(null)
  const [posting, setPosting] = useState(false)
  const [watching, setWatching] = useState<number | null>(null)
  const { seen, mark } = useSeen()
  const { pulling, pull } = usePull()
  // Grouped once when the viewer opens, so the order doesn't shift while you watch.
  const [groups, setGroups] = useState(() => groupStories([], seen))
  const live = groupStories(data ?? [], seen)
  const { data: tables } = useData('tables', { city: me!.city })
  // Meals you were at that can still get a photo: from the start until a day after, one each.
  const postable = (tables?.mine ?? []).filter(
    (x) => x.where && Date.now() >= x.at && Date.now() <= endOf(x) + STORY_POST - MEAL && !data?.some((st) => st.author.id === me!.id && st.table.id === x.id),
  )
  const add = () => (postable.length === 1 ? router.push(`/post/${postable[0].id}`) : setPosting(true))
  return (
    <View style={{ flex: 1 }}>
      <Animated.FlatList
        ref={list}
        data={data ?? []}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyExtractor={(x) => x.id}
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={5}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.ink} progressViewOffset={top} />}
        contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 12, paddingBottom: 24, gap: 16, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 6, gap: 10 }}>
            <View style={{ gap: 2 }}>
              <T kind="big">{t('Ăn gì tuần này', 'Eaten this week')}</T>
              <T color={c.soft}>{t(`Ảnh thật từ những bàn ở ${me!.city}`, `Real photos from tables in ${me!.city}`)}</T>
            </View>
            <StoryRow
              groups={live}
              seen={seen}
              canAdd={postable.length > 0}
              onAdd={add}
              onOpen={(i) => (setGroups(live), setWatching(i))}
            />
            {postable.length > 0 && (
              <Btn icon={<CameraIcon size={20} color={c.white} weight="bold" />} label={t('Đăng ảnh bữa ăn của bạn', 'Post a photo of your meal')} onPress={add} />
            )}
          </View>
        }
        renderItem={({ item }) => <Story story={item} url={urls[item.photo]} onMenu={() => setMenu(item)} />}
        ListEmptyComponent={
          !data ? (problem ? <Stuck problem={problem} /> : <View style={{ gap: 16 }}><Bone style={{ height: 420 }} /><Bone style={{ height: 420 }} /></View>) : <View style={s.empty}>
            <Pic art={extra.party} size={96} />
            <T kind="title" style={{ textAlign: 'center' }}>{t('Chưa có ảnh nào tuần này', 'No photos this week yet')}</T>
            <T color={c.soft} style={{ textAlign: 'center' }}>{t('Ăn xong một bàn, bạn sẽ đăng được ảnh ở đây.', 'After a meal, you can post a photo of it here.')}</T>
            <Btn label={t('Tìm một bàn', 'Find a table')} onPress={() => router.navigate('/')} />
          </View>
        }
      />
      <Head y={y} title={t('Ăn gì tuần này', 'Eaten this week')} />
      <StoryViewer
        key={watching ?? 'shut'}
        groups={watching === null ? live : groups.map((g) => ({ ...g, stories: g.stories.map((x) => data?.find((y) => y.id === x.id) ?? x) }))}
        start={watching}
        urls={urls}
        seen={seen}
        onSeen={mark}
        onClose={() => setWatching(null)}
        onMenu={setMenu}
      />
      <StoryMenu story={menu} onClose={() => setMenu(null)} />
      <Sheet open={posting} onClose={() => setPosting(false)}>
        <T kind="title">{postable.length ? t('Ảnh của bữa nào?', 'Which meal?') : t('Ảnh là của những bữa ăn chung', 'Photos come from shared meals')}</T>
        {postable.length ? (
          postable.map((x) => <Btn key={x.id} tone="white" label={`${x.title} · ${when(x.at, lang)}`} onPress={() => {
            setPosting(false)
            // Let this sheet slide away first: iPhones won't open a page over one that's closing.
            setTimeout(() => router.push(`/post/${x.id}`), 400)
          }} />)
        ) : (
          <>
            <T color={c.soft}>{t('Ở đây chỉ có ảnh thật từ những bàn đã ăn, nên ai cũng biết người đăng đã ngồi đó. Từ lúc bắt đầu tới một ngày sau bữa ăn, bạn đăng được một ảnh.', 'Everything here is a real photo from a table that happened, so everyone knows the poster was there. You can post one, from the start of a meal until a day after.')}</T>
            <Btn label={t('Tìm một bàn', 'Find a table')} onPress={() => (setPosting(false), router.navigate('/'))} />
          </>
        )}
      </Sheet>
    </View>
  )
}

function Story({ story: x, url, onMenu }: { story: StoryView; url?: string; onMenu: () => void }) {
  const { t, lang, call } = useStore()
  const { go } = useDo()
  const { width } = useFrame()
  const last = useRef(0)
  const react = (r: Reaction) => {
    buzz()
    void go(() => call('react', { story: x.id, reaction: x.mine === r ? null : r }))
  }
  // Double tap the photo for 😋, like everywhere else.
  const tap = () => {
    const now = Date.now()
    if (now - last.current < 300 && x.mine !== 'yum') react('yum')
    last.current = now
  }
  // Phone width, but never wider than a phone on tablets and the web.
  const w = Math.min(width - 24, 520)
  const dish = x.photo.startsWith('dish:') ? (x.photo.slice(5) as Dish) : null
  return (
    <View style={[s.card, { width: w, alignSelf: 'center' }]}>
      <Pressable onPress={onMenu} onLongPress={onMenu} accessibilityRole="button" accessibilityLabel={t('Tuỳ chọn', 'Options')} style={s.head}>
        <View style={[s.face, { backgroundColor: c.stool[x.author.color] }]}><Pic art={mascotArt[x.author.mascot]} size={32} /></View>
        <View style={{ flex: 1 }}>
          <T kind="bold" numberOfLines={1}>{x.author.name}</T>
          <T kind="small" color={c.soft} numberOfLines={1}>{`${x.table.title} · ${x.table.area} · ${ago(x.at, lang)}`}</T>
        </View>
        <T kind="bold" color={c.soft}>•••</T>
      </Pressable>
      <Pressable onPress={tap} accessibilityLabel={x.caption || x.table.title}>
        {dish ? (
          <View style={[s.photo, { width: w, height: w * 1.1, backgroundColor: c.ground[dish] }]}><Pic art={dishArt[dish]} size={w * 0.55} /></View>
        ) : (
          <Image source={url ? { uri: url, cacheKey: x.photo } : undefined} style={[s.photo, { width: w, height: w * 1.25, backgroundColor: c.line }]} contentFit="cover" transition={150} />
        )}
      </Pressable>
      <View style={s.reacts}>
        {reactions.map((r) => (
          <Pressable key={r} onPress={() => react(r)} accessibilityRole="button" accessibilityState={{ selected: x.mine === r }} style={[s.react, x.mine === r && { backgroundColor: c.ink }]}>
            <T style={{ fontSize: 18 }}>{reactionEmoji[r]}</T>
            {(x.reactions[r] ?? 0) > 0 && <T kind="bold" color={x.mine === r ? c.white : c.ink} style={{ fontSize: 13 }}>{x.reactions[r]}</T>}
          </Pressable>
        ))}
      </View>
      {x.caption ? <T style={{ paddingHorizontal: 14 }}>{x.caption}</T> : null}
      {x.next && (
        <Pressable onPress={() => router.push(`/table/${x.next!.id}`)} accessibilityRole="button" style={s.next}>
          <T kind="small" color={c.soft}>{t('Bàn tiếp theo của chủ bàn này', 'This host’s next table')}</T>
          <T kind="bold" numberOfLines={1}>{`${x.next.title} · ${when(x.next.at, lang)} →`}</T>
        </Pressable>
      )}
    </View>
  )
}

export function StoryMenu({ story: x, onClose }: { story: StoryView | null; onClose: () => void }) {
  const { t, call, me } = useStore()
  const { go, busy } = useDo()
  const [why, setWhy] = useState('')
  const done = () => (setWhy(''), onClose())
  return (
    <Sheet open={!!x} onClose={done}>
      {x && (
        <>
          <T kind="title">{x.table.title}</T>
          {x.canHide && (
            <Btn tone="white" label={x.author.id === me?.id ? t('Gỡ ảnh này', 'Take this photo down') : t('Có mặt mình trong ảnh, gỡ xuống', 'I’m in this, take it down')} disabled={busy} onPress={async () => (await go(() => call('unpost', { story: x.id }))) && done()} />
          )}
          {x.author.id !== me?.id && (
            <>
              <Chips>{[t('Ảnh không phù hợp', 'Inappropriate'), t('Quảng cáo, lừa đảo', 'Ads or scams'), t('Có mặt mình mà không hỏi', 'I’m in it without asking')].map((r) => <Chip key={r} label={r} on={why === r} onPress={() => setWhy(r)} />)}</Chips>
              <Field label={t('Hoặc kể thêm', 'Or tell us more')} value={why} onChangeText={setWhy} maxLength={500} />
              <Btn tone="danger" label={t('Báo cáo ảnh', 'Report photo')} disabled={busy || !why.trim()} onPress={async () => (await go(() => call('reportStory', { story: x.id, why }))) && done()} />
            </>
          )}
        </>
      )}
    </Sheet>
  )
}

const s = sheet(() => ({
  card: { backgroundColor: c.white, borderRadius: 28, overflow: 'hidden', paddingBottom: 14, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 12 },
  face: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  photo: { alignItems: 'center', justifyContent: 'center' },
  reacts: { flexDirection: 'row', gap: 6, paddingHorizontal: 12 },
  react: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40, paddingHorizontal: 10, borderRadius: 14, backgroundColor: c.well },
  next: { marginHorizontal: 12, padding: 12, borderRadius: 16, borderWidth: 2, borderColor: c.line, gap: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
}))
