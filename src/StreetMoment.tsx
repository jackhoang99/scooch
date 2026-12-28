import { useState } from 'react'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import Svg, { Line, Path } from 'react-native-svg'
import type { Dish } from '../shared/core'
import { INK } from './badgeArt'
import { useCount } from './motion'
import { SignButton } from './SignButton'
import { Backdrop, Tail } from './StreetTable'
import { paint, sheet } from './theme'
import { T } from './ui'

const PAPER = '#FFF9E8'
const tones = { go: [paint.go, '#FFFFFF', '#FFFFFF'], paper: ['#FFFFFF', '#F2402F', INK], blue: ['#2459BE', '#FFFFFF', '#FFFFFF'] } as const

/** A wide painted sign to press, in words. */
export function WideSign({ label, tone = 'go', icon, disabled, onPress }: { label: string; tone?: keyof typeof tones; icon?: ReactNode; disabled?: boolean; onPress: () => void }) {
  const [paint, rim, ink] = tones[tone]
  return (
    <SignButton label={label} size={54} wide="100%" paint={paint} rim={rim} disabled={disabled} onPress={onPress}>
      {icon}
      <T kind="bold" color={ink} numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1 }}>{label}</T>
    </SignButton>
  )
}

export type BillRow = { label: string; n: number | string }

/** The meal's numbers, written up like the slip you get at the end: dotted lines, a torn edge and a stamp. */
export function Bill({ title, rows, total, stamp }: { title: string; rows: BillRow[]; total?: BillRow; stamp?: string }) {
  const [box, setBox] = useState({ width: 0, height: 0 })
  const { width: w, height: h } = box
  // Torn off the pad: small teeth all along the bottom.
  const teeth = Math.max(1, Math.round((w - 3) / 13)), tooth = (w - 3) / teeth
  const torn = Array.from({ length: teeth }, () => `l${-tooth / 2} 8l${-tooth / 2} -8`).join('')
  return (
    <View onLayout={(e) => setBox(e.nativeEvent.layout)} style={s.bill}>
      {w > 0 && <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}><Path d={`M1.5 1.5H${w - 1.5}V${h - 10}${torn}Z`} fill={PAPER} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" /></Svg>}
      <T kind="title" color={INK} style={{ fontSize: 17, lineHeight: 24, paddingRight: stamp ? 96 : 0 }}>{title}</T>
      {rows.map((r) => <Row key={r.label} {...r} />)}
      {total && <><Svg width="100%" height={3}><Line x1="0" y1={1.5} x2="100%" y2={1.5} stroke={INK} strokeWidth={2.4} /></Svg><Row {...total} strong /></>}
      {stamp && <View pointerEvents="none" style={s.stamp}><T kind="title" color="#C42A1C" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 16, lineHeight: 23 }}>{stamp}</T></View>}
    </View>
  )
}

function Row({ label, n, strong }: BillRow & { strong?: boolean }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${n}`} style={s.row}>
      <T kind={strong ? 'bold' : undefined} color={INK} style={s.word}>{label}</T>
      <View style={{ flex: 1, height: 4, marginBottom: 6 }}><Svg width="100%" height={4}><Line x1="0" y1={2} x2="100%" y2={2} stroke="#9AA0B8" strokeWidth={2.4} strokeDasharray="0.1 7" strokeLinecap="round" /></Svg></View>
      {typeof n === 'number' ? <Count n={n} /> : <T kind="title" color={INK} numberOfLines={1} style={[s.number, { maxWidth: '64%' }]}>{n}</T>}
    </View>
  )
}
const Count = ({ n }: { n: number }) => <T kind="title" color={INK} style={s.number}>{useCount(n, 900)}</T>

/** A framed picture of a ward's street, with whatever is standing on it. */
export function StreetPicture({ dish, area, height, children }: { dish: Dish; area: string; height: number; children: (width: number) => ReactNode }) {
  const [width, setWidth] = useState(0)
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} pointerEvents="none" style={[s.picture, { height }]}>
      {width > 0 && <Backdrop width={width} height={height} floor={height - 44} deep={44} dish={dish} area={area} color="#FFE27A" />}
      {width > 0 && <View style={{ position: 'absolute', left: 14, right: 14, top: 12, bottom: 10, alignItems: 'center', justifyContent: 'flex-end' }}>{children(width - 33)}</View>}
    </View>
  )
}

/** Something said on the street, with its point `at` that far along. */
export const Says = ({ text, at = 26, lines = 2 }: { text: string; at?: number; lines?: number }) => <View style={s.bubble}><T kind="title" color={INK} numberOfLines={lines} style={{ fontSize: 18, lineHeight: 26 }}>{text}</T><Tail at={at} /></View>

const s = sheet(() => ({
  bill: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24, gap: 6, transform: [{ rotate: '0.8deg' }] },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  word: { fontSize: 15.5, lineHeight: 24 },
  number: { fontSize: 19, lineHeight: 27, fontVariant: ['tabular-nums'] },
  stamp: { position: 'absolute', right: 14, top: 10, borderWidth: 3, borderColor: '#C42A1C', borderRadius: 7, paddingHorizontal: 9, paddingVertical: 1, transform: [{ rotate: '8deg' }], opacity: 0.9 },
  bubble: { alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: '#FFFFFF', borderWidth: 2.4, borderColor: INK, borderRadius: 18, paddingHorizontal: 15, paddingVertical: 7 },
  picture: { borderRadius: 18, borderWidth: 2.6, borderColor: INK, overflow: 'hidden' },
}))
