import { useState } from 'react'
import { View } from 'react-native'
import { lengths } from '../shared/core'
import { buzz } from './AskSheet'
import { MinusIcon, PlusIcon } from './icons'
import { useFrame } from './frame'
import { Press } from './motion'
import { useStore } from './store'
import { c, sheet, paint } from './theme'
import { Round, T } from './ui'
import { clockTime, long, when } from './when'
import type { Two } from './words'

/** Every half hour from one time up to another. */
const halves = (from: number, to: number) => Array.from({ length: (to - from) * 2 + 1 }, (_, i) => from + i / 2)
/** Start times by meal: every half hour of the day, never more than two lines of four. */
const meals: { name: Two; hours: number[] }[] = [
  { name: ['Sáng', 'Morning'], hours: halves(7, 10.5) },
  { name: ['Trưa', 'Lunch'], hours: halves(11, 13.5) },
  { name: ['Chiều', 'Afternoon'], hours: halves(14, 17.5) },
  { name: ['Tối', 'Dinner'], hours: halves(18, 20.5) },
  { name: ['Khuya', 'Late'], hours: halves(21, 23.5) },
]
const DINNER = 3
export const atHour = (date: number, h: number) => new Date(date).setHours(Math.floor(h), (h % 1) * 60, 0, 0)
/** Far enough ahead for people to find the table. */
export const isFree = (date: number, h: number) => atHour(date, h) > Date.now() + 20 * 60_000
export const anyFree = (date: number) => meals.some((m) => m.hours.some((h) => isFree(date, h)))
/** Scooch nights: Wednesday and Saturday dinners, Sunday lunch. Everyone looks there first. */
const nightAt = (date: number) => ({ 0: 11.5, 3: 19, 6: 19 } as Record<number, number>)[new Date(date).getDay()]

type Props = { days: number[]; date: number; setDate: (d: number) => void; hour: number | null; setHour: (h: number | null) => void; mins: number; setMins: (m: number) => void }

