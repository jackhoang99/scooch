import { router } from 'expo-router'
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import * as Haptics from 'expo-haptics'
import { play } from './sound'
import { useUp } from './up'
import { Image } from 'expo-image'
import { Children, Fragment, cloneElement, isValidElement, useEffect, useRef, useState } from 'react'
import type { ComponentRef, ComponentType, ReactElement, ReactNode } from 'react'
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import type { PressableProps, StyleProp, TextInputProps, TextProps, TextStyle, ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { CaretRightIcon, XIcon } from './icons'
import { extra } from './art'
import { boxFocused, useKeyboardOpen } from './keyboard'
import { Float, Press } from './motion'
import { troubleWords, useStore } from './store'
import { c, sheet, body, bold, display, paint } from './theme'
import { useScheme } from './scheme'

type TProps = TextProps & { kind?: 'body' | 'bold' | 'title' | 'big' | 'small'; color?: string; style?: StyleProp<TextStyle> }
export const T = ({ kind = 'body', color, style, ...rest }: TProps) => {
  useScheme()
  // Text grows with the phone's own text size, up to what the screens have room for. Headings start out big already.
  const { fontSize, lineHeight, ...look } = StyleSheet.flatten([s[kind], { color: color ?? c.ink }, style]) as TextStyle
  return <Text maxFontSizeMultiplier={kind === 'big' || kind === 'title' ? 1.15 : 1.35} {...rest} style={[look, textSize(fontSize ?? 16, lineHeight)]} />
}
/**
 * Every size in the app is written at full size and drawn a little smaller, here and nowhere else.
 * Text that is already small stays as it is, so it can still be read.
 */
const SCALE = 0.88
const textSize = (size: number, line?: number) => {
  const to = size <= 12 ? size : Math.max(12, size * SCALE)
  return { fontSize: to, ...(line ? { lineHeight: (line * to) / size } : {}) }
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

type BtnProps = Omit<PressableProps, 'children' | 'style'> & { label: string; tone?: 'ink' | 'white' | 'plain' | 'danger'; icon?: ReactNode; style?: StyleProp<ViewStyle>; /** Text color, for buttons on a dark background. */ color?: string }
/** A painted sign to press: green for the main thing on a screen, cream for the rest, red for what can't be undone. `plain` is only words. */
export const Btn = ({ label, tone = 'ink', icon, style, disabled, color, ...rest }: BtnProps) => {
  const ink = color ?? (tone === 'white' ? paint.ink : tone === 'plain' ? c.ink : '#FFFFFF')
  return (
    <Press accessibilityRole="button" disabled={disabled} {...rest} style={[s.btn, tones[tone], style, tone !== 'plain' && s.painted, disabled && s.off]}>
      {tone !== 'plain' && <View pointerEvents="none" style={[s.rim, { borderColor: tone === 'white' ? paint.rim : '#FFFFFF' }]} />}
      {isValidElement<{ color?: string }>(icon) ? cloneElement(icon, { color: ink }) : icon}
      <T kind="bold" color={ink} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</T>
    </Press>
  )
}

export const Round = ({ label, children, style, ...rest }: Omit<PressableProps, 'style'> & { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <Press accessibilityRole="button" accessibilityLabel={label} depth={0.88} {...rest} style={[s.round, style]}>{children}</Press>
)

export const Chip = ({ label, on, onPress, art, look, style }: { label: string; on?: boolean; onPress: () => void; /** One of our pictures, or something drawn. */ art?: number | ReactElement; /** A colour of its own: a dot of it when it's off, all of it when it's on. */ look?: StyleProp<ViewStyle>; style?: StyleProp<ViewStyle> }) => (
  <Press accessibilityRole="button" accessibilityState={{ selected: !!on }} depth={0.92} onPress={() => (void Haptics.selectionAsync().catch(() => {}), play('tap'), onPress())} style={[s.chip, on && s.chipOn, on && look, style]}>
    {!!look && !on && <View style={[s.chipDot, look]} />}
    {typeof art === 'number' ? <Pic art={art} size={26} /> : art}
    <T kind="bold" color={on && look ? '#FFFFFF' : paint.ink} style={{ fontSize: 14 }}>{label}</T>
  </Press>
)
export const Chips = ({ children }: { children: ReactNode }) => <View style={s.chips}>{children}</View>

/**
 * A text box that never writes your own typing back to you. Doing that after
 * every letter, the usual way, makes the cursor jump and scrambles words when
 * someone types faster than the app redraws. It only touches the box when the
 * text changes from outside: cleared after sending, or filled by a suggestion.
 * (Writing straight into the box with setNativeProps does nothing on the new
 * React Native, so a clear uses clear(), and new text starts a fresh box.)
 */
export function Input({ value = '', onChangeText, ...rest }: Omit<TextInputProps, 'defaultValue'>) {
  const box = useRef<ComponentRef<typeof TextInput>>(null)
  const start = useRef(value).current
  // What was typed but hasn't come back round as `value` yet.
  const typed = useRef<string[]>([])
  const touched = useRef(false)
  // Text put in from outside, and whether the keyboard was up when it came.
  const [fill, setFill] = useState({ n: 0, text: start, focus: false })
  useEffect(() => {
    const i = typed.current.lastIndexOf(value)
    if (i >= 0) typed.current = typed.current.slice(i + 1)
    else if (value !== start || touched.current) {
      typed.current = []
      if (!value) box.current?.clear()
      else setFill((f) => ({ n: f.n + 1, text: value, focus: !!box.current?.isFocused() }))
    }
    touched.current = true
  }, [value, start])
  if (Platform.OS === 'web') return <TextInput value={value} onChangeText={onChangeText} {...rest} />
  return (
    <TextInput
      key={fill.n}
      ref={box}
      defaultValue={fill.text}
      maxFontSizeMultiplier={1.35}
      onChangeText={(x) => {
        typed.current.push(x)
        onChangeText?.(x)
      }}
      {...rest}
      onFocus={(e) => (boxFocused(), rest.onFocus?.(e))}
      // A fresh box keeps the keyboard up if it was up.
      autoFocus={fill.n ? fill.focus : rest.autoFocus}
    />
  )
}

export const Field = ({ label, note, noteStyle, style, ...rest }: TextInputProps & { label: string; note?: string; noteStyle?: StyleProp<TextStyle> }) => (
  <View style={{ gap: 6 }}>
    <T kind="bold">{label}</T>
    {/* Number boxes drop anything that isn't a digit, so those do get written back. */}
    {rest.keyboardType ? (
      <TextInput accessibilityLabel={label} placeholderTextColor={paint.soft} {...rest} style={[s.field, style]} />
    ) : (
      <Input accessibilityLabel={label} placeholderTextColor={paint.soft} {...rest} style={[s.field, style]} />
    )}
    {note && <T kind="small" color={c.soft} style={noteStyle}>{note}</T>}
  </View>
)

// iOS 26 draws real Liquid Glass; elsewhere a frosted white stands in, blurred where the browser can.
const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable()
const blur = Platform.OS === 'web' ? ({ backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)' } as ViewStyle) : null

/** A floating surface over the app: bars and buttons that hover above the cards. */
export const Glass = ({ style, children, tint, still }: { style?: StyleProp<ViewStyle>; children?: ReactNode; tint?: string; still?: boolean }) =>
  liquid ? (
    // `still` turns off iOS's own wobble, which also springs the glass back in when a screen returns.
    <GlassView isInteractive={!still} tintColor={tint} style={[s.glassShape, style]}>{children}</GlassView>
  ) : (
    <View style={[s.glassShape, s.frost, blur, tint ? { backgroundColor: tint } : null, style]}>{children}</View>
  )

/** Things drawn over every open sheet, like the "one sec" card. Registered by their own files, so this one needn't import them. */
export const sheetLayers: ComponentType[] = []

/** A panel that slides up from the bottom. */
export function Sheet({ open, onClose, page, children }: { open: boolean; onClose: () => void; /** Which of its pages a sheet with several is on, so each starts at the top. */ page?: string; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets()
  const { t } = useStore()
  useUp(open)
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.sheetWrap}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} tabIndex={-1} />
        <View style={s.sheet}>
          <Round label={t('Đóng', 'Close')} onPress={onClose} style={s.close}><XIcon size={18} color={c.ink} weight="bold" /></Round>
          <ScrollView key={page} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 22, paddingTop: 0, paddingBottom: bottom + 22, gap: 16 }}>{children}</ScrollView>
        </View>
        {sheetLayers.map((L, i) => <L key={i} />)}
      </KeyboardAvoidingView>
    </Modal>
  )
}

