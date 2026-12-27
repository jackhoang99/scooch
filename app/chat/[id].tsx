import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HERE_FROM, endOf, SHARE_FROM, looksLikeContact } from '../../shared/core'
import type { ChatSticker, Message, Person, Reaction, TableView } from '../../shared/core'
import { Gestures, MessageMenu, PinnedBar, QuoteBox, ReactionList, ReactionPill, ReplyBar, SeenBy, quoteWords } from '../../src/ChatKit'
import { extra, mascotArt } from '../../src/art'
import { Face, wornBy } from '../../src/Face'
import { buzz } from '../../src/AskSheet'
import { ArrowBendUpLeftIcon, ArrowLeftIcon, CaretDownIcon, CopyIcon, FlagIcon, NavigationArrowIcon, PaperPlaneRightIcon, PlusIcon, PushPinIcon, PushPinSlashIcon, StickerIcon } from '../../src/icons'
import { findMe, howFar } from '../../src/here'
import { Map } from '../../src/Map'
import { metres } from '../../shared/places'
import { dismissMode, useKeyboardOpen } from '../../src/keyboard'
import { Appear, Loading, Pop, Pulse } from '../../src/motion'
import { troubleWords, useData, useDo, useLine, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { INPUT, Btn, Group, Input, Pic, Round, Row, Sheet, T } from '../../src/ui'
import { play } from '../../src/sound'
import { StickerGrid, artOf } from '../../src/Stickers'
import { markRead } from '../../src/unread'
import { clockTime, day, when } from '../../src/when'
import { cards, prompts } from '../../src/words'

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, lang, me, call } = useStore()
  const { go, busy } = useDo()
  const inLine = useLine()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x, problem } = useData('table', { id })
  const [text, setText] = useState('')
  const typing = useKeyboardOpen()
  // The "+" menu, then the stickers.
  const [more, setMore] = useState<'menu' | 'stickers' | null>(null)
  const [careful, setCareful] = useState(false)
  // The message being looked at: what you can do with it first, or straight to reporting it.
  const [held, setHeld] = useState<{ m: Message; reporting: boolean; reacted?: boolean } | null>(null)
  // The message being held, the one being answered, and which pin the bar shows.
  const [menu, setMenu] = useState<Message | null>(null)
  const [reply, setReply] = useState<Message | null>(null)
  const [pinAt, setPinAt] = useState(0)
  const [flash, setFlash] = useState<string | null>(null)
  const why = held?.m
  // Messages already there when the chat opened sit still; new ones slide up into place.
  const opened = useRef(Date.now()).current
  const last = x?.chat?.at(-1)
  const lastAt = last?.at
  useEffect(() => {
    if (lastAt) markRead(id, lastAt)
  }, [id, lastAt])
  // Reading the newest message puts you in "Seen by" for the others.
  const lastId = last?.id
  useEffect(() => {
    if (lastId) void call('readChat', { id }).catch(() => {})
  }, [id, lastId, call])
  // The list is upside down, so 0 is the newest message.
  const list = useRef<FlatList<Line>>(null)
  const up = useRef(false)
  const [away, setAway] = useState(false)
  const [unseen, setUnseen] = useState(0)
  // Someone else just wrote while you're here: two soft notes. Your own messages make their sound when you send.
  const heard = useRef(opened)
  useEffect(() => {
    if (!last || last.at <= heard.current) return
    heard.current = last.at
    if (last.from !== me?.id) play('receive')
    // Scrolled up reading older messages: count what's new instead of yanking you down.
    if (up.current && last.from !== me?.id) setUnseen((n) => n + 1)
  }, [last, me?.id])
  const scrolled = (y: number) => {
    up.current = y > 240
    if (up.current !== away) setAway(up.current)
    if (!up.current && unseen) setUnseen(0)
  }
  const newest = () => list.current?.scrollToOffset({ offset: 0, animated: true })
  // No chat on a table that did load means you have no seat there: still asking, or the stool went to someone else.
  const outside = !!x && !x.chat
  if (problem || outside)
    return (
      <View style={[s.gone, { paddingTop: top }]}>
        <Pic art={extra.sleep} size={96} />
        <T kind="title" style={{ textAlign: 'center' }}>{problem ? t(...troubleWords[problem]) : t('Bạn chưa có ghế ở bàn này nên chưa xem được tin nhắn.', 'You don’t have a stool at this table, so you can’t see its chat.')}</T>
        <Btn label={t('Quay lại', 'Go back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/plans'))} />
      </View>
    )
  if (!x?.chat) return <Loading top={top} tint={c.paper} />

  const nameOf = (from: string) => (from === me?.id ? t('Bạn', 'You') : (x.people.find((p) => p.id === from)?.name ?? t('Đã rời bàn', 'Left the table')))
  const react = (m: Message, r: Reaction | null) => void go(() => call('reactMessage', { id, message: m.id, reaction: r }))
  const pinIt = (m: Message, on: boolean) => void go(() => call('pinMessage', { id, message: m.id, pin: on }))
  const pins = x.chat.filter((m) => m.pinned).sort((a, b) => b.pinned! - a.pinned!)
  const shown = rows(x.chat).reverse()
  // Go to a message further up, and make it glow for a moment so the eye finds it.
  const jump = (to: string) => {
    const i = shown.findIndex((r) => r.m?.id === to)
    if (i < 0) return
    list.current?.scrollToIndex({ index: i, viewPosition: 0.5, animated: true })
    setFlash(to)
    setTimeout(() => setFlash((f) => (f === to ? null : f)), 1400)
  }
  // Your newest message, with who has read it underneath.
  const lastMine = x.chat.findLast((m) => m.from === me?.id && m.kind !== 'spot')
  const seenBy = lastMine ? x.people.filter((p) => p.id !== me?.id && (x.seen?.[p.id] ?? 0) >= lastMine.at) : []
  const words = (m: Message) => (m.kind === 'sticker' ? 'Sticker' : m.kind === 'spot' ? t('Vị trí', 'Location') : m.kind === 'late' ? t(`Tới trễ ${m.text} phút`, `${m.text} min late`) : m.text)
  const draw = () => {
    const used = x.chat!.filter((m) => m.kind === 'card').map((m) => m.text)
    const fresh = cards.map((c) => t(...c)).filter((c) => !used.includes(c))
    const pool = fresh.length ? fresh : cards.map((c) => t(...c))
    void go(() => call('say', { id, text: pool[Math.floor(Math.random() * pool.length)], kind: 'card' }))
  }
  const send = async (sure = false) => {
    const now = text
    if (!now.trim()) return
    // Before people have met, phone numbers, bank details and "add my Zalo" are how scams start.
    if (!sure && Date.now() < x.at && looksLikeContact(now)) return setCareful(true)
    setCareful(false)
    const answering = reply
    setText('')
    setReply(null)
    play('send')
    newest()
    if (!(await inLine(() => call('say', { id, text: now, reply: answering?.id ?? null })))) (setText((later) => (later ? `${later} ${now}` : now)), setReply((later) => later ?? answering))
  }
  // Until you've said something, offer openers: a hello, and a reply to each table mate's first prompt.
  const quiet = !x.chat.some((m) => m.from === me?.id && m.kind === 'text')
  const others = x.people.filter((p) => p.id !== me?.id)
  const starters: [label: string, text: string][] = [
    [t('Chào cả bàn 👋', 'Hi everyone 👋'), t('Chào cả bàn! Mong tới bữa này quá 👋', 'Hi everyone! Really looking forward to this 👋')],
    ...others.filter((p) => p.prompts[0]).map((p): [string, string] => {
      const { q, a } = p.prompts[0]
      return [`💬 ${p.name}: ${a}`, t(`${p.name} ơi, đọc "${t(...prompts[q]).toLowerCase()}: ${a}" xong tò mò quá, kể thêm đi!`, `${p.name}, I saw “${t(...prompts[q]).toLowerCase()}: ${a}”. Tell me more!`)]
    }),
  ]
  // From an hour and a half before until half an hour in, one tap tells the table where you are, even from the back of a Grab bike.
  const soon = Date.now() >= x.at - 90 * 60_000 && Date.now() <= x.at + 30 * 60_000
  const onTheWay: [label: string, text: string][] = [
    [t('🛵 Đang tới', '🛵 On my way'), t('Mình đang trên đường tới 🛵', 'On my way 🛵')],
    [t('⏱ Trễ 10 phút', '⏱ 10 min late'), t('Mình tới trễ khoảng 10 phút nha, xin lỗi cả bàn!', 'Running about 10 minutes late, sorry everyone!')],
    [t('📍 Tới rồi', '📍 I’m here'), t('Mình tới rồi nè 📍', 'I’m here 📍')],
  ]
  // Once the meal has started, "I'm here" is the one people want, so it goes first.
  if (Date.now() >= x.at) onTheWay.unshift(onTheWay.pop()!)
  const quick = (line: string, here = false) => {
    play('send')
    void go(async () => {
      await call('say', { id, text: line })
      // "I'm here" checks you in too, once the table is open for it.
      if (here && Date.now() >= x.at - HERE_FROM) await call('here', { id }).catch(() => {})
    })
  }
  const stick = (sticker: ChatSticker) => {
    setMore(null)
    play('send')
    newest()
    const answering = reply
    setReply(null)
    void go(() => call('say', { id, text: sticker, kind: 'sticker', reply: answering?.id ?? null }))
  }
  // Open from an hour before the meal until it ends, and only while you leave it on.
  const canShare = Date.now() >= x.at - SHARE_FROM && Date.now() <= endOf(x) && !x.over
  const share = () => {
    setMore(null)
    void go(async () => {
      const at = await findMe(true)
      if (!at) throw new Error('location')
      await call('spot', { id, lat: at.lat, lng: at.lng })
      await call('say', { id, text: 'live', kind: 'spot' })
      newest()
    }, ['Đang tìm vị trí của bạn…', 'Finding where you are…'])
  }
  const stopSharing = () => void go(() => call('spot', { id, off: true }))
  const reportIt = async (m: Message) => {
    if (await go(() => call('report', { id, person: m.from, why: `Chat: ${m.text}`.slice(0, 500) }))) {
      setHeld(null)
      if (router.canDismiss()) router.dismissAll()
      router.navigate('/plans')
    }
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.top, { paddingTop: top + 10, backgroundColor: c.ground[x.dish] }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/plans'))}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <Pressable onPress={() => router.push(`/table/${id}`)} accessibilityRole="button" accessibilityHint={t('Xem bàn', 'See the table')} style={{ flex: 1 }}>
          <T kind="title" numberOfLines={1} style={{ fontSize: 18, lineHeight: 27 }}>{x.title}</T>
          <T kind="small" numberOfLines={1}>{`${when(x.at, lang)}, ${x.where?.place}`}</T>
        </Pressable>
        <View style={s.faces} accessibilityLabel={x.people.map((p) => p.name).join(', ')}>
          {x.people.slice(0, 4).map((p, i) => (
            wornBy(p) ? <View key={p.id} style={{ marginLeft: i ? -6 : 0, zIndex: 10 - i }}><Face person={p} size={38} still /></View> :
            <View key={p.id} style={[s.mini, { backgroundColor: c.stool[p.color], marginLeft: i ? -12 : 0, zIndex: 10 - i }]}><Pic art={mascotArt[p.mascot]} size={24} /></View>
          ))}
        </View>
      </View>
      <PinnedBar pins={pins.map((m) => ({ id: m.id, text: words(m), name: nameOf(m.from) }))} at={pinAt} onPress={() => (jump(pins[pinAt % pins.length].id), setPinAt((n) => n + 1))} />
      <FlatList
        ref={list}
        onScrollToIndexFailed={(e) => list.current?.scrollToOffset({ offset: e.averageItemLength * e.index, animated: true })}
        onScroll={(e) => scrolled(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={64}
        inverted={x.chat.length > 0}
        data={shown}
        keyExtractor={(r) => r.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={dismissMode}
        contentContainerStyle={{ padding: 16, gap: 4, flexGrow: 1 }}
        renderItem={({ item: r }) =>
          r.day !== undefined ? (
            <View style={s.day}><T kind="small" color={c.soft}>{day(r.day, lang)}</T></View>
          ) : (
            <Appear skip={r.m!.at <= opened}>
              <Gestures onReply={r.m!.kind === 'spot' ? undefined : () => setReply(r.m!)} onHold={() => setMenu(r.m!)} onLove={() => react(r.m!, r.m!.reactions?.[me?.id ?? ''] === 'love' ? null : 'love')}>
                <View style={flash === r.m!.id ? s.flash : undefined}>
                  <Bubble
                    table={x} onStop={stopSharing} message={r.m!} from={x.people.find((p) => p.id === r.m!.from)} mine={r.m!.from === me?.id}
                    first={r.first! || !!r.m!.reply} last={r.last!} onWorry={() => setHeld({ m: r.m!, reporting: true })}
                    quote={r.m!.reply ? <QuoteBox quote={r.m!.reply} name={nameOf(r.m!.reply.from)} mine={r.m!.from === me?.id && r.m!.kind === 'text'} onPress={() => jump(r.m!.reply!.id)} /> : null}
                  />
                  {r.m!.reactions && <View style={r.m!.from === me?.id ? undefined : { marginLeft: 46 }}><ReactionPill reactions={r.m!.reactions} mine={r.m!.from === me?.id} onPress={() => setHeld({ m: r.m!, reporting: false, reacted: true })} /></View>}
                  {r.m!.id === lastMine?.id && <SeenBy people={seenBy} />}
                </View>
              </Gestures>
            </Appear>
          )
        }
        ListEmptyComponent={
          <View style={s.empty}>
            <Pic art={extra.dice} size={90} />
            <T kind="title" style={{ textAlign: 'center' }}>{t('Chưa ai nói gì', 'It’s quiet in here')}</T>
            <T style={{ textAlign: 'center' }} color={c.soft}>{t('Gieo xúc xắc để bốc một câu mở lời.', 'Roll the dice for a question to get going.')}</T>
          </View>
        }
      />
      {away && (
        <View style={s.jumpRow} pointerEvents="box-none">
          <Pop when={unseen} big={1.15}>
            <Pressable onPress={newest} accessibilityRole="button" accessibilityLabel={unseen ? t(`${unseen} tin mới`, `${unseen} new ${unseen === 1 ? 'message' : 'messages'}`) : t('Xuống tin mới nhất', 'Go to the newest message')} style={({ pressed }) => [s.jump, pressed && { transform: [{ scale: 0.94 }] }]}>
              {unseen > 0 && <T kind="bold" color={c.white} style={{ fontSize: 14 }}>{t(`${unseen} tin mới`, `${unseen} new`)}</T>}
              <CaretDownIcon size={18} color={c.white} weight="bold" />
            </Pressable>
          </Pop>
        </View>
      )}
      {(soon || quiet) && !text && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={s.starters} keyboardShouldPersistTaps="handled">
          {(soon ? onTheWay : starters).map(([label, line]) => (
            <Pressable key={label} onPress={() => (soon ? quick(line, line === t('Mình tới rồi nè 📍', 'I’m here 📍')) : setText(line))} disabled={soon && busy} accessibilityRole="button" accessibilityHint={soon ? t('Gửi ngay cho cả bàn', 'Sends to the table straight away') : undefined} style={({ pressed }) => [s.starter, pressed && { transform: [{ scale: 0.96 }] }]}>
              <T kind="bold" numberOfLines={1} style={{ fontSize: 14, lineHeight: 20, maxWidth: 240 }}>{label}</T>
            </Pressable>
          ))}
        </ScrollView>
      )}
      {reply && <ReplyBar name={nameOf(reply.from)} quote={{ id: reply.id, from: reply.from, text: reply.text, kind: reply.kind }} onCancel={() => setReply(null)} />}
      <View style={[s.input, { paddingBottom: typing ? 10 : bottom + 10 }, reply && { borderTopWidth: 0 }]}>
        <Round label={t('Sticker, vị trí và câu hỏi', 'Stickers, location and questions')} onPress={() => setMore('menu')} style={{ backgroundColor: c.paper }}><PlusIcon size={22} color={c.ink} weight="bold" /></Round>
        <Input value={text} onChangeText={setText} onSubmitEditing={() => send()} submitBehavior="submit" blurOnSubmit={false} returnKeyType="send" maxLength={500} placeholder={t('Nhắn cả bàn', 'Message the table')} placeholderTextColor="#6B7396" accessibilityLabel={t('Nhắn cả bàn', 'Message the table')} style={s.field} />
        <Round label={t('Gửi', 'Send')} onPress={() => send()} disabled={!text.trim()} style={{ backgroundColor: c.ink, opacity: text.trim() ? 1 : 0.35 }}><PaperPlaneRightIcon size={21} color={c.white} weight="fill" /></Round>
      </View>
      <Sheet open={!!more} onClose={() => setMore(null)}>
        {more === 'menu' && (
          <>
            <T kind="title">{t('Gửi gì đây?', 'What would you like to send?')}</T>
            <Group>
              <Row icon={<StickerIcon size={20} color={c.ink} weight="bold" />} label="Sticker" onPress={() => setMore('stickers')} />
              {x.sharing ? (
                <Row icon={<NavigationArrowIcon size={20} color={c.ink} weight="fill" />} label={t('Dừng chia sẻ vị trí', 'Stop sharing location')} onPress={() => (setMore(null), stopSharing())} />
              ) : (
                <Row icon={<NavigationArrowIcon size={20} color={canShare ? c.ink : c.soft} weight="fill" />} label={t('Vị trí trực tiếp', 'Live location')} value={canShare ? undefined : x.over ? t('Đã ăn xong', 'Meal is over') : t(`Từ ${clockTime(x.at - SHARE_FROM)}`, `From ${clockTime(x.at - SHARE_FROM)}`)} onPress={canShare ? share : undefined} />
              )}
              <Row icon={<Pic art={extra.dice} size={26} still />} label={t('Bốc một câu hỏi', 'Draw a question')} onPress={() => (setMore(null), draw())} />
            </Group>
            <T kind="small" color={c.soft}>{t('Vị trí chỉ hiện cho người trong bàn khi bạn đang mở app, và tự tắt sau 1 tiếng. Mở được từ 1 tiếng trước bữa ăn tới khi ăn xong.', 'Only people at this table see your location, while you have the app open, and it stops by itself after an hour. It works from an hour before the meal until it ends.')}</T>
          </>
        )}
        {more === 'stickers' && (
          <>
            <T kind="title">Sticker</T>
            <StickerGrid onPick={stick} disabled={busy} />
          </>
        )}
      </Sheet>
      <Sheet open={careful} onClose={() => setCareful(false)}>
        <Pic art={extra.shield} size={64} />
        <T kind="title">{t('Gặp nhau rồi hãy đổi Zalo nhé', 'Swap Zalo after you’ve met')}</T>
        <T>{t('Số điện thoại, số tài khoản hay lời mời qua Zalo, Telegram trước bữa ăn là cách lừa đảo hay dùng. Cứ nói chuyện ở đây, gặp rồi đổi sau cũng chưa muộn.', 'Phone numbers, bank details or invites to Zalo or Telegram before a meal are how scams usually start. Keep it here for now; there’s time to swap after you meet.')}</T>
        <Btn label={t('Sửa lại', 'Edit my message')} onPress={() => setCareful(false)} />
        <Btn tone="plain" label={t('Vẫn gửi', 'Send anyway')} onPress={() => send(true)} />
      </Sheet>
      {/* One sheet for both steps: iPhones drop a second sheet that opens as the first one closes. */}
      <Sheet open={!!held} onClose={() => setHeld(null)}>
        {why && held.reacted && (
          <>
            <T kind="title">{t('Cảm xúc', 'Reactions')}</T>
            <ReactionList reactions={why.reactions ?? {}} people={(p) => x.people.find((y) => y.id === p)} me={me?.id} onRemove={() => (react(why, null), setHeld(null))} />
          </>
        )}
        {why && !held.reporting && !held.reacted && (
          <>
            <T kind="bold">{why.from === me?.id ? t('Tin của bạn', 'Your message') : (x.people.find((p) => p.id === why.from)?.name ?? t('Đã rời bàn', 'Left the table'))}</T>
            {why.kind === 'sticker' ? <Pic art={artOf(why.text) ?? extra.party} size={72} still /> : <T color={c.soft} numberOfLines={6}>{why.text}</T>}
            {why.kind === 'text' && <Btn icon={<CopyIcon size={19} color={c.white} weight="bold" />} label={t('Chép tin nhắn', 'Copy message')} onPress={() => (void Clipboard.setStringAsync(why.text), setHeld(null))} />}
            {/* Reports only reach people still at the table. */}
            {why.from !== me?.id && x.people.some((p) => p.id === why.from) && (
              <Btn tone="plain" icon={<FlagIcon size={19} color={c.ink} weight="bold" />} label={t('Báo cáo tin này', 'Report this message')} onPress={() => setHeld({ m: why, reporting: true })} />
            )}
          </>
        )}
        {why && held.reporting && (
          <>
            <T kind="title">{t('Tin này làm bạn khó chịu?', 'Does this bother you?')}</T>
            {why.kind === 'sticker' ? <Pic art={artOf(why.text) ?? extra.party} size={72} still /> : <T color={c.soft}>{why.text}</T>}
            <T>{t('Báo cáo sẽ chặn hai người với nhau và đưa bạn ra khỏi bàn này.', 'Reporting blocks you from each other and takes you off this table.')}</T>
            <Btn tone="danger" label={t('Báo cáo và chặn', 'Report and block')} disabled={busy} onPress={() => reportIt(why)} />
            <Btn tone="white" label={t('Không sao', 'It’s fine')} onPress={() => setHeld(null)} />
          </>
        )}
      </Sheet>
      <MessageMenu
        open={!!menu}
        mine={menu?.from === me?.id}
        reacted={menu ? (menu.reactions?.[me?.id ?? ''] ?? null) : null}
        onReact={(r) => (menu && react(menu, r), setMenu(null))}
        onClose={() => setMenu(null)}
        preview={menu && (menu.kind === 'sticker' && artOf(menu.text) ? <Pic art={artOf(menu.text)!} size={96} still /> : <View style={[s.bubble, menu.from === me?.id && s.mineBubble, { maxWidth: '100%' }]}>{menu.from !== me?.id && <T kind="bold" style={{ fontSize: 13, lineHeight: 18 }}>{nameOf(menu.from)}</T>}<T color={menu.from === me?.id ? c.white : c.ink} numberOfLines={8}>{words(menu)}</T></View>)}
        items={
          menu
            ? [
                ...(menu.kind !== 'spot' ? [{ label: t('Trả lời', 'Reply'), icon: <ArrowBendUpLeftIcon size={20} color={c.ink} weight="bold" />, onPress: () => setReply(menu) }] : []),
                ...(menu.kind === 'text' || menu.kind === 'card' ? [{ label: t('Sao chép', 'Copy'), icon: <CopyIcon size={20} color={c.ink} weight="bold" />, onPress: () => void Clipboard.setStringAsync(menu.text) }] : []),
                menu.pinned
                  ? { label: t('Bỏ ghim', 'Unpin'), icon: <PushPinSlashIcon size={20} color={c.ink} weight="bold" />, onPress: () => pinIt(menu, false) }
                  : { label: t('Ghim', 'Pin'), icon: <PushPinIcon size={20} color={c.ink} weight="bold" />, onPress: () => pinIt(menu, true) },
                ...(menu.from !== me?.id && x.people.some((p) => p.id === menu.from) ? [{ label: t('Báo cáo', 'Report'), icon: <FlagIcon size={20} color={c.danger} weight="bold" />, danger: true, onPress: () => setHeld({ m: menu, reporting: true }) }] : []),
              ]
            : []
        }
      />
    </KeyboardAvoidingView>
  )
}

/** Same person within five minutes reads as one group, like any messenger. */
const GROUP = 5 * 60_000
type Line = { key: string; day?: number; m?: Message; first?: boolean; last?: boolean }
/** Messages in order, with the day written above each new day. */
const rows = (chat: Message[]): Line[] => {
  const out: Line[] = []
  chat.forEach((m, i) => {
    const prev = chat[i - 1], next = chat[i + 1]
    if (!prev || new Date(prev.at).toDateString() !== new Date(m.at).toDateString()) out.push({ key: `day-${m.id}`, day: m.at })
    const joins = (a?: Message) => !!a && a.kind === 'text' && m.kind === 'text' && a.from === m.from && Math.abs(a.at - m.at) < GROUP && new Date(a.at).toDateString() === new Date(m.at).toDateString()
    out.push({ key: m.id, m, first: !joins(prev), last: !joins(next) })
  })
  return out
}

/** Someone sharing where they are: a map that follows them while it lasts, and a quiet line once it's over. */
function LiveSpot({ table: x, from, mine, at, onStop }: { table: TableView; from?: Person; mine: boolean; at: number; onStop: () => void }) {
  const { t } = useStore()
  const spot = x.spots.find((p) => p.person === from?.id)
  const name = from?.name ?? '…'
  const place = x.where?.lat != null && x.where.lng != null ? { lat: x.where.lat, lng: x.where.lng } : null
  if (!spot) return <View style={s.day}><T kind="small" color={c.soft}>{mine ? t('Bạn đã dừng chia sẻ vị trí', 'You stopped sharing your location') : t(`${name} đã dừng chia sẻ vị trí`, `${name} stopped sharing their location`)} · {clockTime(at)}</T></View>
  const away = place && metres(spot, place)
  return (
    <View style={[s.live, { alignSelf: mine ? 'flex-end' : 'flex-start' }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pulse color="#17A86B" size={8} />
        <T kind="bold" style={{ flex: 1 }}>{mine ? t('Bạn đang chia sẻ vị trí', 'You’re sharing your location') : t(`${name} đang chia sẻ vị trí`, `${name} is sharing their location`)}</T>
      </View>
      <Map
        height={150}
        center={spot}
        label={t(`Vị trí của ${name}`, `Where ${name} is`)}
        pins={[...(place ? [{ id: 'place', ...place, label: x.where!.place }] : []), { id: spot.person, lat: spot.lat, lng: spot.lng, label: name, color: from ? c.stool[from.color] : c.ink }]}
      />
      <T kind="small" color={c.soft}>{[away !== null && (away < 150 ? t('Đã tới quán', 'At the place') : t(`Cách quán ${howFar(away, false)}`, `${howFar(away, false)} from the place`)), t(`Cập nhật ${clockTime(spot.at ?? at)}`, `Updated ${clockTime(spot.at ?? at)}`)].filter(Boolean).join(' · ')}</T>
      {mine && <Btn tone="white" label={t('Dừng chia sẻ', 'Stop sharing')} onPress={onStop} style={{ minHeight: 42, borderWidth: 2, borderColor: c.line }} />}
    </View>
  )
}

function Bubble({ table, onStop, message: m, from, mine, first, last, onWorry, quote }: { table: TableView; onStop: () => void; message: Message; from?: Person; mine: boolean; first: boolean; last: boolean; onWorry: () => void; quote: React.ReactNode }) {
  const { t } = useStore()
  if (m.kind === 'late')
    return (
      <View style={s.late}>
        <T kind="bold">{t(`${from?.name ?? '…'} tới trễ khoảng ${m.text} phút`, `${from?.name ?? '…'} is running about ${m.text} minutes late`)}</T>
      </View>
    )
  if (m.kind === 'card')
    return (
      <View style={s.card}>
        <Pic art={extra.dice} size={42} />
        <T kind="title" style={{ fontSize: 20, lineHeight: 30, textAlign: 'center' }}>{m.text}</T>
        <T kind="small">{t(`${from?.name ?? '…'} bốc được`, `Drawn by ${from?.name ?? '…'}`)}</T>
      </View>
    )
  if (m.kind === 'spot') {
    // Sharing twice leaves two messages; only the newest is the live one.
    const newest = table.chat?.findLast((y) => y.kind === 'spot' && y.from === m.from)
    return newest?.id === m.id ? <LiveSpot table={table} from={from} mine={mine} at={m.at} onStop={onStop} /> : null
  }
  const art = m.kind === 'sticker' ? artOf(m.text) : undefined
  if (art)
    return (
      <View style={[s.said, mine && { flexDirection: 'row-reverse' }, { marginTop: 8 }]}>
        {!mine && (from ? <Face person={from} size={38} /> : <View style={s.face} />)}
        <View accessibilityLabel={t(`${from?.name ?? '…'} gửi một sticker`, `${from?.name ?? '…'} sent a sticker`)} style={{ alignItems: mine ? 'flex-end' : 'flex-start', maxWidth: '76%' }}>
          {!mine && <T kind="bold" style={{ fontSize: 13, lineHeight: 18 }}>{from?.name ?? t('Đã rời bàn', 'Left the table')}</T>}
          {quote}
          <Pic art={art} size={104} />
          <T kind="small" color={c.soft} style={{ fontSize: 11.5, lineHeight: 15 }}>{clockTime(m.at)}</T>
        </View>
      </View>
    )
  return (
    <View style={[s.said, mine && { flexDirection: 'row-reverse' }, first && { marginTop: 8 }]}>
      {!mine && (last ? (from ? <Face person={from} size={38} /> : <View style={s.face} />) : <View style={s.faceGap} />)}
      <View
        // One thing to a screen reader, unless it holds a link of its own.
        accessible={!(m.flag === 'contact' && !mine)}
        accessibilityHint={t('Vuốt phải để trả lời, nhấn giữ để bày tỏ cảm xúc', 'Swipe right to reply, touch and hold to react')}
        style={[s.bubble, mine && s.mineBubble, !last && (mine ? { borderBottomRightRadius: 20 } : { borderBottomLeftRadius: 20 })]}
      >
        {!mine && first && <T kind="bold" style={{ fontSize: 13, lineHeight: 18 }}>{from?.name ?? t('Đã rời bàn', 'Left the table')}</T>}
        {quote}
        <T color={mine ? c.white : c.ink}>{m.text}</T>
        {last && <T kind="small" color={mine ? `${c.white}AA` : c.soft} style={{ fontSize: 11.5, lineHeight: 15, alignSelf: 'flex-end' }}>{clockTime(m.at)}</T>}
        {m.flag === 'contact' && !mine && (
          <T kind="small" style={s.worry} onPress={onWorry} accessibilityRole="button">{t('Tin này làm bạn khó chịu?', 'Does this bother you?')}</T>
        )}
      </View>
    </View>
  )
}

const s = sheet(() => ({
  gone: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 28, backgroundColor: c.paper },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingBottom: 12 },
  faces: { flexDirection: 'row', alignItems: 'center' },
  mini: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: c.white },
  starters: { gap: 8, paddingHorizontal: 12, paddingBottom: 10 },
  jumpRow: { height: 0, alignItems: 'center', zIndex: 2 },
  jump: { position: 'absolute', bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, minWidth: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 20, backgroundColor: c.ink, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  starter: { backgroundColor: c.white, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1.5, borderColor: c.line },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  input: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.white, padding: 10, borderTopWidth: 2, borderColor: c.line },
  field: { flex: 1, minWidth: 0, height: 48, borderRadius: 24, backgroundColor: c.paper, paddingHorizontal: 18, fontFamily: 'Lexend_400Regular', fontSize: INPUT, color: c.ink },
  said: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  face: { width: 38, height: 38, borderRadius: 13, backgroundColor: c.stool.blue },
  faceGap: { width: 38 },
  mineBubble: { backgroundColor: c.ink, borderBottomRightRadius: 6, borderBottomLeftRadius: 20 },
  day: { alignSelf: 'center', backgroundColor: c.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginVertical: 8 },
  bubble: { maxWidth: '76%', backgroundColor: c.white, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 15, paddingVertical: 10 },
  flash: { borderRadius: 22, backgroundColor: '#FFE7A3', padding: 4, margin: -4 },
  live: { width: '86%', backgroundColor: c.white, borderRadius: 22, padding: 14, gap: 10, marginVertical: 6 },
  late: { alignSelf: 'center', marginVertical: 6, backgroundColor: c.dangerFill, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
  worry: { textDecorationLine: 'underline', color: c.danger, marginTop: 4 },
  card: { alignSelf: 'center', width: '88%', backgroundColor: c.ground.comtam, borderRadius: 26, padding: 18, alignItems: 'center', gap: 6, marginVertical: 6 },
}))
