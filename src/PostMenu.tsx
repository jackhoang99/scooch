import { router } from 'expo-router'
import { useState } from 'react'
import type { Person, StoryView } from '../shared/core'
import { FlagIcon, ForkKnifeIcon, PaperPlaneTiltIcon, PencilSimpleIcon, TrashIcon, UserIcon } from './icons'
import { PersonSheet } from './PersonSheet'
import { postWords, sharePost } from './Post'
import { SharePost } from './SharePost'
import { useDo, useStore } from './store'
import { c } from './theme'
import { Btn, Chip, Chips, Field, Group, Row, Sheet, T } from './ui'

type Step = 'menu' | 'share' | 'edit' | 'down' | 'report' | 'reported'

/**
 * The three dots on a post. Yours: change the words, share it, take it down.
 * Someone else's: their profile, their table, sharing, and reporting.
 * Everything happens in one sheet, since iPhones drop a second one that opens as the first closes.
 */
export function StoryMenu({ story: x, onClose, onGone }: { story: StoryView | null; onClose: () => void; /** You deleted or reported it, so there's nothing left to look at. */ onGone?: () => void }) {
  const { t, call, me } = useStore()
  const { go, busy } = useDo()
  const [step, setStep] = useState<Step>('menu')
  const [why, setWhy] = useState('')
  const [words, setWords] = useState('')
  const [person, setPerson] = useState<Person | null>(null)
  const done = (gone = step === 'reported') => {
    onClose()
    if (gone && onGone) setTimeout(onGone, 400)
    setStep('menu')
    setWhy('')
  }
  // Let the sheet slide away first: iPhones won't open anything over one that's closing.
  const then = (f: () => void) => (done(), setTimeout(f, 400))
  const own = !!x && x.author.id === me?.id
  const icon = (I: typeof FlagIcon, color = c.ink) => <I size={20} color={color} weight="bold" />
  return (
    <>
      <Sheet open={!!x} page={step} onClose={() => done()}>
        {x && step === 'menu' && (
          <>
            <T kind="title" numberOfLines={2}>{x.kind === 'story' ? (own ? t('Tin của bạn', 'Your story') : t(`Tin của ${x.author.name}`, `${x.author.name}’s story`)) : own ? t('Bài của bạn', 'Your post') : t(`Bài của ${x.author.name}`, `${x.author.name}’s post`)}</T>
            <Group>
              {own && <Row icon={icon(PencilSimpleIcon)} label={t('Sửa lời', 'Edit caption')} onPress={() => (setWords(x.caption), setStep('edit'))} />}
              {!own && <Row icon={icon(UserIcon)} label={t(`Xem hồ sơ ${x.author.name}`, `See ${x.author.name}’s profile`)} onPress={() => then(() => setPerson(x.author))} />}
              <Row icon={icon(ForkKnifeIcon)} label={t('Xem bàn này', 'See this table')} onPress={() => then(() => router.push(`/table/${x.table.id}`))} />
              <Row icon={icon(PaperPlaneTiltIcon)} label={t('Chia sẻ', 'Share')} onPress={() => (own ? setStep('share') : then(() => sharePost(x, t)))} />
            </Group>
            <Group>
              {own && <Row danger icon={icon(TrashIcon, c.danger)} label={t('Gỡ bài này', 'Delete post')} onPress={() => setStep('down')} />}
              {!own && <Row danger icon={icon(FlagIcon, c.danger)} label={t('Báo cáo', 'Report')} onPress={() => setStep('report')} />}
            </Group>
          </>
        )}
        {x && step === 'share' && <SharePost story={x} words={postWords(x, t)} />}
        {x && step === 'edit' && (
          <>
            <T kind="title">{t('Sửa lời', 'Edit caption')}</T>
            <Field label={t('Vài chữ (không bắt buộc)', 'A few words (optional)')} value={words} onChangeText={setWords} maxLength={200} multiline autoFocus note={`${words.length}/200`} style={{ minHeight: 96, textAlignVertical: 'top' }} />
            <Btn label={t('Lưu', 'Save')} disabled={busy || words.trim() === x.caption} onPress={async () => (await go(() => call('caption', { story: x.id, caption: words.trim() }))) && done()} />
            <Btn tone="plain" label={t('Quay lại', 'Back')} onPress={() => setStep('menu')} />
          </>
        )}
        {x && step === 'down' && (
          <>
            <T kind="title">{x.kind === 'story' ? t('Gỡ tin này?', 'Delete this story?') : t('Gỡ bài này?', 'Delete this post?')}</T>
            <T>{x.kind === 'story' ? t('Tin sẽ biến mất với tất cả mọi người. Không lấy lại được.', 'It disappears for everyone. This can’t be undone.') : t('Bài sẽ biến mất với tất cả mọi người, cùng các bình luận. Không lấy lại được.', 'It disappears for everyone, along with its comments. This can’t be undone.')}</T>
            <Btn tone="danger" label={t('Gỡ bài', 'Delete')} disabled={busy} onPress={async () => (await go(() => call('unpost', { story: x.id }))) && done(true)} />
            <Btn tone="white" label={t('Giữ lại', 'Keep it')} onPress={() => setStep('menu')} />
          </>
        )}
        {x && step === 'report' && (
          <>
            <T kind="title">{x.kind === 'story' ? t('Có chuyện gì với tin này?', 'What’s wrong with this story?') : t('Có chuyện gì với bài này?', 'What’s wrong with this post?')}</T>
            <T color={c.soft}>{t(`${x.author.name} không biết ai báo cáo.`, `${x.author.name} won’t know who reported it.`)}</T>
            <Chips>{[t('Ảnh không phù hợp', 'Inappropriate'), t('Quấy rối, xúc phạm', 'Harassment or insults'), t('Quảng cáo, lừa đảo', 'Ads or scams'), t('Có mặt mình mà không hỏi', 'I’m in it without asking'), t('Không phải bữa ăn này', 'Not from this meal')].map((r) => <Chip key={r} label={r} on={why === r} onPress={() => setWhy(r)} />)}</Chips>
            <Field label={t('Hoặc kể thêm', 'Or tell us more')} value={why} onChangeText={setWhy} maxLength={500} />
            <Btn tone="danger" label={t('Báo cáo', 'Report')} disabled={busy || !why.trim()} onPress={async () => (await go(() => call('reportStory', { story: x.id, why }))) && setStep('reported')} />
            <Btn tone="plain" label={t('Quay lại', 'Back')} onPress={() => setStep('menu')} />
          </>
        )}
        {x && step === 'reported' && (
          <>
            <T kind="title">{t('Cảm ơn bạn đã báo', 'Thanks for telling us')}</T>
            <T>{t('Đội Scooch sẽ xem lại. Bạn sẽ không thấy bài này nữa.', 'The Scooch team will review it. You won’t see this post again.')}</T>
            <Btn label={t('Xong', 'Done')} onPress={() => done()} />
          </>
        )}
      </Sheet>
      <PersonSheet person={person} onClose={() => setPerson(null)} />
    </>
  )
}
