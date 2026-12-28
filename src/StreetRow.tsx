import { memo, useState } from 'react'
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Line, Path } from 'react-native-svg'
import type { Person, TableView } from '../shared/core'
import { INK } from './badgeArt'
import { upToNine } from './count'
import { Face, wornBy } from './Face'
import { howFar } from './here'
import { ForkKnifeIcon, MapPinIcon } from './icons'
import { Pop } from './motion'
import { Save } from './Save'
import { useStore } from './store'
import { Backdrop, Feast, Tags, signs, stringColor } from './StreetTable'
import { Stool } from './StreetCorner'
import { c, sheet } from './theme'
import { T } from './ui'
import { when } from './when'
import { dishName } from './words'
import { wardOf } from './wardScene'

/** The scene is drawn this wide and shrunk to fit, so a whole corner shows through a small window. */
const DRAWN = 190

/** The host's crown. */
const GOLD = '#F2AE00'

/** Rubber-stamped across a ticket's picture: where you stand with that table. */
export type Stamp = { text: string; ink: string; /** The host's: outlined in gold, with a little crown on top. */ crown?: boolean }

/** A window onto the ward's street, with the table laid. */
const StreetWindow = memo(function StreetWindow({ table: x, width: w, stamp, ink, crown }: { table: TableView; width: number; stamp?: string; ink?: string; crown?: boolean }) {
  const [height, setHeight] = useState(w * 1.3)
  const k = w / DRAWN
  const tall = height / k
  return (
    <View style={[s.window, { width: w }]} onLayout={(e) => setHeight(Math.max(1, e.nativeEvent.layout.height))}>
      <Svg width={w} height={height} viewBox={`0 0 ${DRAWN} ${tall}`} style={{ position: 'absolute' }}><Backdrop bare bright area={x.area} width={DRAWN} height={tall} floor={tall - 46} deep={42} color={stringColor(x)} /></Svg>
      <View style={{ position: 'absolute', left: w * 0.08, bottom: w * 0.07 }}><Feast dish={x.dish} width={w * 0.84} /></View>
      <View style={s.divider} />
      {stamp && <View style={[s.stamp, { borderColor: crown ? GOLD : ink }, crown && { backgroundColor: '#FFF9E8' }]}>{crown && <View style={s.crown}><Svg width={30} height={20} viewBox="-2 -2 34 23"><Path d="M5 19L2 6L9.5 11L15 2L20.5 11L28 6L25 19Z" fill="#FFD65C" stroke={GOLD} strokeWidth={2.4} strokeLinejoin="round" /></Svg></View>}<T kind="title" color={ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 19 }}>{stamp}</T></View>}
    </View>
  )
})

/** Who's at the table, side by side. */
function Crew({ people }: { people: Person[] }) {
  const few = people.length > 5 ? people.slice(0, 4) : people
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {few.map((p) => <View key={p.id} style={wornBy(p) && { marginHorizontal: 3 }}><Face person={p} size={25} still /></View>)}
      {people.length > few.length && <View style={s.more}><T kind="bold" color="#FFFFFF" style={{ fontSize: 11.5, lineHeight: 16 }}>{`+${people.length - few.length}`}</T></View>}
    </View>
  )
}

