import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DishPic } from '../../src/DishPic'
import type { ChatSticker, FriendMessage, Person, Reaction } from '../../shared/core'
import { Gestures, MessageMenu, PinnedBar, QuoteBox, ReactionList, ReactionPill, ReplyBar, SeenBy, quoteWords } from '../../src/ChatKit'
import { extra, mascotArt } from '../../src/art'
import { useBondName } from '../../src/FriendMark'
import { Face } from '../../src/Face'
import { buzz } from '../../src/AskSheet'
import { ArrowBendUpLeftIcon, ArrowLeftIcon, CopyIcon, FlagIcon, NavigationArrowIcon, PaperPlaneRightIcon, PlusIcon, PushPinIcon, PushPinSlashIcon, StickerIcon } from '../../src/icons'
import { findMe } from '../../src/here'
import { Map } from '../../src/Map'
import { openLink } from '../../src/open'
import { StickerGrid, StickerPic, isSticker } from '../../src/Stickers'
import { friendWords } from '../../src/words'
import { dismissMode, useKeyboardOpen } from '../../src/keyboard'
import { Appear, Loading } from '../../src/motion'
import { PersonCard } from '../../src/PersonCard'
import { play } from '../../src/sound'
import { troubleWords, useData, useDo, useLine, useStore } from '../../src/store'
import { c, sheet, paint } from '../../src/theme'
import { INPUT, Btn, Group, Input, Pic, Round, Row, Sheet, T } from '../../src/ui'
import { friendKey, markRead } from '../../src/unread'
import { clockTime, day, when } from '../../src/when'

/** What the sheet shows: their profile, one message, or the report question. */
type Held = { kind: 'person' } | { kind: 'reacted'; m: FriendMessage } | { kind: 'report'; m?: FriendMessage }

