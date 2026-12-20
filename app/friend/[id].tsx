import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { ChatSticker, FriendMessage, Person } from '../../shared/core'
import { dishArt, extra, mascotArt } from '../../src/art'
import { buzz } from '../../src/AskSheet'
import { ArrowLeftIcon, CopyIcon, FlagIcon, NavigationArrowIcon, PaperPlaneRightIcon, PlusIcon, StickerIcon } from '../../src/icons'
import { findMe } from '../../src/here'
import { Map } from '../../src/Map'
import { openLink } from '../../src/open'
import { StickerGrid, artOf } from '../../src/Stickers'
import { friendWords } from '../../src/words'
import { dismissMode, useKeyboardOpen } from '../../src/keyboard'
import { Appear, Loading } from '../../src/motion'
import { PersonCard } from '../../src/PersonCard'
import { play } from '../../src/sound'
import { troubleWords, useData, useDo, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { INPUT, Btn, Group, Input, Pic, Round, Row, Sheet, T } from '../../src/ui'
import { friendKey, markRead } from '../../src/unread'
import { clockTime, day, when } from '../../src/when'

/** What the sheet shows: their profile, one message, or the report question. */
type Held = { kind: 'person' } | { kind: 'message'; m: FriendMessage } | { kind: 'report'; m?: FriendMessage }

/** A chat with one food friend. A host's invite arrives here, with the answer right on it. */
export default function FriendChat() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, lang, me, call } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data, problem } = useData('friendChat', { person: id })
  const [text, setText] = useState('')
  const [held, setHeld] = useState<Held | null>(null)
  // The "+" menu, then the stickers.
  const [more, setMore] = useState<'menu' | 'stickers' | null>(null)
  const typing = useKeyboardOpen()
  const opened = useRef(Date.now()).current
  const heard = useRef(opened)
  const last = data?.messages.at(-1)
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
  const { person, messages } = data

  const send = async () => {
    const now = text
    if (!now.trim()) return
    setText('')
    play('send')
    if (!(await go(() => call('tell', { person: id, text: now })))) setText((later) => later || now)
  }
  const stick = (sticker: ChatSticker) => {
    setMore(null)
    play('send')
    void go(() => call('tell', { person: id, text: sticker, kind: 'sticker' }))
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
            <T kind="small" color={c.soft} numberOfLines={1}>{t('Bạn ăn', 'Food friend')}{person.username ? ` · @${person.username}` : ''}</T>
          </View>
        </Pressable>
      </View>
      <FlatList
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
                {m.invite ? (
                  <Invite message={m} mine={mine} friend={person} busy={busy} onAnswer={(yes) => void answer(m.invite!.table!, yes)} />
                ) : m.kind === 'sticker' && artOf(m.text) ? (
                  <Pressable onLongPress={() => (buzz(), setHeld({ kind: 'message', m }))} accessibilityLabel={mine ? t('Bạn gửi một sticker', 'You sent a sticker') : t(`${person.name} gửi một sticker`, `${person.name} sent a sticker`)} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', alignItems: mine ? 'flex-end' : 'flex-start' }}>
                    <Pic art={artOf(m.text)!} size={104} />
                    <T kind="small" color={c.soft} style={{ fontSize: 11.5, lineHeight: 15 }}>{clockTime(m.at)}</T>
                  </Pressable>
                ) : m.spot ? (
                  <Place message={m} mine={mine} friend={person} onHold={() => (buzz(), setHeld({ kind: 'message', m }))} />
                ) : (
                  <Pressable onLongPress={() => (buzz(), setHeld({ kind: 'message', m }))} accessibilityHint={t('Nhấn giữ để chép hoặc báo cáo', 'Touch and hold to copy or report')} style={({ pressed }) => [s.bubble, mine && s.mine, pressed && { opacity: 0.8 }]}>
                    <T color={mine ? c.white : c.ink}>{m.text}</T>
                    <T kind="small" color={mine ? `${c.white}AA` : c.soft} style={{ fontSize: 11.5, lineHeight: 15, alignSelf: 'flex-end' }}>{clockTime(m.at)}</T>
                  </Pressable>
                )}
              </Appear>
            </View>
          )
        }}
        ListEmptyComponent={
          <View style={s.empty}>
            <View style={[s.big, { backgroundColor: c.stool[person.color] }]}><Pic art={mascotArt[person.mascot]} size={72} /></View>
            <T kind="title" style={{ textAlign: 'center' }}>{t(`Chào ${person.name} một tiếng`, `Say hi to ${person.name}`)}</T>
            <T style={{ textAlign: 'center' }} color={c.soft}>{t('Hẹn bữa tiếp theo ở đây. Lời mời vào bàn cũng sẽ hiện ở đây.', 'Plan your next meal here. Invites to a table show up here too.')}</T>
          </View>
        }
      />
      <View style={[s.input, { paddingBottom: typing ? 10 : bottom + 10 }]}>
        <Round label={t('Sticker và vị trí', 'Stickers and location')} onPress={() => setMore('menu')} style={{ backgroundColor: c.paper }}><PlusIcon size={22} color={c.ink} weight="bold" /></Round>
        <Input value={text} onChangeText={setText} onSubmitEditing={() => void send()} submitBehavior="submit" returnKeyType="send" maxLength={500} placeholder={t(`Nhắn ${person.name}`, `Message ${person.name}`)} placeholderTextColor="#6B7396" accessibilityLabel={t(`Nhắn ${person.name}`, `Message ${person.name}`)} style={s.field} />
        <Round label={t('Gửi', 'Send')} onPress={() => void send()} disabled={busy || !text.trim()} style={{ backgroundColor: c.ink, opacity: text.trim() ? 1 : 0.35 }}><PaperPlaneRightIcon size={21} color={c.white} weight="fill" /></Round>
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
            <PersonCard person={person} />
            <Btn tone="plain" icon={<FlagIcon size={19} color={c.ink} weight="bold" />} label={t('Báo cáo và chặn', 'Report and block')} onPress={() => setHeld({ kind: 'report' })} />
          </>
        )}
        {held?.kind === 'message' && (
          <>
            <T kind="bold">{held.m.from === me?.id ? t('Tin của bạn', 'Your message') : person.name}</T>
            <T color={c.soft} numberOfLines={6}>{t(...friendWords(held.m))}</T>
            {held.m.kind === 'text' && <Btn icon={<CopyIcon size={19} color={c.white} weight="bold" />} label={t('Chép tin nhắn', 'Copy message')} onPress={() => (void Clipboard.setStringAsync(held.m.text), setHeld(null))} />}
            {held.m.from !== me?.id && <Btn tone="plain" icon={<FlagIcon size={19} color={c.ink} weight="bold" />} label={t('Báo cáo tin này', 'Report this message')} onPress={() => setHeld({ kind: 'report', m: held.m })} />}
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
    </KeyboardAvoidingView>
  )
}

