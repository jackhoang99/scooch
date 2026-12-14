import { router, useLocalSearchParams } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { stickers } from '../../shared/core'
import { buzz } from '../../src/AskSheet'
import { extra, mascotArt, stickerArt } from '../../src/art'
import { XIcon } from '../../src/icons'
import { useData, useDo, useStore } from '../../src/store'
import { Stool } from '../../src/TableArt'
import { ground, ink, white } from '../../src/theme'
import { Btn, Pic, Round, T } from '../../src/ui'
import { stickerName } from '../../src/words'

/** No stars. One sticker per person, or a quiet note that they never came. */
export default function Thanks() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, call } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x } = useData('table', { id })
  const close = () => (router.canGoBack() ? router.back() : router.replace('/plans'))
  if (!x) return null
  const p = x.people.find((y) => y.id === x.toThank[0])
  const give = (sticker: (typeof stickers)[number] | 'absent') => go(async () => (await call('thank', { id, person: p!.id, sticker }), buzz()))
  return (
    <View style={[s.page, { backgroundColor: ground[x.dish], paddingTop: top + 12, paddingBottom: bottom + 18 }]}>
      <Round label={t('Đóng', 'Close')} onPress={close}><XIcon size={21} color={ink} weight="bold" /></Round>
      {p ? (
        <>
          <View style={s.who}>
            <Stool size={150} color={p.color} />
            <Pic art={mascotArt[p.mascot]} size={118} style={{ position: 'absolute', top: 12 }} />
          </View>
          <T kind="big" style={{ textAlign: 'center' }}>{t(`${p.name} thế nào?`, `How was ${p.name}?`)}</T>
          <View style={s.grid}>
            {stickers.map((x) => (
              <Pressable key={x} onPress={() => give(x)} disabled={busy} accessibilityRole="button" style={({ pressed }) => [s.sticker, pressed && { transform: [{ scale: 0.93 }, { rotate: '-3deg' }] }]}>
                <Pic art={stickerArt[x]} size={54} />
                <T kind="bold" style={{ fontSize: 13.5, lineHeight: 18, textAlign: 'center' }}>{t(...stickerName[x])}</T>
              </Pressable>
            ))}
          </View>
          <Btn tone="plain" label={t(`${p.name} không tới`, `${p.name} didn’t come`)} disabled={busy} onPress={() => give('absent')} />
        </>
      ) : (
        <View style={s.done}>
          <Pic art={extra.party} size={120} />
          <T kind="big" style={{ textAlign: 'center' }}>{t('Xong! Hẹn bữa sau', 'All done. Until the next one')}</T>
          <Btn label={t('Về lại kèo', 'Back to plans')} onPress={close} />
        </View>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 20, gap: 14 },
  who: { alignItems: 'center', marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  sticker: { width: '31%', minHeight: 116, backgroundColor: white, borderRadius: 24, alignItems: 'center', justifyContent: 'center', gap: 5, padding: 8 },
  done: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 18 },
})
