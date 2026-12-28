import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { USERNAME, colors, mascots, signs } from '../shared/core'
import type { Gender, Language, Profile } from '../shared/core'
import { BADGE_PINS } from '../shared/badges'
import type { BadgeId } from '../shared/badges'
import { badges, factsOf } from './badges'
import { INK } from './badgeArt'
import { ScenePicker, sceneOf } from './Cover'
import { FramePicker, frameOf } from './FramePicker'
import { useFrame } from './frame'
import { fold } from './search'
import { ProfilePass } from './PersonCard'
import { cities, firstScene } from '../shared/places'
import { mascotArt } from './art'
import { ArrowLeftIcon, CheckIcon, PlusIcon, XIcon } from './icons'
import { Chatter, Chillies, Columns, Glasses, PAPER, PICKED, PicTag, StoolSteps, TablePass, Tag } from './signupArt'
import { Stool } from './StreetCorner'
import { WideSign } from './StreetMoment'
import { Strength } from './Strength'
import { LanguagePicker } from './LanguagePicker'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { dismissMode, useKeepInView, useKeyboardOpen } from './keyboard'
import { Field, Pic, Round, Sheet, T } from './ui'
import { avoids, drinkName, languageName, onePerTopic, promptGroups, prompts, signName, speaksOf, spiceName, talkName, topicOf } from './words'

const flip = <X,>(list: X[], x: X) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])
const STEPS = 5
/** Nearly everyone speaks one of these. */
const MAIN: Language[] = ['vi', 'en']
/** One written answer for each topic makes a profile people can start a chat from. */
const PROMPT_SLOTS = promptGroups.length
type Draft = Omit<Profile, 'gender' | 'username'> & { gender?: Gender }
const blank: Draft = {
  name: '', mascot: 'cat', color: 'red', birthYear: 0, city: 'Sài Gòn', foods: [], diets: [], avoid: '', talk: 2, languages: ['vi'], prompts: [], work: '',
  home: '', sign: '', mbti: '', spice: 0, drinks: 0, picks: [],
}

