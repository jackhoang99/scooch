import { useState } from 'react'
import type { ReactNode } from 'react'
import { Animated as RNAnimated, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import type { Eaten } from '../shared/core'
import { dishArt } from './art'
import { INK } from './badgeArt'
import { recap, spanOf, streak, streakRun, weekOf } from './badges'
import { CaretLeftIcon, CaretRightIcon, CheckIcon } from './icons'
import { Press, useLoop } from './motion'
import { useStore } from './store'
import { c, sheet } from './theme'
import { Pic, Round, Sheet, T } from './ui'
import { dishName } from './words'

export const FIRE = '#F2542D'
const PALE = '#D5DAEA'
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** The weeks in a row, in a flame that flickers. Out, and pale, at none. */
export function Flame({ n, size, still, bare }: { n: number; size: number; still?: boolean; /** Without the number on it. */ bare?: boolean }) {
  const { t } = useLoop(1500, n > 0 && !still)
  const sway = { transform: [{ translateY: size * 0.5 }, { scaleY: t.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [1, 1.05, 0.98, 1] }) }, { skewX: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: ['0deg', '2deg', '0deg', '-2deg', '0deg'] }) }, { translateY: -size * 0.5 }] }
  return (
    <View style={{ width: size * 0.86, height: size }}>
      <RNAnimated.View style={n > 0 && !still && sway}>
        <Svg width={size * 0.86} height={size} viewBox="0 0 100 116">
          <Path d="M46 4C50 24 66 32 72 48C76 44 77 38 76 32C88 44 95 58 95 73C95 98 75 113 50 113C25 113 5 98 5 73C5 45 41 35 46 4Z" fill={n ? FIRE : PALE} {...line} strokeWidth={size < 50 ? 6 : 3.4} />
          {(size >= 50 || bare) && <Path d="M49 47C53 60 79 66 79 86C79 101 66 108 50 108C34 108 21 101 21 86C21 69 45 65 49 47Z" fill={n ? '#FFC21A' : '#EEF1FA'} />}
        </Svg>
      </RNAnimated.View>
      {!bare && <Count n={n} size={size} at={0.72} color={size < 50 ? '#FFFFFF' : INK} />}
    </View>
  )
}

/** This month's meals, on a steaming bowl. */
export function Bowl({ n, size, still }: { n: number; size: number; still?: boolean }) {
  const { t } = useLoop(2600, n > 0 && !still)
  const rise = { opacity: t.interpolate({ inputRange: [0, 0.3, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [size * 0.05, -size * 0.05] }) }] }
  return (
    <View style={{ width: size * 0.96, height: size }}>
      {n > 0 && (
        <RNAnimated.View style={[{ position: 'absolute' }, !still && rise]}>
          <Svg width={size * 0.96} height={size} viewBox="0 0 112 116"><Path d="M34 30Q28 23 34 16T34 4M52 30Q46 23 52 16T52 4" stroke="#AEB7D4" strokeWidth={4.4} strokeLinecap="round" fill="none" /></Svg>
        </RNAnimated.View>
      )}
      <Svg width={size * 0.96} height={size} viewBox="0 0 112 116" style={{ position: 'absolute' }}>
        <Path d="M66 52L96 8M76 52L106 14" {...line} strokeWidth={8} /><Path d="M66 52L96 8M76 52L106 14" stroke="#C98146" strokeWidth={3.4} strokeLinecap="round" />
        <Path d="M14 54Q18 39 32 42Q40 32 52 40Q64 32 74 41Q90 38 98 54Z" fill={n ? '#FFE39A' : '#EEF1FA'} {...line} />
        {n > 0 && <><Circle cx={36} cy={49} r={6} fill="#E8552D" {...line} strokeWidth={2.2} /><Path d="M52 51Q58 41 68 47Q63 54 52 51Z" fill="#2FA866" {...line} strokeWidth={2.2} /></>}
        <Path d="M38 104H74V111H38Z" fill={n ? '#1F4FCC' : PALE} {...line} />
        <Path d="M6 54H106C106 84 88 105 70 105H42C24 105 6 84 6 54Z" fill={n ? '#2F6BFF' : PALE} {...line} strokeWidth={3.4} />
      </Svg>
      <Count n={n} size={size} at={0.67} color={n ? '#FFFFFF' : INK} />
    </View>
  )
}

