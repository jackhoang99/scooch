import { StyleSheet, View } from 'react-native'
import { stickers } from '../shared/core'
import type { Person } from '../shared/core'
import { dishArt, mascotArt, stickerArt } from './art'
import { useStore } from './store'
import { Stool } from './TableArt'
import { soft, white } from './theme'
import { Pic, T } from './ui'
import { gen } from './when'
import { dietName, stickerName, talkName } from './words'

/** Everything a host gets to see before saying yes. */
export function PersonCard({ person: p }: { person: Person }) {
  const { t, lang } = useStore()
  const got = stickers.filter((x) => p.stickers[x])
  return (
    <View style={{ gap: 18 }}>
      <View style={s.top}>
        <View style={s.seat}>
          <Stool size={112} color={p.color} />
          <Pic art={mascotArt[p.mascot]} size={88} style={{ position: 'absolute', top: 9 }} />
        </View>
        <View style={{ flex: 1 }}>
          <T kind="big" numberOfLines={1} adjustsFontSizeToFit>{p.name}</T>
          <T>{lang === 'vi' ? gen(p.birthYear, lang) : `Born ${p.birthYear}`}</T>
          <T kind="bold">{p.meals ? t(`Đã ăn ${p.meals} bữa`, `${p.meals} ${p.meals === 1 ? 'meal' : 'meals'} so far`) : t('Mới toanh', 'Brand new here')}</T>
          {p.absent > 0 && <T kind="bold" color="#C01F12">{t(`Bùng kèo ${p.absent} lần`, `${p.absent} no-${p.absent === 1 ? 'show' : 'shows'}`)}</T>}
        </View>
      </View>
      {got.length > 0 && (
        <View style={s.wrap}>
          {got.map((x) => (
            <View key={x} style={s.sticker}>
              <Pic art={stickerArt[x]} size={34} />
              <T kind="bold" style={{ fontSize: 14 }}>{`${t(...stickerName[x])} ×${p.stickers[x]}`}</T>
            </View>
          ))}
        </View>
      )}
      <View style={{ gap: 6 }}>
        <View style={s.wrap}>{p.foods.map((f) => <Pic key={f} art={dishArt[f]} size={38} />)}</View>
        <T color={soft}>{[t(...talkName[p.talk]), ...p.diets.map((d) => t(...dietName[d]))].join(', ')}</T>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  seat: { alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sticker: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: white, borderRadius: 14, paddingVertical: 5, paddingLeft: 7, paddingRight: 12 },
})
