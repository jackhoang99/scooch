import { memo, useId } from 'react'
import { Animated as RNAnimated, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { badgeGoals } from '../shared/badges'
import type { BadgeId, Pin } from '../shared/badges'
import { foodLevel } from '../shared/core'
import type { Person } from '../shared/core'
import { mascotArt } from './art'
import { tierOf } from './badges'
import { PAD, frameArt } from './frameArt'
import { metal } from './Medal'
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
  return <Svg pointerEvents="none" width={size + out * 2} height={size + out * 2} viewBox={`${-PAD} ${-PAD} ${100 + PAD * 2} ${100 + PAD * 2}`} style={{ position: 'absolute', top: -out, left: -out }}>{art}</Svg>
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
        <View style={[{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: c.stool[p.color], alignItems: 'center', justifyContent: 'center' }, !worn && foodLevel(p.tasted) === 3 && { borderWidth: 3, borderColor: metal[3] }]}>
          <Pic art={mascotArt[p.mascot]} size={size * 0.78} still={still} />
        </View>
        {worn && <Layer {...worn} size={size} />}
        {worn && live && worn.tier === 3 && <><Glint x={size * 0.04} y={size * 0.02} size={size * 0.3} from={0.05} /><Glint x={size * 1.02} y={size * 0.9} size={size * 0.24} from={0.5} /></>}
      </View>
    </View>
  )
}
