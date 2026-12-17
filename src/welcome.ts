import { Platform } from 'react-native'

/** Set when someone finishes signing up, so the app shows the permissions step once. Phones only. */
let fresh = false
export const markWelcome = () => void (fresh = Platform.OS !== 'web')
export const takeWelcome = () => {
  const was = fresh
  fresh = false
  return was
}
