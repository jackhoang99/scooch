import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { USERNAME, colors, diets, dishes, handle, languages, mascots, mbtis, signs } from '../shared/core'
import type { Gender, Profile } from '../shared/core'
import { cities } from '../shared/places'
import { dishArt, mascotArt } from './art'
import { ArrowLeftIcon, CheckIcon, PlusIcon, XIcon } from './icons'
import { Strength } from './Strength'
import { useDo, useStore } from './store'
import { Stool } from './TableArt'
import { c, sheet } from './theme'
import { dismissMode, useKeepInView, useKeyboardOpen } from './keyboard'
import { Btn, Chip, Chips, Field, Pic, Round, Sheet, T } from './ui'
import { dietName, dishName, drinkName, languageName, pairs, promptGroups, prompts, signName, spiceName, talkName } from './words'

const flip = <X,>(list: X[], x: X) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])
const STEPS = 6
/** Like Hinge: three written prompts make a profile people can start a chat from. */
const PROMPT_SLOTS = 3
type Draft = Omit<Profile, 'gender' | 'username'> & { gender?: Gender }
const blank: Draft = {
  name: '', mascot: 'cat', color: 'red', birthYear: 0, city: 'Sài Gòn', foods: [], diets: [], talk: 2, languages: ['vi'], prompts: [], work: '',
  home: '', sign: '', mbti: '', spice: 0, drinks: 0, picks: [],
}

