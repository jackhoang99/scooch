import { router } from 'expo-router'
import { View } from 'react-native'
import { badgeLook } from './badges'
import { Medal, tilt } from './Medal'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Btn, T } from './ui'

/** Badges a single meal can bring, whatever you eat and whoever hosts. */
const one = ['early', 'night', 'big'] as const

/** On the journey page until there's a journey: one thing to do, and what it could bring. */
export function FirstMeal() {
  const { t } = useStore()
  return (
    <View style={s.box}>
      <View style={{ gap: 4 }}>
        <T kind="title" style={{ fontSize: 22, lineHeight: 31 }}>{t('Bữa đầu tiên có thể mang về huy hiệu đầu tiên', 'Your first meal can earn your first badge')}</T>
        <T color={c.soft}>{t('Chỉ một bữa là đủ cho mỗi huy hiệu này:', 'One meal is enough for any of these:')}</T>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {one.map((id, i) => (
          <View key={id} style={s.badge}>
            <View style={{ transform: [{ rotate: tilt(i) }] }}><Medal id={id} tier={1} size={88} live /></View>
            <T kind="bold" style={s.words}>{t(...badgeLook[id].name)}</T>
            <T kind="small" color={c.soft} style={[s.words, { fontSize: 12.5, lineHeight: 17 }]}>{t(...badgeLook[id].how(1))}</T>
          </View>
        ))}
      </View>
      <Btn label={t('Tìm một bàn', 'Find a table')} onPress={() => router.navigate('/')} />
    </View>
  )
}

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 16, padding: 18, gap: 14 },
  badge: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 4 },
  words: { textAlign: 'center', fontSize: 14, lineHeight: 19 },
}))
