import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { Linking, Pressable, View } from 'react-native'
import type { MapProps } from './Map'
import { INK } from './badgeArt'
import { MapPinIcon } from './icons'
import { isDemo, useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

export type { Pin, Ring } from './Map'

/**
 * In the browser. The demo's places are made up, so those are drawn on an
 * OpenStreetMap map. Real places come from Google, whose terms only allow
 * them on a Google map: with a Static Maps key they go on a Google map
 * picture, and without one the web app lists them instead.
 */
export function Map(props: MapProps) {
  return isDemo ? <Drawn {...props} /> : STATIC_KEY ? <Pictured {...props} /> : <Listed {...props} />
}

/** The blue of an enamel street plate, as on the phone. */
const PLATE = '#2459BE'
/** A Google Static Maps key for the web, if this build has one. Without it, real places are listed rather than drawn. */
const STATIC_KEY = process.env.EXPO_PUBLIC_GOOGLE_STATIC_MAPS_KEY ?? ''
const TILE = 256
/** Where a spot lands on the whole world's map at this zoom, in pixels (Web Mercator). */
const world = (lat: number, lng: number, z: number) => {
  const sin = Math.sin((lat * Math.PI) / 180)
  const n = TILE * 2 ** z
  return { x: ((lng + 180) / 360) * n, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * n }
}

/**
 * Real places on a Google map picture, with the pins drawn over it by the app,
 * so they look like the phone's and can still be tapped.
 */
function Pictured({ pins, rings = [], center, height, label }: MapProps) {
  const [width, setWidth] = useState(0)
  const spots = [center, ...pins, ...rings]
  // The closest zoom that fits every pin and ring with room around them.
  let z = 16
  if (width) {
    for (; z > 3; z--) {
      const xs = spots.map((p) => world(p.lat, p.lng, z))
      const grow = rings.length ? Math.max(...rings.map((r) => r.radius / ((156543.03392 * Math.cos((r.lat * Math.PI) / 180)) / 2 ** z))) : 0
      const w = Math.max(...xs.map((p) => p.x)) - Math.min(...xs.map((p) => p.x)) + 2 * grow
      const h = Math.max(...xs.map((p) => p.y)) - Math.min(...xs.map((p) => p.y)) + 2 * grow
      if (w < width - 80 && h < height - 80) break
    }
  }
  const xs = spots.map((p) => world(p.lat, p.lng, z))
  const mid = { x: (Math.max(...xs.map((p) => p.x)) + Math.min(...xs.map((p) => p.x))) / 2, y: (Math.max(...xs.map((p) => p.y)) + Math.min(...xs.map((p) => p.y))) / 2 }
  const at = (lat: number, lng: number) => {
    const p = world(lat, lng, z)
    return { left: p.x - mid.x + width / 2, top: p.y - mid.y + height / 2 }
  }
  // The picture's centre, back from pixels to a place.
  const n = TILE * 2 ** z
  const lng = (mid.x / n) * 360 - 180
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * mid.y) / n))) * 180) / Math.PI
  const w = Math.min(640, Math.round(width)), h = Math.min(640, Math.round(height))
  const src = `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=${z}&size=${w}x${h}&scale=2&key=${STATIC_KEY}`
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[s.box, { height }]} accessibilityLabel={label}>
      {width > 0 && <img src={src} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
      {width > 0 && rings.map((r) => {
        const px = r.radius / ((156543.03392 * Math.cos((r.lat * Math.PI) / 180)) / 2 ** z)
        const o = at(r.lat, r.lng)
        return <View key={r.id} pointerEvents="none" style={{ position: 'absolute', left: o.left - px, top: o.top - px, width: px * 2, height: px * 2, borderRadius: px, borderWidth: 2.4, borderStyle: 'dashed', borderColor: INK, backgroundColor: `${r.color ?? c.ink}33` }} />
      })}
      {width > 0 && pins.map((p) => {
        const o = at(p.lat, p.lng)
        return (
          <Pressable key={p.id} onPress={p.onPress} disabled={!p.onPress} accessibilityLabel={p.label} style={{ position: 'absolute', left: o.left, top: o.top, transform: [{ translateX: '-50%' }, { translateY: '-50%' }] }}>
            <View style={{ backgroundColor: p.color ?? PLATE, borderRadius: 8, borderWidth: 2.2, borderColor: INK, padding: 2 }}>
              <View style={{ borderRadius: 4, borderWidth: 1.4, borderColor: '#FFFFFF', paddingHorizontal: 7 }}><T kind="bold" color="#FFFFFF" style={{ fontSize: 13, lineHeight: 18 }} numberOfLines={1}>{p.label}</T></View>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

function Drawn({ pins, rings = [], center, height, label, showsMe }: MapProps) {
  const box = useRef<HTMLElement | null>(null)
  const key = JSON.stringify([pins.map((p) => [p.id, p.lat, p.lng, p.label, p.color]), rings, center])
  const press = useRef(pins)
  press.current = pins
  useEffect(() => {
    const node = box.current
    if (!node) return
    const map = L.map(node, { zoomControl: false, attributionControl: true, scrollWheelZoom: false })  // the page scrolls past the map; pinch and double tap still zoom
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map)
    const all: L.LatLngExpression[] = [[center.lat, center.lng]]
    for (const r of rings) {
      L.circle([r.lat, r.lng], { radius: r.radius, color: INK, weight: 2.4, dashArray: '9 7', fillColor: r.color ?? '#FFC21A', fillOpacity: 0.25 }).addTo(map)
      all.push([r.lat, r.lng])
    }
    for (const [i, p] of pins.entries()) {
      const pill = document.createElement('div')
      pill.textContent = p.label
      pill.setAttribute('aria-label', p.label)
      Object.assign(pill.style, {
        background: p.color ?? PLATE, color: '#FFFFFF', font: '600 13px Lexend_600SemiBold, sans-serif', padding: '3px 9px', borderRadius: '8px',
        border: `2.2px solid ${INK}`, boxShadow: 'inset 0 0 0 2px ' + (p.color ?? PLATE) + ', inset 0 0 0 3.4px #FFFFFF', whiteSpace: 'nowrap', transform: 'translate(-50%, -50%)', display: 'inline-block', cursor: p.onPress ? 'pointer' : 'default',
      })
      const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ html: pill, className: '', iconSize: [0, 0] }), zIndexOffset: i * 1000 }).addTo(map)
      m.on('click', () => press.current.find((x) => x.id === p.id)?.onPress?.())
      all.push([p.lat, p.lng])
    }
    map.fitBounds(L.latLngBounds(all), { padding: [40, 40], maxZoom: 15 })
    if (showsMe) map.locate({ watch: false }).on('locationfound', (e) => L.circleMarker(e.latlng, { radius: 7, color: c.white, weight: 3, fillColor: '#2F6BFF', fillOpacity: 1 }).addTo(map))
    return () => {
      map.remove()
    }
  }, [key, showsMe])
  return <View ref={(n) => void (box.current = n as unknown as HTMLElement | null)} style={[s.box, { height }]} accessibilityLabel={label} />
}

function Listed({ pins, center, height, label }: MapProps) {
  const { t } = useStore()
  const open = () => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${center.lat},${center.lng}`)
  return (
    <View style={[s.box, s.list, { minHeight: Math.min(height, 160) }]} accessibilityLabel={label}>
      <MapPinIcon size={26} color={c.ink} weight="fill" />
      <T color={c.soft} style={{ textAlign: 'center' }}>{t('Bản đồ có trong app trên điện thoại.', 'The map shows in the phone app.')}</T>
      {pins.slice(0, 6).map((p) => (
        <Pressable key={p.id} onPress={p.onPress} disabled={!p.onPress} accessibilityRole={p.onPress ? 'button' : undefined}>
          <T kind="bold">{p.label}</T>
        </Pressable>
      ))}
      <Pressable onPress={open} accessibilityRole="link"><T kind="small" color={c.soft} style={{ textDecorationLine: 'underline' }}>{t('Mở Google Maps', 'Open Google Maps')}</T></Pressable>
    </View>
  )
}

const s = sheet(() => ({
  box: { borderRadius: 16, borderWidth: 2.6, borderColor: INK, backgroundColor: c.bone, overflow: 'hidden' },
  list: { alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16 },
}))