/** Six short steps to join, asking about you the way a dating profile does, and the same form again to edit later. */
export function ProfileForm({ onBack, onSaved, only }: { onBack: () => void; onSaved?: () => void; /** Just this page of the form, saved from right there. */ only?: number }) {
  const { me, call, t, say } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const typing = useKeyboardOpen()
  const keep = useKeepInView()
  const [step, setStep] = useState(only ?? 0)
  const [p, setP] = useState<Draft>(() => (me ? { ...blank, ...me } : blank))
  const [year, setYear] = useState(me ? String(me.birthYear) : '')
  const set = (more: Partial<Draft>) => setP((old) => ({ ...old, ...more }))
  const [agreed, setAgreed] = useState(false)
  // The username follows the name until it's typed in by hand.
  const [username, setUsername] = useState(me?.username ?? '')
  const [ownName, setOwnName] = useState(!!me)
  const shown = ownName ? username : handle(p.name.trim() || 'friend')
  const [free, setFree] = useState<boolean | null>(null)
  useEffect(() => {
    setFree(null)
    if (!USERNAME.test(shown) || shown === me?.username) return setFree(USERNAME.test(shown) ? true : null)
    let on = true
    // Asked a beat after each keystroke, during sign-up too, so a taken name shows as you type.
    const id = setTimeout(() => {
      call('nameFree', { username: shown }).then((r) => on && setFree(r.free), () => on && setFree(null))
    }, 200)
    return () => (on = false, clearTimeout(id))
  }, [shown, me, call])
  // Which prompt slot the picker is choosing for, if it is open.
  const [picking, setPicking] = useState<number | null>(null)
  // The slot whose prompt was just chosen: its answer box opens the keyboard straight away.
  const [fresh, setFresh] = useState<number | null>(null)
  const ok = [
    p.name.trim().length > 0 && USERNAME.test(shown) && free !== false,
    /^\d{4}$/.test(year) && !!p.gender,
    p.foods.length > 0,
    p.languages.length > 0,
    true,
    p.prompts.length === PROMPT_SLOTS && p.prompts.every((x) => x.a.trim()) && (!!me || agreed),
  ][step]

  const oldest = new Date().getFullYear() - 19

  const next = async () => {
    if (step === 1 && Number(year) > oldest) return say('too-young')
    if (step < STEPS - 1 && only === undefined) return setStep(step + 1)
    const { name, mascot, color, city, foods, diets: d, talk, gender, languages: l, prompts: pr, work, home, sign, mbti, spice, drinks, picks } = p
    const saved = {
      name, mascot, color, city, foods, diets: d, talk, gender: gender!, birthYear: Number(year), languages: l,
      prompts: pr.map((x) => ({ ...x, a: x.a.trim() })), work: work.trim(), home: home.trim(), sign, mbti, spice, drinks, picks,
      agreed: me ? undefined : agreed,
      // Left out when it hasn't changed, so saving something else never trips over it.
      username: shown === me?.username ? undefined : shown,
    }
    if (await go(() => call('save', saved), ['Đang lưu hồ sơ…', 'Saving your profile…'])) onSaved?.()
  }

  const choose = (q: number) => {
    if (picking === null) return
    const list = [...p.prompts]
    if (picking < list.length) list[picking] = { q, a: list[picking].a }
    else list.push({ q, a: '' })
    setPicking(null)
    // Once the list has slid away, the answer box appears and opens the keyboard: one movement at a time.
    setTimeout(() => {
      set({ prompts: list })
      setFresh(picking)
    }, 380)
  }
  const pick = (q: number, a: 0 | 1) => {
    const had = p.picks.find((x) => x.q === q)
    set({ picks: had?.a === a ? p.picks.filter((x) => x.q !== q) : [...p.picks.filter((x) => x.q !== q), { q, a }] })
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? undefined : 'height'} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (step && only === undefined ? setStep(step - 1) : onBack())}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        {only === undefined && <View style={s.dots} accessibilityLabel={t(`Bước ${step + 1} trên ${STEPS}`, `Step ${step + 1} of ${STEPS}`)}>
          {Array.from({ length: STEPS }, (_, i) => <View key={i} style={[s.dot, i <= step && { backgroundColor: c.ink }]} />)}
        </View>}
      </View>
      {/* On iPhone the list makes room for the keyboard itself and keeps the box you're typing in above it. */}
      <ScrollView key={step} {...keep} keyboardShouldPersistTaps="handled" keyboardDismissMode={dismissMode} contentContainerStyle={s.in}>
        {step === 0 && (
          <>
            <T kind="big">{t('Bạn là ai trong bàn?', 'Who are you at the table?')}</T>
            <View style={s.hero}>
              <Stool size={150} color={p.color} />
              <Pic art={mascotArt[p.mascot]} size={118} style={{ position: 'absolute', top: 12 }} />
            </View>
            <Field label={t('Mọi người gọi bạn là', 'People call you')} value={p.name} onChangeText={(name) => set({ name })} maxLength={20} autoComplete="given-name" />
            <Field
              label={t('Tên người dùng', 'Username')}
              value={shown}
              onChangeText={(u) => (setOwnName(true), setUsername(u.toLowerCase().replace(/[^a-z0-9._]/g, '')))}
              maxLength={20}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              note={
                !USERNAME.test(shown) ? t('2–20 ký tự: chữ thường, số, dấu chấm hoặc gạch dưới.', '2–20 characters: lowercase letters, numbers, dots or underscores.')
                : free === false ? t(`@${shown} đã có người dùng. Thử tên khác nhé.`, `@${shown} is taken. Try another.`)
                : free === null ? t(`Đang xem @${shown} còn trống không…`, `Checking @${shown}…`)
                : t(`✓ @${shown} còn trống. Mọi người thấy bạn là @${shown}.`, `✓ @${shown} is free. People see you as @${shown}.`)
              }
            />
            <View style={s.grid}>
              {mascots.map((m) => (
                <Pressable key={m} onPress={() => set({ mascot: m })} accessibilityRole="button" accessibilityLabel={m} accessibilityState={{ selected: p.mascot === m }} style={[s.mascot, p.mascot === m && { borderColor: c.ink }]}>
                  <Pic art={mascotArt[m]} size={40} />
                </Pressable>
              ))}
            </View>
            <View style={s.colors}>
              {colors.map((k) => (
                <Pressable key={k} onPress={() => set({ color: k })} accessibilityRole="button" accessibilityLabel={k} accessibilityState={{ selected: p.color === k }} style={[s.color, { backgroundColor: c.stool[k] }, p.color === k && { borderColor: c.ink }]} />
              ))}
            </View>
          </>
        )}
        {step === 1 && (
          <>
            <T kind="big">{t('Đôi dòng cho an toàn', 'A few things for safety')}</T>
            <Field label={t('Năm sinh', 'Birth year')} value={year} onChangeText={(y) => {
              const d = y.replace(/\D/g, '')
              setYear(d)
              // The number pad has no Done key: put it away once the year is complete.
              if (d.length === 4) Keyboard.dismiss()
            }} keyboardType="number-pad" maxLength={4} note={t(`Dành cho người sinh năm ${oldest} trở về trước. Người khác thấy năm sinh của bạn.`, `For people born in ${oldest} or earlier. Others can see your birth year.`)} />
            <Group title={t('Giới tính', 'Gender')} note={t('Chỉ dùng cho bàn dành riêng cho nữ, không hiện trên hồ sơ và không đổi được sau này.', 'Only used for women-only tables. It isn’t shown on your profile and can’t be changed later.')}>
              {([['woman', 'Nữ', 'Woman'], ['man', 'Nam', 'Man'], ['other', 'Khác', 'Another']] as const).map(([g, vi, en]) => (
                <Chip key={g} label={t(vi, en)} on={p.gender === g} onPress={() => !me && set({ gender: g })} style={me && p.gender !== g ? { opacity: 0.4 } : undefined} />
              ))}
            </Group>
            <Group title={t('Bạn ăn ở đâu?', 'Where do you eat?')}>
              {cities.map((c) => <Chip key={c} label={c} on={p.city === c} onPress={() => set({ city: c })} />)}
            </Group>
          </>
        )}
        {step === 2 && (
          <>
            <T kind="big">{t('Gu của bạn là gì?', 'What’s your taste?')}</T>
            <View style={s.grid}>
              {dishes.map((d) => {
                const on = p.foods.includes(d)
                return (
                  <Pressable key={d} onPress={() => set({ foods: flip(p.foods, d) })} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.dish, on && { backgroundColor: c.ink }]}>
                    <Pic art={dishArt[d]} size={46} />
                    <T kind="small" color={on ? c.white : c.ink} style={{ textAlign: 'center', fontSize: 13, letterSpacing: -0.2 }}>{t(...dishName[d])}</T>
                  </Pressable>
                )
              })}
            </View>
            <Group title={t('Ăn cay tới đâu?', 'How much chilli?')}>
              {([1, 2, 3] as const).map((n) => <Chip key={n} label={`${'🌶'.repeat(n)} ${t(...spiceName[n])}`} on={p.spice === n} onPress={() => set({ spice: p.spice === n ? 0 : n })} />)}
            </Group>
            <Group title={t('Có kiêng gì không?', 'Anything you don’t eat?')}>
              {diets.map((d) => <Chip key={d} label={t(...dietName[d])} on={p.diets.includes(d)} onPress={() => set({ diets: flip(p.diets, d) })} />)}
            </Group>
            <Group title={t('Bia rượu thì sao?', 'Drinks?')}>
              {([1, 2, 3] as const).map((n) => <Chip key={n} label={t(...drinkName[n])} on={p.drinks === n} onPress={() => set({ drinks: p.drinks === n ? 0 : n })} />)}
            </Group>
            <Group title={t('Trong bàn ăn, bạn thường', 'At the table, you')}>
              {([1, 2, 3] as const).map((n) => <Chip key={n} label={t(...talkName[n])} on={p.talk === n} onPress={() => set({ talk: n })} />)}
            </Group>
          </>
        )}
        {step === 3 && (
          <>
            <View style={{ gap: 6 }}>
              <T kind="big">{t('Vài điều cơ bản', 'The basics')}</T>
              <T color={c.soft}>{t('Hiện thành một dải trên hồ sơ. Bỏ qua cái nào cũng được.', 'They show as one strip on your profile. Skip any you like.')}</T>
            </View>
            <Group title={t('Bạn nói được tiếng gì?', 'Which languages can you chat in?')}>
              {languages.map((l) => <Chip key={l} label={t(...languageName[l])} on={p.languages.includes(l)} onPress={() => set({ languages: flip(p.languages, l) })} />)}
            </Group>
            <Field label={t('Bạn làm gì?', 'What do you do?')} value={p.work} onChangeText={(work) => set({ work })} maxLength={40} placeholder={t('Thiết kế, sinh viên, bán cà phê…', 'Designer, student, coffee cart…')} />
            <Field label={t('Quê bạn ở đâu?', 'Where’s home?')} value={p.home} onChangeText={(home) => set({ home })} maxLength={30} placeholder={t('Huế, Cần Thơ, Hà Nội…', 'Huế, Cần Thơ, Hà Nội…')} />
            <Group title={t('Cung hoàng đạo', 'Star sign')}>
              {signs.map((g) => <Chip key={g} label={t(...signName[g])} on={p.sign === g} onPress={() => set({ sign: p.sign === g ? '' : g })} />)}
            </Group>
            <Group title="MBTI">
              {mbtis.map((m) => <Chip key={m} label={m} on={p.mbti === m} onPress={() => set({ mbti: p.mbti === m ? '' : m })} style={s.mbti} />)}
            </Group>
          </>
        )}
        {step === 4 && (
          <>
            <View style={{ gap: 6 }}>
              <T kind="big">{t('Chọn một', 'This or that')}</T>
              <T color={c.soft}>{t('Chọn nhanh, đừng nghĩ nhiều. Bạn ăn chung sẽ thấy hai người giống nhau chỗ nào.', 'Quick picks, don’t overthink it. Table mates see where you match.')}</T>
            </View>
            {pairs.map(([left, right], q) => {
              const mine = p.picks.find((x) => x.q === q)?.a
              return (
                <View key={q} style={s.pair} accessibilityRole="radiogroup">
                  {([left, right] as const).map((side, a) => (
                    <Pressable
                      key={a}
                      onPress={() => pick(q, a as 0 | 1)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: mine === a }}
                      style={({ pressed }) => [s.side, mine === a && s.sideOn, mine !== undefined && mine !== a && { opacity: 0.55 }, pressed && { transform: [{ scale: 0.97 }] }]}
                    >
                      <T kind="bold" color={mine === a ? c.white : c.ink} style={{ textAlign: 'center' }}>{t(...side)}</T>
                    </Pressable>
                  ))}
                  <View style={s.or} pointerEvents="none"><T kind="bold" style={{ fontSize: 12, lineHeight: 16 }}>{t('hay', 'or')}</T></View>
                </View>
              )
            })}
          </>
        )}
        {step === 5 && (
          <>
            <View style={{ gap: 6 }}>
              <T kind="big">{t('Trả lời 3 câu', 'Answer 3 prompts')}</T>
              <T color={c.soft}>{t('Đây là thứ chủ bàn đọc đầu tiên, và là chỗ người khác bắt chuyện với bạn.', 'Hosts read these first, and they’re what people start chatting about.')}</T>
            </View>
            {Array.from({ length: PROMPT_SLOTS }, (_, i) => {
              const x = p.prompts[i]
              if (!x)
                return (
                  <Pressable key={i} onPress={() => setPicking(i)} disabled={i > p.prompts.length} accessibilityRole="button" style={({ pressed }) => [s.empty, i > p.prompts.length && { opacity: 0.45 }, pressed && { transform: [{ scale: 0.98 }] }]}>
                    <View style={{ flex: 1 }}>
                      <T kind="bold">{t('Chọn một câu hỏi', 'Select a prompt')}</T>
                      <T kind="small" color={c.soft}>{t('Và trả lời theo cách của bạn', 'And answer it your way')}</T>
                    </View>
                    <View style={s.plus}><PlusIcon size={20} color={c.white} weight="bold" /></View>
                  </Pressable>
                )
              return (
                <View key={i} style={s.prompt}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Pressable onPress={() => setPicking(i)} accessibilityRole="button" accessibilityHint={t('Đổi câu hỏi', 'Change the prompt')} style={{ flex: 1 }}>
                      <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{t(...prompts[x.q])}</T>
                    </Pressable>
                    <Round label={t('Bỏ câu này', 'Remove this prompt')} onPress={() => set({ prompts: p.prompts.filter((_, j) => j !== i) })} style={{ width: 36, height: 36, backgroundColor: c.paper }}><XIcon size={16} color={c.ink} weight="bold" /></Round>
                  </View>
                  <Field label={t('Câu trả lời của bạn', 'Your answer')} value={x.a} onChangeText={(a) => set({ prompts: p.prompts.map((y, j) => (j === i ? { ...y, a } : y)) })} autoFocus={fresh === i && !x.a} maxLength={120} multiline style={s.answer} note={`${x.a.length}/120`} />
                </View>
              )
            })}
            <Strength person={{ ...p, prompts: p.prompts.filter((x) => x.a.trim()) }} />
            {!me && (
              <Pressable onPress={() => setAgreed(!agreed)} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} style={s.agree}>
                <View style={[s.box, agreed && { backgroundColor: c.ink }]}>{agreed && <CheckIcon size={18} color={c.white} weight="bold" />}</View>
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
        <Btn
          label={only !== undefined ? t('Lưu', 'Save') : step === 4 && !p.picks.length ? t('Bỏ qua', 'Skip') : step < STEPS - 1 ? t('Tiếp', 'Next') : me ? t('Lưu', 'Save') : t('Xem bàn nào còn chỗ', 'See who has room')}
          onPress={next}
          disabled={!ok || busy}
        />
      </View>
      <PromptPicker open={picking !== null} taken={p.prompts.filter((_, j) => j !== picking).map((x) => x.q)} onPick={choose} onClose={() => setPicking(null)} />
    </KeyboardAvoidingView>
  )
}

const Group = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <View style={{ gap: 8 }}>
    <T kind="bold">{title}</T>
    <Chips>{children}</Chips>
    {note && <T kind="small" color={c.soft}>{note}</T>}
  </View>
)

