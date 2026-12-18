import { useEffect, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import MapView, { Circle, Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import type { Spot } from '../shared/places'
import { c, sheet } from './theme'
import { T } from './ui'

/** Something on the map: a place, a rough neighbourhood, or a person on their way. */
export type Pin = Spot & { id: string; label: string; /** Drawn as a number in a circle; the label is then only read out. */ count?: number; color?: string; onPress?: () => void }
/** A circle saying "somewhere around here", for places that stay hidden. */
export type Ring = Spot & { id: string; radius: number; color?: string }
export type MapProps = { pins: Pin[]; rings?: Ring[]; center: Spot; height: number; showsMe?: boolean; label: string; /** Doesn't pan or zoom, so a page or sheet around it still scrolls. */ still?: boolean }

// iPhone draws Apple's map: Google's iOS map froze the table page into a white screen
// (its name-tag pins redraw nonstop). Android keeps Google's.
const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined

/** How much map to show so every pin fits, with a little room. */
const region = (center: Spot, all: Spot[]) => {
  const lats = [center.lat, ...all.map((p) => p.lat)]
  const lngs = [center.lng, ...all.map((p) => p.lng)]
  const span = (xs: number[]) => Math.max(0.012, (Math.max(...xs) - Math.min(...xs)) * 1.35)
  return {
    latitude: (Math.max(...lats) + Math.min(...lats)) / 2,
    longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2,
    latitudeDelta: span(lats),
    longitudeDelta: span(lngs),
  }
}

/** The north-east and south-west corners around a ring, so the whole circle fits on the map. */
const edges = (r: Ring): Spot[] => {
  const lat = r.radius / 111_000
  const lng = lat / Math.cos((r.lat * Math.PI) / 180)
  return [{ lat: r.lat + lat, lng: r.lng + lng }, { lat: r.lat - lat, lng: r.lng - lng }]
}

export function Map({ pins, rings = [], center, height, showsMe, label, still }: MapProps) {
  // The map is heavy: let the page slide in first, then draw it.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 350)
    return () => clearTimeout(id)
  }, [])
  return (
    <View style={[s.box, { height }]} accessibilityLabel={label}>
      {ready && <MapView
        provider={provider}
        style={StyleSheet.absoluteFill}
        initialRegion={region(center, [...pins, ...rings.flatMap(edges)])}
        showsUserLocation={showsMe}
        showsPointsOfInterests={false}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        scrollEnabled={!still}
        zoomEnabled={!still}
      >
        {rings.map((r) => (
          <Circle key={r.id} center={{ latitude: r.lat, longitude: r.lng }} radius={r.radius} fillColor={(r.color ?? c.ink) + '33'} strokeColor={r.color ?? c.ink} strokeWidth={2} />
        ))}
        {/* On iPhone a pin is drawn once, so a changed label needs a new pin. */}
        {pins.map((p) => (
          <Marker key={Platform.OS === 'ios' ? `${p.id}|${p.count ?? p.label}` : p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} onPress={p.onPress} accessibilityLabel={p.label} tracksViewChanges={Platform.OS === 'android'}>
            <View style={[s.pin, p.count !== undefined && s.count, { backgroundColor: p.color ?? c.ink }]}>
              <T kind="bold" color={c.white} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 17 }} numberOfLines={1}>{p.count ?? p.label}</T>
            </View>
          </Marker>
        ))}
      </MapView>}
    </View>
  )
}

const s = sheet(() => ({
  box: { borderRadius: 22, overflow: 'hidden', backgroundColor: c.bone },
  pin: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, maxWidth: 220, borderWidth: 2, borderColor: c.white },
  count: { minWidth: 34, height: 34, borderRadius: 17, paddingHorizontal: 6, paddingVertical: 0, alignItems: 'center', justifyContent: 'center' },
}))
