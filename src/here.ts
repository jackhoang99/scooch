import * as Location from 'expo-location'
import { useEffect, useRef, useState } from 'react'
import type { TableView } from '../shared/core'
import { areaMiddle, metres } from '../shared/places'
import type { Spot } from '../shared/places'
import { useData, useStore } from './store'

/**
 * Where this phone is. Nobody is asked for permission until they tap something
 * that needs it ("Near me", the map, sharing with a table); after that, the
 * last position is kept here for every screen.
 */
let here: Spot | null = null
const listeners = new Set<() => void>()

/** Whether Scooch may know where this phone is, even if the phone can't work it out right now. */
export const mayFind = async () => (await Location.getForegroundPermissionsAsync().catch(() => null))?.granted ?? false

export async function findMe(ask: boolean): Promise<Spot | null> {
  try {
    const { granted } = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync()
    if (!granted) return null
    const p = (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }))
    here = { lat: p.coords.latitude, lng: p.coords.longitude }
    listeners.forEach((f) => f())
    return here
  } catch {
    return null
  }
}

export function useHere() {
  const [spot, setSpot] = useState(here)
  useEffect(() => {
    const f = () => setSpot(here)
    listeners.add(f)
    if (!here) void findMe(false)
    return () => void listeners.delete(f)
  }, [])
  return spot
}

/** Where a table is, as this person may know it: the real place once seated, otherwise only its neighbourhood. */
export const tableSpot = (x: Pick<TableView, 'where' | 'area'>): Spot | null =>
  x.where?.lat != null && x.where.lng != null ? { lat: x.where.lat, lng: x.where.lng } : (areaMiddle[x.area] ?? null)

/** "800 m", "2.5 km". Rough on purpose before a seat: the place itself stays hidden. */
export const howFar = (m: number, rough: boolean) => {
  if (!rough && m < 1000) return `${Math.max(50, Math.round(m / 50) * 50)} m`
  if (rough && m < 1000) return '< 1 km'
  // Past 100 km it's another city: an exact number (written 12.582 in Vietnamese) only confuses.
  if (m >= 100_000) return '100+ km'
  const km = rough ? Math.round(m / 500) / 2 : Math.round(m / 100) / 10
  return `${rough ? '~' : ''}${km.toLocaleString('vi-VN')} km`
}
export const distanceTo = (from: Spot | null, x: Pick<TableView, 'where' | 'area'>) => {
  const to = tableSpot(x)
  return from && to ? metres(from, to) : null
}

/**
 * While you share where you are with a table, send it every 20 seconds or so,
 * as long as the app is open. It stops by itself when the meal ends.
 */
export function useSharing() {
  const { me, call } = useStore()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const key = (data?.mine ?? []).filter((x) => x.sharing).map((x) => x.id).join(',')
  // Every change makes a new call function; following it would restart the watch each time.
  const send = useRef(call)
  send.current = call
  useEffect(() => {
    if (!key) return
    let stopped = false
    let sub: Location.LocationSubscription | null = null
    let last = 0
    void (async () => {
      const { granted } = await Location.getForegroundPermissionsAsync().catch(() => ({ granted: false }))
      if (!granted || stopped) return
      sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 20_000, distanceInterval: 25 }, (p) => {
        here = { lat: p.coords.latitude, lng: p.coords.longitude }
        listeners.forEach((f) => f())
        if (Date.now() - last < 20_000) return
        last = Date.now()
        for (const id of key.split(',')) send.current('spot', { id, lat: p.coords.latitude, lng: p.coords.longitude, keep: true }).catch(() => {})
      })
      if (stopped) sub.remove()
    })()
    return () => {
      stopped = true
      sub?.remove()
    }
  }, [key])
}