/** A card of rows under a small heading, the way phone settings group things. */
export const Group = ({ title, children, style }: { title?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) => {
  const rows = Children.toArray(children).filter(Boolean)
  if (!rows.length) return null
  return (
    <View style={{ gap: 8 }}>
      {title && <Label>{title}</Label>}
      <View style={[s.group, style]}>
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
      <T kind="bold" color={danger ? c.danger : c.ink} style={{ flex: 1 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{label}</T>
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

/** When there's nothing to show: what happened, and a way to try again, or a way back when trying again can't help. */
export function Stuck({ problem, words }: { problem: keyof typeof troubleWords; words?: string }) {
  const { t, refresh } = useStore()
  const over = problem === 'gone' || problem === 'not-yours'
  return (
    <View style={s.stuck}>
      <Pic art={extra.sleep} size={96} />
      <T kind="title" style={{ textAlign: 'center' }}>{words ?? t(...troubleWords[problem])}</T>
      {over ? <Btn label={t('Quay lại', 'Go back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} /> : <Btn label={t('Thử lại', 'Try again')} onPress={refresh} />}
    </View>
  )
}

/** Keeps the clock and battery readable when a page scrolls up behind them. */
export function Brow({ color = c.paper }: { color?: string }) {
  const { top } = useSafeAreaInsets()
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: top, backgroundColor: color, opacity: 0.94 }} />
}

/** Text boxes. Phone browsers zoom the page into any box under 16, so the web keeps that. */
export const INPUT = Platform.OS === 'web' ? 16 : 14

const s = sheet(() => ({
  body: { fontFamily: body, fontSize: 16, lineHeight: 23 },
  bold: { fontFamily: bold, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: body, fontSize: 13.5, lineHeight: 19 },
  title: { fontFamily: display, fontSize: 24, lineHeight: 35 },
  big: { fontFamily: display, fontSize: 32, lineHeight: 45 },
  btn: { minHeight: 54, borderRadius: 16, paddingHorizontal: 22, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  down: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  /** The sign's thick bottom edge. */
  painted: { borderWidth: 0, boxShadow: `0 4px 0 ${paint.ink}`, marginBottom: 4 },
  rim: { position: 'absolute', left: 3, right: 3, top: 3, bottom: 3, borderWidth: 1.8, borderRadius: 11 },
  off: { opacity: 0.4 },
  round: { width: 46, height: 46, borderRadius: 23, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, borderRadius: 11, borderWidth: 2.2, borderColor: 'transparent', paddingHorizontal: 13, backgroundColor: paint.paper, flexDirection: 'row', gap: 6, alignItems: 'center' },
  chipDot: { width: 12, height: 12, borderRadius: 6 },
  chipOn: { backgroundColor: paint.picked, borderColor: paint.ink },
  field: { minHeight: 54, borderRadius: 12, borderWidth: 1.5, borderColor: c.line, backgroundColor: paint.paper, paddingHorizontal: 16, paddingVertical: 12, fontFamily: body, fontSize: INPUT, color: paint.ink },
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
  group: { backgroundColor: c.white, borderRadius: 16, overflow: 'hidden' },
  divider: { height: 1.5, backgroundColor: c.paper, marginLeft: 64 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stuck: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18, padding: 28, backgroundColor: c.paper },
}))
const tones = sheet(() => ({ ink: { backgroundColor: paint.go }, white: { backgroundColor: paint.paper }, plain: { backgroundColor: 'transparent' }, danger: { backgroundColor: paint.stop } }))
