import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { RefreshControl, View } from 'react-native'
import type { FlatList } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { STORY_MAX, endOf } from '../../shared/core'
import type { Person, StoryView } from '../../shared/core'
import { extra } from '../../src/art'
import { MagnifyingGlassIcon } from '../../src/icons'
import { usePhotoUrls } from '../../src/photos'
import { useData, usePull, useStore } from '../../src/store'
import { Head, useScrolled } from '../../src/Head'
import { useTop } from '../../src/top'
import { c, sheet } from '../../src/theme'
import { Bone } from '../../src/motion'
import { Btn, Pic, Round, Stuck, T } from '../../src/ui'
import { StoryRow, StoryViewer, groupStories, onlyPosts, onlyStories, useSeen } from '../../src/Stories'
import { PersonSheet } from '../../src/PersonSheet'
import { StoryMenu } from '../../src/PostMenu'
import { Post } from '../../src/Post'

/** What people ate this week, posted by people who were at the table. */
export default function Explore() {
  const { me, t } = useStore()
  const { top } = useSafeAreaInsets()
  const { y, onScroll } = useScrolled()
  const list = useTop<FlatList<StoryView>>('explore')
  const { data, problem } = useData('stories', { city: me!.city })
  const urls = usePhotoUrls(data?.map((x) => x.photo) ?? [])
  const [menu, setMenu] = useState<StoryView | null>(null)
  const [person, setPerson] = useState<Person | null>(null)
  const [watching, setWatching] = useState<number | null>(null)
  const { seen, mark } = useSeen()
  const { pulling, pull } = usePull()
  // Grouped once when the viewer opens, so the order doesn't shift while you watch.
  const [groups, setGroups] = useState(() => groupStories([], seen))
  const feed = onlyPosts(data).sort((a, b) => b.at - a.at)
  const stories = onlyStories(data)
  const live = groupStories(stories, seen)
  // Sitting at a table right now: your own story is the first face in the row.
  const { data: tables } = useData('tables', { city: me!.city })
  const now = Date.now()
  const eating = tables?.mine.find((x) => !x.over && x.at <= now && now < endOf(x) && x.people.some((p) => p.id === me!.id))
  const canTell = !!eating && stories.filter((x) => x.author.id === me!.id && x.table.id === eating.id).length < STORY_MAX
  // A notification about someone's story opens it.
  const { story } = useLocalSearchParams<{ story?: string }>()
  useEffect(() => {
    if (!story || !data) return
    const i = live.findIndex((g) => g.stories.some((x) => x.id === story))
    if (i >= 0) (setGroups(live), setWatching(i))
    router.setParams({ story: undefined })
  }, [story, !data]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ flex: 1 }}>
      <Animated.FlatList
        ref={list}
        data={feed}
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
            {(live.length > 0 || canTell) && <StoryRow groups={live} seen={seen} canAdd={canTell} onAdd={canTell ? () => router.push(`/post/${eating!.id}?as=story`) : undefined} onOpen={(i) => (setGroups(live), setWatching(i))} />}
          </View>
        }
        renderItem={({ item }) => <Post story={item} url={urls[item.photo]} onMenu={() => setMenu(item)} onPerson={setPerson} />}
        ListEmptyComponent={
          !data ? (problem ? <Stuck problem={problem} /> : <View style={{ gap: 16, padding: 16 }}><Bone style={{ height: 420 }} /><Bone style={{ height: 420 }} /></View>) : <View style={s.empty}>
            <Pic art={extra.party} size={96} />
            <T kind="title" style={{ textAlign: 'center' }}>{t('Chưa có ảnh nào tuần này', 'No photos this week yet')}</T>
            <T color={c.soft} style={{ textAlign: 'center' }}>{t('Ảnh được đăng từ bàn ăn, khi bữa ăn đã bắt đầu.', 'Photos are posted from the table, once the meal has started.')}</T>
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
        onMenu={(x) => setTimeout(() => setMenu(x), 400)}
        onPerson={(p) => setTimeout(() => setPerson(p), 400)}
      />
      <PersonSheet person={person} onClose={() => setPerson(null)} />
      <StoryMenu story={menu} onClose={() => setMenu(null)} />
    </View>
  )
}

const s = sheet(() => ({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
}))