const Count = ({ n, size, at, color }: { n: number; size: number; /** How far down its middle is. */ at: number; color: string }) => {
  const font = size * (n > 9 ? 0.25 : 0.31)
  return <T kind="big" color={color} maxFontSizeMultiplier={1} style={{ position: 'absolute', left: 0, right: 0, top: size * at - font * 0.7, textAlign: 'center', fontSize: font, lineHeight: font * 1.4 }}>{n}</T>
}

/** One of the two at the top of the journey: a name, a picture with its number, and what it counts. */
function Tile({ title, unit, note, hot, label, color, onPress, children }: { title: string; unit: string; note: string; /** The note is something to do soon. */ hot?: boolean; label: string; color: string; onPress: () => void; children: ReactNode }) {
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={s.tile}>
      <View style={s.top}>
        <T kind="bold" numberOfLines={1} style={{ flex: 1, fontSize: 16 }}>{title}</T>
        <CaretRightIcon size={17} color={c.soft} weight="bold" />
      </View>
      {children}
      <T kind="title" color={color} style={{ fontSize: 20, lineHeight: 28 }}>{unit}</T>
      <T kind={hot ? 'bold' : 'small'} color={hot ? c.danger : c.soft} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 18, minHeight: 18, textAlign: 'center' }}>{note}</T>
    </Press>
  )
}

export function StreakTile({ history, onPress }: { history: Eaten[]; onPress: () => void }) {
  const { t } = useStore()
  const { weeks, due, last } = streak(history, Date.now())
  // Monday to Sunday, today counted.
  const days = 7 - ((new Date().getDay() + 6) % 7)
  const note = !weeks ? t('Ăn một bữa là có', 'Share a meal to start')
    : !due ? t('Tuần này xong rồi', 'This week is done')
    : last ? (days === 1 ? t('Hôm nay là hạn cuối', 'Last day to keep it') : t(`Còn ${days} ngày giữ chuỗi`, `${days} days to keep it`))
    : t('Tuần này chưa ăn', 'No meal yet this week')
  return <Tile note={note} hot={last} title={t('Chuỗi', 'Streak')} unit={t('tuần', weeks === 1 ? 'week' : 'weeks')} label={t(`Chuỗi ${weeks} tuần. ${note}. Xem lịch`, `${weeks}-week streak. ${note}. See the calendar`)} color={weeks ? FIRE : c.soft} onPress={onPress}><Flame n={weeks} size={104} /></Tile>
}

export function MonthTile({ history, onPress }: { history: Eaten[]; onPress: () => void }) {
  const { t } = useStore()
  const today = new Date()
  const { meals, newDishes: fresh } = recap(history, spanOf('month', today.getFullYear(), today.getMonth()))
  const newDishes = fresh.length
  return <Tile note={newDishes ? t(`${newDishes} món mới`, newDishes === 1 ? '1 new dish' : `${newDishes} new dishes`) : ''} title={t('Tháng này', 'This month')} unit={t('bữa', meals === 1 ? 'meal' : 'meals')} label={t(`${meals} bữa tháng này. Xem các tháng và năm trước`, `${meals} ${meals === 1 ? 'meal' : 'meals'} this month. See past months and years`)} color={meals ? c.link : c.soft} onPress={onPress}><Bowl n={meals} size={104} /></Tile>
}

/** The streak on a calendar: what you ate on which day, and down the side the weeks it runs through. */
export function StreakSheet({ open, history, onClose }: { open: boolean; history: Eaten[]; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose}>{open && <Calendar history={history} />}</Sheet>
}

