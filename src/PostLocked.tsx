import type { TableView } from '../shared/core'
import { extra } from './art'
import { useStore } from './store'
import { c } from './theme'
import { Btn, Pic, Sheet, T } from './ui'
import { when } from './when'

/** Why you can't post a photo from this table yet, and when you can. */
export function PostLocked({ open, table: x, onClose }: { open: boolean; table: TableView; onClose: () => void }) {
  const { t, lang } = useStore()
  return (
    <Sheet open={open} onClose={onClose}>
      <Pic art={extra.lock} size={72} />
      <T kind="title">{t('Đăng ảnh mở khi bàn bắt đầu', 'Posting opens when your table starts')}</T>
      <T kind="bold">{`${x.title} · ${when(x.at, lang)}`}</T>
      <T color={c.soft}>{t('Khám phá chỉ có ảnh thật từ những bữa đã ăn. Từ lúc bàn bắt đầu tới khi bữa ăn kết thúc, bạn đăng được một bài và thêm tin.', 'Explore is only real photos from real meals. From the moment your table starts until the meal ends, you can share one post and add to your story.')}</T>
      <Btn label={t('Đã hiểu', 'Got it')} onPress={onClose} />
    </Sheet>
  )
}
