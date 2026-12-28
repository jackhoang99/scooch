import { memo, useState } from 'react'
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { router } from 'expo-router'
import { lasts } from '../shared/core'
import type { Dish, Person, TableView, Vibe } from '../shared/core'
import { INK, box } from './badgeArt'
import { Face } from './Face'
import { foodSize, foodStickers } from './foodArt'
import { howFar } from './here'
import { CheckIcon, ClockIcon } from './icons'
import { Decal } from './Medal'
import { Appear, Float, Pop } from './motion'
import { mascotArt } from './art'
import { Save } from './Save'
import { useStore } from './store'
import { FEAST, FeastTable, Stool, Waiting } from './StreetCorner'
import { c, sheet, dayGround } from './theme'
import { Pic, T } from './ui'
import { ForTag, vibeLook } from './vibes'
import { anywhere, wardStickers } from './wardArt'
import { WardScene, wardOf } from './wardScene'
import type { SignKind } from './wardScene'
import { clockTime, day, gen, long, money, when } from './when'
import { dishName, payName, vibeName } from './words'

const PAPER = '#FFF9E8'
/** Less height than this and the people would be too small to make out. */
const ROOM = 60
const SEATS = ['#F2402F', '#2F6BFF', '#17A86B', '#FFC21A']

/** The street behind a table: the ward's own corner, on a wall in the dish's colour, with the vibe's colour strung overhead. */
export const Backdrop = memo(function Backdrop({ width, height, dish, area, bare, ...rest }: { area: string; dish: Dish; width: number; height: number; floor: number; deep: number; color: string; drop?: number; /** Daytime even in dark mode. */ bright?: boolean; /** Already inside a drawing of its own size. */ bare?: boolean }) {
  const art = <><Rect width={width} height={height} fill={(rest.bright ? dayGround : c.ground)[dish]} /><WardScene area={area} width={width} height={height} {...rest} /></>
  return bare ? art : <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }}>{art}</Svg>
})
/** What hangs overhead takes the vibe's colour. */
export const stringColor = (x: TableView) => (x.vibe ? vibeLook[x.vibe].color : '#FFE27A')

/** A free place: a plastic stool with a plus over it. Someone who asked to scooch in is on it already, in dotted lines that keep moving until the host answers. */
function Free({ color, size, seed, open, asked, face: f }: { color: string; size: number; seed: number; open: boolean; asked?: Person; /** How big to draw whoever asked: about the size of the people already sitting. */ face: number }) {
  const plus = size * 0.5
  return (
    <View style={{ width: size, alignItems: 'center' }}>
      {asked ? (
        <View style={{ width: f, height: f, marginHorizontal: (size - f) / 2, marginBottom: -size * 0.04 }}>
          <Svg width={f} height={f} viewBox="0 0 100 100" style={{ position: 'absolute' }}><Waiting d={box(4, 4, 92, 92, 28)} dash={10} gap={17.147} fill="#FFFFFF" fade={0.85} width={3.6} /></Svg>
          <View style={{ position: 'absolute', left: f * 0.14, top: f * 0.14, opacity: 0.9 }}><Pic still art={mascotArt[asked.mascot]} size={f * 0.72} /></View>
        </View>
      ) : open && (
        <Float seed={seed} size={size * 1.6}>
          <Svg width={plus} height={plus} viewBox="-15 -15 30 30"><Circle r={13} fill="#FFFFFF" stroke={INK} strokeWidth={2.6} /><Path d="M0 -6V6M-6 0H6" stroke={INK} strokeWidth={3.6} strokeLinecap="round" /></Svg>
        </Float>
      )}
      <Stool color={color} size={size} dotted={!!asked} />
    </View>
  )
}

type Seats = {
  onPerson?: (id: string) => void
  /** Tapping a free stool. Left out, they're just stools. */
  onEmpty?: () => void
  /** A plus over each free stool even when it can't be tapped. */
  plus?: boolean
  /** Who has asked to scooch in and is waiting for the host: you, or everyone asking at your table. */
  asked?: Person[]
  onAsked?: (p: Person) => void
  /** Who has checked in, once that has started. */
  here?: string[]
}

