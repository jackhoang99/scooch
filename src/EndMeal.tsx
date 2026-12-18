import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { View } from 'react-native'
import type { TableView } from '../shared/core'
import { extra } from './art'
import { FlagCheckeredIcon } from './icons'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Pic, Sheet, T } from './ui'

/**
 * The host can end the meal once it has started, when everyone's done early.
 * Everyone then gets the wrap-up and can hand out stickers straight away.
 */
export function EndMeal({ x }: { x: TableView }) {
  const { t, call } = useStore()
  const { go, busy } = useDo()
  const [asking, setAsking] = useState(false)
  if (x.mine !== 'host' || Date.now() < x.at || x.over) return null
  const end = () =>
    go(async () => {
      await call('end', { id: x.id })
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
      setAsking(false)
    })
  return (
    <>
      <Btn tone="white" style={s.edge} icon={<FlagCheckeredIcon size={19} color={c.ink} weight="fill" />} label={t('Kết thúc bữa ăn', 'End the meal')} onPress={() => setAsking(true)} />
      <Sheet open={asking} onClose={() => setAsking(false)}>
        <View style={{ alignItems: 'center' }}><Pic art={extra.party} size={72} /></View>
        <T kind="title" style={{ textAlign: 'center' }}>{t('Kết thúc bữa ăn cho cả bàn?', 'End the meal for everyone?')}</T>
        <T color={c.soft} style={{ textAlign: 'center' }}>{t('Mọi người sẽ được báo, và có thể tặng sticker cho nhau ngay. Chat và album vẫn còn đó.', 'Everyone gets a heads-up and can hand out stickers right away. The chat and the album stay open.')}</T>
        <Btn label={t('Kết thúc bữa ăn', 'End the meal')} disabled={busy} onPress={() => void end()} />
        <Btn tone="plain" label={t('Chưa, còn đang ăn', 'Not yet, still eating')} onPress={() => setAsking(false)} />
      </Sheet>
    </>
  )
}

const s = sheet(() => ({ edge: { borderWidth: 2, borderColor: c.ink } }))
