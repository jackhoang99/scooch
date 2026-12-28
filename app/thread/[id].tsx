import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { Person, Reaction, StoryView } from '../../shared/core'
import { FriendMark } from '../../src/FriendMark'
import { buzz } from '../../src/AskSheet'
import { ArrowLeftIcon, AtIcon, DotsThreeIcon, PaperPlaneRightIcon } from '../../src/icons'
import { Loading } from '../../src/motion'
import { usePhotoUrls } from '../../src/photos'
import { Face, Mentions, Post, userOf } from '../../src/Post'
import { PersonSheet } from '../../src/PersonSheet'
import { ReactButtons, ReactionChips } from '../../src/Reactions'
import { useData, useDo, useStore } from '../../src/store'
import { c, sheet, body, paint } from '../../src/theme'
import { INPUT, Btn, Chip, Chips, Field, Input, Round, Sheet, Stuck, T } from '../../src/ui'
import { fold } from '../../src/search'
import { ago } from '../../src/when'
import { StoryMenu } from '../../src/PostMenu'

/** The @word being typed at the end of the text, if any. */
const typingAt = (text: string) => /(?:^|\s)@([\p{L}\p{M}0-9._]*)$/u.exec(text)?.[1]

/**
 * A post and its replies, Threads style: each reply hangs off the thread line,
 * and typing @ suggests the people who can see the post (who was at the meal,
 * the poster, and whoever has replied). Those people hear about the mention.
 */
