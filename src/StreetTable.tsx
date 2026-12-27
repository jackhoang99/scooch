import { memo, useState } from 'react'
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native'
import Svg, { Circle, Path, Rect } from 'react-native-svg'
import { router } from 'expo-router'
import { lasts } from '../shared/core'
import type { Dish, Person, TableView } from '../shared/core'
import { INK } from './badgeArt'
import { Face } from './Face'
import { foodStickers } from './foodArt'
import { howFar } from './here'
import { CheckIcon, ClockIcon } from './icons'
import { Decal } from './Medal'
import { Float } from './motion'
import { mascotArt } from './art'
import { Save } from './Save'
import { useStore } from './store'
import { DEEP, DeepTable, Stool } from './StreetCorner'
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

/** A free place: a plastic stool with a plus over it. Someone who asked to scooch in is on it already, in dotted lines until the host answers. */
function Free({ color, size, seed, open, asked, face: f }: { color: string; size: number; seed: number; open: boolean; asked?: Person; /** How big to draw whoever asked: about the size of the people already sitting. */ face: number }) {
  const plus = size * 0.5
  return (
    <View style={{ width: size, alignItems: 'center' }}>
      {asked ? (
        <View style={{ width: f, height: f, marginHorizontal: (size - f) / 2, marginBottom: -size * 0.04 }}>
          <Svg width={f} height={f} viewBox="0 0 100 100" style={{ position: 'absolute' }}><Rect x={4} y={4} width={92} height={92} rx={28} fill="#FFFFFF" fillOpacity={0.85} stroke={INK} strokeWidth={3.6} strokeDasharray="10 7" /></Svg>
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
  onPerson: (id: string) => void
  /** Tapping a free stool. Left out, they're just stools. */
  onEmpty?: () => void
  /** Who has asked to scooch in and is waiting for the host: you, or everyone asking at your table. */
  asked?: Person[]
  onAsked?: (p: Person) => void
  /** Who has checked in, once that has started. */
  here?: string[]
}

/** Who's here behind the steel table, what they're eating on it, and a stool out front for every place still free. */
function Scene({ table: x, width: W, room, onHost, onPerson, onEmpty, asked = [], onAsked, here }: Seats & { table: TableView; width: number; room: number; onHost: (left: number) => void }) {
  const { t } = useStore()
  const n = x.people.length
  const free = x.seats - n
  // More than four sit in two rows, the host at the back where the speech bubble reaches.
  const back = n > 4 ? Math.floor(n / 2) : 0
  const rows = back ? [x.people.slice(0, back), x.people.slice(back)] : [x.people]
  const most = Math.max(...rows.map((r) => r.length))
  const tw = Math.min(236, W * 0.66)
  const th = tw * DEEP
  const f0 = Math.min(98, W / (most * 1.24))
  const k = Math.min(1.12, room / (th + 12 + f0 * (back ? 2.15 : 1.2)))
  const f = f0 * k
  const top = (th + 12) * k
  const step = Math.min(f * (most === 2 ? 1.62 : 1.24), W / most)
  const place = (r: number, i: number) => {
    const len = rows[r].length
    return W / 2 + (i - (len - 1) / 2) * step
  }
  // Small enough to stay on the tabletop, below everyone's face.
  const plate = tw * k * 0.2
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
    <View pointerEvents="box-none" style={{ width: W, height: room }} onLayout={() => onHost(host)}>
      {rows.map((row, r) => row.map((p, i) => (
        <Pressable key={p.id} onPress={() => onPerson(p.id)} accessibilityRole="button" accessibilityLabel={`${p.name}${!here ? '' : here.includes(p.id) ? t(', đã tới', ', here') : t(', chưa tới', ', not here yet')}`} style={{ position: 'absolute', left: place(r, i) - f / 2, bottom: top - 4 * k + (back && r === 0 ? f * 0.96 : 0) }}>
          <Float seed={i + r * 3} size={f}><Face person={p} size={f} /></Float>
          {/* A green tick for who's here, a clock for who's on the way. */}
          {here && (here.includes(p.id) ? <View style={s.tick}><CheckIcon size={14} color="#FFFFFF" weight="bold" /></View> : <View style={[s.tick, { backgroundColor: '#FFFFFF' }]}><ClockIcon size={15} color={INK} weight="bold" /></View>)}
        </Pressable>
      )))}
      <View pointerEvents="none" style={{ position: 'absolute', left: (W - tw * k) / 2, bottom: 10 * k }}><DeepTable width={tw * k} /></View>
      {/* On its plate, always in the middle. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: (W - plate) / 2, bottom: 10 * k + tw * k * (67 / 190) - plate * 0.1 }}><Decal of={foodStickers[x.dish]} tier={1} size={plate} /></View>
      {seatOf.map((at, i) => (
        <Pressable key={at} onPress={asked[i] ? onAsked && (() => onAsked(asked[i])) : onEmpty} disabled={asked[i] ? !onAsked : !onEmpty} hitSlop={6} accessibilityRole={(asked[i] ? onAsked : onEmpty) ? 'button' : undefined} accessibilityLabel={asked[i] ? t(`${asked[i].name} đang xin ngồi ké`, `${asked[i].name} asked to scooch in`) : t('Ghế trống', 'Empty stool')} style={({ pressed }) => [{ position: 'absolute', bottom: 0, left: spot(at, !!asked[i]) - stool / 2 }, pressed && { transform: [{ scale: 0.92 }] }]}>
          <Free color={SEATS[at % SEATS.length]} size={stool} seed={at} open={!!onEmpty} asked={asked[i]} face={at === 0 || at === free - 1 ? ghost : Math.min(ghost, stool * 1.1)} />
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
function Sign({ table: x, over, size, lines, clear = 0, children }: { table: TableView; over: string; size: number; lines?: number; /** Room kept free on the right for a button. */ clear?: number; children?: ReactNode }) {
  const look = signs[wardOf(x.area).sign]
  return (
    <View pointerEvents="none" style={[s.sign, { transform: [], backgroundColor: look.board, borderRadius: look.round }]}>
      <View style={[s.edge, { borderColor: look.line, borderRadius: Math.max(2, look.round - 5) }]}>
        <T kind="bold" color={look.over} numberOfLines={lines && 1} style={{ fontSize: 15, lineHeight: 21, paddingRight: clear }}>{over}</T>
        <T kind="title" color={look.ink} accessibilityRole="header" numberOfLines={lines} style={{ fontSize: size, lineHeight: Math.round(size * 1.4), paddingRight: clear }}>{x.title}</T>
        {children}
      </View>
      <Nails color={look.ink} />
    </View>
  )
}

const Nails = ({ color = INK }: { color?: string }) => [{ left: 10 }, { right: 10 }].map((at, i) => <View key={i} pointerEvents="none" style={[s.nail, at, { backgroundColor: color }]} />)

/** The point of a speech bubble, over the host's head. */
const Tail = ({ at }: { at: number }) => <Svg width={24} height={15} viewBox="0 0 24 15" style={{ position: 'absolute', bottom: -13.5, left: at }}><Path d="M2 0L9 13L22 0" fill="#FFFFFF" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" /><Path d="M1 0.4H23" stroke="#FFFFFF" strokeWidth={3.4} /></Svg>

/** A blue enamel street plate. */
const StreetPlate = ({ text, area }: { text: string; area: string }) => (
  <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center' }}>
    <View style={{ zIndex: 1, marginRight: -12, marginVertical: -8 }}><Decal of={wardStickers[area] ?? anywhere} tier={1} size={48} /></View>
    <View style={s.plate}><View style={s.plateIn}><T kind="bold" color="#FFFFFF" numberOfLines={1} style={{ fontSize: 14, lineHeight: 20, flexShrink: 1 }}>{text}</T></View></View>
  </View>
)

/** A painted board with a red edge, nailed up at the corners. */
export const Board = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.sign, { transform: [] }]}><View style={[s.edge, style]}>{children}</View><Nails /></View>

/** The top of a table's page: the same corner as its card, opened up, with the pavement running on into the page. */
export function StreetHero({ table: x, width, room, top, head = 68, place, over, status, onPlace, end, question = false, onQuestion, ...seats }: Seats & {
  table: TableView; width: number; room: number; top: number; place: string
  /** Room for a page's own buttons above the sign. */ head?: number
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
      <View style={{ transform: [{ rotate: '-0.8deg' }] }}>
        <Sign table={x} size={27} over={over ?? `${day(x.at, lang)} ${clockTime(x.at)}  ·  ${long(lasts(x), lang, true)}  ·  ${price(x, t)}`}>{status ?? <Tags table={x} />}</Sign>
      </View>
      {question && (
        <Pressable onPress={onQuestion} disabled={!onQuestion} accessibilityRole={onQuestion ? 'button' : undefined} style={({ pressed }) => [s.bubble, { marginTop: 14 }, pressed && { transform: [{ scale: 0.98 }] }]}>
          <T kind="small" color="#5A6284">{t(`${x.host.name} hỏi người xin ghế`, `${x.host.name} asks everyone who wants a stool`)}</T>
          <T kind="bold" color={INK} style={{ fontSize: 18, lineHeight: 25 }}>{x.question}</T>
          {onQuestion && <T kind="bold" color="#C42A1C" style={{ fontSize: 14, lineHeight: 20 }}>{t('Trả lời để xin ghế →', 'Answer it to join →')}</T>}
          <Tail at={Math.min(Math.max(host - 12, 18), inner - 46)} />
        </Pressable>
      )}
      <View style={{ marginTop: 20, height: room }} onLayout={(e: LayoutChangeEvent) => setArea(e.nativeEvent.layout.y)}>
        <Scene table={x} width={inner} room={room} onHost={setHost} {...seats} />
      </View>
      <View style={[s.foot, { paddingTop: 12 }]}>
        <Pressable onPress={onPlace} disabled={!onPlace} hitSlop={8} accessibilityRole={onPlace ? 'link' : undefined} style={({ pressed }) => [{ flexShrink: 1 }, pressed && { transform: [{ scale: 0.97 }] }]}><StreetPlate area={x.area} text={place} /></Pressable>
        {end ?? (Date.now() < x.at && <T kind="bold" style={{ fontSize: 15, lineHeight: 21 }}>{free > 0 ? t(`Còn ${free} ghế`, free === 1 ? '1 stool left' : `${free} stools left`) : t('Kín bàn', 'Full table')}</T>)}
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
    <View accessible accessibilityLabel={`${x.title}. ${when(x.at, lang)}. ${x.area}`} style={[s.card, { height, backgroundColor: c.ground[x.dish] }]}>
      {area.height > 0 && <Backdrop width={width} height={height} floor={area.y + area.height - (small ? 20 : 30)} dish={x.dish} area={x.area} color={stringColor(x)} deep={small ? 24 : 34} />}
      <View pointerEvents="box-none" style={{ marginTop: small ? 18 : 24, transform: [{ rotate: '-0.8deg' }] }}>
        <Sign table={x} size={small ? 20 : 23} lines={small ? 2 : 3} clear={44} over={`${day(x.at, lang)} ${clockTime(x.at)}  ·  ${price(x, t)}`}>{!(small && height < 400) && <Tags table={x} />}</Sign>
        {x.mine === 'none' && <Save id={x.id} style={s.save} />}
      </View>
      {/* The host's one question, up front, so you know what you'd answer before you swipe. */}
      <View pointerEvents="none" style={s.bubble}>
        <T kind="small" color="#5A6284" numberOfLines={1}>{t(`${x.host.name}, ${gen(x.host.birthYear, lang)} hỏi`, `${x.host.name}, ${gen(x.host.birthYear, lang)} asks`)}{both ? t(` · cùng mê ${dishName[both][0].toLowerCase()}`, ` · you both love ${dishName[both][1].toLowerCase()}`) : ''}</T>
        <T kind="bold" color={INK} numberOfLines={small ? 1 : 2} style={{ fontSize: 15.5, lineHeight: 21 }}>{x.question}</T>
        {/* Points at the host, when there's room to draw them. */}
        {area.height > ROOM && <Tail at={Math.min(Math.max(host - 12, 18), inner - 46)} />}
      </View>
      <View pointerEvents="box-none" style={{ flex: 1, marginTop: 16 }} onLayout={(e) => { const l = e.nativeEvent.layout; if (l.height > 0 && (l.height !== area.height || l.y !== area.y)) setArea({ y: l.y, height: l.height }) }}>
        {area.height > ROOM && <Scene table={x} width={inner} room={area.height} onHost={setHost} onPerson={() => router.push(`/table/${x.id}`)} onEmpty={() => router.push(`/table/${x.id}?ask=1`)} />}
      </View>
      <View pointerEvents="none" style={{ gap: 8, paddingTop: 8 }}>
        {!small && <T kind="bold" numberOfLines={1} style={{ fontSize: 14.5, lineHeight: 20 }}>{withWhom(x, t)}</T>}
        <View style={s.foot}>
          <StreetPlate area={x.area} text={far === null ? x.area : `${x.area} · ${howFar(far, true)}`} />
          <T kind="bold" style={{ fontSize: 15, lineHeight: 21 }}>{t(`Còn ${free} ghế`, free === 1 ? '1 stool left' : `${free} stools left`)}</T>
        </View>
      </View>
    </View>
  )
}

/** Who you'd be eating with, by name, and how old they are: "With Linh, Bảo and Duy · 23–27". */
function withWhom(x: TableView, t: (vi: string, en: string) => string) {
  const names = x.people.map((p) => p.name)
  const n = names.length
  const list =
    n <= 1 ? names.join('')
    : n <= 4 ? t(`${names.slice(0, -1).join(', ')} và ${names[n - 1]}`, `${names.slice(0, -1).join(', ')} and ${names[n - 1]}`)
    : t(`${names.slice(0, 3).join(', ')} và ${n - 3} người nữa`, `${names.slice(0, 3).join(', ')} and ${n - 3} more`)
  const year = new Date().getFullYear()
  const ages = x.people.map((p) => year - p.birthYear)
  const lo = Math.min(...ages), hi = Math.max(...ages)
  const range = lo === hi ? `${lo}` : `${lo}–${hi}`
  return n === 1 ? t(`${list} đang chờ bạn · ${range} tuổi`, `${list} is waiting for company · ${range}`) : t(`Ngồi cùng ${list} · ${range} tuổi`, `With ${list} · ages ${range}`)
}

const s = sheet(() => ({
  card: { borderRadius: 34, padding: 14, overflow: 'hidden' },
  sign: { backgroundColor: PAPER, borderWidth: 2.6, borderColor: INK, borderRadius: 8, padding: 4, transform: [{ rotate: '-0.8deg' }] },
  edge: { borderWidth: 2, borderColor: '#F2402F', borderRadius: 4, paddingHorizontal: 16, paddingTop: 7, paddingBottom: 9, gap: 2 },
  nail: { position: 'absolute', top: 10, width: 5, height: 5, borderRadius: 3, backgroundColor: INK },
  save: { position: 'absolute', top: 14, right: 18, backgroundColor: c.white, borderWidth: 2.4, borderColor: INK },
  tick: { position: 'absolute', right: -4, bottom: 6, width: 24, height: 24, borderRadius: 12, borderWidth: 2.2, borderColor: INK, backgroundColor: '#17A86B', alignItems: 'center', justifyContent: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 4 },
  tag: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 2 },
  word: { fontSize: 12.5, lineHeight: 17 },
  bubble: { marginTop: 12, backgroundColor: '#FFFFFF', borderWidth: 2.4, borderColor: INK, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7, alignSelf: 'flex-start', maxWidth: '100%', minWidth: '62%' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  plate: { flexShrink: 1, backgroundColor: '#2459BE', borderRadius: 7, borderWidth: 2.2, borderColor: INK, padding: 2 },
  plateIn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.4, borderColor: '#FFFFFF', borderRadius: 4, paddingLeft: 13, paddingRight: 7, paddingVertical: 2 },
}))
