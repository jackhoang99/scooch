import { Share, StyleSheet, View } from 'react-native'
import { dishes } from '../shared/core'
import type { Passport as P } from '../shared/core'
import { dishArt } from './art'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Pic, T } from './ui'
import { dishName } from './words'

/** A stamp for every dish eaten with strangers. Rewards trying things, not piling up meals. */
export function Passport({ passport: p }: { passport: P }) {
  const { t } = useStore()
  const share = () =>
    Share.share({
      message: t(
        `Sổ ăn Scooch của mình: ${p.dishes.length}/${dishes.length} món, ${p.areas.length} khu, đã ăn cùng ${p.people} người lạ.${p.top ? ` Bạn ăn ruột: ${p.top.name} (${p.top.meals} bữa).` : ''} Ngồi ké một bàn đi!`,
        `My Scooch food passport: ${p.dishes.length}/${dishes.length} dishes, ${p.areas.length} districts, ate with ${p.people} strangers.${p.top ? ` Top tablemate: ${p.top.name} (${p.top.meals} meals).` : ''} Come scooch in!`,
      ),
    }).catch(() => {})
  return (
    <View style={s.box}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t('Sổ ăn', 'Food passport')}</T>
        <T kind="bold" color={c.soft}>{`${p.dishes.length}/${dishes.length}`}</T>
      </View>
      <View style={s.grid}>
        {dishes.map((d) => {
          const got = p.dishes.includes(d)
          return (
            <View key={d} style={[s.stamp, !got && { opacity: 0.28 }]} accessibilityLabel={`${t(...dishName[d])}${got ? '' : t(' (chưa ăn)', ' (not yet)')}`}>
              <Pic art={dishArt[d]} size={38} />
            </View>
          )
        })}
      </View>
      <View style={s.row}>
        <Stat n={p.people} label={t('người đã gặp', 'people met')} />
        <Stat n={p.areas.length} label={t('khu đã ăn', 'districts')} />
      </View>
      {p.top && <T>{t(`Bạn ăn ruột: ${p.top.name}, ${p.top.meals} bữa chung`, `Top tablemate: ${p.top.name}, ${p.top.meals} meals together`)}</T>}
      {p.dishes.length > 0 && <Btn tone="white" label={t('Khoe sổ ăn', 'Share my passport')} onPress={share} />}
    </View>
  )
}

const Stat = ({ n, label }: { n: number; label: string }) => (
  <View style={s.stat}>
    <T kind="title" style={{ fontSize: 22, lineHeight: 30 }}>{String(n)}</T>
    <T kind="small" color={c.soft}>{label}</T>
  </View>
)

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stamp: { width: 52, height: 52, borderRadius: 16, borderWidth: 2, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: 18, borderWidth: 2, borderColor: c.line, padding: 10, alignItems: 'center' },
}))
