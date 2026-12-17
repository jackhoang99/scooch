import { useEffect, useState } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import MapView, { Circle, Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import type { Spot } from '../shared/places'
import { c, sheet } from './theme'
import { T } from './ui'

/** Something on the map: a place, a rough neighbourhood, or a person on their way. */
export type Pin = Spot & { id: string; label: string; color?: string; onPress?: () => void }
/** A circle saying "somewhere around here", for places that stay hidden. */
export type Ring = Spot & { id: string; radius: number; color?: string }
export type MapProps = { pins: Pin[]; rings?: Ring[]; center: Spot; height: number; showsMe?: boolean; label: string }

// iPhone draws Apple's map: Google's iOS map froze the table page into a white screen
// (its name-tag pins redraw nonstop). Android keeps Google's.
const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined

/** How much map to show so every pin fits, with a little room. */
const region = (center: Spot, all: Spot[]) => {
  const lats = [center.lat, ...all.map((p) => p.lat)]
  const lngs = [center.lng, ...all.map((p) => p.lng)]
  const span = (xs: number[]) => Math.max(0.012, (Math.max(...xs) - Math.min(...xs)) * 1.6)
  return {
    latitude: (Math.max(...lats) + Math.min(...lats)) / 2,
    longitude: (Math.max(...lngs) + Math.min(...lngs)) / 2,
    latitudeDelta: span(lats),
    longitudeDelta: span(lngs),
  }
}

export function Map({ pins, rings = [], center, height, showsMe, label }: MapProps) {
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
        initialRegion={region(center, [...pins, ...rings])}
        showsUserLocation={showsMe}
        showsPointsOfInterests={false}
        toolbarEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
      >
        {rings.map((r) => (
          <Circle key={r.id} center={{ latitude: r.lat, longitude: r.lng }} radius={r.radius} fillColor={(r.color ?? c.ink) + '33'} strokeColor={r.color ?? c.ink} strokeWidth={2} />
        ))}
        {pins.map((p) => (
          <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} onPress={p.onPress} accessibilityLabel={p.label} tracksViewChanges={Platform.OS === 'android'}>
            <View style={[s.pin, { backgroundColor: p.color ?? c.ink }]}>
              <T kind="bold" color={c.white} style={{ fontSize: 13, lineHeight: 17 }} numberOfLines={1}>{p.label}</T>
            </View>
          </Marker>
        ))}
      </MapView>}
    </View>
  )
}

const s = sheet(() => ({
  box: { borderRadius: 22, overflow: 'hidden', backgroundColor: c.bone },
  pin: { borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, maxWidth: 170, borderWidth: 2, borderColor: c.white },
}))