/** Where someone was when they sent it, with the way there one tap off. */
function Place({ message: m, mine, friend, onHold }: { message: FriendMessage; mine: boolean; friend: Person; onHold: () => void }) {
  const { t, me } = useStore()
  const spot = m.spot!
  const who = mine ? me : friend
  return (
    <Pressable onLongPress={onHold} style={[s.invite, { alignSelf: mine ? 'flex-end' : 'flex-start' }]}>
      <T kind="bold">{mine ? t('Vị trí của bạn', 'Your location') : t(`Vị trí của ${friend.name}`, `${friend.name}’s location`)}</T>
      <Map still height={150} center={spot} label={t(`Vị trí của ${who?.name ?? '…'}`, `Where ${who?.name ?? '…'} is`)} pins={[{ id: m.id, ...spot, label: who?.name ?? '…', color: who ? c.stool[who.color] : c.ink }]} />
      <T kind="small" color={c.soft}>{t(`Lúc ${clockTime(m.at)}`, `At ${clockTime(m.at)}`)}</T>
      {!mine && <Btn tone="white" label={t('Chỉ đường', 'Directions')} onPress={() => openLink(`https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`)} style={{ minHeight: 42, borderWidth: 2, borderColor: c.line }} />}
    </Pressable>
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
    <View style={[s.invite, { alignSelf: mine ? 'flex-end' : 'flex-start' }, x.dish && { backgroundColor: c.ground[x.dish] }]}>
      <T kind="small">{mine ? t(`Bạn rủ ${friend.name} đi ăn`, `You invited ${friend.name}`) : t(`${friend.name} rủ bạn đi ăn`, `${friend.name} invited you`)}</T>
      <Pressable onPress={open} disabled={!open} accessibilityRole="button" accessibilityHint={t('Xem bàn', 'See the table')} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12 }, pressed && { opacity: 0.8 }]}>
        {x.dish && <Pic art={dishArt[x.dish]} size={50} />}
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
  big: { width: 100, height: 100, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, padding: 20 },
  day: { alignSelf: 'center', backgroundColor: c.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginVertical: 4 },
  bubble: { alignSelf: 'flex-start', maxWidth: '80%', backgroundColor: c.white, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 15, paddingVertical: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: c.ink, borderBottomLeftRadius: 20, borderBottomRightRadius: 6 },
  invite: { width: '88%', backgroundColor: c.white, borderRadius: 24, padding: 16, gap: 10 },
  input: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.white, padding: 10, borderTopWidth: 2, borderColor: c.line },
  field: { flex: 1, minWidth: 0, height: 48, borderRadius: 24, backgroundColor: c.paper, paddingHorizontal: 18, fontFamily: 'Lexend_400Regular', fontSize: INPUT, color: c.ink },
}))
