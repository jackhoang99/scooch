import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, diets, dishes, mascots } from '../shared/core'
import type { Gender, Profile } from '../shared/core'
import { cities } from '../shared/places'
import { dishArt, mascotArt } from './art'
import { ArrowLeftIcon } from './icons'
import { useDo, useStore } from './store'
import { Stool } from './TableArt'
import { ink, line, paper, soft, stool, white } from './theme'
import { Btn, Chip, Chips, Field, Pic, Round, T } from './ui'
import { dietName, dishName, talkName } from './words'

const flip = <X,>(list: X[], x: X) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x])

/** Three short steps to join, and the same form again to edit later. */
export function ProfileForm({ onBack, onSaved }: { onBack: () => void; onSaved?: () => void }) {
  const { me, call, t, say } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const [step, setStep] = useState(0)
  const [p, setP] = useState<Omit<Profile, 'gender'> & { gender?: Gender }>(
    () => me ?? { name: '', mascot: 'cat', color: 'red', birthYear: 0, city: 'Sài Gòn', foods: [], diets: [], talk: 2 },
  )
  const [year, setYear] = useState(me ? String(me.birthYear) : '')
  const set = (more: Partial<typeof p>) => setP((old) => ({ ...old, ...more }))
  const ok = [p.name.trim().length > 0, /^\d{4}$/.test(year) && !!p.gender, p.foods.length > 0][step]

  const oldest = new Date().getFullYear() - 19

  const next = async () => {
    if (step === 1 && Number(year) > oldest) return say('too-young')
    if (step < 2) return setStep(step + 1)
    const { name, mascot, color, city, foods, diets: d, talk, gender } = p
    if (await go(() => call('save', { name, mascot, color, city, foods, diets: d, talk, gender: gender!, birthYear: Number(year) }))) onSaved?.()
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: paper }}>
      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (step ? setStep(step - 1) : onBack())}><ArrowLeftIcon size={22} color={ink} weight="bold" /></Round>
        <View style={s.dots} accessibilityLabel={t(`Bước ${step + 1} trên 3`, `Step ${step + 1} of 3`)}>
          {[0, 1, 2].map((i) => <View key={i} style={[s.dot, i <= step && { backgroundColor: ink }]} />)}
        </View>
      </View>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={s.in}>
        {step === 0 && (
          <>
            <T kind="big">{t('Bạn là ai trong bàn?', 'Who are you at the table?')}</T>
            <View style={s.hero}>
              <Stool size={150} color={p.color} />
              <Pic art={mascotArt[p.mascot]} size={118} style={{ position: 'absolute', top: 12 }} />
            </View>
            <Field label={t('Mọi người gọi bạn là', 'People call you')} value={p.name} onChangeText={(name) => set({ name })} maxLength={20} autoComplete="given-name" />
            <View style={s.grid}>
              {mascots.map((m) => (
                <Pressable key={m} onPress={() => set({ mascot: m })} accessibilityRole="button" accessibilityLabel={m} accessibilityState={{ selected: p.mascot === m }} style={[s.mascot, p.mascot === m && { borderColor: ink }]}>
                  <Pic art={mascotArt[m]} size={40} />
                </Pressable>
              ))}
            </View>
            <View style={s.colors}>
              {colors.map((c) => (
                <Pressable key={c} onPress={() => set({ color: c })} accessibilityRole="button" accessibilityLabel={c} accessibilityState={{ selected: p.color === c }} style={[s.color, { backgroundColor: stool[c] }, p.color === c && { borderColor: ink }]} />
              ))}
            </View>
          </>
        )}
        {step === 1 && (
          <>
            <T kind="big">{t('Đôi dòng cho an toàn', 'A few things for safety')}</T>
            <Field label={t('Năm sinh', 'Birth year')} value={year} onChangeText={(y) => setYear(y.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} note={t(`Dành cho người sinh năm ${oldest} trở về trước. Người khác thấy năm sinh của bạn.`, `For people born in ${oldest} or earlier. Others can see your birth year.`)} />
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Giới tính', 'Gender')}</T>
              <Chips>
                {([['woman', 'Nữ', 'Woman'], ['man', 'Nam', 'Man'], ['other', 'Khác', 'Another']] as const).map(([g, vi, en]) => (
                  <Chip key={g} label={t(vi, en)} on={p.gender === g} onPress={() => !me && set({ gender: g })} style={me && p.gender !== g ? { opacity: 0.4 } : undefined} />
                ))}
              </Chips>
              <T kind="small" color={soft}>{t('Chỉ dùng cho bàn dành riêng cho nữ, không hiện trên hồ sơ và không đổi được sau này.', 'Only used for women-only tables. It isn’t shown on your profile and can’t be changed later.')}</T>
            </View>
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Bạn ăn ở đâu?', 'Where do you eat?')}</T>
              <Chips>{cities.map((c) => <Chip key={c} label={c} on={p.city === c} onPress={() => set({ city: c })} />)}</Chips>
            </View>
          </>
        )}
        {step === 2 && (
          <>
            <T kind="big">{t('Gu của bạn là gì?', 'What’s your taste?')}</T>
            <View style={s.grid}>
              {dishes.map((d) => {
                const on = p.foods.includes(d)
                return (
                  <Pressable key={d} onPress={() => set({ foods: flip(p.foods, d) })} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.dish, on && { backgroundColor: ink }]}>
                    <Pic art={dishArt[d]} size={46} />
                    <T kind="small" color={on ? white : ink} style={{ textAlign: 'center' }}>{t(...dishName[d])}</T>
                  </Pressable>
                )
              })}
            </View>
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Có kiêng gì không?', 'Anything you don’t eat?')}</T>
              <Chips>{diets.map((d) => <Chip key={d} label={t(...dietName[d])} on={p.diets.includes(d)} onPress={() => set({ diets: flip(p.diets, d) })} />)}</Chips>
            </View>
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Trong bàn ăn, bạn thường', 'At the table, you')}</T>
              <Chips>{([1, 2, 3] as const).map((n) => <Chip key={n} label={t(...talkName[n])} on={p.talk === n} onPress={() => set({ talk: n })} />)}</Chips>
            </View>
          </>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: bottom + 16 }}>
        <Btn label={step < 2 ? t('Tiếp', 'Next') : me ? t('Lưu', 'Save') : t('Xem bàn nào còn chỗ', 'See who has room')} onPress={next} disabled={!ok || busy} />
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 18, paddingBottom: 8 },
  dots: { flex: 1, flexDirection: 'row', gap: 6, paddingRight: 8 },
  dot: { flex: 1, height: 8, borderRadius: 4, backgroundColor: line },
  in: { padding: 22, gap: 22 },
  hero: { alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  mascot: { width: 54, height: 54, borderRadius: 18, backgroundColor: white, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  colors: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  color: { width: 46, height: 46, borderRadius: 16, borderWidth: 4, borderColor: 'transparent' },
  dish: { width: 80, minHeight: 92, borderRadius: 20, backgroundColor: white, alignItems: 'center', justifyContent: 'center', padding: 6, gap: 2 },
})
