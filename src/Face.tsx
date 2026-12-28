import { memo, useId } from 'react'
import { Animated as RNAnimated, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { badgeGoals } from '../shared/badges'
import type { BadgeId, Pin } from '../shared/badges'
import type { Person } from '../shared/core'
import { mascotArt } from './art'
import { tierOf } from './badges'
import { INK } from './badgeArt'
import { PAD, frameArt } from './frameArt'
import { useLoop } from './motion'
import { c } from './theme'
import { Pic } from './ui'

export type Worn = { id: BadgeId; tier: number }
/** Every city's goals have the same number of levels. */
export const pinTier = (p: Pin) => tierOf(p.level, badgeGoals('Sài Gòn')[p.id].length)
/** The badge someone is wearing: the first one pinned to their profile. */
export const wornBy = (p: { pins?: Pin[] }): Worn | null => (p.pins?.[0] ? { id: p.pins[0].id, tier: pinTier(p.pins[0]) } : null)

/** One layer of a frame, around a tile of `size` that fills its parent. */
const Layer = memo(function Layer({ id, tier, size, back }: Worn & { size: number; back?: boolean }) {
  const key = useId().replace(/\W/g, '')
  const art = frameArt(id, tier, key)[back ? 'back' : 'front']
  const out = (size * PAD) / 100
  if (!art) return null
  // The key: see numberOf in Medal.
  return <Svg key={`${id}${tier}`} pointerEvents="none" width={size + out * 2} height={size + out * 2} viewBox={`${-PAD} ${-PAD} ${100 + PAD * 2} ${100 + PAD * 2}`} style={{ position: 'absolute', top: -out, left: -out }}>{art}</Svg>
})

/** A glint that comes and goes on a top-level frame. */
function Glint({ x, y, size, from }: { x: number; y: number; size: number; from: number }) {
  const { t, still } = useLoop(3200)
  if (still) return null
  const look = { opacity: t.interpolate({ inputRange: [0, from, from + 0.12, from + 0.24, 1], outputRange: [0, 0, 1, 0, 0] }), transform: [{ scale: t.interpolate({ inputRange: [0, from, from + 0.12, from + 0.24, 1], outputRange: [0.2, 0.2, 1, 0.2, 0.2] }) }] }
  return (
    <RNAnimated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2 }, look]}>
      <Svg width={size} height={size} viewBox="-10 -10 20 20"><Path d="M0 -10Q1 -1 10 0Q1 1 0 10Q-1 1 -10 0Q-1 -1 0 -10Z" fill="#FFFFFF" /></Svg>
    </RNAnimated.View>
  )
}

/** A chunky padlock, gold for the one you're working on. */
const Lock = ({ size, gold }: { size: number; gold: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 60 60">
    <Path d="M18 30V20A12 12 0 0 1 42 20V30" fill="none" stroke={INK} strokeWidth={10.5} strokeLinecap="round" />
    <Path d="M18 30V20A12 12 0 0 1 42 20V30" fill="none" stroke={gold ? '#EEF1FA' : '#D5DAEA'} strokeWidth={4.8} strokeLinecap="round" />
    <Path d="M16 26H44Q51 26 51 33V48Q51 55 44 55H16Q9 55 9 48V33Q9 26 16 26Z" fill={gold ? '#FFC21A' : '#AEB7D4'} stroke={INK} strokeWidth={3} />
    <Path d="M15 47V34Q15 31.5 18 31.5H27" fill="none" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={3} strokeLinecap="round" />
    <Path d="M30 35A4.4 4.4 0 0 1 32.4 43L33.6 49H26.4L27.6 43A4.4 4.4 0 0 1 30 35Z" fill={INK} />
  </Svg>
)

/**
 * A frame you haven't earned: the prize itself in full colour, with a padlock sitting where you will.
 * The ones after the next are fainter, with a plain lock.
 */
export function LockedFrame({ worn, size: room, far }: { worn: Worn; size: number; far?: boolean }) {
  const size = room * 0.76
  return (
    <View style={{ width: room, height: room, alignItems: 'center', justifyContent: 'center', opacity: far ? 0.55 : 1 }}>
      <View style={{ width: size, height: size }}>
        <Layer {...worn} size={size} back />
        <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: '#C9D3EA', alignItems: 'center', justifyContent: 'center' }}><Lock size={size * 0.62} gold={!far} /></View>
        <Layer {...worn} size={size} />
      </View>
    </View>
  )
}

/**
 * Someone's mascot on their stool colour, in the frame of the badge they're wearing. `worn` tries another on.
 * In a frame the tile is a little smaller, so the whole thing takes about the same room.
 */
export function Face({ person: p, size: room, worn = wornBy(p), live, still }: { person: Pick<Person, 'mascot' | 'color' | 'pins' | 'tasted'>; size: number; worn?: Worn | null; live?: boolean; still?: boolean }) {
  const size = worn ? room * 0.76 : room
  return (
    <View style={{ width: room, height: room, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size, height: size }}>
        {worn && <Layer {...worn} size={size} back />}
        <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: c.stool[p.color], alignItems: 'center', justifyContent: 'center' }}>
          <Pic art={mascotArt[p.mascot]} size={size * 0.78} still={still} />
        </View>
        {worn && <Layer {...worn} size={size} />}
        {worn && live && worn.tier === 3 && <><Glint x={size * 0.04} y={size * 0.02} size={size * 0.3} from={0.05} /><Glint x={size * 1.02} y={size * 0.9} size={size * 0.24} from={0.5} /></>}
      </View>
    </View>
  )
}