/** All a scene needs to know about a table, so one that isn't real yet can be drawn too. */
type Laid = { people: (Pick<Person, 'id' | 'name' | 'mascot' | 'color'> & Partial<Person>)[]; seats: number; dish: Dish }

/** The table laid with one dish, standing inside the ring of its plate whatever its shape. */
export function Feast({ dish, width }: { dish: Dish; width: number }) {
  const u = width / 190
  // The sticker's border adds this much all round.
  const edge = 8.5
  const [middle, bottom, wide, tall] = foodSize[dish]
  const k = Math.min(70 / (wide + edge * 2), 62 / (tall + edge * 2)) * u
  const size = 120 * k
  return (
    <View style={{ width, height: width * FEAST }}>
      <FeastTable width={width} dish={dish} />
      <View style={{ position: 'absolute', left: 95 * u - middle * k - size / 2, top: 51 * u - (bottom + edge) * k - size / 2 }}><Decal of={foodStickers[dish]} tier={1} size={size} /></View>
    </View>
  )
}

/** How big everything in a scene is, to fit its room: the table, the scale, a face, and how high the faces sit. */
function sizes(most: number, W: number, room: number, twoRows: boolean) {
  const tw = Math.min(236, W * 0.66)
  // The food stands a little above the table's back edge, so everyone sits that much higher.
  const th = tw * (FEAST + 0.03)
  const f0 = Math.min(84, W / (most * 1.44))
  const k = Math.min(1.12, room / (th + 12 + f0 * (twoRows ? 2.15 : 1.2)))
  return { tw, k, f: f0 * k, top: (th + 12) * k }
}

/** Who's here behind the steel table, what they're eating on it, and a stool out front for every place still free. */
export function Scene({ table: x, width: W, room, onHost, onPerson, onEmpty, plus, asked = [], onAsked, here }: Seats & { table: Laid; width: number; room: number; onHost?: (left: number) => void }) {
  const { t } = useStore()
  const n = x.people.length
  const free = x.seats - n
  // More than four sit in two rows, the host at the back where the speech bubble reaches.
  const back = n > 4 ? Math.floor(n / 2) : 0
  const rows = back ? [x.people.slice(0, back), x.people.slice(back)] : [x.people]
  const most = Math.max(...rows.map((r) => r.length))
  const { tw, k, f, top } = sizes(most, W, room, !!back)
  const step = Math.min(f * (most === 2 ? 1.75 : 1.4), W / most)
  const place = (r: number, i: number) => {
    const len = rows[r].length
    return W / 2 + (i - (len - 1) / 2) * step
  }
  const stool = Math.min(54 * k, W / Math.max(free, 1) - 6)
  // Whoever has asked takes the outside stools first, clear of the table and what's on it.
  const seatOf = Array.from({ length: free }, (_, i) => (i % 2 ? free - 1 - (i - 1) / 2 : i / 2))
  const ghost = Math.min(f * 0.86, (W / Math.max(free, 1)) * 0.96)
  const spot = (i: number, on: boolean) => {
    const at = free === 1 ? W - stool / 2 : free === 2 ? (i ? W - stool : stool) : (W / free) * (i + 0.5)
    // Someone bigger than their stool moves in or out so they neither hang over the edge nor lean on the table.
    return !on ? at : i === 0 && free > 1 ? ghost / 2 : i === free - 1 ? W - ghost / 2 : at
  }
  const host = place(0, 0)
  return (
    <View pointerEvents="box-none" style={{ width: W, height: room }} onLayout={() => onHost?.(host)}>
      {rows.map((row, r) => row.map((p, i) => (
        <Pressable key={p.id} onPress={() => onPerson?.(p.id)} disabled={!onPerson} accessibilityRole={onPerson ? 'button' : 'image'} accessibilityLabel={`${p.name}${!here ? '' : here.includes(p.id) ? t(', đã tới', ', here') : t(', chưa tới', ', not here yet')}`} style={{ position: 'absolute', left: place(r, i) - f / 2, bottom: top - 4 * k + (back && r === 0 ? f * 0.96 : 0) }}>
          <Float seed={i + r * 3} size={f}><Face person={{ ...p, tasted: p.tasted ?? 0 }} size={f} /></Float>
          {/* A green tick for who's here, a clock for who's on the way. */}
          {here && (here.includes(p.id) ? <View style={s.tick}><CheckIcon size={14} color="#FFFFFF" weight="bold" /></View> : <View style={[s.tick, { backgroundColor: '#FFFFFF' }]}><ClockIcon size={15} color={INK} weight="bold" /></View>)}
        </Pressable>
      )))}
      <View pointerEvents="none" style={{ position: 'absolute', left: (W - tw * k) / 2, bottom: 10 * k }}><Feast dish={x.dish} width={tw * k} /></View>
      {seatOf.map((at, i) => (
        <Pressable key={at} onPress={asked[i] ? onAsked && (() => onAsked(asked[i])) : onEmpty} disabled={asked[i] ? !onAsked : !onEmpty} hitSlop={6} accessibilityRole={(asked[i] ? onAsked : onEmpty) ? 'button' : undefined} accessibilityLabel={asked[i] ? t(`${asked[i].name} đang xin ngồi ké`, `${asked[i].name} asked to scooch in`) : t('Ghế trống', 'Empty stool')} style={({ pressed }) => [{ position: 'absolute', bottom: 0, left: spot(at, !!asked[i]) - stool / 2 }, pressed && { transform: [{ scale: 0.92 }] }]}>
          <Free color={SEATS[at % SEATS.length]} size={stool} seed={at} open={plus || !!onEmpty} asked={asked[i]} face={at === 0 || at === free - 1 ? ghost : Math.min(ghost, stool * 1.1)} />
        </Pressable>
      ))}
    </View>
  )
}

