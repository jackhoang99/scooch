import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import type { TableView } from '../shared/core'
import { buzz } from './AskSheet'
import { useStore } from './store'
import { TableArt } from './TableArt'
import { Btn, Sheet, T } from './ui'
import { when } from './when'

/** Notices the moment a waiting stool becomes yours, wherever you are in the app. */
export function YoureIn({ mine }: { mine?: TableView[] }) {
  const { t, lang } = useStore()
  const waiting = useRef<string[]>([])
  const [got, setGot] = useState<TableView | null>(null)
  useEffect(() => {
    if (!mine) return
    const now = mine.find((x) => x.mine === 'seated' && waiting.current.includes(x.id))
    waiting.current = mine.filter((x) => x.mine === 'waiting').map((x) => x.id)
    if (!now) return
    setGot(now)
    buzz()
  }, [mine])
  const go = (to: string) => {
    setGot(null)
    router.push(to)
  }
  return (
    <Sheet open={!!got} onClose={() => setGot(null)}>
      {got && (
        <>
          <View style={{ alignItems: 'center' }}><TableArt size={250} dish={got.dish} people={got.people} seats={got.seats} /></View>
          <T kind="big" style={{ textAlign: 'center' }}>{t('Bạn có ghế rồi!', 'You’re in!')}</T>
          <T style={{ textAlign: 'center' }}>{`${got.title}, ${when(got.at, lang)}`}</T>
          <Btn label={t('Chào cả bàn', 'Say hi to the table')} onPress={() => go(`/chat/${got.id}`)} />
          <Btn tone="white" label={t('Xem địa chỉ', 'See the address')} onPress={() => go(`/table/${got.id}`)} />
        </>
      )}
    </Sheet>
  )
}
