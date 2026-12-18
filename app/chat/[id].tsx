import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { HERE_FROM, looksLikeContact } from '../../shared/core'
import type { Message, Person } from '../../shared/core'
import { extra, mascotArt } from '../../src/art'
import { buzz } from '../../src/AskSheet'
import { ArrowLeftIcon, CaretDownIcon, CopyIcon, FlagIcon, PaperPlaneRightIcon } from '../../src/icons'
import { dismissMode, useKeyboardOpen } from '../../src/keyboard'
import { Appear, Loading, Pop } from '../../src/motion'
import { troubleWords, useData, useDo, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { Btn, Input, Pic, Round, Sheet, T } from '../../src/ui'
import { play } from '../../src/sound'
import { markRead } from '../../src/unread'
import { clockTime, day, when } from '../../src/when'
import { cards, prompts } from '../../src/words'

export default function Chat() {
  const { id, dice } = useLocalSearchParams<{ id: string; dice?: string }>()
  const { t, lang, me, call } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x, problem } = useData('table', { id })
  const [text, setText] = useState('')
  const typing = useKeyboardOpen()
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
  const list = useRef<FlatList<Row>>(null)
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
  // Opened from the live table's Icebreaker: draw a question straight away, once.
  const drew = useRef(false)
  const loaded = !!x?.chat
  useEffect(() => {
    if (dice !== '1' || !loaded || drew.current) return
    drew.current = true
    setTimeout(() => draw(), 350)
  }, [dice, loaded]) // eslint-disable-line react-hooks/exhaustive-deps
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
              <Bubble message={r.m!} from={x.people.find((p) => p.id === r.m!.from)} mine={r.m!.from === me?.id} first={r.first!} last={r.last!} onWorry={() => setHeld({ m: r.m!, reporting: true })} onHold={() => (buzz(), setHeld({ m: r.m!, reporting: false }))} />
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
        <Round label={t('Bốc một câu hỏi', 'Draw a question')} onPress={draw} disabled={busy} style={{ backgroundColor: c.paper }}><Pic art={extra.dice} size={32} /></Round>
        <Input value={text} onChangeText={setText} onSubmitEditing={() => send()} submitBehavior="submit" returnKeyType="send" maxLength={500} placeholder={t('Nhắn cả bàn', 'Message the table')} placeholderTextColor="#6B7396" accessibilityLabel={t('Nhắn cả bàn', 'Message the table')} style={s.field} />
        <Round label={t('Gửi', 'Send')} onPress={() => send()} disabled={busy || !text.trim()} style={{ backgroundColor: c.ink, opacity: text.trim() ? 1 : 0.35 }}><PaperPlaneRightIcon size={21} color={c.white} weight="fill" /></Round>
      </View>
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
            <T color={c.soft} numberOfLines={6}>{why.text}</T>
            <Btn icon={<CopyIcon size={19} color={c.white} weight="bold" />} label={t('Chép tin nhắn', 'Copy message')} onPress={() => (void Clipboard.setStringAsync(why.text), setHeld(null))} />
            {/* Reports only reach people still at the table. */}
            {why.from !== me?.id && x.people.some((p) => p.id === why.from) && (
              <Btn tone="plain" icon={<FlagIcon size={19} color={c.ink} weight="bold" />} label={t('Báo cáo tin này', 'Report this message')} onPress={() => setHeld({ m: why, reporting: true })} />
            )}
          </>
        )}
        {why && held.reporting && (
          <>
            <T kind="title">{t('Tin này làm bạn khó chịu?', 'Does this bother you?')}</T>
            <T color={c.soft}>{why.text}</T>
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
type Row = { key: string; day?: number; m?: Message; first?: boolean; last?: boolean }
/** Messages in order, with the day written above each new day. */
const rows = (chat: Message[]): Row[] => {
  const out: Row[] = []
  chat.forEach((m, i) => {
    const prev = chat[i - 1], next = chat[i + 1]
    if (!prev || new Date(prev.at).toDateString() !== new Date(m.at).toDateString()) out.push({ key: `day-${m.id}`, day: m.at })
    const joins = (a?: Message) => !!a && a.kind === 'text' && m.kind === 'text' && a.from === m.from && Math.abs(a.at - m.at) < GROUP && new Date(a.at).toDateString() === new Date(m.at).toDateString()
    out.push({ key: m.id, m, first: !joins(prev), last: !joins(next) })
  })
  return out
}

function Bubble({ message: m, from, mine, first, last, onWorry, onHold }: { message: Message; from?: Person; mine: boolean; first: boolean; last: boolean; onWorry: () => void; onHold: () => void }) {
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
  field: { flex: 1, minWidth: 0, height: 48, borderRadius: 24, backgroundColor: c.paper, paddingHorizontal: 18, fontFamily: 'Lexend_400Regular', fontSize: 16, color: c.ink },
  said: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  face: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  faceGap: { width: 38 },
  mineBubble: { backgroundColor: c.ink, borderBottomRightRadius: 6, borderBottomLeftRadius: 20 },
  day: { alignSelf: 'center', backgroundColor: c.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, marginVertical: 8 },
  bubble: { maxWidth: '76%', backgroundColor: c.white, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 15, paddingVertical: 10 },
  late: { alignSelf: 'center', marginVertical: 6, backgroundColor: c.dangerFill, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
  worry: { textDecorationLine: 'underline', color: c.danger, marginTop: 4 },
  card: { alignSelf: 'center', width: '88%', backgroundColor: c.ground.comtam, borderRadius: 26, padding: 18, alignItems: 'center', gap: 6, marginVertical: 6 },
}))
