import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { buzz } from '../../src/AskSheet'
import { Either, INK, Lie, Likely, Who, games } from '../../src/Games'
import type { Game } from '../../src/gameCards'
import { ArrowLeftIcon } from '../../src/icons'
import { Loading, Press, Rise } from '../../src/motion'
import { useData, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { Pic, Round, Stuck, T } from '../../src/ui'

const play = { likely: Likely, either: Either, lie: Lie }

/** Three games for a table of strangers, on one phone in the middle. Nothing is sent or kept. */
export default function Play() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x, problem } = useData('table', { id })
  const [game, setGame] = useState<Game | null>(null)
  // Whoever has checked in plays, or everyone with a seat until two people have. Tap a face to change it.
  const [flipped, setFlipped] = useState<string[]>([])
  if (!x) return problem ? <Stuck problem={problem} /> : <Loading top={top} />
  const here = x.people.filter((p) => x.arrived?.includes(p.id))
  const playing = (p: { id: string }) => (here.length < 2 || here.some((h) => h.id === p.id)) !== flipped.includes(p.id)
  const people = x.people.filter(playing)
  const back = () => (game ? setGame(null) : router.canGoBack() ? router.back() : router.replace('/'))
  const Now = game && play[game]
  return (
    <View style={{ flex: 1, backgroundColor: game ? games[game].color : c.paper }}>
      <ScrollView key={game ?? 'menu'} contentContainerStyle={{ flexGrow: 1, paddingTop: top + 10, paddingBottom: bottom + 16, paddingHorizontal: 20, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={s.head}>
          <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
          {game && <T kind="bold" color={INK}>{t(...games[game].name)}</T>}
        </View>
        {Now ? (
          <Now people={people} onEnd={() => setGame(null)} />
        ) : (
          <>
            <T kind="big">{t('Phá băng thôi', 'Break the ice')}</T>
            <T color={c.soft}>{t('Đặt một điện thoại giữa bàn rồi chọn một trò.', 'Put one phone in the middle of the table and pick a game.')}</T>
            {(Object.keys(games) as Game[]).map((g, i) => (
              <Rise key={g} i={i}>
                <Press disabled={people.length < 2} onPress={() => (buzz('pop'), setGame(g))} accessibilityRole="button" depth={0.97} style={[s.game, { backgroundColor: games[g].color }, people.length < 2 && { opacity: 0.5 }]}>
                  <Pic art={games[g].art} size={58} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T kind="title" color={INK}>{t(...games[g].name)}</T>
                    <T color={INK} style={{ fontSize: 15, lineHeight: 21 }}>{t(...games[g].how)}</T>
                  </View>
                </Press>
              </Rise>
            ))}
            <View style={s.who}>
              <T kind="bold" color={INK}>{people.length < 2 ? t('Cần ít nhất hai người', 'You need at least two people') : t('Ai chơi?', 'Who’s playing?')}</T>
              <Who people={x.people} on={playing} onPick={(p) => setFlipped(flipped.includes(p.id) ? flipped.filter((y) => y !== p.id) : [...flipped, p.id])} />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  )
}

const s = sheet(() => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  game: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 26, padding: 18 },
  who: { gap: 12, backgroundColor: '#DCE4F7', borderRadius: 26, padding: 16 },
}))
