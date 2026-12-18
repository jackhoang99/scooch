import { extra } from './art'
import { usePushOffer } from './push'
import { useStore } from './store'
import { useClear } from './up'
import { useEffect, useState } from 'react'
import { c } from './theme'
import { Btn, Pic, Sheet, T } from './ui'

/** Explains notifications before the phone asks, at the moment they obviously help. */
export function PushAsk() {
  const { t } = useStore()
  const { why, yes, later } = usePushOffer()
  // The sheet that led here is often still sliding away, and iPhones drop a second one. Wait for it.
  const clear = useClear()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!why) setReady(false)
    else if (clear) setReady(true)
  }, [why, clear])
  const head = {
    ask: t('Biết ngay khi chủ bàn trả lời?', 'Hear the moment the host answers?'),
    host: t('Biết ngay khi có người xin ghế?', 'Hear when someone asks for a stool?'),
    follow: t('Biết khi họ mở bàn mới?', 'Hear when they open a new table?'),
  }
  return (
    <Sheet open={!!why && ready} onClose={later}>
      <Pic art={extra.bell} size={72} />
      <T kind="title">{why ? head[why] : ''}</T>
      <T color={c.soft}>
        {t(
          'Scooch chỉ báo những gì liên quan tới bàn của bạn: có ghế, có người xin ngồi, tin nhắn trong bàn và lời nhắc trước bữa ăn. Không quảng cáo.',
          'Scooch only tells you about your own tables: a seat for you, someone asking for one, the table’s chat and a reminder before the meal. No ads.',
        )}
      </T>
      <Btn label={t('Bật thông báo', 'Turn on notifications')} onPress={yes} />
      <Btn tone="plain" label={t('Để sau', 'Not now')} onPress={later} />
    </Sheet>
  )
}
