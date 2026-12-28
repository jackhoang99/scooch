import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { FlatList, Pressable, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Dish, Person, StoryView } from '../shared/core'
import type { City } from '../shared/places'
import { FriendMark } from '../src/FriendMark'
import { ArrowLeftIcon, MagnifyingGlassIcon, XIcon } from '../src/icons'
import { Bone } from '../src/motion'
import { PersonSheet } from '../src/PersonSheet'
import { usePhotoUrls } from '../src/photos'
import { Face, Post, userOf } from '../src/Post'
import { useData, useStore } from '../src/store'
import { body, c, sheet } from '../src/theme'
import { INPUT, Round, Stuck, T } from '../src/ui'
import { StoryMenu } from '../src/PostMenu'

type Tab = 'top' | 'recent' | 'profiles'
/** Likes and replies, a reply counting double: what Top sorts by. */
const buzzOf = (x: StoryView) => Object.values(x.reactions).reduce((n, k) => n + (k ?? 0), 0) + 2 * (x.replies ?? 0)

/**
 * Search, the way Threads does it: with nothing typed it shows what's trending
 * (the hashtags used most this week); type "#tag", "@name" or any words for
 * Top posts, Recent posts and Profiles. A dish tapped on a post opens it too.
 */
export default function Search() {
  const { q: start, tab: first, city: where, dish: from } = useLocalSearchParams<{ q?: string; tab?: Tab; city?: City; dish?: Dish }>()
  const { me, t } = useStore()
  const city = where ?? me!.city
  const { top, bottom } = useSafeAreaInsets()
  const [text, setText] = useState(start ?? '')
  const [q, setQ] = useState(start ?? '')
  const [tab, setTab] = useState<Tab>(first ?? (start?.startsWith('@') ? 'profiles' : 'top'))
  // Came from a dish's name on a post: everything from tables that had it, until something else is typed.
  const [dish, setDish] = useState(from)
  const [menu, setMenu] = useState<StoryView | null>(null)
  const [person, setPerson] = useState<Person | null>(null)
  // Ask once typing pauses.
  useEffect(() => {
    const k = setTimeout(() => setQ(text.trim()), 300)
    return () => clearTimeout(k)
  }, [text])
  const { data: shown, fresh, problem } = useData('search', { city, q, ...(dish ? { dish } : {}) })
  // Results from an earlier search never sit under the new words.
  const data = fresh ? shown : undefined
  const urls = usePhotoUrls(data?.posts.map((x) => x.photo) ?? [])
  const go = (next: string, to?: Tab) => (setDish(undefined), setText(next), setQ(next), setTab(to ?? (next.startsWith('@') ? 'profiles' : 'top')))
  const back = () => (router.canGoBack() ? router.back() : router.replace('/explore'))
  const empty = !q || q === '#' || q === '@'
  // A whole @username means that one person, not everyone whose name starts the same.
  const theirs = q.startsWith('@') ? (data?.posts ?? []).filter((x) => `@${userOf(x.author)}`.toLowerCase() === q.toLowerCase()) : []
  const found = theirs.length ? theirs : (data?.posts ?? [])
  const posts = tab === 'top' ? [...found].sort((a, b) => buzzOf(b) - buzzOf(a) || b.at - a.at) : found

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 6 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <View style={s.box}>
          <MagnifyingGlassIcon size={19} color={c.soft} weight="bold" />
          <TextInput
            value={text}
            onChangeText={(x) => (setDish(undefined), setText(x))}
            autoFocus={!start}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => setQ(text.trim())}
            placeholder={t('Tìm #món, @bạn, hay bất cứ gì', 'Search #dishes, @people or anything')}
            placeholderTextColor={c.soft}
            style={s.input}
            accessibilityLabel={t('Tìm kiếm', 'Search')}
          />
          {text ? (
            <Pressable onPress={() => go('')} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Xoá', 'Clear')}><XIcon size={16} color={c.soft} weight="bold" /></Pressable>
          ) : null}
        </View>
      </View>

      {empty ? (
        <FlatList
          data={data?.tags ?? []}
          keyExtractor={(x) => x.tag}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, paddingBottom: bottom + 24, gap: 4, maxWidth: 620, width: '100%', alignSelf: 'center' }}
          ListHeaderComponent={
            <View style={{ gap: 4, paddingBottom: 8 }}>
              <T kind="title" style={{ alignSelf: 'flex-start', backgroundColor: c.stool.yellow, paddingHorizontal: 6, borderRadius: 6, color: '#101A3A' }}>{t('Đang hot', 'Trending now')}</T>
              <T color={c.soft}>{t(`Những gì mọi người ở ${city} đang đăng tuần này`, `What people in ${city} are posting about this week`)}</T>
            </View>
          }
          renderItem={({ item, index }) => (
            <Pressable onPress={() => go(`#${item.tag}`)} accessibilityRole="button" style={({ pressed }) => [s.trend, pressed && { backgroundColor: c.well }]}>
              <T kind="small" color={c.soft}>{`${index + 1} · ${t('Chủ đề', 'Topic')}`}</T>
              <T kind="bold" style={{ fontSize: 17 }}>{`#${item.tag}`}</T>
              <View style={s.count}><T kind="small" color={c.soft}>{t(`${item.posts} bài`, item.posts === 1 ? '1 post' : `${item.posts} posts`)}</T></View>
            </Pressable>
          )}
          ListEmptyComponent={
            !data ? (problem ? <Stuck problem={problem} /> : <View style={{ gap: 10 }}><Bone style={{ height: 64 }} /><Bone style={{ height: 64 }} /></View>) : (
              <T color={c.soft} style={{ paddingVertical: 12 }}>{t('Chưa có chủ đề nào tuần này. Thêm #món vào chú thích ảnh để bắt đầu!', 'No topics yet this week. Add a #dish to a photo caption to start one!')}</T>
            )
          }
        />
      ) : (
        <>
          <View style={s.tabs} accessibilityRole="tablist">
            {([['top', t('Nổi bật', 'Top')], ['recent', t('Mới nhất', 'Recent')], ['profiles', t('Mọi người', 'Profiles')]] as const).filter(([k]) => !dish || k !== 'profiles').map(([k, label]) => (
              <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} style={[s.tab, tab === k && s.tabOn]}>
                <T kind="bold" color={tab === k ? c.ink : c.soft}>{label}</T>
              </Pressable>
            ))}
          </View>
          {tab === 'profiles' ? (
            <FlatList
              data={data?.people ?? []}
              keyExtractor={(p) => p.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: bottom + 24, maxWidth: 620, width: '100%', alignSelf: 'center' }}
              renderItem={({ item: p }) => (
                <View style={s.person}>
                  <Pressable onPress={() => setPerson(p)} accessibilityRole="button" style={({ pressed }) => [s.who, pressed && { opacity: 0.6 }]}>
                    <Face person={p} size={44} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><T kind="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{userOf(p)}</T><FriendMark id={p.id} words /></View>
                      <T color={c.soft} numberOfLines={1}>{`${p.name} · ${t(`${p.meals} bữa`, p.meals === 1 ? '1 meal' : `${p.meals} meals`)}`}</T>
                    </View>
                  </Pressable>
                  {/* A search for people brings their posts along, so it's known who has any. */}
                  {found.some((x) => x.author.id === p.id) && (
                    <Pressable onPress={() => go(`@${userOf(p)}`, 'recent')} hitSlop={6} style={s.see} accessibilityRole="button">
                      <T kind="bold" style={{ fontSize: 14 }}>{t('Xem bài', 'Posts')}</T>
                    </Pressable>
                  )}
                </View>
              )}
              ListEmptyComponent={<Nothing loading={!data} problem={problem} q={q} />}
            />
          ) : (
            <FlatList
              data={posts}
              keyExtractor={(x) => x.id}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={{ paddingBottom: bottom + 24, maxWidth: 620, width: '100%', alignSelf: 'center' }}
              renderItem={({ item }) => <Post story={item} url={urls[item.photo]} onMenu={() => setMenu(item)} onPerson={setPerson} />}
              ListEmptyComponent={<Nothing loading={!data} problem={problem} q={q} />}
            />
          )}
        </>
      )}
      <StoryMenu story={menu} onClose={() => setMenu(null)} />
      <PersonSheet person={person} onClose={() => setPerson(null)} />
    </View>
  )
}

function Nothing({ loading, problem, q }: { loading: boolean; problem: Parameters<typeof Stuck>[0]['problem'] | undefined; q: string }) {
  const { t } = useStore()
  if (problem) return <Stuck problem={problem} />
  if (loading) return <View style={{ padding: 16, gap: 12 }}><Bone style={{ height: 80 }} /><Bone style={{ height: 300 }} /></View>
  return <T color={c.soft} style={{ textAlign: 'center', padding: 32 }}>{t(`Không tìm thấy gì cho “${q}”.`, `Nothing found for “${q}”.`)}</T>
}

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  box: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, paddingHorizontal: 14, borderRadius: 12, backgroundColor: c.white },
  input: { flex: 1, fontFamily: body, fontSize: INPUT, color: c.ink, paddingVertical: 0, outlineStyle: 'none' } as object,
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: c.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: c.ink },
  trend: { paddingVertical: 10, paddingHorizontal: 8, borderRadius: 12, gap: 1 },
  count: { alignSelf: 'flex-start' },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: c.line },
  see: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: c.line },
}))