export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, lang, call, me } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x, problem } = useData('thread', { story: id })
  const urls = usePhotoUrls(x ? [x.story.photo] : [])
  // A notification about a story lands here too: play it where stories play.
  const tale = x?.story.kind === 'story' ? x.story.id : null
  useEffect(() => {
    if (tale) router.replace(`/explore?story=${tale}`)
  }, [tale])
  const [text, setText] = useState('')
  const [menu, setMenu] = useState<StoryView | null>(null)
  const [person, setPerson] = useState<Person | null>(null)
  // The comment held down, and what's being done with it: its options, deleting it, or reporting it.
  const [held, setHeld] = useState<string | null>(null)
  const [step, setStep] = useState<'menu' | 'delete' | 'report' | 'reported'>('menu')
  const [why, setWhy] = useState('')
  const shut = () => (setHeld(null), setStep('menu'), setWhy(''))
  const back = () => (router.canGoBack() ? router.back() : router.replace('/explore'))
  if (!x) return problem ? <Stuck problem={problem} words={problem === 'gone' ? t('Bài này không còn nữa.', 'This post is no longer here.') : undefined} /> : <Loading top={top} />
  const reactTo = (reply: string, reaction: Reaction | null) => void go(() => call('reactReply', { story: id, reply, reaction }))
  const word = typingAt(text)
  const suggest = word === undefined ? [] : x.people.filter((p) => userOf(p).startsWith(fold(word))).slice(0, 5)
  const mention = (p: Person) => setText(text.replace(/@([\p{L}\p{M}0-9._]*)$/u, `@${userOf(p)} `))
  const send = async () => {
    const words = text.trim()
    if (!words) return
    // Everyone whose @name is in the reply.
    const said = new Set([...words.matchAll(/@([A-Za-z0-9._]*[A-Za-z0-9_])/g)].map((m) => m[1].toLowerCase()))
    const mentions = x.people.filter((p) => said.has(userOf(p))).map((p) => p.id)
    if (await go(() => call('reply', { story: id, text: words, mentions }))) {
      buzz()
      setText('')
    }
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 6 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <T kind="title" style={{ flex: 1, textAlign: 'center', marginRight: 48 }}>{t('Bài đăng', 'Thread')}</T>
      </View>
      <FlatList
        data={x.replies}
        keyExtractor={(r) => r.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{ paddingBottom: 16, maxWidth: 620, width: '100%', alignSelf: 'center' }}
        ListHeaderComponent={<Post story={x.story} url={urls[x.story.photo]} onMenu={() => setMenu(x.story)} onPerson={setPerson} open={false} line={x.replies.length > 0} />}
        renderItem={({ item: r, index }) => (
          // Not one element to a screen reader, or the buttons inside couldn't be reached.
          <Pressable accessible={false} onLongPress={() => (buzz(), setHeld(r.id))} style={s.reply}>
            <View style={{ alignItems: 'center', width: 40 }}>
              <Pressable onPress={() => setPerson(r.author)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${r.author.name}`, `See ${r.author.name}’s profile`)}><Face person={r.author} size={34} /></Pressable>
              {index < x.replies.length - 1 && <View style={s.thread} />}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => setPerson(r.author)} hitSlop={6}><T kind="bold">{userOf(r.author)}</T></Pressable>
                <View style={{ justifyContent: 'center', marginLeft: -3 }}><FriendMark id={r.author.id} words /></View>
                <T color={c.soft} style={{ flex: 1 }}>{ago(r.at, lang)}</T>
                <Pressable onPress={() => setHeld(r.id)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t(`Tuỳ chọn cho bình luận của ${r.author.name}`, `Options for ${r.author.name}’s comment`)}><DotsThreeIcon size={20} color={c.soft} weight="bold" /></Pressable>
              </View>
              <Mentions text={r.text} />
              <ReactionChips counts={r.reactions ?? {}} mine={r.reacted ?? null} onReact={(v) => reactTo(r.id, v)} />
              <View style={s.acts}>
              <ReactButtons size={18} counts={r.reactions ?? {}} mine={r.reacted ?? null} onReact={(v) => reactTo(r.id, v)} />
              <Pressable onPress={() => setText(`${text ? `${text.trimEnd()} ` : ''}@${userOf(r.author)} `)} hitSlop={8} style={{ paddingHorizontal: 8 }}>
                <T kind="small" color={c.soft}>{t('Trả lời', 'Reply')}</T>
              </Pressable>
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={<T color={c.soft} style={{ textAlign: 'center', padding: 24 }}>{t('Chưa ai trả lời. Mở đầu đi!', 'No replies yet. Start the thread!')}</T>}
      />
      {suggest.length > 0 && (
        <View style={s.suggest}>
          {suggest.map((p) => (
            <Pressable key={p.id} onPress={() => mention(p)} accessibilityRole="button" style={({ pressed }) => [s.person, pressed && { backgroundColor: c.well }]}>
              <Face person={p} size={30} />
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><T kind="bold">{userOf(p)}</T><FriendMark id={p.id} words /></View>
                <T kind="small" color={c.soft}>{p.name}{p.id === x.story.author.id ? t(' · người đăng', ' · posted this') : ''}</T>
              </View>
            </Pressable>
          ))}
        </View>
      )}
      <View style={[s.compose, { paddingBottom: bottom + 8 }]}>
        {me && <View style={{ marginRight: 4 }}><Face person={me} size={32} /></View>}
        <Input
          value={text}
          onChangeText={setText}
          placeholder={t(`Trả lời ${userOf(x.story.author)}…`, `Reply to ${userOf(x.story.author)}…`)}
          placeholderTextColor={c.soft}
          multiline
          maxLength={300}
          style={s.input}
          accessibilityLabel={t('Câu trả lời', 'Your reply')}
        />
        <Pressable onPress={() => setText(`${text}${text && !text.endsWith(' ') ? ' ' : ''}@`)} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('Nhắc ai đó', 'Mention someone')}>
          <AtIcon size={22} color={c.soft} weight="bold" />
        </Pressable>
        <Pressable onPress={send} disabled={busy || !text.trim()} hitSlop={6} accessibilityRole="button" accessibilityLabel={t('Gửi', 'Send')} style={[s.send, (!text.trim() || busy) && { opacity: 0.4 }]}>
          <PaperPlaneRightIcon size={18} color="#FFFFFF" weight="fill" />
        </Pressable>
      </View>
      <PersonSheet person={person} onClose={() => setPerson(null)} />
      <StoryMenu story={menu} onClose={() => setMenu(null)} onGone={back} />
      <Sheet open={!!held} onClose={shut}>
        {(() => {
          const r = x.replies.find((y) => y.id === held)
          if (!r) return null
          // Your own comment, or any under your post, can be deleted; anyone else's can be reported.
          const canDelete = r.mine || x.story.author.id === me?.id
          if (step === 'menu')
            return (
              <>
                {canDelete && <Btn tone="danger" label={t('Xoá bình luận', 'Delete comment')} onPress={() => setStep('delete')} />}
                {!r.mine && <Btn tone="white" label={t('Báo cáo bình luận', 'Report comment')} onPress={() => setStep('report')} />}
                <Btn tone="plain" label={t('Thôi', 'Cancel')} onPress={shut} />
              </>
            )
          if (step === 'delete')
            return (
              <>
                <T kind="title">{t('Xoá câu trả lời này?', 'Delete this reply?')}</T>
                <Btn tone="danger" label={t('Xoá', 'Delete')} disabled={busy} onPress={async () => (await go(() => call('unreply', { story: id, reply: r.id }))) && shut()} />
                <Btn tone="white" label={t('Thôi', 'Cancel')} onPress={shut} />
              </>
            )
          if (step === 'report')
            return (
              <>
                <T kind="title">{t('Có chuyện gì với bình luận này?', 'What’s wrong with this comment?')}</T>
                <T color={c.soft}>{t(`${r.author.name} không biết ai báo cáo.`, `${r.author.name} won’t know who reported it.`)}</T>
                <Chips>{[t('Quấy rối, xúc phạm', 'Harassment or insults'), t('Thù ghét', 'Hate'), t('Quảng cáo, lừa đảo', 'Ads or scams'), t('Nội dung không phù hợp', 'Inappropriate')].map((w) => <Chip key={w} label={w} on={why === w} onPress={() => setWhy(w)} />)}</Chips>
                <Field label={t('Hoặc kể thêm', 'Or tell us more')} value={why} onChangeText={setWhy} maxLength={500} />
                <Btn tone="danger" label={t('Báo cáo', 'Report')} disabled={busy || !why.trim()} onPress={async () => (await go(() => call('reportReply', { story: id, reply: r.id, why }))) && setStep('reported')} />
                <Btn tone="plain" label={t('Quay lại', 'Back')} onPress={() => setStep('menu')} />
              </>
            )
          return (
            <>
              <T kind="title">{t('Cảm ơn bạn đã báo', 'Thanks for telling us')}</T>
              <T>{t('Đội Scooch sẽ xem lại. Người viết sẽ không biết ai báo.', 'The Scooch team will review it. The writer won’t know it was you.')}</T>
              <Btn label={t('Xong', 'Done')} onPress={shut} />
            </>
          )
        })()}
      </Sheet>
    </KeyboardAvoidingView>
  )
}

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: c.line },
  reply: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 12 },
  acts: { flexDirection: 'row', alignItems: 'center', marginLeft: -8, zIndex: 5 },
  thread: { flex: 1, width: 2, backgroundColor: c.line, marginTop: 6, borderRadius: 1, minHeight: 12 },
  suggest: { borderTopWidth: 1, borderTopColor: c.line, paddingVertical: 4, backgroundColor: c.white },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
  compose: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingTop: 8, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.white },
  input: { flex: 1, fontFamily: body, fontSize: INPUT, color: c.ink, maxHeight: 110, paddingVertical: 8 },
  send: { width: 36, height: 36, borderRadius: 18, backgroundColor: paint.go, alignItems: 'center', justifyContent: 'center' },
}))
