import { StyleSheet, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import type { Vibe } from '../shared/core'
import { useStore } from './store'
import { T } from './ui'
import { forName, vibeName } from './words'

/**
 * How each vibe looks, so a table tells you at a glance whether it's for you:
 * its own colour on the card's bulbs and badge, and a dressed table top
 * (candles for romantic, confetti for lively).
 */
export const vibeLook: Record<Vibe, { emoji: string; color: string; ink: string; top: string; inner: string; rim: string }> = {
  chill: { emoji: '🌿', color: '#3BB39A', ink: '#FFFFFF', top: '#D9F0E8', inner: '#C3E6DA', rim: '#3BB39A' },
  deep: { emoji: '💬', color: '#5B5BD6', ink: '#FFFFFF', top: '#E1E1F7', inner: '#CDCDF0', rim: '#5B5BD6' },
  romantic: { emoji: '🌹', color: '#E5486D', ink: '#FFFFFF', top: '#F9DCE3', inner: '#F2C2CE', rim: '#E5486D' },
  lively: { emoji: '🎉', color: '#F08A24', ink: '#FFFFFF', top: '#FCE6CF', inner: '#F8D3AC', rim: '#F08A24' },
  quiet: { emoji: '🍵', color: '#7C8B6F', ink: '#FFFFFF', top: '#E7EBE2', inner: '#D7DECF', rim: '#7C8B6F' },
  foodie: { emoji: '🍜', color: '#C9721B', ink: '#FFFFFF', top: '#F6E5CF', inner: '#EED3AE', rim: '#C9721B' },
}

/** The vibe as a pill, in its own colour. */
export function VibeTag({ vibe, small, style }: { vibe: Vibe; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const { t } = useStore()
  const v = vibeLook[vibe]
  return (
    <View style={[s.tag, small && s.small, { backgroundColor: v.color }, style]}>
      <T kind="bold" color={v.ink} maxFontSizeMultiplier={1.15} style={{ fontSize: small ? 12.5 : 14, lineHeight: small ? 17 : 20 }}>{v.emoji} {t(...vibeName[vibe])}</T>
    </View>
  )
}

/** The pride rainbow, each colour deep enough for white words on top. */
export const RAINBOW = { backgroundColor: '#6B3FD4', backgroundImage: 'linear-gradient(90deg, #D92D3A, #D4570F, #A87400, #1F8A4C, #2563D9, #7A33C9)' } as ViewStyle
/** The colours of a "who it's for" tag or filter. */
export const forLook = { women: { backgroundColor: '#C2257A' } as ViewStyle, lgbtq: RAINBOW }
/** Says up front who a table is for: girls only, or LGBTQ+ and open to everyone. Nothing for any other table. */
export function ForTag({ table, small, style }: { table: { womenOnly: boolean; lgbtq?: boolean }; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const { t } = useStore()
  const who = table.womenOnly ? 'women' : table.lgbtq ? 'lgbtq' : null
  if (!who) return null
  return (
    <View style={[s.tag, small && s.small, forLook[who], style]}>
      <T kind="bold" color="#FFFFFF" maxFontSizeMultiplier={1.15} style={{ fontSize: small ? 12.5 : 14, lineHeight: small ? 17 : 20 }}>{t(...forName[who])}</T>
    </View>
  )
}

const s = StyleSheet.create({
  tag: { borderRadius: 11, paddingHorizontal: 11, paddingVertical: 5 },
  small: { borderRadius: 9, paddingHorizontal: 8, paddingVertical: 2 },
})
