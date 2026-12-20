import * as Haptics from 'expo-haptics'
import { play } from './sound'
import type { Sound } from './sound'
import { useState } from 'react'
import { View } from 'react-native'
import { Nope } from '../shared/core'
import type { TableView } from '../shared/core'
import { mascotArt } from './art'
import { offerPush } from './push'
import { useDo, useStore } from './store'
import { c } from './theme'
import { Btn, Field, Pic, Sheet, T } from './ui'

/** A firm tap you feel, and the sound that goes with it. */
export const buzz = (sound: Sound = 'pop') => {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
  play(sound)
}

/** Tables asked for while the app is open, so the cards don't put one back after you've asked. */
export const sentAsks = new Set<string>()

/** For an ask, "past" means asks have closed, not that a host should pick a later time. */
const late = (e: unknown): never => {
  throw e instanceof Nope && e.problem === 'past' ? new Error('too-late') : e
}

/** Asking for a seat means answering the host's one question. */
/** onClose hears true when the ask went through. */
export function AskSheet({ table, onClose }: { table: TableView | null; onClose: (sent?: boolean) => void }) {
  const { call, t } = useStore()
  const { go, busy } = useDo()
  const [answer, setAnswer] = useState('')
  const send = async () => {
    if (await go(() => call('ask', { id: table!.id, answer }).catch(late), ['Đang gửi lời xin ngồi…', 'Sending your ask…'])) {
      sentAsks.add(table!.id)
      buzz('send')
      setAnswer('')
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
          <Field label={t('Câu trả lời của bạn', 'Your answer')} value={answer} onChangeText={setAnswer} multiline maxLength={200} style={{ minHeight: 96, textAlignVertical: 'top' }} />
          <Btn label={table.people.length + 1 > table.seats ? t('Xin vào hàng chờ', 'Join the waitlist') : t('Xin ngồi ké', 'Scooch in')} onPress={send} disabled={busy || !answer.trim()} />
          <T kind="small" color={c.soft}>
            {t('Chủ bàn xem câu trả lời và hồ sơ của bạn rồi mới đồng ý. Địa chỉ quán hiện ra khi bạn có ghế.', 'The host reads your answer and profile before saying yes. You’ll see the address once you have a seat.')}
          </T>
        </>
      )}
    </Sheet>
  )
}
