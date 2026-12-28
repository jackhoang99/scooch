import { useState } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { languages } from '../shared/core'
import type { Language } from '../shared/core'
import { FRAME } from './frame'
import { ArrowLeftIcon, CheckIcon } from './icons'
import { fold } from './search'
import { WideSign } from './StreetMoment'
import { useStore } from './store'
import { c, paint, sheet } from './theme'
import { Input, Round, T } from './ui'
import { languageName, ownName } from './words'

/** Every other language, on its own screen: search or scroll, and tick as many as you speak. */
export function LanguagePicker({ open, main, picked, onPick, onClose }: { open: boolean; /** Already on the form, so left out here. */ main: Language[]; picked: Language[]; onPick: (l: Language) => void; onClose: () => void }) {
  const { t, lang } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const [q, setQ] = useState('')
  const at = lang === 'vi' ? 0 : 1
  const find = fold(q)
  // By either name or its own, so "Hàn", "Korean" and "한국어" all find it.
  const list = languages
    .filter((l) => !main.includes(l) && (!find || [...languageName[l], ownName[l]].some((n) => fold(n).includes(find))))
    .sort((a, b) => languageName[a][at].localeCompare(languageName[b][at], lang))
  const close = () => (setQ(''), onClose())
  return (
    <Modal visible={open} animationType="slide" onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.paper }}>
        <View style={[s.page, { paddingTop: top + 10 }]}>
          <View style={s.bar}>
            <Round label={t('Quay lại', 'Back')} onPress={close}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
            <T kind="title" accessibilityRole="header" style={{ flex: 1 }}>{t('Bạn còn nói tiếng gì?', 'Other languages')}</T>
          </View>
          <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
            <Input value={q} onChangeText={setQ} maxLength={30} autoCorrect={false} clearButtonMode="while-editing" placeholder={t('Tìm ngôn ngữ', 'Search languages')} placeholderTextColor={c.soft} accessibilityLabel={t('Tìm ngôn ngữ', 'Search languages')} style={s.search} />
          </View>
          <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, gap: 8 }}>
            {list.map((l) => {
              const on = picked.includes(l)
              return (
                <Pressable key={l} onPress={() => onPick(l)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t(...languageName[l])} style={({ pressed }) => [s.row, on && { backgroundColor: paint.picked }, pressed && { opacity: 0.8 }]}>
                  <T kind="bold" color={on ? paint.ink : c.ink} style={{ flex: 1 }}>{t(...languageName[l])}</T>
                  <T color={on ? paint.ink : c.soft}>{ownName[l]}</T>
                  <View style={{ width: 20 }}>{on && <CheckIcon size={20} color={paint.ink} weight="bold" />}</View>
                </Pressable>
              )
            })}
            {!list.length && <T color={c.soft} style={{ textAlign: 'center', paddingTop: 20 }}>{t('Không thấy ngôn ngữ này.', 'No language like that.')}</T>}
          </ScrollView>
          <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: bottom + 16 }}><WideSign label={t('Xong', 'Done')} onPress={close} /></View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const s = sheet(() => ({
  page: { flex: 1, width: '100%', maxWidth: FRAME, alignSelf: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12 },
  search: { backgroundColor: c.white, borderRadius: 14, paddingHorizontal: 16, minHeight: 48 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.white, borderRadius: 14, paddingHorizontal: 16, minHeight: 52 },
}))
