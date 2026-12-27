import { Platform } from 'react-native'

/** Set when someone finishes signing up, so the app shows the permissions step once. Phones only. */
let fresh = false
export const markWelcome = () => void (fresh = Platform.OS !== 'web')
/** The table a friend's link pointed at, kept while someone new signs up, so they land there and not on Home. */
let invited: string | null = null
export const keepInvite = (table: string) => void (invited = table)
export const takeInvite = () => {
  const was = invited
  invited = null
  return was
}
export const takeWelcome = () => {
  const was = fresh
  fresh = false
  return was
}
