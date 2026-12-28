import { memo, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'
import type { Color, Person } from '../shared/core'
import { areas, cities, firstScene } from '../shared/places'
import type { City } from '../shared/places'
import { INK } from './badgeArt'
import { CheckIcon } from './icons'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'
import { WardScene } from './wardScene'

/** The sky in someone's colour, softened so their mascot stands out from it. */
const tint: Record<Color, string> = { red: '#FFC3B5', blue: '#BBD6FF', green: '#BDE8CF', yellow: '#FFE7A0', pink: '#FFD0E3' }

/** The ward behind someone's profile. An older server doesn't send one, so it's worked out from their city. */
export const sceneOf = (p: Pick<Person, 'id' | 'scene'> & { city?: City }) => p.scene ?? firstScene(p.city ?? 'Sài Gòn', p.id)

/** A ward's street filling whatever box it's put in. `mark` is where its landmark stands, from 0 at the left to 1 at the right. */
export const Cover = memo(function Cover({ area, color, zoom = 0.8, foot = 30, mark }: { area: string; color: Color; zoom?: number; /** How much of the ground shows. */ foot?: number; mark?: number }) {
  const [box, setBox] = useState({ width: 0, height: 0 })
  const w = box.width / zoom, h = box.height / zoom
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      {w > 0 && (
        <Svg key={area} width={box.width} height={box.height} viewBox={`0 0 ${w} ${h}`}>
          <Rect width={w} height={h} fill={tint[color]} />
          <WardScene bright area={area} width={w} height={h} floor={h - foot} deep={foot} color="#FFC21A" markAt={mark === undefined ? undefined : mark * w} low />
        </Svg>
      )}
    </View>
  )
})

const cityOf = (area: string) => cities.find((x) => (areas[x] as readonly string[]).includes(area))

/** Every ward as a little picture, a city at a time, your own first. */
export function ScenePicker({ value, color, city, onPick }: { value: string; color: Color; city: City; onPick: (area: string) => void }) {
  const { t } = useStore()
  const [at, setAt] = useState<City>(cityOf(value) ?? city)
  return (
    <View style={{ gap: 14 }}>
      <View style={s.cities} accessibilityRole="tablist" accessibilityLabel={t('Thành phố', 'City')}>
        {[city, ...cities.filter((x) => x !== city)].map((x) => (
          <Pressable key={x} onPress={() => setAt(x)} hitSlop={6} accessibilityRole="tab" accessibilityState={{ selected: at === x }} style={[s.city, at === x && { borderColor: c.ink }]}>
            <T kind="bold" color={at === x ? c.ink : c.soft} style={{ fontSize: 14, lineHeight: 20 }}>{x}</T>
          </Pressable>
        ))}
      </View>
      <View style={s.grid}>
        {areas[at].map((a) => (
          <Pressable key={a} onPress={() => onPick(a)} accessibilityRole="button" accessibilityLabel={a} accessibilityState={{ selected: a === value }} style={({ pressed }) => [s.cell, pressed && { opacity: 0.8 }]}>
            <View style={[s.picture, a === value && { borderColor: c.good }]}>
              <Cover area={a} color={color} zoom={0.31} foot={26} mark={0.5} />
              {a === value && <View style={s.tick}><CheckIcon size={13} color="#FFFFFF" weight="bold" /></View>}
            </View>
            <T kind="bold" numberOfLines={1} color={a === value ? c.ink : c.soft} style={{ fontSize: 12.5, lineHeight: 17, textAlign: 'center' }}>{a}</T>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const s = sheet(() => ({
  cities: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  city: { paddingVertical: 4, borderBottomWidth: 2.6, borderColor: 'transparent' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 10, rowGap: 12 },
  cell: { width: '30%', gap: 4 },
  picture: { height: 74, borderRadius: 12, borderWidth: 2.4, borderColor: INK, overflow: 'hidden' },
  tick: { position: 'absolute', right: 5, bottom: 5, width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: INK, backgroundColor: '#17A86B', alignItems: 'center', justifyContent: 'center' },
}))
