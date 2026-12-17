import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import * as Haptics from 'expo-haptics'
import { play } from './sound'
import { Image } from 'expo-image'
import { Children, Fragment, useEffect } from 'react'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { PressableProps, StyleProp, TextInputProps, TextProps, TextStyle, ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CaretRightIcon, XIcon } from './icons'
import { Float, Press } from './motion'
import { troubleWords, useStore } from './store'
import { c, sheet, body, bold, display } from './theme'
import { useScheme } from './scheme'

type TProps = TextProps & { kind?: 'body' | 'bold' | 'title' | 'big' | 'small'; color?: string; style?: StyleProp<TextStyle> }
export const T = ({ kind = 'body', color, style, ...rest }: TProps) => {
  useScheme()
  return <Text {...rest} style={[s[kind], { color: color ?? c.ink }, style]} />
}

/** A 3D picture (mascot, dish, object). It floats gently all the time unless `still`. */
export const Pic = ({ art, size, style, still }: { art: number; size: number; style?: object; still?: boolean }) =>
  still ? (
    <Image source={art} style={[{ width: size, height: size }, style]} contentFit="contain" accessible={false} />
  ) : (
    <Float seed={art} size={size} style={[{ width: size, height: size }, style]}>
      <Image source={art} style={{ width: size, height: size }} contentFit="contain" accessible={false} />
    </Float>
  )

type BtnProps = Omit<PressableProps, 'children' | 'style'> & { label: string; tone?: 'ink' | 'white' | 'plain' | 'danger'; icon?: ReactNode; style?: StyleProp<ViewStyle> }
export const Btn = ({ label, tone = 'ink', icon, style, disabled, ...rest }: BtnProps) => (
  <Press accessibilityRole="button" disabled={disabled} {...rest} style={[s.btn, tones[tone], disabled && s.off, style]}>
    {icon}
    <T kind="bold" color={tone === 'ink' ? c.white : tone === 'danger' ? c.danger : c.ink}>{label}</T>
  </Press>
)

export const Round = ({ label, children, style, ...rest }: Omit<PressableProps, 'style'> & { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <Press accessibilityRole="button" accessibilityLabel={label} depth={0.88} {...rest} style={[s.round, style]}>{children}</Press>
)

export const Chip = ({ label, on, onPress, art, style }: { label: string; on?: boolean; onPress: () => void; art?: number; style?: StyleProp<ViewStyle> }) => (
  <Press accessibilityRole="button" accessibilityState={{ selected: !!on }} depth={0.92} onPress={() => (void Haptics.selectionAsync().catch(() => {}), play('tap'), onPress())} style={[s.chip, on && s.chipOn, style]}>
    {art !== undefined && <Pic art={art} size={26} />}
    <T kind="bold" color={on ? c.white : c.ink} style={{ fontSize: 14 }}>{label}</T>
  </Press>
)
export const Chips = ({ children }: { children: ReactNode }) => <View style={s.chips}>{children}</View>

export const Field = ({ label, note, style, ...rest }: TextInputProps & { label: string; note?: string }) => (
  <View style={{ gap: 6 }}>
    <T kind="bold">{label}</T>
    <TextInput accessibilityLabel={label} placeholderTextColor={c.soft} {...rest} style={[s.field, style]} />
    {note && <T kind="small" color={c.soft}>{note}</T>}
  </View>
)

// iOS 26 draws real Liquid Glass; elsewhere a frosted white stands in, blurred where the browser can.
const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable()
const blur = Platform.OS === 'web' ? ({ backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)' } as ViewStyle) : null

/** A floating surface over the app: bars and buttons that hover above the cards. */
export const Glass = ({ style, children, tint }: { style?: StyleProp<ViewStyle>; children?: ReactNode; tint?: string }) =>
  liquid ? (
    <GlassView isInteractive tintColor={tint} style={[s.glassShape, style]}>{children}</GlassView>
  ) : (
    <View style={[s.glassShape, s.frost, blur, tint ? { backgroundColor: tint } : null, style]}>{children}</View>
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
          <Round label={t('Đóng', 'Close')} onPress={onClose} style={s.close}><XIcon size={18} color={c.ink} weight="bold" /></Round>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingTop: 0, paddingBottom: bottom + 22, gap: 16 }}>{children}</ScrollView>
          <Trouble />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** A card of rows under a small heading, the way phone settings group things. */
export const Group = ({ title, children }: { title?: string; children: ReactNode }) => {
  const rows = Children.toArray(children).filter(Boolean)
  if (!rows.length) return null
  return (
    <View style={{ gap: 8 }}>
      {title && <Label>{title}</Label>}
      <View style={s.group}>
        {rows.map((r, i) => (
          <Fragment key={i}>
            {i > 0 && <View style={s.divider} />}
            {r}
          </Fragment>
        ))}
      </View>
    </View>
  )
}

/** The small heading over a group of rows or cards. */
export const Label = ({ children }: { children: string }) => (
  <T kind="bold" color={c.soft} style={s.groupTitle} accessibilityRole="header">{children}</T>
)

/** One row in a Group: an icon, what it is, what it's set to, and a chevron if it goes somewhere. */
export const Row = ({ icon, label, value, onPress, danger, tint = c.paper, right }: {
  icon: ReactNode; label: string; value?: string; onPress?: () => void; danger?: boolean; tint?: string; right?: ReactNode
}) => {
  const inside = (
    <>
      <View style={[s.rowIcon, { backgroundColor: danger ? c.dangerFill : tint }]}>{icon}</View>
      <T kind="bold" color={danger ? c.danger : c.ink} style={{ flex: 1 }} numberOfLines={1}>{label}</T>
      {value ? <T color={c.soft} numberOfLines={1} style={{ maxWidth: '45%' }}>{value}</T> : null}
      {right}
      {onPress && !right && <CaretRightIcon size={18} color={c.soft} weight="bold" />}
    </>
  )
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={value ? `${label}: ${value}` : label} style={({ pressed }) => [s.row, pressed && { backgroundColor: c.paper }]}>{inside}</Pressable>
  ) : (
    <View style={s.row}>{inside}</View>
  )
}

