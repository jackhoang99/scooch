import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'
import { lasts, tableLangs } from '../shared/core'
import type { TableLang, TableView } from '../shared/core'
import { buzz } from './AskSheet'
import { MinusIcon, PlusIcon } from './icons'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Chip, Chips, Field, Round, Sheet, T } from './ui'
import { WhenPicker, atHour, isFree } from './WhenPicker'
import { tableLangName } from './words'

const DAY = 86400_000

/**
 * The host fixes a typo, adds a stool or changes the question. The time can
 * only move while nobody else has a seat, so nobody's plans shift under them.
 */
export function EditTable({ table: x, open, onClose }: { table: TableView; open: boolean; onClose: () => void }) {
  const { t, call } = useStore()
  const { go, busy } = useDo()
  const alone = x.people.length <= 1
  const [title, setTitle] = useState(x.title)
  const [question, setQuestion] = useState(x.question)
  const [seats, setSeats] = useState(x.seats)
  const [talk, setTalk] = useState<TableLang>(x.lang)
  const [date, setDate] = useState(new Date(x.at).setHours(0, 0, 0, 0))
  const [mins, setMins] = useState(lasts(x) / 60_000)
  const [hour, setHour] = useState<number | null>(new Date(x.at).getHours() + new Date(x.at).getMinutes() / 60)
  // Start from the table as it is now each time the sheet opens.
  useEffect(() => {
    if (!open) return
    setTitle(x.title), setQuestion(x.question), setSeats(x.seats), setTalk(x.lang), setMins(lasts(x) / 60_000)
    setDate(new Date(x.at).setHours(0, 0, 0, 0)), setHour(new Date(x.at).getHours() + new Date(x.at).getMinutes() / 60)
  }, [open, x.title, x.question, x.seats, x.lang, x.at, x.mins])
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => new Date(Date.now() + i * DAY).setHours(0, 0, 0, 0)), [])
  const when = alone && hour !== null ? atHour(date, hour) : x.at
  const ok = title.trim().length >= 3 && question.trim().length >= 3 && seats >= x.people.length && (!alone || (hour !== null && isFree(date, hour)))
  const save = async () => {
    if (await go(() => call('edit', { id: x.id, title, question, seats, lang: talk, at: when, mins }))) {
      buzz()
      onClose()
    }
  }
  return (
    <Sheet open={open} onClose={onClose}>
      <T kind="title">{t('Sửa bàn', 'Edit the table')}</T>
      <Field label={t('Chủ đề của bàn', 'The table’s topic')} value={title} onChangeText={setTitle} maxLength={60} />
      <Field label={t('Câu hỏi cho người xin ghế', 'Your question for people asking')} value={question} onChangeText={setQuestion} maxLength={120} />
      <View style={s.count}>
        <T kind="bold" style={{ flex: 1 }}>{t(`${seats} ghế, tính cả bạn`, `${seats} stools, including yours`)}</T>
        <Round label={t('Bớt ghế', 'Fewer stools')} disabled={seats <= Math.max(2, x.people.length)} onPress={() => setSeats(seats - 1)} style={seats <= Math.max(2, x.people.length) ? { opacity: 0.4 } : undefined}><MinusIcon size={20} color={c.ink} weight="bold" /></Round>
        <Round label={t('Thêm ghế', 'More stools')} disabled={seats >= 8} onPress={() => setSeats(seats + 1)} style={seats >= 8 ? { opacity: 0.4 } : undefined}><PlusIcon size={20} color={c.ink} weight="bold" /></Round>
      </View>
      <View style={{ gap: 8 }}>
        <T kind="bold">{t('Bàn nói tiếng gì?', 'What will the table speak?')}</T>
        <Chips>{tableLangs.map((l) => <Chip key={l} label={t(...tableLangName[l])} on={l === talk} onPress={() => setTalk(l)} />)}</Chips>
      </View>
      {alone ? (
        <WhenPicker days={days} date={date} setDate={setDate} hour={hour} setHour={setHour} mins={mins} setMins={setMins} />
      ) : (
        <T kind="small">{t('Đã có người ngồi nên không đổi giờ hay thời lượng được. Cần đổi thì huỷ bàn và mở bàn mới.', 'People already have seats, so the time and length can’t change. To change them, call this off and open a new one.')}</T>
      )}
      <Btn label={t('Lưu thay đổi', 'Save changes')} disabled={!ok || busy} onPress={save} />
    </Sheet>
  )
}

const s = sheet(() => ({
  count: { flexDirection: 'row', alignItems: 'center', gap: 10 },
}))
