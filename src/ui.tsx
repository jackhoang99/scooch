import { Image } from 'expo-image'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { PressableProps, StyleProp, TextInputProps, TextProps, TextStyle, ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { XIcon } from './icons'
import { troubleWords, useStore } from './store'
import { body, bold, display, ink, line, paper, soft, white } from './theme'

type TProps = TextProps & { kind?: 'body' | 'bold' | 'title' | 'big' | 'small'; color?: string; style?: StyleProp<TextStyle> }
export const T = ({ kind = 'body', color = ink, style, ...rest }: TProps) => <Text {...rest} style={[s[kind], { color }, style]} />

export const Pic = ({ art, size, style }: { art: number; size: number; style?: object }) => (
  <Image source={art} style={[{ width: size, height: size }, style]} contentFit="contain" accessible={false} />
)

type BtnProps = Omit<PressableProps, 'children' | 'style'> & { label: string; tone?: 'ink' | 'white' | 'plain' | 'danger'; icon?: ReactNode; style?: StyleProp<ViewStyle> }
export const Btn = ({ label, tone = 'ink', icon, style, disabled, ...rest }: BtnProps) => (
  <Pressable accessibilityRole="button" disabled={disabled} {...rest} style={({ pressed }) => [s.btn, tones[tone], pressed && s.down, disabled && s.off, style]}>
    {icon}
    <T kind="bold" color={tone === 'ink' ? white : tone === 'danger' ? '#C01F12' : ink}>{label}</T>
  </Pressable>
)

export const Round = ({ label, children, style, ...rest }: Omit<PressableProps, 'style'> & { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} {...rest} style={({ pressed }) => [s.round, pressed && s.down, style]}>{children}</Pressable>
)

export const Chip = ({ label, on, onPress, art, style }: { label: string; on?: boolean; onPress: () => void; art?: number; style?: StyleProp<ViewStyle> }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={({ pressed }) => [s.chip, on && s.chipOn, pressed && s.down, style]}>
    {art !== undefined && <Pic art={art} size={26} />}
    <T kind="bold" color={on ? white : ink} style={{ fontSize: 14 }}>{label}</T>
  </Pressable>
)
export const Chips = ({ children }: { children: ReactNode }) => <View style={s.chips}>{children}</View>

export const Field = ({ label, note, style, ...rest }: TextInputProps & { label: string; note?: string }) => (
  <View style={{ gap: 6 }}>
    <T kind="bold">{label}</T>
    <TextInput accessibilityLabel={label} placeholderTextColor="#6B7396" {...rest} style={[s.field, style]} />
    {note && <T kind="small" color={soft}>{note}</T>}
  </View>
)

/** A panel that slides up from the bottom. */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets()
  const { t } = useStore()
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.sheetWrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} tabIndex={-1} />
        <View style={s.sheet}>
          <Round label={t('Đóng', 'Close')} onPress={onClose} style={s.close}><XIcon size={18} color={ink} weight="bold" /></Round>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingTop: 0, paddingBottom: bottom + 22, gap: 16 }}>{children}</ScrollView>
          <Trouble />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** One place for whatever just went wrong. It clears itself. */
export function Trouble() {
  const { trouble, say, t } = useStore()
  const { bottom } = useSafeAreaInsets()
  useEffect(() => {
    if (!trouble) return
    const id = setTimeout(() => say(null), 5000)
    return () => clearTimeout(id)
  }, [trouble, say])
  if (!trouble) return null
  return (
    <Pressable onPress={() => say(null)} style={[s.trouble, { bottom: bottom + 88 }]} accessibilityLiveRegion="assertive" role="alert">
      <T kind="bold" color={white}>{t(...troubleWords[trouble])}</T>
    </Pressable>
  )
}

const s = StyleSheet.create({
  body: { fontFamily: body, fontSize: 16, lineHeight: 23 },
  bold: { fontFamily: bold, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: body, fontSize: 13.5, lineHeight: 19 },
  title: { fontFamily: display, fontSize: 24, lineHeight: 35 },
  big: { fontFamily: display, fontSize: 32, lineHeight: 45 },
  btn: { minHeight: 56, borderRadius: 18, paddingHorizontal: 22, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  down: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  off: { opacity: 0.35 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: white, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: 14, paddingHorizontal: 14, backgroundColor: white, flexDirection: 'row', gap: 6, alignItems: 'center' },
  chipOn: { backgroundColor: ink },
  field: { minHeight: 54, borderRadius: 16, borderWidth: 2, borderColor: line, backgroundColor: white, paddingHorizontal: 16, paddingVertical: 12, fontFamily: body, fontSize: 16, color: ink },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#101A3A99' },
  sheet: { backgroundColor: paper, borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: '88%' },
  close: { alignSelf: 'flex-end', margin: 12, marginBottom: 0, width: 44, height: 44 },
  trouble: { position: 'absolute', left: 16, right: 16, backgroundColor: '#C01F12', borderRadius: 16, padding: 14, zIndex: 50 },
})
const tones = StyleSheet.create({ ink: { backgroundColor: ink }, white: { backgroundColor: white }, plain: { backgroundColor: 'transparent' }, danger: { backgroundColor: '#FFE1DD' } })
