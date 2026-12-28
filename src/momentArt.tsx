import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, Pressable, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg'
import type { Color, Dish, Mascot, Person } from '../shared/core'
import { mascotArt } from './art'
import { INK, box } from './badgeArt'
import { Face } from './Face'
import { foodStickers } from './foodArt'
import { Decal } from './Medal'
import { Float, useLoop } from './motion'
import { Stool } from './StreetCorner'
import { Backdrop } from './StreetTable'
import { c, sheet } from './theme'
import { Pic, T } from './ui'

/** Pictures for the moments around a meal, a different one for each: a cart, stools in a row, a ride there, a photo, stools stacked up. */

const PAPER = '#FFF9E8'
const RED = '#F2402F'
const native = Platform.OS !== 'web'
/** Whoever can be drawn: real people, or made-up ones. */
export type Sitter = Pick<Person, 'id' | 'name' | 'mascot' | 'color'> & Partial<Person>
const face = (p: Sitter) => ({ ...p, tasted: p.tasted ?? 0 })

const line = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

/** How tall the cart is for its width. */
export const CART = 296 / 320

/** A noodle cart with its name painted over the awning. With a dish, that's what's on the counter. */
export function Cart({ width: w, sign, dish }: { width: number; sign: string; dish?: Dish }) {
  const k = w / 320
  return (
    <View style={{ width: w, height: w * CART }}>
      <Svg width={w} height={w * CART} viewBox="0 0 320 296">
        <Ellipse cx={160} cy={289} rx={140} ry={6} fill={INK} opacity={0.18} />
        {/* The frame, the glass case and what's in it. */}
        <Path d="M28 92V176M292 92V176M62 78V96M258 78V96" stroke={INK} strokeWidth={9} /><Path d="M28 92V176M292 92V176M62 78V96M258 78V96" stroke="#A9B5D3" strokeWidth={4} />
        <Path d={box(38, 112, 112, 64, 4)} fill="#DDF1FF" {...line} />
        {[54, 74, 94].map((x) => <Path key={x} d={`M${x} 114V122M${x - 7} 122Q${x - 10} 142 ${x} 144Q${x + 10} 142 ${x + 7} 122Z`} fill="#FFD36B" {...line} strokeWidth={2} />)}
        <Path d="M116 112V120M106 132Q104 120 116 120Q128 120 126 132L122 146H110Z" fill="#5DB86A" {...line} strokeWidth={2} />
        <Path d="M40 156H148" stroke={INK} strokeWidth={2.2} />
        {[52, 68, 84].map((x) => <Circle key={x} cx={x} cy={166} r={7} fill="#9BD15A" {...line} strokeWidth={2} />)}
        {[104, 120, 136].map((x) => <Circle key={x} cx={x} cy={166} r={7} fill={RED} {...line} strokeWidth={2} />)}
        <Path d="M46 118L62 118M46 126L54 126" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
        {/* A pot on the boil, and the sauces. */}
        {!dish && <><Path d="M172 134H238V164Q238 176 226 176H184Q172 176 172 164Z" fill="#C9D3EA" {...line} /><Path d="M164 134H246" {...line} strokeWidth={7} /><Path d="M182 144V160" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" /><Path d="M226 132L246 104" stroke={INK} strokeWidth={7} strokeLinecap="round" /><Path d="M226 132L246 104" stroke="#C98148" strokeWidth={3} strokeLinecap="round" /></>}
        <Path d="M258 176V154Q258 150 262 148V140H268V148Q272 150 272 154V176Z" fill={RED} {...line} strokeWidth={2.2} /><Path d="M274 176V160Q274 156 277 154V148H282V154Q286 156 286 160V176Z" fill="#FFC21A" {...line} strokeWidth={2.2} />
        {/* The counter, the painted side and the wheels. */}
        <Path d={box(16, 188, 288, 66, 6)} fill={RED} {...line} />
        {[28, 122, 216].map((x, i) => <G key={x}><Path d={box(x, 198, 76, 46, 4)} fill={i === 1 ? '#2459BE' : PAPER} {...line} strokeWidth={2.2} /><Path d={`M${x + 38} 206L${x + 58} 221L${x + 38} 236L${x + 18} 221Z`} fill={i === 1 ? '#FFD65C' : '#17A86B'} {...line} strokeWidth={2} /></G>)}
        <Path d={box(6, 174, 308, 16, 4)} fill="#C98148" {...line} /><Path d="M20 180H120M150 180H172" stroke="#E3B27A" strokeWidth={3} strokeLinecap="round" />
        {[72, 248].map((x) => <G key={x}><Circle cx={x} cy={260} r={27} fill="#39405E" {...line} /><Circle cx={x} cy={260} r={18} fill="#E3E9F6" {...line} /><Path d={`M${x - 18} 260H${x + 18}M${x} 242V278M${x - 13} 247L${x + 13} 273M${x + 13} 247L${x - 13} 273`} stroke={INK} strokeWidth={2} /><Circle cx={x} cy={260} r={5} fill="#FFC21A" {...line} strokeWidth={2} /></G>)}
        {/* The awning and the sign board. */}
        {Array.from({ length: 10 }, (_, i) => <Path key={i} d={`M${8 + i * 30.4} 82H${8 + (i + 1) * 30.4}V102a15.2 13 0 0 1 -30.4 0Z`} fill={i % 2 ? PAPER : i % 4 ? '#2F6BFF' : RED} {...line} strokeWidth={2.4} />)}
        <Path d={box(38, 8, 244, 66, 8)} fill={PAPER} {...line} /><Path d={box(44, 14, 232, 54, 5)} fill="none" stroke={RED} strokeWidth={2.4} />
        <Circle cx={53} cy={23} r={2.6} fill={INK} /><Circle cx={267} cy={23} r={2.6} fill={INK} />
      </Svg>
      <View style={{ position: 'absolute', left: 60 * k, right: 60 * k, top: 14 * k, height: 54 * k, justifyContent: 'center' }}>
        <T kind="big" color={INK} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1} style={{ fontSize: Math.max(13, (sign.length > 9 ? 23 : 37) * k), lineHeight: 52 * k, textAlign: 'center' }}>{sign}</T>
      </View>
      {dish && <View style={{ position: 'absolute', left: 166 * k, top: 96 * k }}><Decal of={foodStickers[dish]} tier={1} size={86 * k} /></View>}
      <Steam left={(dish ? 196 : 192) * k} top={(dish ? 66 : 92) * k} size={36 * k} />
    </View>
  )
}

