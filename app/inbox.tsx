import { router, useLocalSearchParams } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { useEffect, useState } from 'react'
import { Pressable, RefreshControl, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DishPic } from '../src/DishPic'
import type { TableView } from '../shared/core'
import { extra, mascotArt } from '../src/art'
import { ArrowLeftIcon, PushPinIcon, PushPinSlashIcon } from '../src/icons'
import { Rise } from '../src/motion'
import { noticesFor } from '../src/notices'
import { usePinnedChats } from '../src/pinnedChats'
import { useData, usePull, useStore } from '../src/store'
import { c, sheet, paint } from '../src/theme'
import { Btn, Pic, Round, Sheet, T } from '../src/ui'
import { markRead, unread, unreadFriend, useReadMarks } from '../src/unread'
import { ago } from '../src/when'
import { readTags } from '../src/tags'
import { friendWords } from '../src/words'

type Chat = { key: string; to: string; name: string; line: string; at: number; said?: boolean; fresh: boolean; face: React.ReactNode; tag?: string }

/** Every conversation in one place, like Messenger: food friends and table chats, pinned ones first and then the newest, and a Scooch tab for what's happened. */
export default function Inbox() {
  const { t, lang, me } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { tab: start } = useLocalSearchParams<{ tab?: string }>()
  const [tab, setTab] = useState<'chats' | 'scooch'>(start === 'scooch' ? 'scooch' : 'chats')
  const [only, setOnly] = useState<'all' | 'friends' | 'tables'>('all')
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const { data: dms } = useData('friendChats', undefined)
  const { data: got } = useData('gotStickers', undefined)
  const { data: notes } = useData('gotFeedback', undefined)
  const { pulling, pull } = usePull()
  useReadMarks()
  const { isPinned, flip } = usePinnedChats(me?.id)
  // The chat being held down, to pin it or take it down.
  const [held, setHeld] = useState<Chat | null>(null)
  // Looking at the Scooch tab counts as seeing the stickers in it, once you leave it.
  const newest = got?.[0]?.at ?? 0
  const newestNote = notes?.[0]?.at ?? 0
  useEffect(() => {
    if (tab !== 'scooch') return
    return () => {
      if (newest) markRead('stickers', newest)
      if (newestNote) markRead('notes', newestNote)
    }
  }, [tab, newest, newestNote])
  if (!me) return null
  const back = () => (router.canGoBack() ? router.back() : router.replace('/you'))

  const said = (x: TableView) => {
    const last = x.chat?.at(-1)
    if (!last) return t('Chưa có tin nhắn', 'No messages yet')
    const who = last.from === me.id ? t('Bạn', 'You') : (x.people.find((p) => p.id === last.from)?.name ?? '')
    const what = last.kind === 'sticker' ? 'Sticker' : last.kind === 'spot' ? t('Đã gửi vị trí', 'Sent a location') : last.kind === 'late' ? t(`Tới trễ ${last.text} phút`, `${last.text} min late`) : readTags(last.text, x.people)
    return who ? `${who}: ${what}` : what
  }
  const chats: Chat[] = [
    ...(only === 'tables' ? [] : (dms ?? []).map((x) => ({
      key: `f:${x.person.id}`, to: `/friend/${x.person.id}`, name: x.person.name, at: x.last?.at ?? 0, said: !!x.last, fresh: unreadFriend(x),
      line: x.last ? (x.last.invite ? t('Lời mời vào bàn', 'Table invite') : `${x.last.from === me.id ? t('Bạn: ', 'You: ') : ''}${(x.last.kind === 'spot' ? t('Đã gửi vị trí', 'Sent a location') : t(...friendWords(x.last)))}`) : t('Chào một tiếng đi', 'Say hi'),
      face: <View style={[s.face, { backgroundColor: c.stool[x.person.color] }]}><Pic art={mascotArt[x.person.mascot]} size={36} /></View>,
    }))),
    ...(only === 'friends' ? [] : (data?.mine ?? []).filter((x) => x.chat).map((x) => ({
      key: `t:${x.id}`, to: `/chat/${x.id}`, name: x.title, at: x.chat!.at(-1)?.at ?? Math.min(x.at, Date.now()), said: !!x.chat!.at(-1), fresh: unread(x, me.id), line: said(x),
      face: <View style={[s.face, s.table, { backgroundColor: c.sky }]}><DishPic dish={x.dish} size={42} /></View>,
      tag: x.over ? t('Đã ăn', 'Eaten') : t(`${x.people.length} người`, x.people.length === 1 ? '1 person' : `${x.people.length} people`),
    }))),
  ].sort((a, b) => Number(isPinned(b.key)) - Number(isPinned(a.key)) || Number(b.fresh) - Number(a.fresh) || b.at - a.at)
  const notices = data ? noticesFor(data.mine, me, t, got ?? [], notes ?? []) : []
  const freshChats = [...(dms ?? []).filter(unreadFriend), ...(data?.mine ?? []).filter((x) => unread(x, me.id))].length
  const todo = notices.filter((n) => n.todo).length

  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 8 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <T kind="title" accessibilityRole="header">{t('Tin nhắn', 'Messages')}</T>
      </View>
      <View style={s.tabs} accessibilityRole="tablist">
        {([['chats', t('Trò chuyện', 'Chats'), freshChats], ['scooch', 'Scooch', todo]] as const).map(([k, label, n]) => (
          <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} style={[s.tab, tab === k && s.on]}>
            <T kind="bold" color={tab === k ? c.paper : c.ink} style={{ fontSize: 15 }}>{label}</T>
            {n > 0 && <View style={s.count}><T kind="bold" color="#fff" style={{ fontSize: 12, lineHeight: 16 }}>{n > 9 ? '9+' : n}</T></View>}
          </Pressable>
        ))}
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: bottom + 32, gap: 4, flexGrow: 1 }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.ink} />}>
        {tab === 'chats' ? (
          <>
            <View style={s.chips}>
              {([['all', t('Tất cả', 'All')], ['friends', t('Bạn ăn', 'Food friends')], ['tables', t('Bàn ăn', 'Tables')]] as const).map(([k, label]) => (
                <Pressable key={k} onPress={() => setOnly(k)} accessibilityRole="button" accessibilityState={{ selected: only === k }} style={[s.chip, only === k && s.chipOn]}>
                  <T kind="bold" color={paint.ink} style={{ fontSize: 14 }}>{label}</T>
                </Pressable>
              ))}
            </View>
            {chats.length > 1 && !chats.some((x) => isPinned(x.key)) && <T kind="small" color={c.soft} style={{ paddingHorizontal: 8 }}>{t('Nhấn giữ một cuộc trò chuyện để ghim lên đầu.', 'Hold a chat to pin it to the top.')}</T>}
            {chats.map((x, i) => (
              <Rise key={x.key} i={Math.min(i, 8)}>
                <Pressable
                  onPress={() => router.push(x.to as never)}
                  onLongPress={() => (void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}), setHeld(x))}
                  accessibilityRole="button"
                  accessibilityActions={[{ name: 'pin', label: isPinned(x.key) ? t('Bỏ ghim', 'Unpin') : t('Ghim', 'Pin') }]}
                  onAccessibilityAction={() => flip(x.key)}
                  style={({ pressed }) => [s.row, pressed && { backgroundColor: c.frost }]}
                >
                  {x.face}
                  <View style={{ flex: 1, gap: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <T kind="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{x.name}</T>
                      {x.tag && <T kind="small" color={c.soft}>· {x.tag}</T>}
                    </View>
                    <T kind="small" numberOfLines={1} color={x.fresh ? c.ink : c.soft} style={x.fresh && { fontWeight: '700' }}>{x.line}{x.said ? ` · ${ago(x.at, lang)}` : ''}</T>
                  </View>
                  {isPinned(x.key) && <View accessible accessibilityLabel={t('Đã ghim', 'Pinned')}><PushPinIcon size={17} color={c.soft} weight="fill" /></View>}
                  {x.fresh && <View style={s.dot} />}
                </Pressable>
              </Rise>
            ))}
            {chats.length === 0 && <Empty art={extra.eyes} title={t('Chưa có cuộc trò chuyện nào', 'No chats yet')} body={t('Ngồi chung một bàn hoặc kết bạn ăn là trò chuyện được.', 'Join a table or make a food friend to start chatting.')} />}
          </>
        ) : (
          <>
            {notices.map((n, i) => (
              <Rise key={n.key} i={Math.min(i, 8)}>
                <Pressable onPress={() => router.push(n.to as never)} disabled={!n.to} accessibilityRole={n.to ? 'button' : undefined} style={({ pressed }) => [s.row, pressed && { backgroundColor: c.frost }]}>
                  {n.who ? (
                    <View style={[s.face, { backgroundColor: c.stool[n.who.color] }]}><Pic art={mascotArt[n.who.mascot]} size={36} /></View>
                  ) : (
                    <View style={[s.face, { backgroundColor: c.frost }]}><Pic art={n.art ?? extra.bell} size={34} /></View>
                  )}
                  <View style={{ flex: 1, gap: 1 }}>
                    <T kind="bold" numberOfLines={2}>{n.title}</T>
                    <T kind="small" color={c.soft} numberOfLines={n.long ? 4 : 1}>{n.body}</T>
                  </View>
                  {n.todo && <View style={s.dot} />}
                </Pressable>
              </Rise>
            ))}
            {notices.length === 0 && <Empty art={extra.bell} title={t('Không có gì mới', 'All caught up')} body={t('Yêu cầu xin ghế, lời mời kết bạn và bữa cần dán sticker sẽ hiện ở đây.', 'Stool requests, friend requests and meals to hand out stickers for show up here.')} />}
          </>
        )}
      </ScrollView>
      <Sheet open={!!held} onClose={() => setHeld(null)}>
        {held && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingRight: 50 }}>
              {held.face}
              <T kind="title" numberOfLines={2} style={{ flex: 1 }}>{held.name}</T>
            </View>
            <Btn
              label={isPinned(held.key) ? t('Bỏ ghim', 'Unpin') : t('Ghim lên đầu', 'Pin to the top')}
              icon={isPinned(held.key) ? <PushPinSlashIcon size={20} color={c.white} weight="bold" /> : <PushPinIcon size={20} color={c.white} weight="bold" />}
              onPress={() => (flip(held.key), setHeld(null))}
            />
            <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Chỉ mình bạn thấy cuộc trò chuyện đã ghim.', 'Only you can see what you pin.')}</T>
          </>
        )}
      </Sheet>
    </View>
  )
}

function Empty({ art, title, body }: { art: number; title: string; body: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 32 }}>
      <Pic art={art} size={80} />
      <T kind="title" style={{ textAlign: 'center' }}>{title}</T>
      <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{body}</T>
    </View>
  )
}

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: c.well, borderRadius: 14, padding: 3, gap: 3 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, borderRadius: 11 },
  on: { backgroundColor: c.ink },
  count: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8412F' },
  chips: { flexDirection: 'row', gap: 8, paddingVertical: 6 },
  chip: { paddingHorizontal: 14, minHeight: 34, justifyContent: 'center', borderRadius: 11, borderWidth: 2.2, borderColor: 'transparent', backgroundColor: paint.paper },
  chipOn: { backgroundColor: paint.picked, borderColor: paint.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 16 },
  face: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  table: { borderRadius: 16 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#2F7BF5' },
}))
