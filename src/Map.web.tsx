import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { Linking, Pressable, StyleSheet, View } from 'react-native'
import type { MapProps } from './Map'
import { MapPinIcon } from './icons'
import { isDemo, useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

export type { Pin, Ring } from './Map'

/**
 * In the browser. The demo's places are made up, so it can draw them on an
 * OpenStreetMap map. Real places come from Google, whose terms only allow
 * them on a Google map, so the real web app lists them instead.
 */
export function Map(props: MapProps) {
  return isDemo ? <Drawn {...props} /> : <Listed {...props} />
}

function Drawn({ pins, rings = [], center, height, label, showsMe }: MapProps) {
  const box = useRef<HTMLElement | null>(null)
  const key = JSON.stringify([pins.map((p) => [p.id, p.lat, p.lng, p.label, p.count]), rings, center])
  const press = useRef(pins)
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
    for (const p of pins) {
      const pill = document.createElement('div')
      pill.textContent = String(p.count ?? p.label)
      pill.setAttribute('aria-label', p.label)
      Object.assign(pill.style, {
        background: p.color ?? c.ink, color: c.white, font: '600 13px Lexend_600SemiBold, sans-serif', padding: '4px 9px', borderRadius: '12px',
        border: `2px solid ${c.white}`, whiteSpace: 'nowrap', transform: 'translate(-50%, -50%)', display: 'inline-block', cursor: p.onPress ? 'pointer' : 'default',
      })
      const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ html: pill, className: '', iconSize: [0, 0] }) }).addTo(map)
      m.on('click', () => press.current.find((x) => x.id === p.id)?.onPress?.())
      all.push([p.lat, p.lng])
    }
    map.fitBounds(L.latLngBounds(all), { padding: [40, 40], maxZoom: 15 })
    if (showsMe) map.locate({ watch: false }).on('locationfound', (e) => L.circleMarker(e.latlng, { radius: 7, color: c.white, weight: 3, fillColor: '#2F6BFF', fillOpacity: 1 }).addTo(map))
    return () => void map.remove()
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
  box: { borderRadius: 22, backgroundColor: c.bone, overflow: 'hidden' },
  list: { alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16 },
}))
