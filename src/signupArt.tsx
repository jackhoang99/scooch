import * as Haptics from 'expo-haptics'
import { Children } from 'react'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import Svg, { Circle, G, Path } from 'react-native-svg'
import type { Color, Mascot } from '../shared/core'
import { mascotArt } from './art'
import { INK, box } from './badgeArt'
import { Cover } from './Cover'
import { Face } from './Face'
import { Appear, Pop, Press } from './motion'
import { play } from './sound'
import { useStore } from './store'
import { Stool } from './StreetCorner'
import { c, paint, sheet } from './theme'
import { Pic, T } from './ui'

/** What the sign-up pages are drawn with: a table pass, notes on a wall, chillies and glasses. */

export const PAPER = paint.paper
export const PICKED = paint.picked
const RED = '#F2402F'
const QUIET = '#5A6284'
const line = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const tap = (go: () => void) => () => (void Haptics.selectionAsync().catch(() => {}), play('tap'), go())

/** How far along you are: a row of stools, with you sitting on the one you've got to. */
export function StoolSteps({ at, of, label, person }: { at: number; of: number; label: string; person: { mascot: Mascot } }) {
  const colours = Object.values(c.stool)
  return (
    <View accessible accessibilityLabel={label} style={s.steps}>
      {Array.from({ length: of }, (_, i) => (
        <View key={i} style={{ alignItems: 'center', opacity: i > at ? 0.32 : 1 }}>
          {i === at && <View style={{ marginBottom: -3, zIndex: 1 }}><Pic still art={mascotArt[person.mascot]} size={27} /></View>}
          <Stool color={colours[i % colours.length]} size={27} />
        </View>
      ))}
    </View>
  )
}

/** A paper tag to pick: yellow once it's yours. */
export const Tag = ({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) => (
  <Press accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} depth={0.92} onPress={tap(onPress)} style={[s.tag, on && { backgroundColor: PICKED, borderColor: INK }]}>
    <T kind="bold" color={INK} numberOfLines={2} style={{ fontSize: 13.5, lineHeight: 17, letterSpacing: -0.2, textAlign: 'center' }}>{label}</T>
  </Press>
)

/** Choices in even columns, so they sit in the same places whichever language you read. */
export const Columns = ({ of, children }: { of: number; children: ReactNode }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 8 }}>
    {Children.map(children, (x) => <View style={{ width: `${100 / of}%`, paddingHorizontal: 4 }}>{x}</View>)}
  </View>
)

/** The same, with a drawing over the words. They share a row evenly. */
export const PicTag = ({ label, on, onPress, children }: { label: string; on: boolean; onPress: () => void; children: ReactNode }) => (
  <Press accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} depth={0.94} onPress={tap(onPress)} style={[s.picTag, on && { backgroundColor: PICKED, borderColor: INK }]}>
    {children}
    <T kind="bold" color={INK} numberOfLines={2} style={{ fontSize: 13, lineHeight: 17, height: 34, textAlign: 'center' }}>{label}</T>
  </Press>
)

const Chilli = () => <G><Path d="M-7 -13Q8 -15 9 -1Q9 12 -8 17Q0 8 -3 0Q-5 -7 -10 -8Z" fill={RED} {...line} strokeWidth={2.3} /><Path d="M-10 -7Q-9 -15 -2 -15L4 -12Q-2 -9 -10 -7Z" fill="#17A86B" {...line} strokeWidth={2.2} /><Path d="M-4 -14Q-4 -19 1 -21" fill="none" {...line} /></G>
/** 1 none, crossed out; 2 one chilli; 3 a handful. */
export const Chillies = ({ n }: { n: 1 | 2 | 3 }) => (
  <Svg width={66} height={44} viewBox="-33 -22 66 44">
    {n === 3 ? <><G transform="translate(-17 3) rotate(-14)"><Chilli /></G><G transform="translate(17 3) rotate(16)"><Chilli /></G><G transform="translate(0 1)"><Chilli /></G></> : <Chilli />}
    {n === 1 && <><Path d="M-17 15L17 -15" stroke={INK} strokeWidth={8} strokeLinecap="round" /><Path d="M-17 15L17 -15" stroke={PAPER} strokeWidth={3.4} strokeLinecap="round" /></>}
  </Svg>
)

