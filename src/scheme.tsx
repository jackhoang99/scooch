import AsyncStorage from '@react-native-async-storage/async-storage'
import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Appearance, Platform, useColorScheme } from 'react-native'
import { applyScheme } from './theme'
import type { Scheme } from './theme'

/** Follow the phone, or always light, or always dark. */
export type Look = 'system' | 'light' | 'dark'

const KEY = 'scooch-look'
const Ctx = createContext<{ scheme: Scheme; look: Look; setLook: (l: Look) => void }>({ scheme: 'light', look: 'system', setLook: () => {} })

/**
 * Light or dark, from the phone's own setting unless someone picks one in
 * Settings. Everything that reads `useScheme` (every text, and every screen
 * through useStore) draws again with the new colours when it changes.
 */
export function SchemeProvider({ children }: { children: ReactNode }) {
  const phone = useColorScheme()
  const [look, setLookState] = useState<Look>('system')
  const [ready, setReady] = useState(false)
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => v === 'light' || v === 'dark' || v === 'system' ? setLookState(v) : undefined)
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])
  const scheme: Scheme = look === 'system' ? (phone === 'dark' ? 'dark' : 'light') : look
  // The phone's own pieces (the glass tab bar, the clock, the keyboard, the map) follow the choice too.
  useEffect(() => {
    if (ready && Platform.OS !== 'web') Appearance.setColorScheme(look === 'system' ? 'unspecified' : look)
  }, [look, ready])
  // Set before any child draws, so the very first frame already has the right colours.
  applyScheme(scheme)
  const setLook = (l: Look) => {
    setLookState(l)
    void AsyncStorage.setItem(KEY, l).catch(() => {})
  }
  // Wait the moment it takes to read the saved choice, so a "light" pick on a dark phone doesn't flash dark first.
  if (!ready) return null
  return <Ctx.Provider value={{ scheme, look, setLook }}>{children}</Ctx.Provider>
}

export const useScheme = () => useContext(Ctx)