/** One table as a ticket: a window onto its street, and its ward's painted sign saying what, when and who. */
export function StreetRow({ table: x, over, far = null, onOpen, stamp, note, big, place, asked, past, fresh = 0, children }: {
  table: TableView
  /** The small line above the title. */ over: string
  far?: number | null
  onOpen: () => void
  /** Makes it one of your own tickets: shorter, and stamped. */ stamp?: Stamp
  /** Something left to do. */ note?: { text: string; loud?: boolean } | null
  /** Set large above the title: how long to go. */ big?: string
  /** The restaurant, once you know it. */ place?: string
  /** Dotted all round while it isn't yours yet. */ asked?: boolean
  /** Already eaten: faded, so what's ahead stands out. */ past?: boolean
  /** How many unread messages, on a red badge in the corner. */ fresh?: number
  /** The stub below the tear line. */ children?: ReactNode
}) {
  const { t, lang } = useStore()
  const look = signs[wardOf(x.area).sign]
  const free = x.seats - x.people.length
  const save = x.mine === 'none'
  return (
    // The row opens the table from behind, so the save button isn't a button inside a button.
    <View style={[s.ticket, { backgroundColor: look.board }, asked && { borderStyle: 'dashed', borderColor: c.ink }, past && { opacity: 0.6 }]}>
    <View style={[s.row, !!stamp && { minHeight: 122 }]}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={[big, t(...dishName[x.dish]), x.title, when(x.at, lang), place, x.area, stamp?.text, fresh > 0 && t(`${upToNine(fresh)} tin nhắn mới`, fresh === 1 ? '1 new message' : `${upToNine(fresh)} new messages`), note?.text].filter(Boolean).join('. ')} style={({ pressed }) => [StyleSheet.absoluteFill, pressed && { backgroundColor: '#00000018' }]} />
      <View pointerEvents="none" style={{ flexDirection: 'row' }}><StreetWindow table={x} width={112} stamp={stamp?.text} ink={stamp?.ink} crown={stamp?.crown} /></View>
      <View pointerEvents="box-none" style={{ flex: 1, padding: 4 }}>
        <View pointerEvents="none" style={[s.edge, { borderColor: look.line, borderRadius: Math.min(9, look.round) }]}>
          <T kind="bold" color={look.over} numberOfLines={2} style={{ fontSize: 13.5, lineHeight: 19, paddingRight: save ? 38 : fresh ? 30 : 0 }}>{over}</T>
          {big && <T kind="big" color={look.ink} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 23, lineHeight: 33 }}>{big}</T>}
          <T kind={big ? 'bold' : 'title'} color={look.ink} numberOfLines={stamp ? 1 : 2} style={{ fontSize: big ? 16 : 17, lineHeight: big ? 22 : 24, paddingRight: save ? 34 : 0 }}>{x.title}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <ForkKnifeIcon size={14} color={look.ink} weight="fill" />
            <T kind="bold" color={look.ink} numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 18, flexShrink: 1 }}>{t(...dishName[x.dish])}</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <MapPinIcon size={14} color={look.ink} weight="fill" />
            <T kind="small" color={look.ink} numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 18, flexShrink: 1 }}>{place ? place : far === null ? x.area : `${x.area} · ${howFar(far, true)}`}</T>
          </View>
          {/* What kind of table it was doesn't matter once it's eaten. */}
          {!stamp && <Tags table={x} />}
          <View style={s.foot}>
            <Crew people={x.people} />
            {note ? <T kind={note.loud ? 'bold' : 'small'} color={note.loud ? look.over : look.ink} numberOfLines={1} style={{ fontSize: 13.5, lineHeight: 18, flexShrink: 1 }}>{note.text}</T> : !stamp && free > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Stool size={20} /><T kind="bold" color={look.ink} style={{ fontSize: 13.5, lineHeight: 18 }}>{t(`Còn ${free}`, `${free} left`)}</T></View>}
          </View>
        </View>
        {save && <Save id={x.id} style={s.save} />}
        {fresh > 0 && <View pointerEvents="none" style={s.badge}><Pop when={fresh}><View style={s.count}><T kind="bold" color="#FFFFFF" maxFontSizeMultiplier={1} style={{ fontSize: 12, lineHeight: 16 }}>{upToNine(fresh)}</T></View></Pop></View>}
      </View>
    </View>
    {children && (
      <View style={s.stub}>
        {/* Drawn, because iPhones don't show a dashed border on one side only. */}
        <View pointerEvents="none" style={s.tear}><Svg width="100%" height={3}><Line x1="0" y1={1.5} x2="100%" y2={1.5} stroke={look.line} strokeWidth={2.4} strokeDasharray="7 5" /></Svg></View>
        {[{ left: -13 }, { right: -13 }].map((at, i) => <View key={i} pointerEvents="none" style={[s.notch, at]} />)}
        {children}
      </View>
    )}
    </View>
  )
}

const s = sheet(() => ({
  ticket: { borderRadius: 16, borderWidth: 2.6, borderColor: INK, overflow: 'hidden' },
  row: { flexDirection: 'row', minHeight: 148 },
  stub: { padding: 12, paddingTop: 14 },
  /** Where it tears off, with a bite out of each side. */
  tear: { position: 'absolute', left: 16, right: 16, top: -1, height: 3 },
  notch: { position: 'absolute', top: -11, width: 22, height: 22, borderRadius: 11, borderWidth: 2.6, borderColor: INK, backgroundColor: c.paper },
  badge: { position: 'absolute', top: 10, right: 10 },
  count: { minWidth: 25, height: 25, borderRadius: 13, borderWidth: 2.2, borderColor: INK, backgroundColor: '#D42A1A', paddingHorizontal: 5, alignItems: 'center', justifyContent: 'center' },
  window: { alignSelf: 'stretch', flexGrow: 0, flexShrink: 0, overflow: 'hidden' },
  /** Between the picture and the words. Its own line, as the picture would cover a border on iPhone. */
  divider: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 2.6, backgroundColor: INK },
  edge: { flex: 1, borderWidth: 1.8, paddingHorizontal: 10, paddingVertical: 7, gap: 3 },
  foot: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-end', alignItems: 'flex-end', justifyContent: 'space-between', columnGap: 8, rowGap: 4, paddingTop: 7 },
  stamp: { position: 'absolute', alignSelf: 'center', top: '19%', borderWidth: 2.6, borderColor: '#C42A1C', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#FFF9E8E6', transform: [{ rotate: '-12deg' }] },
  crown: { position: 'absolute', alignSelf: 'center', top: -19 },
  more: { height: 25, minWidth: 25, borderRadius: 8, paddingHorizontal: 4, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' },
  save: { position: 'absolute', top: 11, right: 11, width: 36, height: 36, borderWidth: 2.2, borderColor: INK, backgroundColor: c.white },
}))