const Beer = () => <G><Path d="M10 -5H17Q21 -5 21 0V6Q21 11 16 11H10" fill="none" stroke={INK} strokeWidth={6.6} /><Path d="M10 -5H17Q21 -5 21 0V6Q21 11 16 11H10" fill="none" stroke="#FFFFFF" strokeWidth={2.2} /><Path d={box(-13, -11, 25, 30, 4)} fill="#FFC21A" {...line} strokeWidth={2.3} /><Path d="M-15 -8Q-18 -17 -8 -16Q-3 -22 4 -17Q14 -19 14 -9Q13 -4 8 -6V1H3V-6Q-8 -3 -15 -8Z" fill="#FFFFFF" {...line} strokeWidth={2.3} /></G>
/** 1 iced tea, 2 a beer, 3 two of them knocked together. */
export const Glasses = ({ n }: { n: 1 | 2 | 3 }) => (
  <Svg width={66} height={44} viewBox="-33 -22 66 44">
    {n === 1 ? <G><Path d="M7 -21L1 14" {...line} strokeWidth={3.4} stroke={RED} /><Path d="M-13 -15H13L9 19H-9Z" fill="#FFFFFF" {...line} strokeWidth={2.3} /><Path d="M-11.6 -6H11.6L9 19H-9Z" fill="#E3A95B" {...line} strokeWidth={2} /><Path d={`${box(-7, -4, 8, 8, 2)}${box(0, 4, 7, 7, 2)}`} fill="#FFF4DC" {...line} strokeWidth={1.8} /></G>
      : n === 2 ? <Beer />
      : <><G transform="translate(-14 4) rotate(12) scale(-.8 .8)"><Beer /></G><G transform="translate(14 4) rotate(-12) scale(.8)"><Beer /></G><Path d="M0 -21V-15M-8 -20L-5 -15M8 -20L5 -15" {...line} /></>}
  </Svg>
)

/** How much you talk: one small bubble, one with a few words, or bubbles everywhere. */
export const Chatter = ({ n }: { n: 1 | 2 | 3 }) => {
  const bubble = (x: number, y: number, w: number, fill: string) => <G transform={`translate(${x} ${y})`}><Path d={`M${-w} -9Q${-w} -14 ${5 - w} -14H${w - 5}Q${w} -14 ${w} -9V3Q${w} 8 ${w - 5} 8H-2L-9 15V8H${5 - w}Q${-w} 8 ${-w} 3Z`} fill={fill} {...line} strokeWidth={2.3} /></G>
  const dots = (x: number, y: number) => [-6, 0, 6].map((d) => <Circle key={d} cx={x + d} cy={y} r={2} fill={INK} />)
  return (
    <Svg width={66} height={44} viewBox="-33 -22 66 44">
      {n === 1 ? <>{bubble(0, 1, 13, '#FFFFFF')}{dots(0, -2)}</> : n === 2 ? <>{bubble(0, 1, 21, '#FFFFFF')}<Path d="M-13 -6H12M-13 1H5" {...line} /></>
        : <>{bubble(13, -5, 17, '#8FD4FF')}{bubble(-12, 5, 19, '#FFFFFF')}<Path d="M-23 -2H-1M-23 5H-7M3 -12H23" {...line} /></>}
    </Svg>
  )
}

/** One of your answers, written on a little taped note. */
const Note = () => (
  <Svg width={66} height={44} viewBox="-33 -22 66 44">
    <Path d="M-17 -15H17V13L9 20H-17Z" fill="#FFF3B8" {...line} strokeWidth={2.3} /><Path d="M17 13H9V20" fill="#FFFFFF" {...line} strokeWidth={2} />
    <Path d="M-10 -5H10M-10 2H10M-10 9H2" {...line} strokeWidth={2.2} /><Path d={box(-9, -20, 18, 8, 1)} fill="#FF9DB8" {...line} strokeWidth={1.8} />
  </Svg>
)

/** A place on the pass: a dotted blank until its answer goes in. */
const Slot = ({ children }: { children: ReactNode }) => (
  <Pop when={!!children} big={1.2} style={{ flex: 1 }}>
    <View style={[s.slot, !!children && { borderStyle: 'solid', borderColor: 'transparent', backgroundColor: '#E8EDFB' }]}>{children && <View style={{ transform: [{ scale: 0.72 }] }}>{children}</View>}</View>
  </Pop>
)

/** The card on its red cord. Sign-up fills one in, and it's what others see when they open someone's profile. */
export const Pass = ({ quiet, children }: { /** Only to look at. */ quiet?: boolean; children: ReactNode }) => (
  <View pointerEvents={quiet ? 'none' : undefined} style={{ alignItems: 'center' }}>
    <Svg width={150} height={44} viewBox="0 0 150 44" style={{ marginTop: -16, marginBottom: -15, zIndex: 1 }}>
      <Path d="M42 8L70 27M108 8L80 27" {...line} strokeWidth={12} /><Path d="M42 8L70 27M108 8L80 27" stroke={RED} strokeWidth={6.8} strokeLinecap="round" />
      <Path d={box(66, 20, 18, 20, 4)} fill="#C9D3EA" {...line} />
    </Svg>
    <View style={s.pass}>{children}</View>
  </View>
)

/** Something they'd say, with its point at the face on the left. */
export const Speech = ({ text, lines }: { text: string; lines?: number }) => (
  <View style={s.says}>
    <T kind="bold" color={INK} numberOfLines={lines} style={{ fontSize: 14, lineHeight: 18 }}>{text}</T>
    <Svg width={13} height={16} viewBox="0 0 13 16" style={{ position: 'absolute', left: -11.6, bottom: 9 }}><Path d="M13 1L1.6 10L13 15" fill="#FFFFFF" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /><Path d="M12.4 2.4V13.6" stroke="#FFFFFF" strokeWidth={2.4} /></Svg>
  </View>
)