/** Five short steps to join, asking about you the way a dating profile does, and the same form again to edit later. */
export function ProfileForm({ onBack, onSaved, only, from = 0, scenes }: { /** Open on the backgrounds. */ scenes?: boolean; onBack: () => void; onSaved?: () => void; /** Just this page of the form, saved from right there. */ only?: number; /** The page to start on, skipping the ones before it. */ from?: number }) {
  const { me, call, t, say } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { width, height: tall } = useFrame()
  const typing = useKeyboardOpen()
  const keep = useKeepInView()
  const [step, setStep] = useState(only ?? from)
  // The furthest they've got, so going back doesn't take anything off the pass. Someone who's in has all of it.
  const [far, setFar] = useState(me ? STEPS : step)
  // Each page starts at the top, where the pass is.
  useEffect(() => keep.ref.current?.scrollTo({ y: 0, animated: false }), [step]) // eslint-disable-line react-hooks/exhaustive-deps
  const [p, setP] = useState<Draft>(() => (me ? { ...blank, ...me, languages: speaksOf(me), avoid: avoids(me, t) } : blank))
  const [year, setYear] = useState(me ? String(me.birthYear) : '')
  const set = (more: Partial<Draft>) => setP((old) => ({ ...old, ...more }))
  const [agreed, setAgreed] = useState(false)
  // Starts empty for new people: it's theirs to choose, and it can't be changed later.
  const [username, setUsername] = useState(me?.username ?? '')
  const [free, setFree] = useState<boolean | null>(null)
  useEffect(() => {
    setFree(null)
    if (!USERNAME.test(username) || username === me?.username) return setFree(USERNAME.test(username) ? true : null)
    let on = true
    // Asked a beat after each keystroke, during sign-up too, so a taken name shows as you type.
    const id = setTimeout(() => {
      call('nameFree', { username }).then((r) => on && setFree(r.free), () => on && setFree(null))
    }, 200)
    return () => (on = false, clearTimeout(id))
  }, [username, me, call])
  // Frames come from badges, so they're only here once you're in. A locked one can be tried on, never saved.
  const all = useMemo(() => (me ? badges(factsOf(me)) : []), [me])
  const pins = me?.pins?.map((x) => x.id)
  const worn = pins?.[0] ?? null
  const [tab, setTab] = useState<'mascot' | 'frame' | 'scene'>(scenes && me?.scene ? 'scene' : 'mascot')
  // Joining, there's already one behind you, from your city. It follows the city until you pick one yourself.
  const [any] = useState(() => String(Math.random()))
  const [picked, setScene] = useState(me ? sceneOf(me) : '')
  const scene = picked || firstScene(p.city, any)
  const [frame, setFrame] = useState<BadgeId | null>(worn)
  const [trying, setTrying] = useState<BadgeId | null>(worn)
  const tried = all.find((b) => b.id === trying)
  // Which prompt slot the picker is choosing for, if it is open.
  const [picking, setPicking] = useState<number | null>(null)
  // The slot whose prompt was just chosen: its answer box opens the keyboard straight away.
  const [fresh, setFresh] = useState<number | null>(null)
  const inSlot = (i: number) => p.prompts.find((x) => topicOf(x.q) === i)
  const answered = promptGroups.filter((_, i) => inSlot(i)?.a.trim()).length
  // The first thing still needed on this step, said above the grey button. Nothing missing means you can go on.
  const missing = [
    !p.name.trim() ? t('Ghi tên của bạn nữa nhé.', 'Add your name to go on.')
    : !username ? t('Chọn tên người dùng nữa nhé.', 'Choose a username to go on.')
    : !USERNAME.test(username) ? t('Tên người dùng cần 2–20 ký tự.', 'Your username needs 2–20 characters.')
    : free === false ? t('Chọn tên người dùng khác nhé.', 'Pick another username to go on.')
    : '',
    !/^\d{4}$/.test(year) ? t('Ghi năm sinh, đủ 4 số.', 'Add your birth year, all 4 digits.')
    : Number(year) < 1930 ? t('Năm sinh phải từ 1930 trở đi.', 'The birth year has to be 1930 or later.')
    : !p.gender ? t('Chọn giới tính nữa nhé.', 'Pick your gender to go on.')
    : '',
    '',
    !p.languages.length ? t('Chọn ít nhất một ngôn ngữ.', 'Pick at least one language.') : '',
    answered < PROMPT_SLOTS ? t(`Còn ${PROMPT_SLOTS - answered} câu chưa trả lời.`, PROMPT_SLOTS - answered === 1 ? '1 prompt left to answer.' : `${PROMPT_SLOTS - answered} prompts left to answer.`)
    : !me && !agreed ? t('Đánh dấu ô đồng ý với Quy tắc nữa nhé.', 'Tick the box to agree to the Rules.')
    : '',
  ][step]

  // The other languages have a screen of their own. The ones you pick there join the form.
  const [more, setMore] = useState(false)
  const speaks = (l: Language) => <Tag key={l} label={t(...languageName[l])} on={p.languages.includes(l)} onPress={() => set({ languages: flip(p.languages, l) })} />

  const oldest = new Date().getFullYear() - 19

  const next = () => {
    if (step === 1 && Number(year) > oldest) return say('too-young')
    if (step < STEPS - 1 && only === undefined) return (setFar(Math.max(far, step + 1)), setStep(step + 1))
    return save()
  }
  const save = async () => {
    const { name, mascot, color, city, foods, diets: d, avoid, talk, gender, languages: l, prompts: pr, work, home, sign, mbti, spice, drinks, picks } = p
    const saved = {
      name, mascot, color, city, foods, diets: d, avoid: avoid.trim(), talk, gender: gender!, birthYear: Number(year), languages: l,
      prompts: onePerTopic(pr.map((x) => ({ ...x, a: x.a.trim() })).filter((x) => x.a)), work: work.trim(), home: home.trim(), sign, mbti, spice, drinks, picks,
      agreed: me ? undefined : agreed,
      // Left out when it hasn't changed, so saving something else never trips over it.
      username: username === me?.username ? undefined : username,
    }
    const all = async () => {
      await call('save', saved)
      if (me) {
        if (scene !== sceneOf(me)) await call('scene', { area: scene })
        // You're in either way: without it, the server gives you one.
      } else await call('scene', { area: scene }).catch(() => {})
      if (pins && frame !== worn) await call('pins', { ids: frame ? [frame, ...pins.filter((x) => x !== frame)].slice(0, BADGE_PINS) : [] })
    }
    if (await go(all, ['Đang lưu hồ sơ…', 'Saving your profile…'])) onSaved?.()
  }

  const choose = (q: number) => {
    if (picking === null) return
    // Changing the question keeps what you wrote.
    const list = [...p.prompts.filter((x) => topicOf(x.q) !== picking), { q, a: inSlot(picking)?.a ?? '' }]
    setPicking(null)
    // Once the list has slid away, the answer box appears and opens the keyboard: one movement at a time.
    setTimeout(() => {
      set({ prompts: list })
      setFresh(picking)
    }, 380)
  }
  const box = { noteStyle: { color: c.ink, minHeight: 40 } }
  // What you'd say if someone asked, put together from what's filled in so far.
  const said = [
    p.languages.map((l) => t(...languageName[l])).join(', '), p.work.trim(), p.home.trim() && t(`quê ${p.home.trim()}`, `from ${p.home.trim()}`), p.sign && t(...signName[p.sign]),
  ].filter(Boolean).join(' · ')
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? undefined : 'height'} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (step > from && only === undefined ? setStep(step - 1) : onBack())}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        {only === undefined && <StoolSteps at={step - from} of={STEPS - from} person={p} label={t(`Bước ${step - from + 1} trên ${STEPS - from}`, `Step ${step - from + 1} of ${STEPS - from}`)} />}
      </View>
      {/* On iPhone the list makes room for the keyboard itself and keeps the box you're typing in above it. */}
      <ScrollView {...keep} keyboardShouldPersistTaps="handled" keyboardDismissMode={dismissMode} contentContainerStyle={s.in}>
        {/* One pass from the first page to the last. Editing, it's the one on your profile, as it will be once saved. */}
        {me ? (
          <ProfilePass editing person={{ ...me, ...p, speaks: p.languages, scene, work: p.work.trim(), home: p.home.trim(), avoid: p.avoid.trim() }} worn={tried ? frameOf(tried) : null} height={step === 0 ? 214 : 150} />
        ) : (
          <TablePass
            person={p} area={scene} username={username} year={year} city={p.city} height={Math.round(Math.min(136, Math.max(104, tall * 0.16)))}
            stamped={/^\d{4}$/.test(year) && Number(year) >= 1930 && Number(year) <= oldest}
            tasted={far >= 2} says={far >= 3 ? said || t('Kể mình nghe về bạn đi!', 'So, tell me about you!') : undefined} notes={answered}
          />
        )}
        {step === 0 && (
          <>
            <T kind="big">{me ? t('Diện mạo của bạn', 'Your look') : t('Bạn là ai?', 'Who are you?')}</T>
            {!me && (
            <>
            <Field label={t('Tên của bạn', 'Your name')} {...box} value={p.name} onChangeText={(name) => set({ name })} maxLength={20} autoComplete="given-name" />
            <Field
              {...box}
              label={t('Tên người dùng', 'Username')}
              value={username}
              onChangeText={(u) => setUsername(fold(u).replace(/[^a-z0-9._]/g, ''))}
              maxLength={20}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              note={
                !USERNAME.test(username) ? t('2–20 ký tự: chữ thường, số, dấu chấm hoặc gạch dưới.', '2–20 characters: lowercase letters, numbers, dots or underscores.')
                : free === false ? t(`@${username} đã có người dùng. Thử tên khác nhé.`, `@${username} is taken. Try another.`)
                : free === null ? t(`Đang xem @${username} còn trống không…`, `Checking @${username}…`)
                : t(`✓ @${username} còn trống. Mọi người thấy bạn là @${username}.`, `✓ @${username} is free. People see you as @${username}.`)
              }
            />
            </>
            )}
            {/* An older server can't keep a background, so there's no choosing one on it. */}
            {(pins || !me) && (
              <View style={s.tabs} accessibilityRole="tablist">
                {([['mascot', t('Linh vật', 'Mascot')], ...(me ? [['frame', `${t('Khung', 'Frame')} · ${all.filter((b) => b.level).length}/${all.length}`] as const] : []), ...(!me || me.scene ? [['scene', t('Nền', 'Background')] as const] : [])] as const).map(([k, words]) => (
                  <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} style={[s.tab, tab === k && { backgroundColor: INK }]}><T kind="bold" color={tab === k ? '#FFFFFF' : INK}>{words}</T></Pressable>
                ))}
              </View>
            )}
            {me && pins && tab === 'frame' ? (
              <FramePicker person={{ ...me, mascot: p.mascot, color: p.color }} all={all} trying={trying} wearing={frame} clears={pins.length > 1} onTry={(b) => {
                setTrying(b?.id ?? null)
                if (!b || b.level) setFrame(b?.id ?? null)
              }} />
            ) : tab === 'scene' ? (
              <ScenePicker value={scene} color={p.color} city={p.city} onPick={setScene} />
            ) : (
            <>
            <T kind="bold">{t('Chọn linh vật của bạn', 'Pick your mascot')}</T>
            <View style={s.grid}>
              {mascots.map((m) => (
                <Pressable key={m} onPress={() => set({ mascot: m })} accessibilityRole="button" accessibilityLabel={m} accessibilityState={{ selected: p.mascot === m }} style={[s.mascot, p.mascot === m && { backgroundColor: PICKED, borderColor: INK, transform: [{ rotate: '-4deg' }, { scale: 1.08 }] }]}>
                  <Pic art={mascotArt[m]} size={40} />
                </Pressable>
              ))}
            </View>
            <T kind="bold">{t('Chọn màu ghế', 'Pick your stool’s colour')}</T>
            <View style={s.colors}>
              {colors.map((k) => (
                <Pressable key={k} onPress={() => set({ color: k })} accessibilityRole="button" accessibilityLabel={k} accessibilityState={{ selected: p.color === k }} style={{ alignItems: 'center', opacity: p.color === k ? 1 : 0.75 }}>
                  {/* The one you've picked has you sitting on it. */}
                  <View style={{ height: 34, justifyContent: 'flex-end', marginBottom: -3, zIndex: 1 }}>{p.color === k && <Pic still art={mascotArt[p.mascot]} size={34} />}</View>
                  <Stool color={c.stool[k]} size={46} />
                </Pressable>
              ))}
            </View>
            </>
            )}
          </>
        )}
        {step === 1 && (
          <>
            {me ? <T kind="big">{t('Bạn ở đâu?', 'Where are you?')}</T> : (
            <>
            <T kind="big">{t('Để cho an toàn', 'To stay safe')}</T>
            <Field {...box} label={t('Năm sinh', 'Birth year')} value={year} onChangeText={(y) => {
              const d = y.replace(/\D/g, '')
              setYear(d)
              // The number pad has no Done key: put it away once the year is complete.
              if (d.length === 4) Keyboard.dismiss()
            }} keyboardType="number-pad" maxLength={4} note={/^\d{4}$/.test(year) && Number(year) < 1930 ? t('Năm sinh phải từ 1930 trở đi.', 'The birth year has to be 1930 or later.') : t(`Dành cho người sinh năm ${oldest} trở về trước. Người khác thấy năm sinh của bạn.`, `For people born in ${oldest} or earlier. Others can see your birth year.`)} />
            <Group cols={3} title={t('Giới tính', 'Gender')} note={t('Chỉ dùng cho bàn dành riêng cho nữ, không hiện trên hồ sơ và không đổi được sau này.', 'Only used for women-only tables. It isn’t shown on your profile and can’t be changed later.')}>
              {([['woman', 'Nữ', 'Woman'], ['man', 'Nam', 'Man'], ['other', 'Khác', 'Another']] as const).map(([g, vi, en]) => (
                <Tag key={g} label={t(vi, en)} on={p.gender === g} onPress={() => set({ gender: g })} />
              ))}
            </Group>
            </>
            )}
            <Group cols={3} title={t('Bạn ăn ở đâu?', 'Where do you eat?')}>
              {cities.map((c) => <Tag key={c} label={c} on={p.city === c} onPress={() => set({ city: c })} />)}
            </Group>
          </>
        )}
        {step === 2 && (
          <>
            <T kind="big">{t('Gu của bạn', 'Your taste')}</T>
            <Group row title={t('Ăn cay tới đâu?', 'How much chilli?')}>
              {([1, 2, 3] as const).map((n) => <PicTag key={n} label={t(...spiceName[n])} on={p.spice === n} onPress={() => set({ spice: p.spice === n ? 0 : n })}><Chillies n={n} /></PicTag>)}
            </Group>
            <Group row title={t('Bia rượu thì sao?', 'Drinks?')}>
              {([1, 2, 3] as const).map((n) => <PicTag key={n} label={t(...drinkName[n])} on={p.drinks === n} onPress={() => set({ drinks: p.drinks === n ? 0 : n })}><Glasses n={n} /></PicTag>)}
            </Group>
            <Group row title={t('Trong bàn ăn, bạn thường', 'At the table, you')}>
              {([1, 2, 3] as const).map((n) => <PicTag key={n} label={t(...talkName[n])} on={p.talk === n} onPress={() => set({ talk: n })}><Chatter n={n} /></PicTag>)}
            </Group>
            <Field {...box} label={t('Có kiêng gì không?', 'Anything you don’t eat?')} value={p.avoid} onChangeText={(avoid) => set({ avoid })} maxLength={80} placeholder={t('Không ăn bò, dị ứng tôm…', 'No beef, allergic to shrimp…')} />
          </>
        )}
        {step === 3 && (
          <>
            <View style={{ gap: 6 }}>
              <T kind="big">{t('Vài điều cơ bản', 'The basics')}</T>
              <T style={{ minHeight: width < 370 ? 72 : 48 }}>{t('Chạm vào những gì đúng với bạn. Phần này hiện trên hồ sơ, bỏ qua cũng được.', 'Tap what’s true for you. It shows on your profile, and you can skip any of it.')}</T>
            </View>
            <Group cols={3} title={t('Bạn nói được tiếng gì?', 'Which languages can you chat in?')}>
              {MAIN.map(speaks)}
              <Tag label={t('Tiếng khác', 'Other')} onPress={() => (Keyboard.dismiss(), setMore(true))} />
              {p.languages.filter((l) => !MAIN.includes(l)).map(speaks)}
            </Group>
            <LanguagePicker open={more} main={MAIN} picked={p.languages} onPick={(l) => set({ languages: flip(p.languages, l) })} onClose={() => setMore(false)} />
            <Field {...box} label={t('Bạn làm gì?', 'What do you do?')} value={p.work} onChangeText={(work) => set({ work })} maxLength={40} placeholder={t('Thiết kế, sinh viên, bán cà phê…', 'Designer, student, coffee cart…')} />
            <Field {...box} label={t('Quê bạn ở đâu?', 'Where’s home?')} value={p.home} onChangeText={(home) => set({ home })} maxLength={30} placeholder={t('Huế, Cần Thơ, Hà Nội…', 'Huế, Cần Thơ, Hà Nội…')} />
            <Group cols={3} title={t('Cung hoàng đạo (không bắt buộc)', 'Star sign (optional)')}>
              {signs.map((g) => <Tag key={g} label={t(...signName[g])} on={p.sign === g} onPress={() => set({ sign: p.sign === g ? '' : g })} />)}
            </Group>
          </>
        )}
        {step === 4 && (
          <>
            <View style={{ gap: 6 }}>
              <T kind="big">{t('Trả lời 3 câu', '3 questions')}</T>
              <T style={{ minHeight: width < 370 ? 72 : 48 }}>{t('Mỗi chủ đề chọn một câu hỏi rồi viết câu trả lời. Chủ bàn đọc phần này trước tiên.', 'Pick one question for each topic, then write your answer. Hosts read these first.')}</T>
            </View>
            {promptGroups.map(([topic], i) => {
              const x = inSlot(i)
              const card = !x ? (
                  <Pressable onPress={() => (Keyboard.dismiss(), setPicking(i))} accessibilityRole="button" accessibilityLabel={`${t(...topic)}: ${t('Chọn một câu hỏi', 'Select a prompt')}`} style={({ pressed }) => [s.empty, pressed && { transform: [{ scale: 0.98 }] }]}>
                    <View style={{ flex: 1 }}>
                      <T kind="bold">{t('Chọn một câu hỏi', 'Select a prompt')}</T>
                      <T kind="small" color={c.soft}>{t('Và trả lời theo cách của bạn', 'And answer it your way')}</T>
                    </View>
                    <View style={s.plus}><PlusIcon size={20} color="#FFFFFF" weight="bold" /></View>
                  </Pressable>
              ) : (
                <View style={s.prompt}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Pressable onPress={() => setPicking(i)} accessibilityRole="button" accessibilityHint={t('Đổi câu hỏi', 'Change the prompt')} style={{ flex: 1 }}>
                      <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{t(...prompts[x.q])}</T>
                    </Pressable>
                    <Round label={t('Bỏ câu này', 'Remove this prompt')} onPress={() => set({ prompts: p.prompts.filter((y) => topicOf(y.q) !== i) })} style={{ width: 36, height: 36, backgroundColor: c.well }}><XIcon size={16} color={c.ink} weight="bold" /></Round>
                  </View>
                  <Field label={t('Câu trả lời của bạn', 'Your answer')} value={x.a} onChangeText={(a) => set({ prompts: p.prompts.map((y) => (y.q === x.q ? { ...y, a } : y)) })} autoFocus={fresh === i && !x.a} maxLength={120} multiline style={s.answer} note={`${x.a.length}/120`} />
                </View>
              )
              return <View key={i} style={{ gap: 8 }}><T kind="bold" accessibilityRole="header">{t(...topic)}</T>{card}</View>
            })}
            <View style={s.strength}><Strength person={{ ...p, prompts: p.prompts.filter((x) => x.a.trim()) }} /></View>
            {!me && (
              <Pressable onPress={() => setAgreed(!agreed)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} style={s.agree}>
                <View style={[s.box, agreed && { backgroundColor: PICKED }]}>{agreed && <CheckIcon size={18} color={INK} weight="bold" />}</View>
                <T style={{ flex: 1 }}>
                  {t('Mình đủ 18 tuổi, đồng ý với ', 'I’m 18 or older and agree to the ')}
                  <T kind="bold" style={{ textDecorationLine: 'underline' }} onPress={() => router.push('/terms')}>{t('Quy tắc và Chính sách riêng tư', 'Rules and Privacy Policy')}</T>
                  {t(', và cho Scooch dùng giới tính, chế độ ăn để xếp bàn.', ', and let Scooch use my gender and diet to arrange tables.')}
                </T>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
      {/* Out of the way while you type; it's back as soon as the keyboard goes down. */}
      <View style={[{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: bottom + 16 }, typing && s.away]}>
        {!!missing && !busy && <T kind="small" accessibilityLiveRegion="polite" style={{ textAlign: 'center', marginBottom: 8 }}>{missing}</T>}
        <View style={{ flexDirection: 'row', gap: 10 }}>
        {/* Editing one thing shouldn't mean going through every page. */}
        {me && only === undefined && step < STEPS - 1 && <View style={{ flex: 1 }}><WideSign tone="paper" label={t('Lưu', 'Save')} onPress={save} disabled={!!missing || busy} /></View>}
        <View style={{ flex: 1 }}>
          <WideSign
            label={only !== undefined ? t('Lưu', 'Save') : step < STEPS - 1 ? t('Tiếp', 'Next') : me ? t('Lưu', 'Save') : t('Xong, vào Scooch', 'Done, take me in')}
            onPress={next}
            disabled={!!missing || busy}
          />
        </View>
        </View>
      </View>
      <PromptPicker topic={picking} now={picking === null ? undefined : inSlot(picking)?.q} onPick={choose} onClose={() => setPicking(null)} />
    </KeyboardAvoidingView>
  )
}

const Group = ({ title, note, row, cols = 3, children }: { title: string; note?: string; /** How many share a row: the same in every language, however long the words are. */ cols?: number; /** Drawn choices, sharing one row. */ row?: boolean; children: React.ReactNode }) => (
  <View style={{ gap: 8 }}>
    <T kind="bold">{title}</T>
    {row ? <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View> : <Columns of={cols}>{children}</Columns>}
    {note && <T kind="small" style={{ minHeight: 40 }}>{note}</T>}
  </View>
)

/** One topic's prompts, one tap to pick. */
function PromptPicker({ topic, now, onPick, onClose }: { /** Which topic it's open for, if it is. */ topic: number | null; /** The one picked already. */ now?: number; onPick: (q: number) => void; onClose: () => void }) {
  const { t } = useStore()
  // Still showing its topic while it slides away.
  const [last, setLast] = useState(0)
  if (topic !== null && topic !== last) setLast(topic)
  const [name, list] = promptGroups[topic ?? last]
  return (
    <Sheet open={topic !== null} onClose={onClose}>
      <T kind="title">{t(...name)}</T>
      <View style={{ gap: 8 }}>
        {list.map((q) => (
          <Pressable key={q} onPress={() => onPick(q)} accessibilityRole="button" accessibilityState={{ selected: q === now }} style={({ pressed }) => [s.option, (pressed || q === now) && { backgroundColor: PICKED }]}>
            <T kind="bold" color={INK} style={{ fontSize: 17 }}>{t(...prompts[q])}</T>
          </Pressable>
        ))}
      </View>
    </Sheet>
  )
}

const s = sheet(() => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingBottom: 8 },
  in: { padding: 22, gap: 22 },
  away: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
  tabs: { flexDirection: 'row', backgroundColor: PAPER, borderRadius: 16, padding: 3 },
  tab: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  mascot: { width: 54, height: 54, borderRadius: 14, backgroundColor: PAPER, alignItems: 'center', justifyContent: 'center', borderWidth: 2.2, borderColor: 'transparent' },
  colors: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 92, borderRadius: 26, borderWidth: 2, borderStyle: 'dashed', borderColor: c.soft, backgroundColor: c.white, paddingVertical: 18, paddingHorizontal: 22 },
  /** The same card a prompt sits on when others read it. */
  prompt: { backgroundColor: c.white, borderRadius: 26, padding: 22, gap: 10 },
  plus: { width: 40, height: 40, borderRadius: 20, borderWidth: 2.4, borderColor: INK, backgroundColor: '#17A86B', alignItems: 'center', justifyContent: 'center' },
  strength: { backgroundColor: c.white, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
  answer: { minHeight: 84, textAlignVertical: 'top', fontSize: 17 },
  option: { backgroundColor: PAPER, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 13 },
  agree: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 4 },
  box: { width: 28, height: 28, borderRadius: 8, borderWidth: 2.4, borderColor: INK, backgroundColor: PAPER, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
}))
