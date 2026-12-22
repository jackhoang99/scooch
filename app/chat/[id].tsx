import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HERE_FROM, endOf, SHARE_FROM, looksLikeContact } from '../../shared/core'
import type { ChatSticker, Message, Person, TableView } from '../../shared/core'
import { extra, mascotArt } from '../../src/art'
import { buzz } from '../../src/AskSheet'
import { ArrowLeftIcon, CaretDownIcon, CopyIcon, FlagIcon, NavigationArrowIcon, PaperPlaneRightIcon, PlusIcon, StickerIcon } from '../../src/icons'
import { findMe, howFar } from '../../src/here'
import { Map } from '../../src/Map'
import { metres } from '../../shared/places'
import { dismissMode, useKeyboardOpen } from '../../src/keyboard'
import { Appear, Loading, Pop, Pulse } from '../../src/motion'
import { troubleWords, useData, useDo, useStore } from '../../src/store'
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
  const { top, bottom } = useSafeAreaInsets()
  const { data: x, problem } = useData('table', { id })
  const [text, setText] = useState('')
  const typing = useKeyboardOpen()
  // The "+" menu, then the stickers.
  const [more, setMore] = useState<'menu' | 'stickers' | null>(null)
  const [careful, setCareful] = useState(false)
  // The message being looked at: what you can do with it first, or straight to reporting it.
  const [held, setHeld] = useState<{ m: Message; reporting: boolean } | null>(null)
  const why = held?.m
  // Messages already there when the chat opened sit still; new ones slide up into place.
  const opened = useRef(Date.now()).current
  const last = x?.chat?.at(-1)
  const lastAt = last?.at
  useEffect(() => {
    if (lastAt) markRead(id, lastAt)
  }, [id, lastAt])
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
  if (problem)
    return (
      <View style={[s.gone, { paddingTop: top }]}>
        <Pic art={extra.sleep} size={96} />
        <T kind="title" style={{ textAlign: 'center' }}>{t(...troubleWords[problem])}</T>
        <Btn label={t('Quay lại', 'Go back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/plans'))} />
      </View>
    )
  if (!x?.chat) return <Loading top={top} tint={c.paper} />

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
    setText('')
    play('send')
    newest()
    if (!(await go(() => call('say', { id, text: now })))) setText((later) => later || now)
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
    void go(() => call('say', { id, text: sticker, kind: 'sticker' }))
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
      router.replace('/plans')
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
            <View key={p.id} style={[s.mini, { backgroundColor: c.stool[p.color], marginLeft: i ? -12 : 0, zIndex: 10 - i }]}><Pic art={mascotArt[p.mascot]} size={24} /></View>
          ))}
        </View>
      </View>
      <FlatList
        ref={list}
        onScroll={(e) => scrolled(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={64}
        inverted={x.chat.length > 0}
        data={rows(x.chat).reverse()}
        keyExtractor={(r) => r.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={dismissMode}
        contentContainerStyle={{ padding: 16, gap: 4, flexGrow: 1 }}
        renderItem={({ item: r }) =>
          r.day !== undefined ? (
            <View style={s.day}><T kind="small" color={c.soft}>{day(r.day, lang)}</T></View>
          ) : (
            <Appear skip={r.m!.at <= opened}>
              <Bubble table={x} onStop={stopSharing} message={r.m!} from={x.people.find((p) => p.id === r.m!.from)} mine={r.m!.from === me?.id} first={r.first!} last={r.last!} onWorry={() => setHeld({ m: r.m!, reporting: true })} onHold={() => (buzz(), setHeld({ m: r.m!, reporting: false }))} />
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
      <View style={[s.input, { paddingBottom: typing ? 10 : bottom + 10 }]}>
        <Round label={t('Sticker, vị trí và câu hỏi', 'Stickers, location and questions')} onPress={() => setMore('menu')} style={{ backgroundColor: c.paper }}><PlusIcon size={22} color={c.ink} weight="bold" /></Round>
        <Input value={text} onChangeText={setText} onSubmitEditing={() => send()} submitBehavior="submit" returnKeyType="send" maxLength={500} placeholder={t('Nhắn cả bàn', 'Message the table')} placeholderTextColor="#6B7396" accessibilityLabel={t('Nhắn cả bàn', 'Message the table')} style={s.field} />
        <Round label={t('Gửi', 'Send')} onPress={() => send()} disabled={busy || !text.trim()} style={{ backgroundColor: c.ink, opacity: text.trim() ? 1 : 0.35 }}><PaperPlaneRightIcon size={21} color={c.white} weight="fill" /></Round>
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
        {why && !held.reporting && (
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

function Bubble({ table, onStop, message: m, from, mine, first, last, onWorry, onHold }: { table: TableView; onStop: () => void; message: Message; from?: Person; mine: boolean; first: boolean; last: boolean; onWorry: () => void; onHold: () => void }) {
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
        {!mine && <View style={[s.face, { backgroundColor: c.stool[from?.color ?? 'blue'] }]}>{from && <Pic art={mascotArt[from.mascot]} size={30} />}</View>}
        <Pressable onLongPress={onHold} accessibilityLabel={t(`${from?.name ?? '…'} gửi một sticker`, `${from?.name ?? '…'} sent a sticker`)} style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
          {!mine && <T kind="bold" style={{ fontSize: 13, lineHeight: 18 }}>{from?.name ?? t('Đã rời bàn', 'Left the table')}</T>}
          <Pic art={art} size={104} />
          <T kind="small" color={c.soft} style={{ fontSize: 11.5, lineHeight: 15 }}>{clockTime(m.at)}</T>
        </Pressable>
      </View>
    )
  return (
    <View style={[s.said, mine && { flexDirection: 'row-reverse' }, first && { marginTop: 8 }]}>
      {!mine && (last ? <View style={[s.face, { backgroundColor: c.stool[from?.color ?? 'blue'] }]}>{from && <Pic art={mascotArt[from.mascot]} size={30} />}</View> : <View style={s.faceGap} />)}
      <Pressable
        onLongPress={onHold}
        // One thing to a screen reader, unless it holds a link of its own.
        accessible={!(m.flag === 'contact' && !mine)}
        accessibilityHint={t('Nhấn giữ để chép hoặc báo cáo', 'Touch and hold to copy or report')}
        style={({ pressed }) => [s.bubble, mine && s.mineBubble, !last && (mine ? { borderBottomRightRadius: 20 } : { borderBottomLeftRadius: 20 }), pressed && { opacity: 0.8 }]}
      >
        {!mine && first && <T kind="bold" style={{ fontSize: 13, lineHeight: 18 }}>{from?.name ?? t('Đã rời bàn', 'Left the table')}</T>}
        <T color={mine ? c.white : c.ink}>{m.text}</T>
        {last && <T kind="small" color={mine ? `${c.white}AA` : c.soft} style={{ fontSize: 11.5, lineHeight: 15, alignSelf: 'flex-end' }}>{clockTime(m.at)}</T>}
        {m.flag === 'contact' && !mine && (
          <T kind="small" style={s.worry} onPress={onWorry} accessibilityRole="button">{t('Tin này làm bạn khó chịu?', 'Does this bother you?')}</T>
        )}
      </Pressable>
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
  face: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  faceGap: { width: 38 },
  mineBubble: { backgroundColor: c.ink, borderBottomRightRadius: 6, borderBottomLeftRadius: 20 },
  day: { alignSelf: 'center', backgroundColor: c.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginVertical: 8 },
  bubble: { maxWidth: '76%', backgroundColor: c.white, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 15, paddingVertical: 10 },
  live: { width: '86%', backgroundColor: c.white, borderRadius: 22, padding: 14, gap: 10, marginVertical: 6 },
  late: { alignSelf: 'center', marginVertical: 6, backgroundColor: c.dangerFill, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
  worry: { textDecorationLine: 'underline', color: c.danger, marginTop: 4 },
  card: { alignSelf: 'center', width: '88%', backgroundColor: c.ground.comtam, borderRadius: 26, padding: 18, alignItems: 'center', gap: 6, marginVertical: 6 },
}))
