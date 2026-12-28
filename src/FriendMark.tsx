import { View } from 'react-native'
import { UserCheckIcon } from './icons'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

export const useIsFriend = (id?: string) => {
  const { me } = useStore()
  return !!id && !!me?.friends.some((f) => f.id === id)
}

/** Says someone's your food friend, in the same quiet grey as the rest of the line by their name, and nothing for anyone else. A small tick of a person where there's no room for `words`; `badge` is its own little label, to go above a name. */
export function FriendMark({ id, words, badge, onWhite, color = onWhite ? '#5A6284' : c.soft }: { /** Where it's white in the dark theme as well. */ onWhite?: boolean; id?: string; words?: boolean; badge?: boolean; color?: string }) {
  const { t } = useStore()
  if (!useIsFriend(id)) return null
  const label = t('Bạn ăn', 'Food friend')
  if (badge) return <View style={[s.badge, onWhite && { backgroundColor: '#E8EDFB' }]}><T kind="bold" color={color} maxFontSizeMultiplier={1.2} style={{ fontSize: 12, lineHeight: 16 }}>{label}</T></View>
  if (words) return <T kind="small" color={color} numberOfLines={1} accessibilityLabel={label} style={{ flexShrink: 0 }}>{`· ${label}`}</T>
  return <View accessible accessibilityLabel={label} style={{ flexShrink: 0 }}><UserCheckIcon size={15} color={color} weight="bold" /></View>
}

const s = sheet(() => ({
  badge: { alignSelf: 'flex-start', backgroundColor: c.well, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 2 },
}))
