import { memo, useEffect, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Circle, G, Path, Rect } from 'react-native-svg'
import { areaMiddle, areas } from '../shared/places'
import type { City, Spot } from '../shared/places'
import { INK } from './badgeArt'
import { cityArt } from './cityArt'
import type { Course } from './cityArt'
import { Decal } from './Medal'
import { c, scheme, sheet } from './theme'
import { T } from './ui'
import { anywhere, wardStickers } from './wardArt'

/** A ward standing on the map, with how many tables or meals are there. */
export type Mark = { area: string; n?: number; label: string; on?: boolean; onPress?: () => void }

type Pt = { x: number; y: number }
/** A soft line through every point, the way you'd draw it in one go. */
const curve = (p: Pt[], closed = false) => {
  const at = (i: number) => (closed ? p[(i + p.length) % p.length] : p[Math.min(p.length - 1, Math.max(0, i))])
  const f = (n: number) => n.toFixed(1)
  let d = `M${f(p[0].x)} ${f(p[0].y)}`
  for (let i = 0; i < p.length - (closed ? 0 : 1); i++) {
    const [a, b, e, g] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${f(b.x + (e.x - a.x) / 6)} ${f(b.y + (e.y - a.y) / 6)} ${f(e.x - (g.x - b.x) / 6)} ${f(e.y - (g.y - b.y) / 6)} ${f(e.x)} ${f(e.y)}`
  }
  return closed ? `${d}Z` : d
}
/** How far a spot is from a line. */
const off = (q: Pt, line: Pt[]) => {
  let least = Infinity
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const dx = b.x - a.x, dy = b.y - a.y
    const k = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy || 1)))
    least = Math.min(least, Math.hypot(q.x - a.x - k * dx, q.y - a.y - k * dy))
  }
  return least
}
const within = (q: Pt, ring: Pt[]) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]]
    if (a.y > q.y !== b.y > q.y && q.x < ((b.x - a.x) * (q.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** Land, water, roads, trees and a scatter of little roofs. `zoom` widens the lines on a close-up. */
const Land = memo(function Land({ city, k, ky, ox, oy, left, width, height, zoom }: { city: City; k: number; ky: number; ox: number; oy: number; left: number; width: number; height: number; zoom: number }) {
  const art = cityArt[city]
  const dark = scheme === 'dark'
  const [land, water, shine, road, edge, roof, wall, tree] = dark
    ? ['#2A3454', '#1E5478', '#3E7CA3', '#44517C', '#0F1730', '#7A4A55', '#4A557E', '#2F6A55']
    : ['#F8EACB', '#79CBEF', '#D3F1FF', '#FFFFFF', '#D9BE8D', '#F28A6B', '#FFF8E8', '#6CC070']
  const drawn = useMemo(() => {
    const to = ([lat, lng]: readonly [number, number]): Pt => ({ x: ox + lng * k * Math.cos((lat * Math.PI) / 180), y: oy - lat * ky })
    const line = (l: Course) => ({ wide: l.wide * zoom, pts: l.along.map(to) })
    const rivers = art.water.map(line), roads = art.roads.map(line)
    const lakes = art.lakes.map((l) => l.map(to)), shore = art.land?.map(to)
    const green = art.green.map(([a, b, size]) => ({ ...to([a, b]), size: size * Math.sqrt(zoom) }))
    const houses: (Pt & { kind: number })[] = []
    // A loose grid, nudged about, skipping anywhere there's water, a road or a tree already.
    for (let gy = 14; gy < height; gy += 31) {
      for (let gx = left + 10; gx < left + width; gx += 34) {
        const r = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1
        const q = { x: gx + r * 15 - 7, y: gy + ((r * 97) % 1) * 13 - 6 }
        if (r < 0.2 || (shore && !within(q, shore)) || lakes.some((l) => within(q, l) || off(q, [...l, l[0]]) < 13)) continue
        if (rivers.some((l) => off(q, l.pts) < l.wide / 2 + 13) || roads.some((l) => off(q, l.pts) < l.wide / 2 + 10) || green.some((t) => Math.hypot(t.x - q.x, t.y - q.y) < 24 * t.size)) continue
        houses.push({ ...q, kind: Math.floor(r * 100) % 3 })
      }
    }
    return { rivers: rivers.map((l) => ({ wide: l.wide, d: curve(l.pts) })), roads: roads.map((l) => ({ wide: l.wide, d: curve(l.pts) })), lakes: lakes.map((l) => curve(l, true)), shore: shore && curve(shore, true), green, houses, boats: art.boats.map(to) }
  }, [art, k, ky, ox, oy, left, width, height, zoom])
  const stroke = { fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <Svg width={width} height={height} viewBox={`${left} 0 ${width} ${height}`} style={{ position: 'absolute', left, top: 0 }}>
      <Rect x={left} width={width} height={height} fill={drawn.shore ? water : land} />
      {drawn.shore && <><Path d={drawn.shore} fill="none" stroke={shine} strokeWidth={16} opacity={0.7} /><Path d={drawn.shore} fill={land} stroke={INK} strokeWidth={2.4} /></>}
      {drawn.roads.map((l) => <Path key={l.d} d={l.d} {...stroke} stroke={edge} strokeWidth={l.wide + 3.4} />)}
      {drawn.roads.map((l) => <Path key={l.d} d={l.d} {...stroke} stroke={road} strokeWidth={l.wide} />)}
      <G fill="none">{drawn.rivers.map((l) => <Path key={l.d} d={l.d} {...stroke} stroke={INK} strokeWidth={l.wide + 4.8} />)}</G>
      {drawn.lakes.map((d) => <Path key={d} d={d} fill={water} stroke={INK} strokeWidth={2.4} />)}
      {drawn.rivers.map((l) => <Path key={l.d} d={l.d} {...stroke} stroke={water} strokeWidth={l.wide} />)}
      {drawn.rivers.map((l) => <Path key={l.d} d={l.d} {...stroke} stroke={shine} strokeWidth={Math.max(1.4, l.wide * 0.11)} strokeDasharray="14 26" opacity={0.8} />)}
      {drawn.houses.map((h) => (
        <G key={`${h.x}${h.y}`} transform={`translate(${h.x} ${h.y})`} opacity={0.75}>
          <Path d={h.kind === 1 ? 'M-5 6V-6H5V6Z' : 'M-6 6V-1H6V6Z'} fill={wall} stroke={edge} strokeWidth={1.5} />
          <Path d={h.kind === 1 ? 'M-6.500 -5V-8.500H6.500V-5Z' : 'M-8 0L0 -7L8 0Z'} fill={h.kind === 2 ? '#E8B84E' : roof} stroke={edge} strokeWidth={1.5} strokeLinejoin="round" />
        </G>
      ))}
      {drawn.green.map((t) => (
        <G key={`${t.x}${t.y}`} transform={`translate(${t.x} ${t.y}) scale(${t.size})`}>
          {[[-10, 2, 1], [9, 4, 0.85], [0, -6, 1.1]].map(([x, y, s]) => <G key={x} transform={`translate(${x} ${y}) scale(${s})`}><Path d="M-1.500 11V3H1.500V11Z" fill="#8A5A35" /><Circle r={8} fill={tree} stroke={INK} strokeWidth={1.6} opacity={0.95} /><Path d="M-4 -2Q-3 -5 0 -5.500" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.5} /></G>)}
        </G>
      ))}
      {drawn.boats.map((b) => <G key={`${b.x}${b.y}`} transform={`translate(${b.x} ${b.y})`}><Path d="M-9 1H9Q7 8 2 8H-2Q-7 8 -9 1Z" fill="#B8703A" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" /><Path d="M0 1V-10L7 -2H0" fill="#FFF9E8" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" /></G>)}
    </Svg>
  )
})

type Node = Pt & { home: Pt; w: number; h: number }
/** Wards sit close together in the middle of town: nudge them apart until no two cover each other, each staying as near its own spot as it can. */
const spread = (nodes: Node[], width: number, height: number) => {
  for (let turn = 0; turn < 400; turn++) {
    // The last turns only push apart, so nothing is pulled back over a neighbour at the end.
    if (turn < 160) for (const a of nodes) (a.x += (a.home.x - a.x) * 0.02), (a.y += (a.home.y - a.y) * 0.02)
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const [a, b] = [nodes[i], nodes[j]]
        const dx = b.x - a.x, dy = b.y - a.y
        const ox = (a.w + b.w) / 2 - Math.abs(dx), oy = (a.h + b.h) / 2 - Math.abs(dy)
        if (ox <= 0 || oy <= 0) continue
        if (ox < oy) (a.x -= (Math.sign(dx || 1) * ox) / 2), (b.x += (Math.sign(dx || 1) * ox) / 2)
        else (a.y -= (Math.sign(dy || 1) * oy) / 2), (b.y += (Math.sign(dy || 1) * oy) / 2)
      }
    }
    for (const a of nodes) (a.x = Math.min(width - a.w / 2 - 3, Math.max(a.w / 2 + 3, a.x))), (a.y = Math.min(height - a.h / 2 - 3, Math.max(a.h / 2 + 5, a.y)))
  }
  return nodes
}

/**
 * The whole city drawn by hand, each ward's landmark standing where it is. Wards with nothing are small and faint.
 * `focus` shows one ward up close instead; `aim` slides the map so a ward stays clear of a panel over the right side.
 */
export function CityMap({ city, height, marks, rest, me, focus, aim, label }: { city: City; height: number; marks: Mark[]; /** Show the city's other wards too, faintly. */ rest?: boolean; me?: Spot | null; focus?: string; aim?: { area: string; x: number } | null; label: string }) {
  const [width, setWidth] = useState(0)
  const names = marks.map((m) => m.area).join('|')
  const map = useMemo(() => {
    if (!width) return null
    const real = areas[city] as readonly string[]
    const all = (focus ? [focus] : real).map((a) => areaMiddle[a]).filter(Boolean)
    const mid = (xs: number[]) => (Math.min(...xs) + Math.max(...xs)) / 2
    const span = (xs: number[]) => Math.max(0.0001, Math.max(...xs) - Math.min(...xs))
    const lats = all.map((p) => p.lat), lngs = all.map((p) => p.lng)
    const cos = Math.cos((mid(lats) * Math.PI) / 180)
    const k = focus ? 11_000 : Math.min((width - 84) / (span(lngs) * cos), (height - 96) / span(lats))
    // A tall frame gets a slightly taller city, so the wards have more room between them.
    const ky = focus ? k : Math.min(k * 1.4, (height - 96) / span(lats))
    const ox = width / 2 - mid(lngs) * k * cos, oy = height / 2 + mid(lats) * ky
    const to = (p: Spot): Pt => ({ x: ox + p.lng * k * cos, y: oy - p.lat * ky })
    const here = marks.filter((m) => areaMiddle[m.area])
    const others = rest ? real.filter((a) => !here.some((m) => m.area === a)) : []
    // Smaller all round when there are a lot of them, so there's still a map to see.
    const size = focus ? 74 : Math.min(58, Math.max(34, Math.sqrt((width * height * 0.24) / Math.max(1, here.length + others.length * 0.3))))
    const nodes = spread(
      [...here.map((m) => [m.area, Math.max(size + 6, m.area.length * 6.3 + 20), size + 17] as const), ...others.map((a) => [a, size * 0.62, size * 0.62] as const)].map(([a, w, h]) => {
        const p = to(areaMiddle[a])
        return { ...p, home: p, w, h }
      }),
      width, height,
    )
    return { k, ky, ox, oy, size, others, at: Object.fromEntries([...here.map((m) => m.area), ...others].map((a, i) => [a, nodes[i]])) as Record<string, Node>, to }
  }, [width, height, city, focus, names, rest]) // eslint-disable-line react-hooks/exhaustive-deps
  const spot = aim && map?.at[aim.area]
  const slide = spot ? width * aim.x - spot.x : 0
  const x = useSharedValue(0)
  useEffect(() => void (x.value = withTiming(slide, { duration: 300 })), [slide, x])
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
  const dot = map && me ? map.to(me) : null
  const wide = aim !== undefined
  return (
    <View style={[s.map, { height }]} accessibilityLabel={label} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {map && (
        <Animated.View style={[{ width, height }, moved]}>
          <Land city={city} k={map.k} ky={map.ky} ox={map.ox} oy={map.oy} left={wide ? -width * 0.2 : 0} width={wide ? width * 2 : width} height={height} zoom={focus ? 2 : 1} />
          {focus && <Svg width={width} height={height} style={{ position: 'absolute' }}><Circle cx={width / 2} cy={height / 2} r={height * 0.43} fill="#FFC21A" fillOpacity={0.28} stroke={INK} strokeWidth={2.4} strokeDasharray="9 7" strokeLinecap="round" /></Svg>}
          {map.others.map((a) => <View key={a} pointerEvents="none" style={{ position: 'absolute', left: map.at[a].x - map.size * 0.31, top: map.at[a].y - map.size * 0.31, opacity: 0.6 }}><Decal of={wardStickers[a] ?? anywhere} tier={1} size={map.size * 0.62} /></View>)}
          {dot && dot.x > 0 && dot.x < width && dot.y > 0 && dot.y < height && <View pointerEvents="none" style={[s.me, { left: dot.x - 9, top: dot.y - 9 }]} />}
          {marks.map((m) => {
            const p = map.at[m.area]
            return p && (
              <Pressable key={m.area} onPress={m.onPress} disabled={!m.onPress} accessibilityRole={m.onPress ? 'button' : undefined} accessibilityLabel={m.label} accessibilityState={{ selected: m.on }} style={({ pressed }) => [{ position: 'absolute', left: p.x - p.w / 2, top: p.y - p.h / 2, width: p.w, alignItems: 'center', zIndex: m.on ? 2 : 1 }, (pressed || m.on) && { transform: [{ scale: pressed ? 0.94 : 1.12 }] }]}>
                <Decal of={wardStickers[m.area] ?? anywhere} tier={1} size={map.size} />
                <View style={[s.plate, m.on && { backgroundColor: '#D42A1A' }]}><T kind="bold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: 11, lineHeight: 15 }}>{m.area}</T></View>
                {m.n !== undefined && <View style={[s.n, { left: p.w / 2 + map.size * 0.2 }]}><T kind="bold" color="#FFFFFF" maxFontSizeMultiplier={1.05} style={{ fontSize: 12, lineHeight: 16 }}>{m.n}</T></View>}
              </Pressable>
            )
          })}
        </Animated.View>
      )}
    </View>
  )
}

const s = sheet(() => ({
  map: { borderRadius: 20, borderWidth: 2.6, borderColor: INK, overflow: 'hidden', backgroundColor: c.bone },
  plate: { marginTop: -7, backgroundColor: '#2459BE', borderRadius: 5, borderWidth: 1.8, borderColor: INK, paddingHorizontal: 5 },
  n: { position: 'absolute', top: -3, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 4, borderWidth: 2, borderColor: INK, backgroundColor: '#F2402F', alignItems: 'center', justifyContent: 'center' },
  me: { position: 'absolute', width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#2F6BFF', boxShadow: '0 0 0 2px #1B2142', zIndex: 3 },
}))
