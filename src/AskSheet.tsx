import * as Haptics from 'expo-haptics'
import { play } from './sound'
import type { Sound } from './sound'
import { useState } from 'react'
import { View } from 'react-native'
import type { TableView } from '../shared/core'
import { mascotArt } from './art'
import { offerPush } from './push'
import { Chip, Chips } from './ui'
import { useDo, useStore } from './store'
import { c } from './theme'
import { Btn, Field, Pic, Sheet, T } from './ui'

/** A firm tap you feel, and the sound that goes with it. */
export const buzz = (sound: Sound = 'pop') => {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
  play(sound)
}

/** Asking for a seat means answering the host's one question. */
/** onClose hears true when the ask went through. */
export function AskSheet({ table, onClose }: { table: TableView | null; onClose: (sent?: boolean) => void }) {
  const { call, t } = useStore()
  const { go, busy } = useDo()
  const { me } = useStore()
  const [answer, setAnswer] = useState('')
  const [plus, setPlus] = useState<string | null>(null)
  const friends = (me?.friends ?? []).filter((f) => table && !table.people.some((p) => p.id === f.id))
  const send = async () => {
    if (await go(() => call('ask', { id: table!.id, answer, plus }))) {
      buzz('send')
      setAnswer('')
      setPlus(null)
      onClose(true)
      offerPush('ask')
    }
  }
  return (
    <Sheet open={!!table} onClose={() => onClose()}>
      {table && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pic art={mascotArt[table.host.mascot]} size={54} />
            <View style={{ flex: 1 }}>
              <T color={c.soft}>{t(`${table.host.name} hỏi bạn`, `${table.host.name} asks you`)}</T>
              <T kind="title" style={{ fontSize: 21, lineHeight: 31 }}>{table.question}</T>
            </View>
          </View>
          <Field label={t('Câu trả lời của bạn', 'Your answer')} value={answer} onChangeText={setAnswer} multiline maxLength={200} autoFocus style={{ minHeight: 96, textAlignVertical: 'top' }} />
          {friends.length > 0 && table.seats >= 3 && (
            <View style={{ gap: 8 }}>
              <T kind="bold">{t('Rủ thêm một bạn ăn? (cần 2 ghế)', 'Bring a food friend? (takes 2 stools)')}</T>
              <Chips>
                {friends.map((f) => <Chip key={f.id} art={mascotArt[f.mascot]} label={f.name} on={plus === f.id} onPress={() => setPlus(plus === f.id ? null : f.id)} />)}
              </Chips>
            </View>
          )}
          <Btn label={table.people.length + (plus ? 2 : 1) > table.seats ? t('Xin vào hàng chờ', 'Join the waitlist') : t('Xin ngồi ké', 'Scooch in')} onPress={send} disabled={busy || !answer.trim()} />
          <T kind="small" color={c.soft}>
            {t('Chủ bàn xem câu trả lời và hồ sơ của bạn rồi mới đồng ý. Địa chỉ quán hiện ra khi bạn có ghế.', 'The host reads your answer and profile before saying yes. You’ll see the address once you have a seat.')}
          </T>
        </>
      )}
    </Sheet>
  )
}
