import type { ReactNode } from 'react'
import { View } from 'react-native'
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import type { Person } from '../shared/core'
import { INK, box } from './badgeArt'
import { Face } from './Face'
import type { Worn } from './Face'
import { Pop } from './motion'
import { scheme, sheet } from './theme'
import { T } from './ui'

/** Wide enough for any phone, and for the app's column in a browser. */
const WIDE = 700
const FLOOR = 46

/** Two coats of paint on an old wall, the pavement below and the cables above. The bulb is lit at night. */
function Wall({ height }: { height: number }) {
  const night = scheme === 'dark'
  const [high, low, trim, ground, joint, cable] = night ? ['#2C4A57', '#1C3743', '#456C79', '#39405E', '#2B314B', '#0F1730'] : ['#F9DC94', '#55B59B', '#FFF6DC', '#D9CDBF', '#BDAE9D', '#3A4568']
  const y = height - FLOOR
  return (
    <Svg width={WIDE} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Rect width={WIDE} height={height} fill={high} />
      <Rect y={y - 74} width={WIDE} height={74} fill={low} /><Rect y={y - 77} width={WIDE} height={5} fill={trim} />
      {/* Where the paint has come away. */}
      <Path d={`M14 ${y - 20}Q20 ${y - 30} 30 ${y - 24}Q42 ${y - 26} 40 ${y - 14}Q30 ${y - 6} 20 ${y - 10}ZM300 ${y - 58}Q308 ${y - 64} 318 ${y - 58}Q322 ${y - 50} 310 ${y - 48}Z`} fill={trim} opacity={night ? 0.25 : 0.55} />
      <Rect y={y} width={WIDE} height={FLOOR} fill={ground} /><Rect y={y} width={WIDE} height={4} fill={joint} />
      {Array.from({ length: 24 }, (_, i) => <Path key={i} d={`M${i * 34 - 20} ${y + 4}L${i * 34 - 42} ${height}`} stroke={joint} strokeWidth={2} />)}
      <Path d={`M0 ${y + 22}H${WIDE}`} stroke={joint} strokeWidth={2} />
      <Path d="M-10 10Q170 34 360 6T720 14M-10 4Q200 20 420 10T720 4M-10 18Q120 30 250 20T720 24" fill="none" stroke={cable} strokeWidth={2.2} />
      <G transform="translate(28 22)">
        {night && <Circle cy={21} r={24} fill="#FFE27A" opacity={0.18} />}
        <Path d="M0 -4V9" stroke={cable} strokeWidth={2.2} /><Path d={box(-5, 7, 10, 7, 2)} fill={INK} /><Circle cy={21} r={8} fill={night ? '#FFE27A' : '#FFF9E8'} stroke={INK} strokeWidth={2.2} />
      </G>
    </Svg>
  )
}

/** The folding steel table every street kitchen has, and a glass of iced tea on it. */
export const Table = ({ width = 190 }: { width?: number }) => (
  <Svg width={width} height={(width * 78) / 190} viewBox="0 0 190 78">
    <Path d="M30 24L20 74M160 24L170 74M36 50H154" stroke={INK} strokeWidth={9} strokeLinecap="round" /><Path d="M30 24L20 74M160 24L170 74M36 50H154" stroke="#A9B5D3" strokeWidth={4.4} strokeLinecap="round" />
    <Path d="M20 3H170L186 22H4Z" fill="#E3E9F6" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" /><Path d={box(3, 21, 184, 10, 3)} fill="#B9C6E0" stroke={INK} strokeWidth={2.8} />
    <Path d="M28 9H78" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
  </Svg>
)

/** A gecko, because there's always one. */
const Gecko = () => (
  <Svg width={42} height={30} viewBox="0 0 42 30">
    <Path d="M3 25C10 27 13 20 20 17M17 13L13 7M24 21L22 27M26 9L24 3M32 16L36 21" fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />
    <Path d="M15 20C17 11 26 8 31 7C37 5 41 9 38 13C35 17 31 14 28 17C24 21 18 24 15 20Z" fill="#C98148" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
    <Path d="M3 25C10 27 13 20 20 17M17 13L13 7M24 21L22 27M26 9L24 3M32 16L36 21" fill="none" stroke="#C98148" strokeWidth={2.2} strokeLinecap="round" />
    <Circle cx={34.5} cy={9.5} r={1.5} fill={INK} />
  </Svg>
)

export const Stool = ({ color = '#F2402F', size = 54, dotted }: { color?: string; size?: number; /** Asked for, not given yet. */ dotted?: boolean }) => (
  <Svg width={size} height={(size * 46) / 54} viewBox="0 0 54 46">
    <Ellipse cx={27} cy={43} rx={25} ry={3} fill={INK} opacity={0.18} />
    <Path d="M11 12H43L49 42H40L37 24H17L14 42H5Z" fill={color} fillOpacity={dotted ? 0.7 : 1} strokeDasharray={dotted ? '4.5 3.5' : undefined} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" /><Path d={box(6, 3, 42, 11, 4)} fill={color} fillOpacity={dotted ? 0.7 : 1} strokeDasharray={dotted ? '4.5 3.5' : undefined} stroke={INK} strokeWidth={2.6} />
    <Path d="M12 7.5H26" stroke="#FFFFFF" opacity={0.5} strokeWidth={2.8} strokeLinecap="round" />
  </Svg>
)

