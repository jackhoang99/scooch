import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { View } from 'react-native'
import type { TableView } from '../shared/core'
import { mascotArt } from './art'
import { useDo, useStore } from './store'
import { soft } from './theme'
import { Btn, Field, Pic, Sheet, T } from './ui'

export const buzz = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})

/** Asking for a seat means answering the host's one question. */
export function AskSheet({ table, onClose }: { table: TableView | null; onClose: () => void }) {
  const { call, t } = useStore()
  const { go, busy } = useDo()
  const [answer, setAnswer] = useState('')
  const send = async () => {
    if (await go(() => call('ask', { id: table!.id, answer }))) {
      buzz()
      setAnswer('')
      onClose()
    }
  }
  return (
    <Sheet open={!!table} onClose={onClose}>
      {table && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pic art={mascotArt[table.host.mascot]} size={54} />
            <View style={{ flex: 1 }}>
              <T color={soft}>{t(`${table.host.name} hỏi bạn`, `${table.host.name} asks you`)}</T>
              <T kind="title" style={{ fontSize: 21, lineHeight: 31 }}>{table.question}</T>
            </View>
          </View>
          <Field label={t('Câu trả lời của bạn', 'Your answer')} value={answer} onChangeText={setAnswer} multiline maxLength={200} autoFocus style={{ minHeight: 96, textAlignVertical: 'top' }} />
          <Btn label={t('Xin ngồi ké', 'Scooch in')} onPress={send} disabled={busy || !answer.trim()} />
          <T kind="small" color={soft}>
            {t('Chủ bàn xem câu trả lời và hồ sơ của bạn rồi mới đồng ý. Địa chỉ quán hiện ra khi bạn có ghế.', 'The host reads your answer and profile before saying yes. You’ll see the address once you have a seat.')}
          </T>
        </>
      )}
    </Sheet>
  )
}
