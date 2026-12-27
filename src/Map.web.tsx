import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import type { MapProps } from './Map'
import { MapPinIcon } from './icons'
import { isDemo, useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

export type { Pin, Ring } from './Map'

/**
 * In the browser. The demo's places are made up, and the middle of a ward is our
 * own, so those are drawn on an OpenStreetMap map. Real places come from Google, whose terms only allow
 * them on a Google map: with a Static Maps key they go on a Google map
 * picture, and without one the web app lists them instead.
 */
export function Map(props: MapProps) {
  return isDemo || props.ours ? <Drawn {...props} /> : STATIC_KEY ? <Pictured {...props} /> : <Listed {...props} />
}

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
        return <View key={r.id} pointerEvents="none" style={{ position: 'absolute', left: o.left - px, top: o.top - px, width: px * 2, height: px * 2, borderRadius: px, borderWidth: 2, borderColor: r.color ?? c.ink, backgroundColor: `${r.color ?? c.ink}33` }} />
      })}
      {width > 0 && pins.map((p) => {
        const o = at(p.lat, p.lng)
        return (
          <Pressable key={p.id} onPress={p.onPress} disabled={!p.onPress} accessibilityLabel={p.label} style={{ position: 'absolute', left: o.left, top: o.top, transform: [{ translateX: '-50%' }, { translateY: '-50%' }] }}>
            <View style={{ backgroundColor: p.color ?? c.ink, borderRadius: 12, borderWidth: 2, borderColor: c.white, paddingHorizontal: 9, paddingVertical: 3 }}>
              <T kind="bold" color={c.white} style={{ fontSize: 13, lineHeight: 18 }} numberOfLines={1}>{String(p.count ?? p.label)}</T>
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

function Drawn({ pins, rings = [], center, height, label, showsMe, aim }: MapProps) {
  const box = useRef<HTMLElement | null>(null)
  const key = JSON.stringify([pins.map((p) => [p.id, p.lat, p.lng, p.label, p.count]), rings, center])
  const press = useRef(pins)
  const pills = useRef<Record<string, HTMLElement>>({})
  const drawn = useRef<{ map: L.Map; whole: L.LatLngBounds } | null>(null)
  press.current = pins
  useEffect(() => {
    const node = box.current
    if (!node) return
    const map = L.map(node, { zoomControl: false, attributionControl: true, scrollWheelZoom: false })  // the page scrolls past the map; pinch and double tap still zoom
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map)
    const all: L.LatLngExpression[] = [[center.lat, center.lng]]
    for (const r of rings) {
      L.circle([r.lat, r.lng], { radius: r.radius, color: r.color ?? c.ink, weight: 2, fillOpacity: 0.2 }).addTo(map)
      all.push([r.lat, r.lng])
    }
    for (const [i, p] of pins.entries()) {
      const pill = document.createElement('div')
      pill.textContent = String(p.count ?? p.label)
      pill.setAttribute('aria-label', p.label)
      Object.assign(pill.style, {
        background: p.color ?? c.ink, color: c.white, font: '600 13px Lexend_600SemiBold, sans-serif', padding: '4px 9px', borderRadius: '12px',
        border: `2px solid ${c.white}`, whiteSpace: 'nowrap', transform: 'translate(-50%, -50%)', display: 'inline-block', cursor: p.onPress ? 'pointer' : 'default',
        ...(p.count !== undefined && { minWidth: '32px', height: '32px', padding: '0 6px', borderRadius: '16px', boxSizing: 'border-box', lineHeight: '28px', textAlign: 'center' }),
      })
      pills.current[p.id] = pill
      const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ html: pill, className: '', iconSize: [0, 0] }), zIndexOffset: i * 1000 }).addTo(map)
      m.on('click', () => press.current.find((x) => x.id === p.id)?.onPress?.())
      all.push([p.lat, p.lng])
    }
    map.fitBounds(L.latLngBounds(all), { padding: [40, 40], maxZoom: 15 })
    drawn.current = { map, whole: L.latLngBounds(all) }
    if (showsMe) map.locate({ watch: false }).on('locationfound', (e) => L.circleMarker(e.latlng, { radius: 7, color: c.white, weight: 3, fillColor: '#2F6BFF', fillOpacity: 1 }).addTo(map))
    return () => {
      drawn.current = null
      map.remove()
    }
  }, [key, showsMe])
  const aimed = useRef(false)
  useEffect(() => {
    const d = drawn.current
    if (d && aim) {
      const p = d.map.latLngToContainerPoint([aim.lat, aim.lng])
      const size = d.map.getSize()
      d.map.panBy([p.x - size.x * aim.x, p.y - size.y / 2])
    } else if (d && aimed.current) d.map.fitBounds(d.whole, { padding: [40, 40], maxZoom: 15 })
    aimed.current = !!aim
  }, [aim?.lat, aim?.lng, aim?.x]) // eslint-disable-line react-hooks/exhaustive-deps
  // A new colour repaints the pin where it is, so the map stays where you'd moved it.
  const colors = pins.map((p) => p.color ?? c.ink).join()
  useEffect(() => {
    for (const p of press.current) if (pills.current[p.id]) pills.current[p.id].style.background = p.color ?? c.ink
  }, [colors])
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
  box: { borderRadius: 22, backgroundColor: c.bone, overflow: 'hidden' },
  list: { alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16 },
}))