/** Two curls rising off something hot, over and over. */
function Steam({ left, top, size }: { left: number; top: number; size: number }) {
  const { t, still } = useLoop(2600)
  const look = still ? { opacity: 0.8 } : { opacity: t.interpolate({ inputRange: [0, 0.25, 0.7, 1], outputRange: [0, 0.95, 0.7, 0] }), transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [size * 0.35, -size * 0.35] }) }] }
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left, top }, look]}><Svg width={size} height={size} viewBox="0 0 36 36"><Path d="M12 34Q4 26 12 18Q20 10 12 2M26 34Q18 26 26 18Q34 10 26 2" fill="none" stroke="#FFFFFF" strokeWidth={4.5} strokeLinecap="round" /></Svg></Animated.View>
}

const SEATS = [RED, '#2F6BFF', '#17A86B', '#FFC21A']

/**
 * Stools in a row, with whoever is sitting on them. With `scooch`, everyone shuffles
 * along one after the other and a free stool slides in at the end, which is the whole idea.
 */
export function StoolRow({ people, seats, width: w, scooch, onFree }: { people: Sitter[]; seats: number; width: number; scooch?: boolean; onFree?: () => void }) {
  const { t, still } = useLoop(5200, scooch)
  const n = people.length
  const slot = w / seats
  const f = Math.min(92, slot * 0.96)
  const stool = Math.min(58, slot * 0.74)
  const height = f + stool * 0.8
  const move = (i: number) => {
    if (!scooch || still) return undefined
    // From an even row of people to one with room at the end.
    const from = i < n ? (w / n) * (i + 0.5) - slot * (i + 0.5) : slot * 1.2
    const go = 0.12 + i * 0.05
    return { transform: [{ translateX: t.interpolate({ inputRange: [0, go, go + 0.06, 0.88, 0.96, 1], outputRange: [from, from, 0, 0, from, from] }) }, { rotate: t.interpolate({ inputRange: [0, go, go + 0.03, go + 0.06, 1], outputRange: ['0deg', '0deg', i < n ? '-7deg' : '0deg', '0deg', '0deg'] }) }] }
  }
  return (
    <View style={{ width: w, height }}>
      {Array.from({ length: seats }, (_, i) => {
        const p = people[i]
        const colour = p ? c.stool[p.color] : SEATS[i % SEATS.length]
        return (
          <Animated.View key={i} style={[{ position: 'absolute', left: slot * i, width: slot, bottom: 0, alignItems: 'center' }, move(i)]}>
            {p ? (
              <><View accessible accessibilityLabel={p.name} style={{ marginBottom: -3, zIndex: 1 }}><Face person={face(p)} size={f} /></View><Stool color={colour} size={stool} /></>
            ) : (
              <Pressable onPress={onFree} disabled={!onFree} accessible={!!onFree} accessibilityRole="button" accessibilityLabel="+" hitSlop={8} style={{ alignItems: 'center', gap: 3 }}>
                {onFree && <Float seed={i} size={stool}><Svg width={stool * 0.56} height={stool * 0.56} viewBox="-15 -15 30 30"><Circle r={13} fill="#FFFFFF" stroke={INK} strokeWidth={2.6} /><Path d="M0 -6V6M-6 0H6" stroke={INK} strokeWidth={3.6} strokeLinecap="round" /></Svg></Float>}
                <Stool color={colour} size={stool} />
              </Pressable>
            )}
          </Animated.View>
        )
      })}
    </View>
  )
}

