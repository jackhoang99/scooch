import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { DishPic } from './DishPic'
import type { Eaten } from '../shared/core'
import { recap, spanOf } from './badges'
import type { Span } from './badges'
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon } from './icons'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Round, Sheet, T } from './ui'
import { day } from './when'
import { dishName } from './words'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const BAR = 84
const FEW = 10

/**
 * Your meals by month, by year, or all together. Arrows step back and forward, a bar jumps
 * to its month or year, and the meals behind the numbers are listed underneath. All together,
 * they're folded by year and month.
 */
export function Recap({ open, history, start = 'month', onClose }: { open: boolean; /** What it opens on. */ start?: Span; history: Eaten[]; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      {/* Mounted with the sheet, so it always opens where it should. */}
      {open && <Inside history={history} start={start} />}
    </Sheet>
  )
}

function Inside({ history, start }: { history: Eaten[]; start: Span }) {
  const { t, lang } = useStore()
  const [today] = useState(() => new Date())
  const thisYear = today.getFullYear()
  const thisMonth = today.getMonth()
  const [span, setSpan] = useState<Span>(start)
  const [at, setAt] = useState({ year: thisYear, month: thisMonth })
  const [every, setEvery] = useState(false)
  // Back to the year of the first meal, and no further: empty years say nothing.
  const first = Math.min(thisYear, ...history.map((e) => new Date(e.at).getFullYear()))

  /** Moving to another span or date starts its list short again. */
  const show = (to: Span, year: number, month: number) => {
    setSpan(to)
    // Months that haven't come yet have nothing to show.
    setAt({ year, month: year === thisYear ? Math.min(month, thisMonth) : month })
    setEvery(false)
  }
  const step = (by: number) => {
    const d = span === 'month' ? new Date(at.year, at.month + by, 1) : new Date(at.year + by, at.month, 1)
    show(span, d.getFullYear(), d.getMonth())
  }
  const canBack = span === 'month' ? at.year > first || at.month > 0 : at.year > first
  const canNext = span === 'month' ? at.year < thisYear || at.month < thisMonth : at.year < thisYear

  const meals = (n: number) => t(`${n} bữa`, n === 1 ? '1 meal' : `${n} meals`)
  const monthName = (y: number, m: number) => t(`Tháng ${m + 1}, ${y}`, `${MONTHS[m]} ${y}`)
  const now = recap(history, spanOf(span, at.year, at.month))
  const title = span === 'all' ? t('Từ trước tới nay', 'All time') : span === 'year' ? String(at.year) : monthName(at.year, at.month)

  const bars =
    span === 'all'
      ? Array.from({ length: thisYear - first + 1 }, (_, i) => first + i).map((y) => ({
          key: y, label: String(y), name: String(y), n: recap(history, spanOf('year', y, 0)).meals, on: true, later: false, go: () => show('year', y, at.month),
        }))
      : MONTHS.map((m, i) => ({
          key: i, label: lang === 'vi' ? String(i + 1) : m[0], name: monthName(at.year, i), n: recap(history, spanOf('month', at.year, i)).meals,
          on: span === 'year' || i === at.month, later: at.year === thisYear && i > thisMonth, go: () => show('month', at.year, i),
        }))
  const most = Math.max(1, ...bars.map((b) => b.n))

  return (
    <View style={{ gap: 16, minHeight: 540 }}>
      <View style={s.tabs} accessibilityRole="tablist">
        {([['month', 'Tháng', 'Month'], ['year', 'Năm', 'Year'], ['all', 'Tất cả', 'All time']] as const).map(([k, vi, en]) => (
          <Pressable key={k} onPress={() => show(k, at.year, at.month)} accessibilityRole="tab" accessibilityState={{ selected: span === k }} style={[s.tab, span === k && { backgroundColor: c.ink }]}>
            <T kind="bold" color={span === k ? c.white : c.soft}>{t(vi, en)}</T>
          </Pressable>
        ))}
      </View>

      <View style={[s.line, { minHeight: 48 }]}>
        {span !== 'all' && <Round label={span === 'month' ? t('Tháng trước', 'Previous month') : t('Năm trước', 'Previous year')} onPress={() => step(-1)} disabled={!canBack} style={!canBack && s.off}><CaretLeftIcon size={20} color={c.ink} weight="bold" /></Round>}
        <T kind="title" style={{ flex: 1, textAlign: 'center', fontSize: 20, lineHeight: 30 }} accessibilityRole="header" accessibilityLiveRegion="polite">{title}</T>
        {span !== 'all' && <Round label={span === 'month' ? t('Tháng sau', 'Next month') : t('Năm sau', 'Next year')} onPress={() => step(1)} disabled={!canNext} style={!canNext && s.off}><CaretRightIcon size={20} color={c.ink} weight="bold" /></Round>}
      </View>

      <T kind="big" style={{ textAlign: 'center' }}>{meals(now.meals)}</T>

      {/* One year on its own has nothing to stand next to. */}
      {bars.length > 1 && (
        <View style={s.bars}>
          {bars.map((b) => (
            <Pressable key={b.key} onPress={b.go} disabled={b.later} accessibilityRole="button" accessibilityLabel={`${b.name}: ${meals(b.n)}`} accessibilityState={{ selected: span === 'month' && b.on, disabled: b.later }} style={({ pressed }) => [s.slot, b.later && { opacity: 0.35 }, pressed && { opacity: 0.6 }]}>
              <T kind="bold" style={{ fontSize: 12.5, lineHeight: 18 }}>{b.on && b.n ? b.n : ' '}</T>
              <View style={[s.bar, { height: b.n ? Math.max(8, (b.n / most) * BAR) : 3, backgroundColor: b.on && b.n ? c.ink : b.n ? c.soft : c.line }, !b.on && b.n > 0 && { opacity: 0.5 }]} />
              <T kind={b.on && span === 'month' ? 'bold' : 'small'} color={b.on ? c.ink : c.soft} style={{ fontSize: 12.5, lineHeight: 18 }}>{b.label}</T>
            </Pressable>
          ))}
        </View>
      )}

      <View style={s.line}>
        {([[now.areas, t('phường', now.areas === 1 ? 'ward' : 'wards')], [now.hosted, t('bữa làm chủ', 'hosted')]] as const).map(([n, words], i) => (
          <View key={i} style={s.stat}>
            <T kind="title" style={{ fontSize: 20, lineHeight: 28 }}>{n}</T>
            <T kind="small" color={c.soft}>{words}</T>
          </View>
        ))}
      </View>

      {now.list.length === 0 && <T color={c.soft} style={{ textAlign: 'center' }}>{t('Không có bữa ăn chung nào.', 'No shared meals here.')}</T>}
      {span === 'all' ? <Years list={now.list} /> : (every ? now.list : now.list.slice(0, FEW)).map((e) => <Meal key={e.id} meal={e} />)}
      {span !== 'all' && !every && now.list.length > FEW && <Btn tone="white" label={t(`Xem cả ${now.list.length} bữa`, `See all ${now.list.length} meals`)} onPress={() => setEvery(true)} />}
    </View>
  )
}

