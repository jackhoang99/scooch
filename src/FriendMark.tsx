import { View } from 'react-native'
import { bondOne, bondWith } from './friendship'
import { UserCheckIcon } from './icons'
import { useData, useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

export const useIsFriend = (id?: string) => {
  const { me } = useStore()
  return !!id && !!me?.friends.some((f) => f.id === id)
}

/** What the two of you are to each other by now, from "New friend" to "Like family": the same step the friendship page shows. */
export function useBondName(friend: string) {
  const { me, t } = useStore()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  // Until your tables are in, there's nothing to count, so it only says what's certain.
  if (!me || !data) return t('Bạn ăn', 'Food friend')
  return t(...bondOne[bondWith(friend, me.id, me.passport.history, data.mine, Date.now()).level - 1])
}

type Look = { /** Where it's white in the dark theme as well. */ onWhite?: boolean; words?: boolean; badge?: boolean; /** A slightly smaller badge, for under a face in a row of them. */ tight?: boolean; color?: string }
/** Says how well you know a food friend, in the same quiet grey as the rest of the line by their name, and nothing for anyone else. A small tick of a person where there's no room for `words`; `badge` is its own little label, to go above a name. */
export const FriendMark = ({ id, ...look }: Look & { id?: string }) => (useIsFriend(id) ? <Mark id={id!} {...look} /> : null)

function Mark({ id, words, badge, tight, onWhite, color = onWhite ? '#5A6284' : c.soft }: Look & { id: string }) {
  const label = useBondName(id)
  if (badge) return <View style={[s.badge, onWhite && { backgroundColor: '#E8EDFB' }, tight && { paddingHorizontal: 5 }]}><T kind="bold" color={color} numberOfLines={1} maxFontSizeMultiplier={tight ? 1.05 : 1.2} style={{ fontSize: tight ? 11 : 12, lineHeight: 16 }}>{label}</T></View>
  if (words) return <T kind="small" color={color} numberOfLines={1} accessibilityLabel={label} style={{ flexShrink: 0 }}>{`· ${label}`}</T>
  return <View accessible accessibilityLabel={label} style={{ flexShrink: 0 }}><UserCheckIcon size={15} color={color} weight="bold" /></View>
}

const s = sheet(() => ({
  badge: { alignSelf: 'flex-start', backgroundColor: c.well, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 2 },
}))