/** Someone on the bike: a jacket in their colour, and a helmet. */
const Rider = ({ x, color, arm }: { x: number; color: string; arm: string }) => (
  <G transform={`translate(${x} 0)`}>
    <Path d="M-19 72Q-22 34 0 34Q22 34 19 72Z" fill={color} {...line} />
    <Path d={arm} stroke={INK} strokeWidth={14} strokeLinecap="round" fill="none" /><Path d={arm} stroke={color} strokeWidth={9} strokeLinecap="round" fill="none" />
  </G>
)
const Helmet = ({ color, size }: { color: string; size: number }) => (
  <Svg width={size} height={size * 0.56} viewBox="0 0 60 34"><Path d="M6 26Q4 3 30 3Q56 3 54 26Z" fill={color} {...line} /><Path d="M3 26H57" stroke={INK} strokeWidth={8} strokeLinecap="round" /><Path d="M4 26H56" stroke={PAPER} strokeWidth={3.4} strokeLinecap="round" /><Path d="M16 16Q18 9 26 8" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" fill="none" /></Svg>
)

type Rides = { mascot: Mascot; color: Color }

/** Two on a motorbike, on their way to eat: the host driving, you behind. It rides in from the left. */
export function Ride({ driver, rider, width: W, height }: { driver: Rides; rider: Rides; width: number; height: number }) {
  const still = useReducedMotion()
  const { t } = useLoop(700)
  const x = useRef(new Animated.Value(still ? 0 : 1)).current
  useEffect(() => {
    if (still) return
    const a = Animated.timing(x, { toValue: 0, duration: 1100, delay: 250, easing: Easing.out(Easing.back(1.1)), useNativeDriver: native })
    a.start()
    return () => a.stop()
  }, [x, still])
  const k = Math.min((W * 0.86) / 240, height / 200)
  const head = 62 * k
  const spin = { transform: [{ rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }
  const gust = { opacity: t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.2, 1, 0.2] }), transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [8 * k, -14 * k] }) }] }
  return (
    <View pointerEvents="none" style={{ width: W, height, overflow: 'visible' }}>
      <Animated.View style={{ position: 'absolute', left: (W - 240 * k) / 2 + 6, bottom: 2, width: 240 * k, height: 200 * k, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, -W * 1.2] }) }] }}>
        {!still && <Animated.View style={[{ position: 'absolute', left: -34 * k, top: 92 * k }, gust]}><Svg width={48 * k} height={70 * k} viewBox="0 0 48 70"><Path d="M12 6H44M2 32H36M16 58H46" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" /></Svg></Animated.View>}
        <Float seed={3} size={40}>
          <Svg width={240 * k} height={200 * k} viewBox="0 -50 240 200">
            <Rider x={64} color={c.stool[rider.color]} arm="M8 50L34 56" />
            <Path d="M184 56L196 118" stroke={INK} strokeWidth={11} strokeLinecap="round" /><Path d="M184 56L196 118" stroke="#A9B5D3" strokeWidth={5.5} strokeLinecap="round" />
            <Path d="M84 114H22" stroke={INK} strokeWidth={12} strokeLinecap="round" /><Path d="M82 114H24" stroke="#C9D3EA" strokeWidth={6.5} strokeLinecap="round" />
            <Path d={box(92, 92, 36, 26, 6)} fill="#A9B5D3" {...line} /><Path d="M98 100H122M98 107H122" stroke={INK} strokeWidth={2.2} />
            <Path d="M14 100Q14 76 44 74L128 74Q132 92 146 96L160 96V108H92Q80 108 74 96Q66 84 48 86Q28 88 26 104Z" fill="#17A86B" {...line} />
            <Path d="M150 108Q166 98 168 70L172 34H187L186 74Q186 98 172 112Z" fill={PAPER} {...line} /><Path d="M174 46L173 74" stroke="#17A86B" strokeWidth={4} strokeLinecap="round" />
            <Path d={box(34, 63, 104, 14, 7)} fill="#2B314B" {...line} />
            <Path d="M176 36L160 22H148" stroke={INK} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d="M174 34Q172 20 186 20Q200 22 200 34Q200 46 186 46Z" fill="#2459BE" {...line} /><Circle cx={197} cy={34} r={8} fill="#FFE27A" {...line} strokeWidth={2.2} />
            <Path d="M172 98Q180 82 200 86Q216 90 222 104" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" /><Path d="M172 98Q180 82 200 86Q216 90 222 104" fill="none" stroke="#17A86B" strokeWidth={4.4} strokeLinecap="round" />
            {/* Something for the table, in a red bag on the hook. */}
            <Path d="M160 62Q156 54 162 50M168 62Q172 54 166 50" stroke={INK} strokeWidth={2.4} fill="none" /><Path d="M150 62H176L180 86Q164 94 148 86Z" fill="#FF7DB8" {...line} />
            <Rider x={112} color={c.stool[driver.color]} arm="M8 48L38 26" />
          </Svg>
          {[48, 196].map((cx) => (
            <Animated.View key={cx} style={[{ position: 'absolute', left: (cx - 28) * k, top: (118 + 50 - 28) * k, width: 56 * k, height: 56 * k }, !still && spin]}>
              <Svg width={56 * k} height={56 * k} viewBox="-28 -28 56 56"><Circle r={25.5} fill="#39405E" {...line} /><Circle r={15.5} fill="#E3E9F6" {...line} strokeWidth={2.2} /><Path d="M-15 0H15M0 -15V15M-11 -11L11 11M11 -11L-11 11" stroke={INK} strokeWidth={1.8} /><Circle r={4.5} fill="#FFC21A" {...line} strokeWidth={2} /></Svg>
            </Animated.View>
          ))}
          {([[rider, 60], [driver, 116]] as const).map(([p, cx], i) => (
            <View key={i} style={{ position: 'absolute', left: cx * k - head / 2, top: 91 * k - head, width: head, alignItems: 'center' }}>
              <Pic still art={mascotArt[p.mascot]} size={head} />
              <View style={{ position: 'absolute', top: -head * 0.2 }}><Helmet color={i ? '#FFC21A' : '#2F6BFF'} size={head * 0.8} /></View>
            </View>
          ))}
        </Float>
      </Animated.View>
    </View>
  )
}