function Calendar({ history }: { history: Eaten[] }) {
  const { t } = useStore()
  const [today] = useState(() => new Date())
  const [at, setAt] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const first = new Date(Math.min(today.getTime(), ...history.map((e) => e.at)))
  const month = (by: number) => new Date(at.getFullYear(), at.getMonth() + by, 1)
  const canBack = at > first
  const canNext = month(1) <= today
  const { weeks } = streak(history, today.getTime())
  const run = streakRun(history, today.getTime())
  const eaten = new Map([...history].reverse().map((e) => [new Date(e.at).toDateString(), e]))
  const full = new Set(history.map((e) => weekOf(e.at)))
  const lead = (at.getDay() + 6) % 7
  const days = new Date(at.getFullYear(), at.getMonth() + 1, 0).getDate()
  const rows = Array.from({ length: Math.ceil((lead + days) / 7) }, (_, r) => Array.from({ length: 7 }, (_, d) => new Date(at.getFullYear(), at.getMonth(), r * 7 + d - lead + 1)))
  const meals = recap(history, spanOf('month', at.getFullYear(), at.getMonth())).meals
  return (
    <View style={{ gap: 16 }}>
      <View style={s.top}>
        <Round label={t('Tháng trước', 'Previous month')} onPress={() => setAt(month(-1))} disabled={!canBack} style={!canBack && { opacity: 0.3 }}><CaretLeftIcon size={20} color={c.ink} weight="bold" /></Round>
        <T kind="title" accessibilityRole="header" accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center', fontSize: 17.5, lineHeight: 28 }}>{t(`Tháng ${at.getMonth() + 1}, ${at.getFullYear()}`, `${MONTHS[at.getMonth()]} ${at.getFullYear()}`)}</T>
        <Round label={t('Tháng sau', 'Next month')} onPress={() => setAt(month(1))} disabled={!canNext} style={!canNext && { opacity: 0.3 }}><CaretRightIcon size={20} color={c.ink} weight="bold" /></Round>
      </View>
      <View style={{ flexDirection: 'row', gap: 28 }}>
        {[[t('Chuỗi của bạn', 'Your streak'), t(`${weeks} tuần`, weeks === 1 ? '1 week' : `${weeks} weeks`)], [t('Trong tháng', 'In the month'), t(`${meals} bữa`, meals === 1 ? '1 meal' : `${meals} meals`)]].map(([small, big]) => (
          <View key={small}><T kind="small" color={c.soft}>{small}</T><T kind="title" style={{ fontSize: 20, lineHeight: 28 }}>{big}</T></View>
        ))}
      </View>
      {/* Six rows tall whatever the month, so the arrows never move. */}
      <View style={{ minHeight: 30 + ROW * 6 }}>
        <View style={{ flexDirection: 'row', height: 30 }}>
          {t('T2 T3 T4 T5 T6 T7 CN', 'M T W T F S S').split(' ').map((d, i) => <View key={i} style={s.cell}><T kind="bold" color={c.soft} style={{ fontSize: 12.5 }}>{d}</T></View>)}
          <View style={s.week} />
        </View>
        {rows.map((row) => {
          const w = weekOf(row[0].getTime())
          const inRun = !!run && w >= run.first && w <= run.last
          return (
            <View key={w} style={{ flexDirection: 'row', height: ROW }}>
              {row.map((d) => {
                const e = eaten.get(d.toDateString())
                const now = d.toDateString() === today.toDateString()
                return (
                  <View key={d.getTime()} accessible accessibilityLabel={`${d.getDate()}/${d.getMonth() + 1}${e ? `, ${t(...dishName[e.dish])}` : ''}`} style={[s.cell, d.getMonth() !== at.getMonth() && { opacity: 0.35 }]}>
                    <View style={[s.day, !!e && { backgroundColor: '#FFE39A' }, now && { borderColor: c.ink }]}>
                      {e ? <Pic art={dishArt[e.dish]} size={27} still /> : <T kind={now ? 'bold' : undefined} color={d > today ? c.soft : c.ink} style={{ fontSize: 14, lineHeight: 20 }}>{d.getDate()}</T>}
                    </View>
                  </View>
                )
              })}
              <View style={s.week}>
                {inRun && <View style={[s.band, w === run.first && { top: 3, borderTopLeftRadius: 17, borderTopRightRadius: 17 }, w === run.last && { bottom: 3, borderBottomLeftRadius: 17, borderBottomRightRadius: 17 }]} />}
                {inRun && w === run.last ? <Flame n={weeks} size={34} /> : (
                  <View style={[s.tick, full.has(w) && { backgroundColor: inRun ? FIRE : c.soft, borderColor: 'transparent' }]}>{full.has(w) && <CheckIcon size={12} color="#FFFFFF" weight="bold" />}</View>
                )}
              </View>
            </View>
          )
        })}
      </View>
      <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Nghỉ một tuần vẫn giữ chuỗi.', 'One quiet week won’t break it.')}</T>
    </View>
  )
}

const ROW = 44

const s = sheet(() => ({
  tile: { flex: 1, alignItems: 'center', gap: 6, backgroundColor: c.white, borderRadius: 16, padding: 16, paddingBottom: 12 },
  top: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 8 },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  week: { width: 40, marginLeft: 6, alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', top: 0, bottom: 0, left: 3, right: 3, backgroundColor: '#FFD3C4' },
  tick: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
}))