/** One meal: the dish, where, and when. */
function Meal({ meal: e }: { meal: Eaten }) {
  const { t, lang } = useStore()
  return (
    <View style={s.line}>
      <DishPic dish={e.dish} size={46} />
      <View style={{ flex: 1 }}>
        <T kind="bold" numberOfLines={1}>{e.place || t(...dishName[e.dish])}</T>
        <T kind="small" color={c.soft} numberOfLines={1}>{`${e.place ? `${t(...dishName[e.dish])} · ` : ''}${e.area} · ${day(e.at, lang)}${e.hosted ? t(' · chủ bàn', ' · you hosted') : ''}`}</T>
      </View>
    </View>
  )
}

/** Every meal, folded by year and then by month. Only months you ate in are listed, and the latest one starts open. */
function Years({ list }: { list: Eaten[] }) {
  const { t } = useStore()
  const years: { year: number; n: number; months: { key: string; month: number; meals: Eaten[] }[] }[] = []
  for (const e of [...list].sort((a, b) => b.at - a.at)) {
    const d = new Date(e.at)
    let y = years.at(-1)
    if (y?.year !== d.getFullYear()) years.push((y = { year: d.getFullYear(), n: 0, months: [] }))
    if (y.months.at(-1)?.month !== d.getMonth()) y.months.push({ key: `${y.year}-${d.getMonth()}`, month: d.getMonth(), meals: [] })
    y.months.at(-1)!.meals.push(e)
    y.n++
  }
  const [open, setOpen] = useState<string[]>(() => (years[0] ? [String(years[0].year), years[0].months[0].key] : []))
  const flip = (key: string) => setOpen((was) => (was.includes(key) ? was.filter((k) => k !== key) : [...was, key]))
  const count = (n: number) => t(`${n} bữa`, n === 1 ? '1 meal' : `${n} meals`)
  return (
    <>
      {years.map((y) => {
        const shown = open.includes(String(y.year))
        return (
          <View key={y.year} style={s.year}>
            <Fold big name={String(y.year)} count={count(y.n)} open={shown} onPress={() => flip(String(y.year))} />
            {shown && y.months.map((m) => (
              <View key={m.key} style={s.month}>
                <Fold name={t(`Tháng ${m.month + 1}`, MONTHS[m.month])} count={count(m.meals.length)} open={open.includes(m.key)} onPress={() => flip(m.key)} />
                {open.includes(m.key) && <View style={{ gap: 14, paddingTop: 4, paddingBottom: 14 }}>{m.meals.map((e) => <Meal key={e.id} meal={e} />)}</View>}
              </View>
            ))}
          </View>
        )
      })}
    </>
  )
}

const Fold = ({ big, name, count, open, onPress }: { big?: boolean; name: string; count: string; open: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${name}, ${count}`} accessibilityState={{ expanded: open }} aria-expanded={open} style={({ pressed }) => [s.line, { minHeight: big ? 54 : 48 }, pressed && { opacity: 0.6 }]}>
    <T kind={big ? 'title' : 'bold'} style={[{ flex: 1 }, big && { fontSize: 20, lineHeight: 28 }]}>{name}</T>
    <T kind="small" color={c.soft}>{count}</T>
    <View style={open && { transform: [{ rotate: '180deg' }] }}><CaretDownIcon size={16} color={c.soft} weight="bold" /></View>
  </Pressable>
)

const s = sheet(() => ({
  year: { backgroundColor: c.white, borderRadius: 16, paddingHorizontal: 16 },
  month: { borderTopWidth: 1, borderColor: c.line },
  tabs: { flexDirection: 'row', backgroundColor: c.well, borderRadius: 18, padding: 4 },
  tab: { flex: 1, minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  off: { opacity: 0.3 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', minHeight: BAR + 40 },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4, height: BAR + 44 },
  bar: { width: '55%', maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  stat: { flex: 1, alignItems: 'center', backgroundColor: c.well, borderRadius: 18, paddingVertical: 10 },
}))