type Say = (vi: string, en: string) => string
export const price = (x: TableView, t: Say) => (x.pay === 'treat' ? t(...payName.treat) : `${x.pay === 'price' ? '' : '~'}${money(x.amount)}`)

/** Who it's for, its vibe, its language and your friends there, as painted labels. Nothing when there's nothing to say. */
export function Tags({ table: x }: { table: TableView }) {
  const { t } = useStore()
  const notes = [
    x.lang === 'both' ? 'VI ⇄ EN' : x.lang === 'en' ? 'English' : null,
    x.friends.length > 0 ? t(`♥ ${x.friends.length} bạn ăn`, `♥ ${x.friends.length} food ${x.friends.length === 1 ? 'friend' : 'friends'}`) : null,
  ].filter((n) => n !== null)
  if (!x.vibe && !x.womenOnly && !x.lgbtq && !notes.length) return null
  // A light rim, so a label shows on a dark board.
  const rim = signs[wardOf(x.area).sign].ink !== INK && { borderWidth: 1.4, borderColor: '#FFF9E8' }
  return (
    <View style={s.tags}>
      <ForTag table={x} small />
      {x.vibe && <View style={[s.tag, { backgroundColor: vibeLook[x.vibe].color }, rim]}><T kind="bold" color="#FFFFFF" style={s.word}>{t(...vibeName[x.vibe])}</T></View>}
      {notes.map((n) => <View key={n} style={[s.tag, { backgroundColor: INK }, rim]}><T kind="bold" color="#FFFFFF" style={s.word}>{n}</T></View>)}
    </View>
  )
}