/** One place for whatever just went wrong. It clears itself. */
export function Trouble() {
  const { trouble, say, t } = useStore()
  const { bottom } = useSafeAreaInsets()
  useEffect(() => {
    if (!trouble) return
    play('error')
    const id = setTimeout(() => say(null), 5000)
    return () => clearTimeout(id)
  }, [trouble, say])
  if (!trouble) return null
  return (
    <Pressable onPress={() => say(null)} style={[s.trouble, { bottom: bottom + 88 }]} accessibilityLiveRegion="assertive" role="alert">
      <T kind="bold" color="#FFFFFF">{t(...troubleWords[trouble])}</T>
    </Pressable>
  )
}

const s = sheet(() => ({
  body: { fontFamily: body, fontSize: 16, lineHeight: 23 },
  bold: { fontFamily: bold, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: body, fontSize: 13.5, lineHeight: 19 },
  title: { fontFamily: display, fontSize: 24, lineHeight: 35 },
  big: { fontFamily: display, fontSize: 32, lineHeight: 45 },
  btn: { minHeight: 56, borderRadius: 18, paddingHorizontal: 22, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  down: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  off: { opacity: 0.35 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: 14, paddingHorizontal: 14, backgroundColor: c.white, flexDirection: 'row', gap: 6, alignItems: 'center' },
  chipOn: { backgroundColor: c.ink },
  field: { minHeight: 54, borderRadius: 16, borderWidth: 2, borderColor: c.line, backgroundColor: c.white, paddingHorizontal: 16, paddingVertical: 12, fontFamily: body, fontSize: 16, color: c.ink },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
  sheet: { backgroundColor: c.paper, borderTopLeftRadius: 30, borderTopRightRadius: 30, maxHeight: '88%', width: '100%', maxWidth: 480, alignSelf: 'center' },
  close: { alignSelf: 'flex-end', margin: 12, marginBottom: 0, width: 44, height: 44 },
  glassShape: { overflow: 'hidden' },
  frost: {
    backgroundColor: Platform.OS === 'web' ? c.glassWeb : c.glass,
    borderWidth: 1,
    borderColor: c.glassEdge,
    boxShadow: `0 10px 30px ${c.shade}24, 0 1px 2px ${c.shade}1A`,
  },
  groupTitle: { fontSize: 13.5, lineHeight: 18, textTransform: 'uppercase', letterSpacing: 0.6, paddingHorizontal: 6 },
  group: { backgroundColor: c.white, borderRadius: 24, overflow: 'hidden' },
  divider: { height: 1.5, backgroundColor: c.paper, marginLeft: 64 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  trouble: { position: 'absolute', left: 16, right: 16, backgroundColor: '#C01F12', borderRadius: 16, padding: 14, zIndex: 50 },
}))
const tones = sheet(() => ({ ink: { backgroundColor: c.ink }, white: { backgroundColor: c.white }, plain: { backgroundColor: 'transparent' }, danger: { backgroundColor: c.dangerFill } }))