/** The day, the time and how long, in one card with nothing to scroll. */
export function WhenPicker({ days, date, setDate, hour, setHour, mins, setMins }: Props) {
  const { t, lang } = useStore()
  // The meal tapped last. Until then it follows the time chosen, or starts at dinner.
  const [tapped, setTapped] = useState<number | null>(null)
  const open = (i: number) => meals[i].hours.some((h) => isFree(date, h))
  const want = tapped ?? (hour === null ? DINNER : meals.findIndex((m) => m.hours.includes(hour)))
  const meal = want >= 0 && open(want) ? want : meals.findIndex((_, i) => open(i))
  const at = hour === null ? null : atHour(date, hour)
  const small = useFrame().width < 360
  const pickDay = (d: number) => {
    buzz('tap')
    setDate(d)
    const night = nightAt(d)
    if (hour === null && night && isFree(d, night)) setHour(night)
    else if (hour !== null && !isFree(d, hour)) setHour(null)
  }
  const step = (by: number) => setMins(lengths[lengths.indexOf(mins) + by])
  const week = lang === 'vi' ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return (
    <View style={s.card}>
      <T kind="title" color={at ? c.ink : c.soft} accessibilityLiveRegion="polite">{at ? `${when(at, lang)} – ${clockTime(at + mins * 60_000)}` : t('Chọn ngày và giờ', 'Pick a day and time')}</T>
      {/* A line for each week. */}
      <View style={{ gap: 4 }}>
        {Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7)).map((row) => (
          <View key={row[0]} style={s.line}>
            {row.map((d) => {
              const on = d === date
              const at = nightAt(d)
              const night = at !== undefined && isFree(d, at)
              const none = !anyFree(d)
              return (
                <Press key={d} onPress={() => pickDay(d)} disabled={none} depth={0.92} accessibilityRole="button" accessibilityState={{ selected: on, disabled: none }} accessibilityLabel={`${week[new Date(d).getDay()]} ${new Date(d).getDate()}${night ? t(', đêm Scooch', ', Scooch night') : ''}`} style={[s.day, on && s.on, none && s.off]}>
                  <T kind="small" color={on ? paint.ink : c.soft} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: small ? 10.5 : 12, letterSpacing: -0.3 }}>{d === days[0] ? t('Nay', 'Today') : week[new Date(d).getDay()]}</T>
                  <T kind="bold" color={on ? paint.ink : c.ink} style={{ fontSize: 19, lineHeight: 25 }}>{new Date(d).getDate()}</T>
                  <View style={[s.dot, night && { backgroundColor: c.stool.red }]} />
                </Press>
              )
            })}
          </View>
        ))}
      </View>
      <View style={s.meals}>
        {meals.map((m, i) => (
          <Press key={m.name[1]} onPress={() => (buzz('tap'), setTapped(i))} disabled={!open(i)} depth={0.95} accessibilityRole="button" accessibilityState={{ selected: i === meal, disabled: !open(i) }} style={[s.meal, i === meal && { backgroundColor: c.ink }, !open(i) && s.off]}>
            <T kind="bold" color={i === meal ? c.white : c.soft} numberOfLines={1} maxFontSizeMultiplier={small ? 1 : 1.1} style={{ fontSize: small ? 11.5 : 14, letterSpacing: small ? -0.3 : 0 }}>{t(...m.name)}</T>
          </Press>
        ))}
      </View>
      {/* Always two lines of four places, so nothing below moves from one meal to the next. */}
      <View style={{ gap: 6 }}>
        {[0, 4].map((from) => (
          <View key={from} style={[s.line, { gap: 6 }]}>
            {Array.from({ length: 4 }, (_, i) => meals[meal]?.hours[from + i]).map((h, i) => {
              if (h === undefined) return <View key={i} style={s.gap} />
              const on = h === hour
              const gone = !isFree(date, h)
              return (
                <Press key={i} onPress={() => (buzz('tap'), setHour(h), setTapped(null))} disabled={gone} depth={0.92} accessibilityRole="button" accessibilityState={{ selected: on, disabled: gone }} style={[s.time, on && s.on, gone && s.off]}>
                  <T kind="bold" color={on ? paint.ink : c.ink} numberOfLines={1} maxFontSizeMultiplier={small ? 1 : 1.1} style={{ fontSize: 15 }}>{clockTime(atHour(date, h))}</T>
                </Press>
              )
            })}
          </View>
        ))}
      </View>
      <View style={s.long}>
        <T kind="bold" style={{ flex: 1 }}>{t(`Khoảng ${long(mins * 60_000, 'vi')}`, `About ${long(mins * 60_000, 'en')}`)}</T>
        <Round label={t('Ngắn hơn', 'Shorter')} disabled={mins === lengths[0]} onPress={() => step(-1)} style={[s.round, mins === lengths[0] && s.off]}><MinusIcon size={18} color={c.ink} weight="bold" /></Round>
        <Round label={t('Lâu hơn', 'Longer')} disabled={mins === lengths.at(-1)} onPress={() => step(1)} style={[s.round, mins === lengths.at(-1) && s.off]}><PlusIcon size={18} color={c.ink} weight="bold" /></Round>
      </View>
      <View style={s.note}>
        <View style={[s.dot, { backgroundColor: c.stool.red }]} />
        <T kind="small" color={c.soft}>{t('Đêm Scooch: nhiều người tìm bàn nhất', 'Scooch nights: when most people look')}</T>
      </View>
    </View>
  )
}

const s = sheet(() => ({
  card: { backgroundColor: c.white, borderRadius: 16, padding: 16, gap: 14 },
  line: { flexDirection: 'row', gap: 4 },
  day: { flex: 1, alignItems: 'center', gap: 1, paddingVertical: 5, borderRadius: 11, borderWidth: 2.2, borderColor: 'transparent' },
  on: { backgroundColor: paint.picked, borderColor: paint.ink },
  off: { opacity: 0.3 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  meals: { flexDirection: 'row', backgroundColor: c.well, borderRadius: 15, padding: 3 },
  meal: { flexGrow: 1, minHeight: 38, paddingHorizontal: 4, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  time: { flex: 1, minHeight: 44, borderRadius: 11, borderWidth: 2.2, borderColor: 'transparent', backgroundColor: c.well, alignItems: 'center', justifyContent: 'center' },
  gap: { flex: 1, minHeight: 44 },
  long: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 44, height: 44 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 7 },
}))