/** How each kind of sign is painted: its board, the line round it, the small words and the title. */
export const signs: Record<SignKind, { board: string; line: string; over: string; ink: string; round: number }> = {
  red: { board: PAPER, line: '#F2402F', over: '#C42A1C', ink: INK, round: 8 },
  wood: { board: '#8A5530', line: '#E3B27A', over: '#FFE27A', ink: '#FFF9E8', round: 5 },
  chalk: { board: '#24463F', line: '#E3B27A', over: '#FFE27A', ink: '#FFF9E8', round: 5 },
  enamel: { board: '#2459BE', line: '#FFFFFF', over: '#FFE27A', ink: '#FFFFFF', round: 16 },
  pink: { board: '#FFE6F0', line: '#E8588F', over: '#A8265C', ink: INK, round: 20 },
  mint: { board: '#E3F6EA', line: '#17A86B', over: '#0E6B44', ink: INK, round: 12 },
  yellow: { board: '#FFD65C', line: INK, over: '#A3201A', ink: INK, round: 4 },
}

/** A table's sign, in the paint its ward uses. */
function Sign({ table: x, title = x.title, over, size, lines, clear = 0, children }: { table: TableView; /** Instead of the table's own. */ title?: string; over: string; size: number; lines?: number; /** Room kept free on the right for a button. */ clear?: number; children?: ReactNode }) {
  const look = signs[wardOf(x.area).sign]
  return (
    <View pointerEvents="none" style={[s.sign, { transform: [], backgroundColor: look.board, borderRadius: look.round }]}>
      <View style={[s.edge, { borderColor: look.line, borderRadius: Math.max(2, look.round - 5) }]}>
        <T kind="bold" color={look.over} numberOfLines={lines && 1} style={{ fontSize: 15, lineHeight: 21, paddingRight: clear }}>{over}</T>
        <T kind="title" color={look.ink} accessibilityRole="header" numberOfLines={lines} style={{ fontSize: size, lineHeight: Math.round(size * 1.4), paddingRight: clear }}>{title}</T>
        {children}
      </View>
      <Nails color={look.ink} />
    </View>
  )
}

/** What's being eaten, on a little shop sign: the picture and its name, always in the same place. */
export function DishSign({ dish, size = 17 }: { dish: Dish; size?: number }) {
  const { t } = useStore()
  const art = size * 2.3
  return (
    <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ zIndex: 1, marginRight: -art * 0.32, marginVertical: -size * 0.4 }}><Decal of={foodStickers[dish]} tier={1} size={art} /></View>
      <View style={s.dish}><T kind="title" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: size, lineHeight: Math.round(size * 1.45), paddingLeft: art * 0.36, paddingRight: size * 0.6 }}>{t(...dishName[dish])}</T></View>
    </View>
  )
}

const Nails = ({ color = INK }: { color?: string }) => [{ left: 10 }, { right: 10 }].map((at, i) => <View key={i} pointerEvents="none" style={[s.nail, at, { backgroundColor: color }]} />)

/** The point of a speech bubble, over the host's head. */
export const Tail = ({ at }: { at: number }) => <Svg width={24} height={15} viewBox="0 0 24 15" style={{ position: 'absolute', bottom: -13.5, left: at }}><Path d="M2 0L9 13L22 0" fill="#FFFFFF" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" /><Path d="M1 0.4H23" stroke="#FFFFFF" strokeWidth={3.4} /></Svg>

/** A blue enamel street plate. */
const StreetPlate = ({ text, area, size = 48, blank }: { text: string; area: string; size?: number; /** Nowhere picked yet: the paint is faded. */ blank?: boolean }) => (
  <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center' }}>
    <View style={{ zIndex: 1, marginRight: -12, marginVertical: -8 }}><Decal of={wardStickers[area] ?? anywhere} tier={1} size={size} /></View>
    <View style={[s.plate, blank && { backgroundColor: '#8293C6' }]}><View style={s.plateIn}><T kind="bold" color="#FFFFFF" numberOfLines={1} style={{ fontSize: 14, lineHeight: 20, flexShrink: 1 }}>{text}</T></View></View>
  </View>
)

/** A painted board with a red edge, nailed up at the corners. */
export const Board = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.sign, { transform: [] }]}><View style={[s.edge, style]}>{children}</View><Nails /></View>

