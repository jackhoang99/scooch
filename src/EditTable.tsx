import { useEffect, useMemo, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { lasts, lengths, tableLangs } from '../shared/core'
import type { TableLang, TableView } from '../shared/core'
import { buzz } from './AskSheet'
import { MinusIcon, PlusIcon } from './icons'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Chip, Chips, Field, Round, Sheet, T } from './ui'
import { clockTime, day, long } from './when'
import { tableLangName } from './words'

const DAY = 86400_000
const hours = [7, 8, 9, 10, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 17, 18, 18.5, 19, 19.5, 20, 20.5, 21, 21.5, 22, 22.5, 23, 23.5]
const at = (d: number, h: number) => new Date(d).setHours(Math.floor(h), (h % 1) * 60, 0, 0)

/**
 * The host fixes a typo, adds a stool or changes the question. The time can
 * only move while nobody else has a seat, so nobody's plans shift under them.
 */
export function EditTable({ table: x, open, onClose }: { table: TableView; open: boolean; onClose: () => void }) {
  const { t, lang, call } = useStore()
  const { go, busy } = useDo()
  const alone = x.people.length <= 1
  const [title, setTitle] = useState(x.title)
  const [question, setQuestion] = useState(x.question)
  const [seats, setSeats] = useState(x.seats)
  const [talk, setTalk] = useState<TableLang>(x.lang)
  const [date, setDate] = useState(new Date(x.at).setHours(0, 0, 0, 0))
  const [mins, setMins] = useState(lasts(x) / 60_000)
  const [hour, setHour] = useState(new Date(x.at).getHours() + new Date(x.at).getMinutes() / 60)
  // Start from the table as it is now each time the sheet opens.
  useEffect(() => {
    if (!open) return
    setTitle(x.title), setQuestion(x.question), setSeats(x.seats), setTalk(x.lang), setMins(lasts(x) / 60_000)
    setDate(new Date(x.at).setHours(0, 0, 0, 0)), setHour(new Date(x.at).getHours() + new Date(x.at).getMinutes() / 60)
  }, [open, x.title, x.question, x.seats, x.lang, x.at, x.mins])
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => new Date(Date.now() + i * DAY).setHours(0, 0, 0, 0)), [])
  const soon = (h: number) => at(date, h) > Date.now() + 20 * 60_000
  const when = alone ? at(date, hour) : x.at
  const ok = title.trim().length >= 3 && question.trim().length >= 3 && seats >= x.people.length && (!alone || soon(hour))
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
        <View style={{ gap: 8 }}>
          <T kind="bold">{`${t('Giờ ăn', 'When')}: ${day(date, lang)}, ${clockTime(at(date, hour))}`}</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
            {days.map((d) => <Chip key={d} label={day(d, lang)} on={d === date} onPress={() => setDate(d)} />)}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
            {hours.filter(soon).map((h) => <Chip key={h} label={clockTime(at(date, h))} on={h === hour} onPress={() => setHour(h)} />)}
          </ScrollView>
          <T kind="bold">{t('Ăn trong bao lâu?', 'How long will it be?')}</T>
          <Chips>{lengths.map((m) => <Chip key={m} label={long(m * 60_000, lang)} on={m === mins} onPress={() => setMins(m)} />)}</Chips>
        </View>
      ) : (
        <T kind="small">{t('Đã có người ngồi nên không đổi giờ hay thời lượng được. Cần đổi thì huỷ bàn và mở bàn mới.', 'People already have seats, so the time and length can’t change. To change them, call this off and open a new one.')}</T>
      )}
      <Btn label={t('Lưu thay đổi', 'Save changes')} disabled={!ok || busy} onPress={save} />
    </Sheet>
  )
}

const s = sheet(() => ({
  count: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  strip: { gap: 8 },
}))
