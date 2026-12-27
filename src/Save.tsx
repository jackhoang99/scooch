import { StyleSheet } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { BookmarkSimpleIcon } from './icons'
import { Pop, Press } from './motion'
import { useSaved } from './saved'
import { play } from './sound'
import { useStore } from './store'
import { c, sheet } from './theme'

/** Put a table aside for later. Filled when it's saved. */
export function Save({ id, style }: { id: string; style?: StyleProp<ViewStyle> }) {
  const { t } = useStore()
  const { isSaved, toggle } = useSaved()
  const on = isSaved(id)
  return (
    <Press onPress={() => (on || play('pop'), toggle(id))} hitSlop={8} depth={0.85} accessibilityRole="button" accessibilityLabel={on ? t('Bỏ lưu bàn', 'Unsave table') : t('Lưu bàn', 'Save table')} accessibilityState={{ selected: on }} style={[s.save, style]}>
      <Pop when={on} big={1.45}>{/* Saved, it fills in yellow, with its outline kept so it shows on any colour. */}
        {on && <BookmarkSimpleIcon size={21} color="#FFC21A" weight="fill" />}
        <BookmarkSimpleIcon size={21} color={c.ink} weight="bold" style={on && { position: 'absolute' }} /></Pop>
    </Press>
  )
}

const s = sheet(() => ({
  save: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.frost, alignItems: 'center', justifyContent: 'center' },
}))