/** The top of a table's page: the same corner as its card, opened up, with the pavement running on into the page. */
export function StreetHero({ table: x, width, room, top, head = 68, scene, place, shout, over, status, onPlace, end, question = false, onQuestion, ...seats }: Seats & {
  table: TableView; width: number; room: number; top: number; place: string
  /** Room for a page's own buttons above the sign. */ head?: number
  /** Drawn on the street instead of the table. */ scene?: (width: number) => ReactNode
  /** What just happened, painted big where the title goes. The sign drops in with it. */ shout?: string
  /** Instead of when, how long and how much. */ over?: string
  /** Under the title, instead of the table's tags. */ status?: ReactNode
  onPlace?: () => void
  /** At the bottom right, instead of the stools left. */ end?: ReactNode
  /** Show what the host asks. */ question?: boolean
  onQuestion?: () => void
}) {
  const { t, lang } = useStore()
  const free = x.seats - x.people.length
  const inner = width - 32
  const [height, setHeight] = useState(0)
  const [area, setArea] = useState(0)
  const [host, setHost] = useState(inner / 3)
  return (
    <View onLayout={(e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height)} style={{ paddingTop: top + head, paddingHorizontal: 16 }}>
      {/* More wall above, for when the page is pulled down. */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: -700, height: 701, backgroundColor: c.ground[x.dish] }} />
      {height > 0 && <Backdrop width={width} height={height} floor={area + room - 34} dish={x.dish} area={x.area} color={stringColor(x)} deep={42} drop={top} />}
      <Appear skip={!shout} rise={-50} delay={120}>
        {/* On the top left of the sign, as on a card. */}
        <View pointerEvents="none" style={{ zIndex: 1, marginBottom: -7, marginLeft: 6, alignSelf: 'flex-start' }}><DishSign dish={x.dish} size={18} /></View>
        <View style={{ transform: [{ rotate: '-0.8deg' }] }}>
          <Sign table={x} title={shout} size={shout ? 34 : 27} over={over ?? `${day(x.at, lang)} ${clockTime(x.at)}  ·  ${long(lasts(x), lang, true)}  ·  ${price(x, t)}`}>{status ?? <Tags table={x} />}</Sign>
        </View>
      </Appear>
      {question && (
        <Pressable onPress={onQuestion} disabled={!onQuestion} accessibilityRole={onQuestion ? 'button' : undefined} style={({ pressed }) => [s.bubble, { marginTop: 14 }, pressed && { transform: [{ scale: 0.98 }] }]}>
          <T kind="small" color="#5A6284">{t(`${x.host.name} hỏi người xin ghế`, `${x.host.name} asks everyone who wants a stool`)}</T>
          <T kind="bold" color={INK} style={{ fontSize: 18, lineHeight: 25 }}>{x.question}</T>
          {onQuestion && <T kind="bold" color="#C42A1C" style={{ fontSize: 14, lineHeight: 20 }}>{t('Trả lời để xin ghế →', 'Answer it to join →')}</T>}
          <Tail at={Math.min(Math.max(host - 12, 18), inner - 46)} />
        </Pressable>
      )}
      <View style={{ marginTop: 20, height: room }} onLayout={(e: LayoutChangeEvent) => setArea(e.nativeEvent.layout.y)}>
        {scene ? scene(inner) : <Scene table={x} width={inner} room={room} onHost={setHost} {...seats} />}
      </View>
      <View style={[s.foot, { paddingTop: 12 }]}>
        <Pressable onPress={onPlace} disabled={!onPlace} hitSlop={8} accessibilityRole={onPlace ? 'link' : undefined} style={({ pressed }) => [{ flexShrink: 1 }, pressed && { transform: [{ scale: 0.97 }] }]}><StreetPlate area={x.area} text={place} /></Pressable>
        {end ?? (Date.now() < x.at && <T kind="bold" style={{ fontSize: 15, lineHeight: 21 }}>{free > 0 ? t(`Còn ${free} ghế`, free === 1 ? '1 stool left' : `${free} stools left`) : t('Kín bàn', 'Full table')}</T>)}
      </View>
    </View>
  )
}