/** A photo with a white border: everyone squeezed in, on the street where they ate. Held up by a peg or a strip of tape. */
export function Polaroid({ people, area, dish, width: w, caption, by, tilt = 0 }: { people: Sitter[]; area: string; dish: Dish; width: number; caption?: string; by: 'peg' | 'tape'; tilt?: number }) {
  const pw = w - 20, ph = Math.round(pw * (people.length === 1 ? 0.94 : 0.74))
  const back = people.length > 4 ? Math.floor(people.length / 2) : 0
  const rows = back ? [people.slice(0, back), people.slice(back)] : [people]
  const most = Math.max(...rows.map((r) => r.length))
  // Shoulder to shoulder, and a little closer than that when there are many.
  const f = Math.min(ph * (back ? 0.5 : people.length === 1 ? 0.76 : 0.62), (pw * 0.94) / (most * 0.88))
  return (
    <View style={{ width: w, transform: [{ rotate: `${tilt}deg` }] }}>
      <View style={s.photo}>
        <View style={{ width: pw, height: ph, borderWidth: 2.2, borderColor: INK, overflow: 'hidden' }}>
          <Backdrop bright width={pw} height={ph} floor={ph - 20} deep={20} dish={dish} area={area} color="#FFE27A" />
          {rows.map((r, j) => r.map((p, i) => (
            <View key={p.id} style={{ position: 'absolute', left: pw / 2 + (i - (r.length - 1) / 2) * f * 0.88 - f / 2 - 2, bottom: (back && j === 0 ? f * 0.74 : 0) + 5 + (i % 2) * 5, transform: [{ rotate: `${((i * 7 + j * 5) % 11) - 5}deg` }] }}><Face still person={face(p)} size={f} /></View>
          )))}
        </View>
        {caption !== undefined && <T kind="bold" color={INK} numberOfLines={1} style={{ fontSize: 14.5, lineHeight: 21, textAlign: 'center', paddingTop: 6 }}>{caption}</T>}
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', top: by === 'peg' ? -20 : -10, left: 0, right: 0, alignItems: 'center' }}>
        {by === 'peg'
          ? <Svg width={18} height={42} viewBox="0 0 18 42"><Path d={box(2, 2, 14, 38, 4)} fill="#E3B27A" {...line} strokeWidth={2.2} /><Path d="M9 3V39" stroke={INK} strokeWidth={1.8} /><Path d="M1 18H17" stroke="#A9B5D3" strokeWidth={5} /><Path d="M1 15.5H17M1 20.5H17" stroke={INK} strokeWidth={1.4} /></Svg>
          : <View style={{ width: 66, height: 21, backgroundColor: '#FFE27AD9', borderWidth: 1.6, borderColor: '#C9A93C', transform: [{ rotate: '-3deg' }] }} />}
      </View>
    </View>
  )
}