/** Pressed on in red ink. */
export const Stamp = ({ text }: { text: string }) => <View style={s.stamp}><T kind="title" color="#C42A1C" numberOfLines={1} maxFontSizeMultiplier={1} style={{ fontSize: text.length > 5 ? 14 : 19, lineHeight: text.length > 5 ? 22 : 27 }}>{text}</T></View>

type Joining = { mascot: Mascot; color: Color; name: string; spice: 0 | 1 | 2 | 3; drinks: 0 | 1 | 2 | 3; talk: 1 | 2 | 3 }

/**
 * Your pass for the table. The same one stays through every sign-up page and fills in as you go: you on your
 * street, your name, the 18+ stamp, your tastes, what you'd say about yourself, then a note for each answer.
 */
export function TablePass({ person: p, area, username, year, city, stamped, tasted, says, notes, height }: { person: Joining; area: string; username: string; year: string; city: string; /** Old enough to sit down. */ stamped: boolean; /** They've got to the tastes page, where some answers start filled in. */ tasted: boolean; says?: string; /** How many questions they've answered. */ notes: number; /** Of the street. */ height: number }) {
  const { t } = useStore()
  const face = Math.round(height * 0.68)
  const faint = (on: unknown) => ({ opacity: on ? 1 : 0.45 })
  return (
    <Pass quiet>
      <View style={[s.street, { height }]}>
        <Cover area={area} color={p.color} zoom={0.62} foot={34} mark={0.82} />
        <Face person={p} size={face} worn={null} live />
        {says !== undefined && (
          <Appear rise={8} style={{ position: 'absolute', left: face + 34, right: 12, bottom: height * 0.32, alignItems: 'flex-start' }}>
            <Speech text={says} lines={3} />
          </Appear>
        )}
      </View>
      <View style={{ paddingHorizontal: 14, paddingTop: 7, paddingBottom: 12 }}>
        <T kind="title" color={INK} numberOfLines={1} style={[{ fontSize: 20, lineHeight: 29, paddingRight: 70 }, faint(p.name.trim())]}>{p.name.trim() || t('Tên bạn', 'Your name')}</T>
        <View style={{ flexDirection: 'row', paddingRight: 70 }}>
          <T kind="bold" color={QUIET} numberOfLines={1} style={[s.fact, { flexShrink: 1, minWidth: 0 }, faint(username)]}>{`@${username || t('tênbạn', 'username')}`}</T>
          <T kind="bold" color={QUIET} numberOfLines={1} style={[s.fact, s.whole, faint(year)]}>{`\u00a0 · \u00a0${year || t('Năm sinh?', 'Born?')}`}</T>
          <T kind="bold" color={QUIET} numberOfLines={1} style={[s.fact, s.whole]}>{`\u00a0 · \u00a0${city}`}</T>
        </View>
        {/* Three tastes, then three answers. */}
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 9 }}>
          <Slot>{p.spice ? <Chillies n={p.spice} /> : null}</Slot>
          <Slot>{p.drinks ? <Glasses n={p.drinks} /> : null}</Slot>
          <Slot>{tasted ? <Chatter n={p.talk} /> : null}</Slot>
          {[0, 1, 2].map((i) => <Slot key={i}>{notes > i ? <Note /> : null}</Slot>)}
        </View>
      </View>
      {stamped && <Appear rise={-14} style={{ position: 'absolute', right: 12, top: height + 8 }}><Stamp text="18+" /></Appear>}
    </Pass>
  )
}

const s = sheet(() => ({
  pass: { alignSelf: 'stretch', backgroundColor: PAPER, borderRadius: 18, borderWidth: 2.6, borderColor: INK },
  street: { borderTopLeftRadius: 15, borderTopRightRadius: 15, borderBottomWidth: 2.6, borderColor: INK, overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'flex-start', paddingLeft: 16, paddingBottom: 10 },
  says: { backgroundColor: '#FFFFFF', borderWidth: 2.2, borderColor: INK, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 6 },
  fact: { fontSize: 13, lineHeight: 18 },
  /** Never cut short: a long username gives way instead. */
  whole: { flexShrink: 0 },
  slot: { height: 42, borderRadius: 11, borderWidth: 2, borderStyle: 'dashed', borderColor: '#B4BCD6', alignItems: 'center', justifyContent: 'center' },
  stamp: { borderWidth: 3, borderColor: '#C42A1C', borderRadius: 8, paddingHorizontal: 8, transform: [{ rotate: '-10deg' }], opacity: 0.9 },
  steps: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 48, paddingHorizontal: 4 },
  tag: { height: 48, borderRadius: 11, borderWidth: 2.2, borderColor: 'transparent', backgroundColor: PAPER, paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center' },
  picTag: { flex: 1, height: 104, borderRadius: 14, borderWidth: 2.2, borderColor: 'transparent', backgroundColor: PAPER, paddingHorizontal: 5, paddingVertical: 9, gap: 5, alignItems: 'center' },
}))