/** The table to send to someone who isn't here yet: its sign, who's sitting there (faces, no names) and the stools left. The ward, never the address, and nothing about who your friends are. */
export function TablePicture({ table: x, width }: { table: TableView; width: number }) {
  const { t, lang } = useStore()
  const free = x.seats - x.people.length
  const [height, setHeight] = useState(0)
  const room = x.people.length > 4 ? 250 : 210
  return (
    <View onLayout={(e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height)} style={{ width, padding: 16, backgroundColor: dayGround[x.dish] }}>
      {/* The pavement starts under the table's legs, above the line with the ward on it. */}
      {height > 0 && <Backdrop bright width={width} height={height} floor={height - 106} deep={40} dish={x.dish} area={x.area} color={stringColor(x)} />}
      <View style={{ zIndex: 1, marginBottom: -7, marginLeft: 6, alignSelf: 'flex-start' }}><DishSign dish={x.dish} size={18} /></View>
      <Sign table={x} size={x.title.length > 40 ? 20 : 24} over={`${day(x.at, lang)} ${clockTime(x.at)}  ·  ${price(x, t)}`}><Tags table={{ ...x, friends: [] }} /></Sign>
      <View pointerEvents="none" style={{ marginTop: 18, height: room }}><Scene table={x} width={width - 32} room={room} /></View>
      <View style={[s.foot, { paddingTop: 12 }]}>
        <StreetPlate area={x.area} text={x.area} />
        <T kind="title" color={INK} maxFontSizeMultiplier={1} style={{ fontSize: 18, lineHeight: 26 }}>{free > 0 ? t(`Còn ${free} ghế`, free === 1 ? '1 stool left' : `${free} stools left`) : t('Kín bàn', 'Full table')}</T>
      </View>
    </View>
  )
}

/** One table, as a corner of the street: its name on a painted sign, the host asking their question, and the stools still free. */
export function StreetTable({ table: x, height, width, far }: { table: TableView; height: number; width: number; far: number | null }) {
  const { t, lang, me } = useStore()
  const free = x.seats - x.people.length
  const both = me && x.mine !== 'host' ? x.host.foods.find((f) => me.foods.includes(f)) : undefined
  const small = height < 520
  const inner = width - 28
  // The scene fills whatever room the words leave, and the pavement starts under it.
  const [area, setArea] = useState({ y: 0, height: 0 })
  const [host, setHost] = useState(inner / 3)
  return (
    // A card is swiped: right to scooch in, left to pass. Only a stool or a face takes a tap: a stool asks for it, a face opens the table.
    <View accessible accessibilityLabel={`${t(...dishName[x.dish])}. ${x.title}. ${when(x.at, lang)}. ${x.area}`} style={[s.card, { height, backgroundColor: c.ground[x.dish] }]}>
      {area.height > 0 && <Backdrop width={width} height={height} floor={area.y + area.height - (small ? 20 : 30)} dish={x.dish} area={x.area} color={stringColor(x)} deep={small ? 24 : 34} />}
      <View pointerEvents="none" style={{ zIndex: 1, marginTop: small ? 8 : 20, marginBottom: -7, marginLeft: 6, alignSelf: 'flex-start' }}><DishSign dish={x.dish} size={small ? 15 : 18} /></View>
      <View pointerEvents="box-none" style={{ transform: [{ rotate: '-0.8deg' }] }}>
        <Sign table={x} size={small ? 20 : 21} lines={small ? 2 : 3} clear={44} over={`${day(x.at, lang)} ${clockTime(x.at)}  ·  ${price(x, t)}`}>{!(small && height < 400) && <Tags table={x} />}</Sign>
        {x.mine === 'none' && <Save id={x.id} style={s.save} />}
      </View>
      {/* The host's one question, up front, so you know what you'd answer before you swipe. */}
      <View pointerEvents="none" style={s.bubble}>
        {/* On a small phone that line goes to the drawing: the bubble already points at who's asking. */}
        {!small && <T kind="small" color="#5A6284" numberOfLines={1}>{t(`${x.host.name}, ${gen(x.host.birthYear, lang)} hỏi`, `${x.host.name}, ${gen(x.host.birthYear, lang)} asks`)}{both ? t(` · cùng mê ${dishName[both][0].toLowerCase()}`, ` · you both love ${dishName[both][1].toLowerCase()}`) : ''}</T>}
        <T kind="bold" color={INK} numberOfLines={small ? 1 : 2} style={{ fontSize: 15.5, lineHeight: 21 }}>{x.question}</T>
        {/* Points at the host, when there's room to draw them. */}
        {area.height > ROOM && <Tail at={Math.min(Math.max(host - 12, 18), inner - 46)} />}
      </View>
      <View pointerEvents="box-none" style={{ flex: 1, marginTop: small ? 10 : 16 }} onLayout={(e) => { const l = e.nativeEvent.layout; if (l.height > 0 && (l.height !== area.height || l.y !== area.y)) setArea({ y: l.y, height: l.height }) }}>
        {area.height > ROOM && <Scene table={x} width={inner} room={area.height} onHost={setHost} onPerson={() => router.push(`/table/${x.id}`)} onEmpty={() => router.push(`/table/${x.id}?ask=1`)} />}
      </View>
      <View pointerEvents="none" style={{ paddingTop: 8 }}>
        <View style={s.foot}>
          <StreetPlate area={x.area} text={far === null ? x.area : `${x.area} · ${howFar(far, true)}`} />
          <T kind="bold" style={{ fontSize: 15, lineHeight: 21 }}>{t(`Còn ${free} ghế`, free === 1 ? '1 stool left' : `${free} stools left`)}</T>
        </View>
      </View>
      <View pointerEvents="none" style={s.line} />
    </View>
  )
}