type Seated = Pick<Person, 'mascot' | 'color' | 'pins' | 'tasted'>

/** Your mascot at a pavement table in a badge's frame, next to a painted sign about it. */
export function StreetCorner({ person, worn, over, title, line, count }: { person: Seated; worn: Worn; over: string; title: string; line: string; count?: string }) {
  return (
    <View style={s.corner}>
      <Wall height={272} />
      <View style={s.left}>
        <View style={{ position: 'absolute', bottom: 0 }}><Table /></View>
        <View style={{ marginBottom: 58 }}><Pop when={`${worn.id}${worn.tier}`} big={1.06}><Face person={person} size={136} worn={worn} live /></Pop></View>
      </View>
      {/* Behind the sign, which grows with what it has to say. */}
      <View style={{ position: 'absolute', right: 18, bottom: 6 }}><Stool /></View>
      <View style={{ position: 'absolute', right: 88, bottom: 50, transform: [{ rotate: '-20deg' }] }}><Gecko /></View>
      <View style={s.right}>
        <View style={s.sign}>
          <View style={s.edge}>
            <T kind="bold" color="#C42A1C" style={{ fontSize: 12.5, lineHeight: 17 }}>{over}</T>
            <T kind="title" color={INK} style={{ fontSize: 19, lineHeight: 27 }}>{title}</T>
            <T color={INK} style={{ fontSize: 13.5, lineHeight: 19 }}>{line}</T>
            {count && <T kind="title" color="#2459BE" style={{ fontSize: 17, lineHeight: 25 }}>{count}</T>}
          </View>
          {[{ left: 9 }, { right: 9 }].map((x, i) => <View key={i} style={[s.nail, x]} />)}
        </View>
      </View>
    </View>
  )
}

/** The same table seen from a little higher, with a plate in the middle for what you're eating. */
export const DEEP = 96 / 190
export const DeepTable = ({ width }: { width: number }) => (
  <Svg width={width} height={width * DEEP} viewBox="0 0 190 96">
    <Path d="M30 42L20 92M160 42L170 92M36 68H154" stroke={INK} strokeWidth={9} strokeLinecap="round" /><Path d="M30 42L20 92M160 42L170 92M36 68H154" stroke="#A9B5D3" strokeWidth={4.4} strokeLinecap="round" />
    <Path d="M24 3H166L186 40H4Z" fill="#E3E9F6" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" /><Path d={box(3, 39, 184, 10, 3)} fill="#B9C6E0" stroke={INK} strokeWidth={2.8} />
    <Path d="M29 10H62M25 17H40" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
    <Ellipse cx={95} cy={26} rx={36} ry={9.5} fill={INK} opacity={0.16} /><Ellipse cx={95} cy={23.5} rx={35} ry={9.5} fill="#FFFFFF" stroke={INK} strokeWidth={2.4} /><Ellipse cx={95} cy={23} rx={26} ry={6} fill="none" stroke="#2F6BFF" strokeWidth={1.6} />
  </Svg>
)

/** Two friends at one pavement table, with what's between them on it. */
export function TwoAtATable({ people, children }: { people: [Seated, Seated]; children: ReactNode }) {
  return (
    <View style={[s.corner, { height: 236, justifyContent: 'center' }]}>
      <Wall height={236} />
      <View style={{ position: 'absolute', bottom: 6 }}><Table /></View>
      <View style={s.pair}>{people.map((p, i) => <Face key={i} person={p} size={112} live />)}</View>
      <View style={{ position: 'absolute', bottom: 58 }}>{children}</View>
      <View style={{ position: 'absolute', right: 18, bottom: 10, transform: [{ rotate: '-20deg' }] }}><Gecko /></View>
    </View>
  )
}

const s = sheet(() => ({
  pair: { position: 'absolute', bottom: 74, flexDirection: 'row', gap: 40 },
  corner: { height: 272, overflow: 'hidden', borderRadius: 26, flexDirection: 'row' },
  left: { width: '53%', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 },
  right: { flex: 1, paddingTop: 28, paddingRight: 14 },
  sign: { backgroundColor: '#FFF9E8', borderWidth: 2.6, borderColor: INK, borderRadius: 6, padding: 4, transform: [{ rotate: '1.5deg' }] },
  edge: { borderWidth: 2, borderColor: '#F2402F', borderRadius: 3, paddingHorizontal: 9, paddingVertical: 6 },
  nail: { position: 'absolute', top: 9, width: 5, height: 5, borderRadius: 3, backgroundColor: INK },
}))
