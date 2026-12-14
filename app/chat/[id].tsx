import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Message, Person } from '../../shared/core'
import { extra, mascotArt } from '../../src/art'
import { ArrowLeftIcon, PaperPlaneRightIcon } from '../../src/icons'
import { useData, useDo, useStore } from '../../src/store'
import { ground, ink, line, paper, soft, stool, white } from '../../src/theme'
import { Pic, Round, T } from '../../src/ui'
import { when } from '../../src/when'
import { cards } from '../../src/words'

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, lang, me, call } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x } = useData('table', { id })
  const [text, setText] = useState('')
  if (!x?.chat) return <View style={{ flex: 1, backgroundColor: paper }} />

  const draw = () => {
    const used = x.chat!.filter((m) => m.kind === 'card').map((m) => m.text)
    const fresh = cards.map((c) => t(...c)).filter((c) => !used.includes(c))
    const pool = fresh.length ? fresh : cards.map((c) => t(...c))
    void go(() => call('say', { id, text: pool[Math.floor(Math.random() * pool.length)], kind: 'card' }))
  }
  const send = async () => {
    const now = text
    if (!now.trim()) return
    setText('')
    if (!(await go(() => call('say', { id, text: now })))) setText(now)
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: paper }}>
      <View style={[s.top, { paddingTop: top + 10, backgroundColor: ground[x.dish] }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/plans'))}><ArrowLeftIcon size={22} color={ink} weight="bold" /></Round>
        <View style={{ flex: 1 }}>
          <T kind="title" numberOfLines={1} style={{ fontSize: 18, lineHeight: 27 }}>{x.title}</T>
          <T kind="small">{`${when(x.at, lang)}, ${x.where?.place}`}</T>
        </View>
      </View>
      <FlatList
        inverted={x.chat.length > 0}
        data={[...x.chat].reverse()}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
        renderItem={({ item }) => <Bubble message={item} from={x.people.find((p) => p.id === item.from)} mine={item.from === me?.id} />}
        ListEmptyComponent={
          <View style={s.empty}>
            <Pic art={extra.dice} size={90} />
            <T kind="title" style={{ textAlign: 'center' }}>{t('Chưa ai nói gì', 'It’s quiet in here')}</T>
            <T style={{ textAlign: 'center' }} color={soft}>{t('Gieo xúc xắc để bốc một câu mở lời.', 'Roll the dice for a question to get going.')}</T>
          </View>
        }
      />
      <View style={[s.input, { paddingBottom: bottom + 10 }]}>
        <Round label={t('Bốc một câu hỏi', 'Draw a question')} onPress={draw} disabled={busy} style={{ backgroundColor: paper }}><Pic art={extra.dice} size={32} /></Round>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={send} submitBehavior="submit" returnKeyType="send" maxLength={500} placeholder={t('Nhắn cả bàn', 'Message the table')} placeholderTextColor="#6B7396" accessibilityLabel={t('Nhắn cả bàn', 'Message the table')} style={s.field} />
        <Round label={t('Gửi', 'Send')} onPress={send} disabled={busy || !text.trim()} style={{ backgroundColor: ink, opacity: text.trim() ? 1 : 0.35 }}><PaperPlaneRightIcon size={21} color={white} weight="fill" /></Round>
      </View>
    </KeyboardAvoidingView>
  )
}

function Bubble({ message: m, from, mine }: { message: Message; from?: Person; mine: boolean }) {
  const { t } = useStore()
  if (m.kind === 'card')
    return (
      <View style={s.card}>
        <Pic art={extra.dice} size={42} />
        <T kind="title" style={{ fontSize: 20, lineHeight: 30, textAlign: 'center' }}>{m.text}</T>
        <T kind="small">{t(`${from?.name ?? '…'} bốc được`, `Drawn by ${from?.name ?? '…'}`)}</T>
      </View>
    )
  return (
    <View style={[s.said, mine && { flexDirection: 'row-reverse' }]}>
      {!mine && <View style={[s.face, { backgroundColor: stool[from?.color ?? 'blue'] }]}>{from && <Pic art={mascotArt[from.mascot]} size={30} />}</View>}
      <View style={[s.bubble, mine && { backgroundColor: ink, borderBottomRightRadius: 6, borderBottomLeftRadius: 20 }]}>
        {!mine && <T kind="bold" style={{ fontSize: 13, lineHeight: 18 }}>{from?.name ?? t('Đã rời bàn', 'Left the table')}</T>}
        <T color={mine ? white : ink}>{m.text}</T>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingBottom: 12 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  input: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: white, padding: 10, borderTopWidth: 2, borderColor: line },
  field: { flex: 1, minWidth: 0, height: 48, borderRadius: 24, backgroundColor: paper, paddingHorizontal: 18, fontFamily: 'Lexend_400Regular', fontSize: 16, color: ink },
  said: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  face: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '76%', backgroundColor: white, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 15, paddingVertical: 10 },
  card: { alignSelf: 'center', width: '88%', backgroundColor: '#FFC928', borderRadius: 26, padding: 18, alignItems: 'center', gap: 6, marginVertical: 6 },
})