/**
 * A table being set up. The same corner stays through every step of hosting and each answer adds to it: the food,
 * then the ward and the time, then the topic and the stools, then the price and the question. What's still to
 * answer is there from the start, faint. By the end it's the card people will swipe.
 */
export function TableSetup({ me, dish, area, vibe, title, time, cost, seats, question, width, height }: { me: Person; dish: Dish; area: string; vibe: Vibe | null; title: string; time: string; /** Left out until they get to it, like the stools and the question. */ cost?: string; seats?: number; question?: string; width: number; height: number }) {
  const { t } = useStore()
  const look = signs[wardOf(area).sign]
  const W = width - 28
  const room = height - 116
  const faint = (on: unknown) => ({ opacity: on ? 1 : 0.42 })
  // Beside your head, level with your mouth.
  const { f, top } = sizes(1, W, room, false)
  return (
    <View pointerEvents="none" style={[s.card, { width, height, padding: 0, borderRadius: 18, backgroundColor: c.ground[dish] }]}>
      <Backdrop width={width} height={height} floor={height - 34} deep={34} dish={dish} area={area} color={vibe ? vibeLook[vibe].color : '#FFE27A'} />
      <View style={{ paddingHorizontal: 14, paddingTop: 12 }}>
        <View style={{ zIndex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, height: 30, marginBottom: -3, paddingLeft: 4 }}>
          <Pop when={dish} big={1.14}><DishSign dish={dish} size={15} /></Pop>
          <Pop when={area} big={1.14} style={{ flexShrink: 1 }}><StreetPlate area={area} text={area || t('Ở đâu?', 'Where?')} size={36} blank={!area} /></Pop>
        </View>
        <View style={[s.sign, { padding: 3, backgroundColor: look.board, borderRadius: look.round }]}>
          <View style={[s.edge, { borderColor: look.line, borderRadius: Math.max(2, look.round - 5), paddingHorizontal: 14, paddingTop: 4, paddingBottom: 5, gap: 0 }]}>
            <View style={{ flexDirection: 'row' }}>
              <T kind="bold" color={look.over} style={[s.setup, faint(time)]}>{time || t('Khi nào?', 'When?')}</T>
              <T kind="bold" color={look.over} style={s.setup}>{'  ·  '}</T>
              <T kind="bold" color={look.over} numberOfLines={1} style={[s.setup, { flexShrink: 1 }, faint(cost)]}>{cost || t('Bao nhiêu?', 'How much?')}</T>
            </View>
            <T kind="title" color={look.ink} numberOfLines={1} style={[{ fontSize: 18, lineHeight: 26 }, faint(title)]}>{title || t('Chủ đề gì?', 'What’s the topic?')}</T>
          </View>
        </View>
      </View>
      <View style={{ position: 'absolute', left: 14, bottom: 8 }}>
        <Scene plus table={{ people: [me], seats: seats ?? 1, dish }} width={W} room={room} />
        {question !== undefined && (
          <Appear rise={8} style={{ position: 'absolute', left: W / 2 + f / 2 + 11, right: 0, bottom: top + f * 0.2, alignItems: 'flex-start' }}>
            <View style={s.says}>
              <T kind="bold" color={INK} numberOfLines={3} style={[{ fontSize: 12.5, lineHeight: 16 }, faint(question)]}>{question || t('Bạn hỏi gì?', 'Your question?')}</T>
              <Svg width={13} height={16} viewBox="0 0 13 16" style={{ position: 'absolute', left: -11.6, bottom: 9 }}><Path d="M13 1L1.6 10L13 15" fill="#FFFFFF" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" /><Path d="M12.4 2.4V13.6" stroke="#FFFFFF" strokeWidth={2.4} /></Svg>
            </View>
          </Appear>
        )}
      </View>
      <View style={[s.line, { borderRadius: 18 }]} />
    </View>
  )
}