/** A chat with one food friend. A host's invite arrives here, with the answer right on it. */
export default function FriendChat() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, lang, me, call } = useStore()
  const { go, busy } = useDo()
  const inLine = useLine()
  const { top, bottom } = useSafeAreaInsets()
  const { data, problem } = useData('friendChat', { person: id })
  const bond = useBondName(id)
  const [text, setText] = useState('')
  const [held, setHeld] = useState<Held | null>(null)
  // The message being held, the one being answered, and which pin the bar shows.
  const [menu, setMenu] = useState<FriendMessage | null>(null)
  const [reply, setReply] = useState<FriendMessage | null>(null)
  const [pinAt, setPinAt] = useState(0)
  const [flash, setFlash] = useState<string | null>(null)
  const list = useRef<FlatList<FriendMessage>>(null)
  // The "+" menu, then the stickers.
  const [more, setMore] = useState<'menu' | 'stickers' | null>(null)
  const typing = useKeyboardOpen()
  const opened = useRef(Date.now()).current
  const heard = useRef(opened)
  const last = data?.messages.at(-1)
  // Reading the newest message tells them: they see "Seen".
  const lastId = last?.id
  useEffect(() => {
    if (lastId) void call('readFriend', { person: id }).catch(() => {})
  }, [id, lastId, call])
  useEffect(() => {
    if (!last) return
    markRead(friendKey(id), last.at)
    if (last.at <= heard.current) return
    heard.current = last.at
    if (last.from !== me?.id) play('receive')
  }, [id, last, me?.id])
  const back = () => (router.canGoBack() ? router.back() : router.replace('/you'))
  if (problem)
    return (
      <View style={[s.gone, { paddingTop: top }]}>
        <Pic art={extra.sleep} size={96} />
        <T kind="title" style={{ textAlign: 'center' }}>{problem === 'gone' ? t('Hai bạn không còn là bạn ăn nữa.', 'You’re no longer food friends.') : t(...troubleWords[problem])}</T>
        <Btn label={t('Quay lại', 'Go back')} onPress={back} />
      </View>
    )
  if (!data) return <Loading top={top} tint={c.paper} />
  const { person, messages, seen } = data
  const nameOf = (from: string) => (from === me?.id ? t('Bạn', 'You') : person.name)
  const react = (m: FriendMessage, r: Reaction | null) => void go(() => call('reactFriend', { person: id, message: m.id, reaction: r }))
  const pinIt = (m: FriendMessage, on: boolean) => void go(() => call('pinFriend', { person: id, message: m.id, pin: on }))
  const pins = messages.filter((m) => m.pinned).sort((a, b) => b.pinned! - a.pinned!)
  // Go to a message further up, and make it glow for a moment so the eye finds it.
  const jump = (to: string) => {
    const i = [...messages].reverse().findIndex((m) => m.id === to)
    if (i < 0) return
    list.current?.scrollToIndex({ index: i, viewPosition: 0.5, animated: true })
    setFlash(to)
    setTimeout(() => setFlash((f) => (f === to ? null : f)), 1400)
  }
  // Your newest message, for "Seen" under it.
  const lastMine = messages.findLast((m) => m.from === me?.id)

  const send = async () => {
    const now = text
    if (!now.trim()) return
    const answering = reply
    setText('')
    setReply(null)
    play('send')
    if (!(await inLine(() => call('tell', { person: id, text: now, reply: answering?.id ?? null })))) (setText((later) => (later ? `${later} ${now}` : now)), setReply((later) => later ?? answering))
  }
  const stick = (sticker: ChatSticker) => {
    setMore(null)
    play('send')
    const answering = reply
    setReply(null)
    void go(() => call('tell', { person: id, text: sticker, kind: 'sticker', reply: answering?.id ?? null }))
  }
  // Once, where you are right now. It doesn't follow you.
  const sendSpot = () => {
    setMore(null)
    void go(async () => {
      const at = await findMe(true)
      if (!at) throw new Error('location')
      await call('tell', { person: id, kind: 'spot', lat: at.lat, lng: at.lng })
      play('send')
    }, ['Đang tìm vị trí của bạn…', 'Finding where you are…'])
  }
  const answer = async (table: string, yes: boolean) => {
    if (!(await go(() => call('answer', { id: table, yes }), yes ? ['Đang giữ ghế…', 'Saving your stool…'] : undefined)) || !yes) return
    buzz('match')
    router.push(`/table/${table}`)
  }
  const report = async (m?: FriendMessage) => {
    if (await go(() => call('reportFriend', { person: id, why: m ? `Friend chat: ${friendWords(m)[1]}`.slice(0, 500) : 'Friend chat' }))) {
      setHeld(null)
      back()
    }
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={back} style={{ backgroundColor: c.paper }}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <Pressable onPress={() => setHeld({ kind: 'person' })} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ của ${person.name}`, `See ${person.name}’s profile`)} style={s.who}>
          <View style={[s.face, { backgroundColor: c.stool[person.color] }]}><Pic art={mascotArt[person.mascot]} size={34} /></View>
          <View style={{ flex: 1 }}>
            <T kind="title" numberOfLines={1} style={{ fontSize: 18, lineHeight: 27 }}>{person.name}</T>
            <T kind="small" color={c.soft} numberOfLines={1}>{bond}{person.username ? ` · @${person.username}` : ''}</T>
          </View>
        </Pressable>
      </View>
      <PinnedBar pins={pins.map((m) => ({ id: m.id, text: t(...friendWords(m)), name: nameOf(m.from) }))} at={pinAt} onPress={() => (jump(pins[pinAt % pins.length].id), setPinAt((n) => n + 1))} />
      <FlatList
        ref={list}
        onScrollToIndexFailed={(e) => list.current?.scrollToOffset({ offset: e.averageItemLength * e.index, animated: true })}
        inverted={messages.length > 0}
        data={[...messages].reverse()}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={dismissMode}
        contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
        renderItem={({ item: m, index }) => {
          // Upside down, so the message before this one comes after it in the list.
          const before = messages[messages.length - 2 - index]
          const newDay = !before || new Date(before.at).toDateString() !== new Date(m.at).toDateString()
          const mine = m.from === me?.id
          return (
            <View style={{ gap: 8 }}>
              {newDay && <View style={s.day}><T kind="small" color={c.soft}>{day(m.at, lang)}</T></View>}
              <Appear skip={m.at <= opened}>
                <Gestures onReply={() => setReply(m)} onHold={() => setMenu(m)} onLove={() => react(m, m.reactions[me?.id ?? ''] === 'love' ? null : 'love')}>
                  <View style={[{ alignItems: mine ? 'flex-end' : 'flex-start' }, flash === m.id && s.flash]}>
                    {m.reply && (
                      <View style={{ maxWidth: '80%', opacity: 0.9 }}>
                        <QuoteBox quote={m.reply} name={nameOf(m.reply.from)} mine={false} onPress={() => jump(m.reply!.id)} />
                      </View>
                    )}
                    {m.invite ? (
                      <Invite message={m} mine={mine} friend={person} busy={busy} onAnswer={(yes) => void answer(m.invite!.table!, yes)} />
                    ) : m.kind === 'sticker' && isSticker(m.text) ? (
                      <View accessibilityLabel={mine ? t('Bạn gửi một sticker', 'You sent a sticker') : t(`${person.name} gửi một sticker`, `${person.name} sent a sticker`)} style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
                        <StickerPic k={m.text} size={104} />
                        <T kind="small" color={c.soft} style={{ fontSize: 11.5, lineHeight: 15 }}>{clockTime(m.at)}</T>
                      </View>
                    ) : m.spot ? (
                      <Place message={m} mine={mine} friend={person} />
                    ) : (
                      <View accessibilityHint={t('Vuốt phải để trả lời, nhấn giữ để bày tỏ cảm xúc', 'Swipe right to reply, touch and hold to react')} style={[s.bubble, mine && s.mine]}>
                        <T color={mine ? c.white : c.ink}>{m.text}</T>
                        <T kind="small" color={mine ? `${c.white}AA` : c.soft} style={{ fontSize: 11.5, lineHeight: 15, alignSelf: 'flex-end' }}>{clockTime(m.at)}</T>
                      </View>
                    )}
                    <ReactionPill reactions={m.reactions} mine={mine} onPress={() => setHeld({ kind: 'reacted', m })} />
                    {m.id === lastMine?.id && seen != null && seen >= m.at && <SeenBy people={[person]} at={seen} one />}
                  </View>
                </Gestures>
              </Appear>
            </View>
          )
        }}
        ListEmptyComponent={
          <View style={s.empty}>
            <Face person={person} size={92} live />
            <T kind="title" style={{ textAlign: 'center' }}>{t(`Chào ${person.name} một tiếng`, `Say hi to ${person.name}`)}</T>
            <T style={{ textAlign: 'center' }} color={c.soft}>{t('Hẹn bữa tiếp theo ở đây. Lời mời vào bàn cũng sẽ hiện ở đây.', 'Plan your next meal here. Invites to a table show up here too.')}</T>
          </View>
        }
      />
      {reply && <ReplyBar name={nameOf(reply.from)} quote={{ id: reply.id, from: reply.from, text: reply.text, kind: reply.kind }} onCancel={() => setReply(null)} />}
      <View style={[s.input, { paddingBottom: typing ? 10 : bottom + 10 }, reply && { borderTopWidth: 0 }]}>
        <Round label={t('Sticker và vị trí', 'Stickers and location')} onPress={() => setMore('menu')} style={{ backgroundColor: c.paper }}><PlusIcon size={22} color={c.ink} weight="bold" /></Round>
        <Input value={text} onChangeText={setText} onSubmitEditing={() => void send()} submitBehavior="submit" blurOnSubmit={false} returnKeyType="send" maxLength={500} placeholder={t(`Nhắn ${person.name}`, `Message ${person.name}`)} placeholderTextColor="#6B7396" accessibilityLabel={t(`Nhắn ${person.name}`, `Message ${person.name}`)} style={s.field} />
        <Round label={t('Gửi', 'Send')} onPress={() => void send()} disabled={!text.trim()} style={{ backgroundColor: paint.go, opacity: text.trim() ? 1 : 0.35 }}><PaperPlaneRightIcon size={21} color="#FFFFFF" weight="fill" /></Round>
      </View>
      <Sheet open={!!more} onClose={() => setMore(null)}>
        {more === 'menu' && (
          <>
            <T kind="title">{t('Gửi gì đây?', 'What would you like to send?')}</T>
            <Group>
              <Row icon={<StickerIcon size={20} color={c.ink} weight="bold" />} label="Sticker" onPress={() => setMore('stickers')} />
              <Row icon={<NavigationArrowIcon size={20} color={c.ink} weight="fill" />} label={t('Vị trí hiện tại', 'Current location')} onPress={sendSpot} />
            </Group>
            <T kind="small" color={c.soft}>{t(`Gửi một lần chỗ bạn đang đứng. Chỉ ${person.name} thấy, và nó không đi theo bạn.`, `Sends where you are now, once. Only ${person.name} sees it, and it doesn’t follow you.`)}</T>
          </>
        )}
        {more === 'stickers' && (
          <>
            <T kind="title">Sticker</T>
            <StickerGrid onPick={stick} disabled={busy} />
          </>
        )}
      </Sheet>
      <Sheet open={!!held} onClose={() => setHeld(null)}>
        {held?.kind === 'person' && (
          <>
            <PersonCard person={person} leave={() => setHeld(null)} from="chat" />
            <Btn tone="plain" icon={<FlagIcon size={19} color={c.ink} weight="bold" />} label={t('Báo cáo và chặn', 'Report and block')} onPress={() => setHeld({ kind: 'report' })} />
          </>
        )}
        {held?.kind === 'reacted' && (
          <>
            <T kind="title">{t('Cảm xúc', 'Reactions')}</T>
            <ReactionList reactions={held.m.reactions} people={(p) => (p === person.id ? person : p === me?.id ? me ?? undefined : undefined)} me={me?.id} onRemove={() => (react(held.m, null), setHeld(null))} />
          </>
        )}
        {held?.kind === 'report' && (
          <>
            <T kind="title">{t(`Báo cáo ${person.name}?`, `Report ${person.name}?`)}</T>
            {held.m && <T color={c.soft}>{t(...friendWords(held.m))}</T>}
            <T>{t('Hai bạn sẽ bị chặn với nhau, không còn là bạn ăn và không ngồi chung bàn nào nữa.', 'You’ll be blocked from each other, stop being food friends and never share a table.')}</T>
            <Btn tone="danger" label={t('Báo cáo và chặn', 'Report and block')} disabled={busy} onPress={() => void report(held.m)} />
            <Btn tone="white" label={t('Không sao', 'It’s fine')} onPress={() => setHeld(null)} />
          </>
        )}
      </Sheet>
      <MessageMenu
        open={!!menu}
        mine={menu?.from === me?.id}
        reacted={menu ? (menu.reactions[me?.id ?? ''] ?? null) : null}
        onReact={(r) => (menu && react(menu, r), setMenu(null))}
        onClose={() => setMenu(null)}
        preview={menu && (menu.kind === 'sticker' && isSticker(menu.text) ? <StickerPic k={menu.text} size={96} still /> : <View style={[s.bubble, menu.from === me?.id && s.mine, { maxWidth: '100%' }]}><T color={menu.from === me?.id ? c.white : c.ink} numberOfLines={8}>{t(...friendWords(menu))}</T></View>)}
        items={
          menu
            ? [
                { label: t('Trả lời', 'Reply'), icon: <ArrowBendUpLeftIcon size={20} color={c.ink} weight="bold" />, onPress: () => setReply(menu) },
                ...(menu.kind === 'text' && !menu.invite ? [{ label: t('Sao chép', 'Copy'), icon: <CopyIcon size={20} color={c.ink} weight="bold" />, onPress: () => void Clipboard.setStringAsync(menu.text) }] : []),
                menu.pinned
                  ? { label: t('Bỏ ghim', 'Unpin'), icon: <PushPinSlashIcon size={20} color={c.ink} weight="bold" />, onPress: () => pinIt(menu, false) }
                  : { label: t('Ghim', 'Pin'), icon: <PushPinIcon size={20} color={c.ink} weight="bold" />, onPress: () => pinIt(menu, true) },
                ...(menu.from !== me?.id ? [{ label: t('Báo cáo', 'Report'), icon: <FlagIcon size={20} color={c.danger} weight="bold" />, danger: true, onPress: () => setHeld({ kind: 'report', m: menu }) }] : []),
              ]
            : []
        }
      />
    </KeyboardAvoidingView>
  )
}

/** Where someone was when they sent it, with the way there one tap off. */
function Place({ message: m, mine, friend }: { message: FriendMessage; mine: boolean; friend: Person }) {
  const { t, me } = useStore()
  const spot = m.spot!
  const who = mine ? me : friend
  return (
    <View style={[s.invite, { alignSelf: mine ? 'flex-end' : 'flex-start' }]}>
      <T kind="bold">{mine ? t('Vị trí của bạn', 'Your location') : t(`Vị trí của ${friend.name}`, `${friend.name}’s location`)}</T>
      <Map still height={150} center={spot} label={t(`Vị trí của ${who?.name ?? '…'}`, `Where ${who?.name ?? '…'} is`)} pins={[{ id: m.id, ...spot, label: who?.name ?? '…', color: who ? c.stool[who.color] : c.ink }]} />
      <T kind="small" color={c.soft}>{t(`Lúc ${clockTime(m.at)}`, `At ${clockTime(m.at)}`)}</T>
      {!mine && <Btn tone="white" label={t('Chỉ đường', 'Directions')} onPress={() => openLink(`https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`)} style={{ minHeight: 42, borderWidth: 2, borderColor: c.line }} />}
    </View>
  )
}

/** The host asking you along. Saying yes is all it takes: no question to answer. */
function Invite({ message: m, mine, friend, busy, onAnswer }: { message: FriendMessage; mine: boolean; friend: Person; busy: boolean; onAnswer: (yes: boolean) => void }) {
  const { t, lang } = useStore()
  const x = m.invite!
  const open = x.table ? () => router.push(`/table/${x.table}`) : undefined
  const status = {
    waiting: mine ? t(`Đang chờ ${friend.name} trả lời`, `Waiting for ${friend.name} to answer`) : '',
    accepted: mine ? t(`${friend.name} đi nha!`, `${friend.name} is coming!`) : t('Bạn đã có ghế!', 'You’ve got a stool!'),
    declined: mine ? t(`${friend.name} không đi được`, `${friend.name} can’t make it`) : t('Bạn đã từ chối', 'You said no'),
    over: t('Lời mời đã hết hiệu lực', 'This invite is no longer open'),
  }[x.state]
  return (
    <View style={[s.invite, { alignSelf: mine ? 'flex-end' : 'flex-start' }, x.dish && { backgroundColor: c.sky }]}>
      <T kind="small">{mine ? t(`Bạn rủ ${friend.name} đi ăn`, `You invited ${friend.name}`) : t(`${friend.name} rủ bạn đi ăn`, `${friend.name} invited you`)}</T>
      <Pressable onPress={open} disabled={!open} accessibilityRole="button" accessibilityHint={t('Xem bàn', 'See the table')} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12 }, pressed && { opacity: 0.8 }]}>
        {x.dish && <DishPic dish={x.dish} size={60} />}
        <View style={{ flex: 1 }}>
          <T kind="title" numberOfLines={2} style={{ fontSize: 18, lineHeight: 26 }}>{m.text}</T>
          {x.at && <T kind="small">{when(x.at, lang)} · {x.area}</T>}
        </View>
      </Pressable>
      {status ? <T kind="bold">{status}</T> : null}
      {x.state === 'waiting' && !mine && x.table && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Btn tone="white" label={t('Từ chối', 'Decline')} disabled={busy} onPress={() => onAnswer(false)} style={{ flex: 1, minHeight: 48 }} />
          <Btn label={t('Đi chứ!', 'Accept')} disabled={busy} onPress={() => onAnswer(true)} style={{ flex: 1, minHeight: 48 }} />
        </View>
      )}
    </View>
  )
}

const s = sheet(() => ({
  gone: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 28, backgroundColor: c.paper },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: c.white, borderBottomWidth: 2, borderColor: c.line },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  face: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, padding: 20 },
  day: { alignSelf: 'center', backgroundColor: c.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginVertical: 4 },
  flash: { borderRadius: 22, backgroundColor: '#FFE7A3', padding: 4, margin: -4 },
  bubble: { alignSelf: 'flex-start', maxWidth: '80%', backgroundColor: c.white, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 15, paddingVertical: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: c.ink, borderBottomLeftRadius: 20, borderBottomRightRadius: 6 },
  invite: { width: '88%', backgroundColor: c.white, borderRadius: 16, padding: 16, gap: 10 },
  input: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.white, padding: 10, borderTopWidth: 2, borderColor: c.line },
  field: { flex: 1, minWidth: 0, height: 48, borderRadius: 24, backgroundColor: c.paper, paddingHorizontal: 18, fontFamily: 'Lexend_400Regular', fontSize: INPUT, color: c.ink },
}))
