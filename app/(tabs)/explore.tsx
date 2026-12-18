import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, RefreshControl, View } from 'react-native'
import type { FlatList } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { MEAL, STORY_POST, endOf } from '../../shared/core'
import type { StoryView } from '../../shared/core'
import { extra } from '../../src/art'
import { CameraIcon, MagnifyingGlassIcon } from '../../src/icons'
import { usePhotoUrls } from '../../src/photos'
import { useData, useDo, usePull, useStore } from '../../src/store'
import { Head, useScrolled } from '../../src/Head'
import { useTop } from '../../src/top'
import { c, sheet } from '../../src/theme'
import { Bone } from '../../src/motion'
import { Btn, Chip, Chips, Field, Pic, Round, Sheet, Stuck, T } from '../../src/ui'
import { when } from '../../src/when'
import { StoryRow, StoryViewer, groupStories, useSeen } from '../../src/Stories'
import { Face, Post, userOf } from '../../src/Post'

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
        style={{ backgroundColor: c.white }}
        contentContainerStyle={{ paddingTop: top + 12, paddingBottom: 24, flexGrow: 1, maxWidth: 620, width: '100%', alignSelf: 'center' }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 16, gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: c.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <T kind="big">{t('Ăn gì tuần này', 'Eaten this week')}</T>
                <T color={c.soft}>{t(`Ảnh thật từ những bàn ở ${me!.city}`, `Real photos from tables in ${me!.city}`)}</T>
              </View>
              <Round label={t('Tìm kiếm', 'Search')} onPress={() => router.push('/search')}><MagnifyingGlassIcon size={22} color={c.ink} weight="bold" /></Round>
            </View>
            <StoryRow
              groups={live}
              seen={seen}
              canAdd={postable.length > 0}
              onAdd={add}
              onOpen={(i) => (setGroups(live), setWatching(i))}
            />
            <Pressable onPress={add} accessibilityRole="button" accessibilityLabel={t('Đăng ảnh bữa ăn của bạn', 'Post a photo of your meal')} style={s.compose}>
              <Face person={me!} size={36} />
              <View style={{ flex: 1 }}>
                <T kind="bold">{userOf(me!)}</T>
                <T color={c.soft} numberOfLines={1}>{postable.length ? t('Bữa vừa rồi thế nào? Thêm #món nhé', 'How was the meal? Add a #dish') : t('Ăn chung một bữa để đăng ảnh', 'Share a meal to post a photo')}</T>
              </View>
              <View style={[s.postBtn, !postable.length && { opacity: 0.45 }]}>
                <CameraIcon size={16} color={c.ink} weight="bold" />
                <T kind="bold" style={{ fontSize: 14 }}>{t('Đăng', 'Post')}</T>
              </View>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => <Post story={item} url={urls[item.photo]} onMenu={() => setMenu(item)} />}
        ListEmptyComponent={
          !data ? (problem ? <Stuck problem={problem} /> : <View style={{ gap: 16, padding: 16 }}><Bone style={{ height: 420 }} /><Bone style={{ height: 420 }} /></View>) : <View style={s.empty}>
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
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  compose: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  postBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: c.line },
}))