/** Prompts in groups, one tap to pick. */
function PromptPicker({ open, taken, onPick, onClose }: { open: boolean; taken: number[]; onPick: (q: number) => void; onClose: () => void }) {
  const { t } = useStore()
  const [group, setGroup] = useState(0)
  return (
    <Sheet open={open} onClose={onClose}>
      <T kind="title">{t('Chọn một câu hỏi', 'Pick a prompt')}</T>
      <Chips>{promptGroups.map(([name], i) => <Chip key={i} label={t(...name)} on={group === i} onPress={() => setGroup(i)} />)}</Chips>
      <View style={{ gap: 8 }}>
        {promptGroups[group][1].map((q) => (
          <Pressable key={q} onPress={() => onPick(q)} disabled={taken.includes(q)} accessibilityRole="button" style={({ pressed }) => [s.option, taken.includes(q) && { opacity: 0.35 }, pressed && { backgroundColor: c.line }]}>
            <T kind="bold" style={{ fontSize: 17 }}>{t(...prompts[q])}</T>
          </Pressable>
        ))}
      </View>
    </Sheet>
  )
}

const s = sheet(() => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingBottom: 8 },
  dots: { flex: 1, flexDirection: 'row', gap: 5, paddingRight: 8 },
  dot: { flex: 1, height: 8, borderRadius: 4, backgroundColor: c.line },
  in: { padding: 22, gap: 22 },
  away: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
  hero: { alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  mascot: { width: 54, height: 54, borderRadius: 18, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  colors: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  color: { width: 46, height: 46, borderRadius: 16, borderWidth: 4, borderColor: 'transparent' },
  dish: { width: 80, minHeight: 92, borderRadius: 20, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, paddingHorizontal: 2, gap: 2 },
  mbti: { minWidth: 72, justifyContent: 'center' },
  pair: { flexDirection: 'row', gap: 8 },
  side: { flex: 1, minHeight: 64, borderRadius: 20, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  sideOn: { backgroundColor: c.ink },
  or: { position: 'absolute', left: '50%', top: '50%', width: 34, height: 24, marginLeft: -17, marginTop: -12, borderRadius: 12, backgroundColor: c.paper, alignItems: 'center', justifyContent: 'center' },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 84, borderRadius: 24, borderWidth: 2, borderStyle: 'dashed', borderColor: c.soft, padding: 18 },
  plus: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' },
  prompt: { backgroundColor: c.white, borderRadius: 24, padding: 16, gap: 8 },
  answer: { minHeight: 84, textAlignVertical: 'top', fontSize: 17 },
  option: { backgroundColor: c.white, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 14 },
  agree: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 4 },
  box: { width: 28, height: 28, borderRadius: 9, borderWidth: 2, borderColor: c.ink, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
}))