const s = sheet(() => ({
  card: { borderRadius: 24, padding: 14, overflow: 'hidden' },
  /** Drawn over the picture, so it doesn't push anything in. */
  line: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 24, borderWidth: 2.6, borderColor: INK },
  sign: { backgroundColor: PAPER, borderWidth: 2.6, borderColor: INK, borderRadius: 8, padding: 4, transform: [{ rotate: '-0.8deg' }] },
  edge: { borderWidth: 2, borderColor: '#F2402F', borderRadius: 4, paddingHorizontal: 16, paddingTop: 7, paddingBottom: 9, gap: 2 },
  dish: { flexShrink: 1, backgroundColor: '#C42A1C', borderRadius: 8, borderWidth: 2.4, borderColor: INK },
  nail: { position: 'absolute', top: 10, width: 5, height: 5, borderRadius: 3, backgroundColor: INK },
  save: { position: 'absolute', top: 14, right: 18, backgroundColor: c.white, borderWidth: 2.4, borderColor: INK },
  tick: { position: 'absolute', right: -4, bottom: 6, width: 24, height: 24, borderRadius: 12, borderWidth: 2.2, borderColor: INK, backgroundColor: '#17A86B', alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 4 },
  tag: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 2 },
  word: { fontSize: 12.5, lineHeight: 17 },
  bubble: { marginTop: 12, backgroundColor: '#FFFFFF', borderWidth: 2.4, borderColor: INK, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7, alignSelf: 'flex-start', maxWidth: '100%', minWidth: '62%' },
  setup: { fontSize: 13, lineHeight: 18 },
  says: { backgroundColor: '#FFFFFF', borderWidth: 2.2, borderColor: INK, borderRadius: 13, paddingHorizontal: 9, paddingVertical: 5 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  plate: { flexShrink: 1, backgroundColor: '#2459BE', borderRadius: 7, borderWidth: 2.2, borderColor: INK, padding: 2 },
  plateIn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.4, borderColor: '#FFFFFF', borderRadius: 4, paddingLeft: 13, paddingRight: 7, paddingVertical: 2 },
}))