/** The stools stacked up at closing time, with someone still on top. */
export function StoolStack({ person, count, size = 92 }: { person: Sitter; count: number; size?: number }) {
  const n = Math.min(7, Math.max(3, count))
  const step = size * 0.2, tall = (size * 46) / 54
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ zIndex: 1, marginBottom: -size * 0.03 }}><Float seed={2} size={size}><Face person={face(person)} size={size * 1.12} live /></Float></View>
      <View style={{ width: size, height: tall + step * (n - 1) }}>
        {/* The bottom one first, so each sits over the one below. */}
        {Array.from({ length: n }, (_, i) => <View key={i} style={{ position: 'absolute', bottom: step * i, left: ((i * 5) % 4) - 1.5 }}><Stool color={SEATS[i % SEATS.length]} size={size} /></View>)}
      </View>
    </View>
  )
}

/** The rings a notebook is bound with, right across the top of its page. */
export const Rings = ({ width: w }: { width: number }) => {
  const n = Math.floor(w / 26), gap = w / n
  return (
    <Svg width={w} height={30} viewBox={`0 0 ${w} 30`}>
      {Array.from({ length: n }, (_, i) => <G key={i} transform={`translate(${gap * (i + 0.5)} 0)`}><Circle cy={22} r={4.4} fill={INK} /><Path d="M-3 22Q-9 3 0 3Q6 4 3 20" fill="none" stroke={INK} strokeWidth={5.4} strokeLinecap="round" /><Path d="M-3 22Q-9 3 0 3Q6 4 3 20" fill="none" stroke="#C9D3EA" strokeWidth={2.4} strokeLinecap="round" /></G>)}
    </Svg>
  )
}

/** The squared paper of a school notebook, filling its parent. */
export const Squares = ({ width: w, height: h }: { width: number; height: number }) => (
  <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
    <Path d={`${Array.from({ length: Math.ceil(w / 22) }, (_, i) => `M${i * 22 + 10} 0V${h}`).join('')}${Array.from({ length: Math.ceil(h / 22) }, (_, i) => `M0 ${i * 22 + 10}H${w}`).join('')}`} stroke={c.line} strokeWidth={1} opacity={0.75} />
  </Svg>
)

/** A washing line, sagging in the middle. */
export const Rope = ({ width: w, sag = 26 }: { width: number; sag?: number }) => <Svg width={w} height={sag + 8} viewBox={`0 0 ${w} ${sag + 8}`}><Path d={`M-4 3Q${w / 2} ${sag * 2 - 2} ${w + 4} 3`} fill="none" stroke={INK} strokeWidth={3.4} /></Svg>

/** A camera's flash over whatever it's laid on, once. */
export function Flash({ when }: { when: unknown }) {
  const still = useReducedMotion()
  const o = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (!when || still) return
    o.setValue(0.95)
    const a = Animated.timing(o, { toValue: 0, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: native })
    a.start()
    return () => a.stop()
  }, [when, still, o])
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#FFFFFF', opacity: o }} />
}

const s = sheet(() => ({
  photo: { backgroundColor: '#FFFFFF', borderWidth: 2.4, borderColor: INK, borderRadius: 4, padding: 7.6, paddingBottom: 12 },
}))
