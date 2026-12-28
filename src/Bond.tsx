import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import type { Color, Dish, Person } from '../shared/core'
import { INK, box } from './badgeArt'
import { bondStickers } from './bondArt'
import { Cover } from './Cover'
import { Face } from './Face'
import { foodStickers } from './foodArt'
import { BONDS, bondName } from './friendship'
import type { Bond } from './friendship'
import { CaretRightIcon } from './icons'
import { Decal, tilt } from './Medal'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'
import { day, when } from './when'
import { dishName } from './words'

/** As many plates as fit on the table. */
const PLATES = 5
const WIDE = 326

/** One long table for two, in the ward you go to most, laid with what you've really eaten together. It fills up as you go. */
export function BondTable({ people, names, area, color, dishes }: { people: [Person, Person]; names: [string, string]; area: string; color: Color; dishes: Dish[] }) {
  const laid = dishes.slice(0, PLATES)
  const plate = laid.length > 4 ? 56 : 62
  return (
    <View style={s.scene}>
      <Cover area={area} color={color} zoom={0.86} foot={58} mark={0.5} />
      <View style={s.pair}>{people.map((p) => <Face key={p.id} person={p} size={118} live />)}</View>
      <View style={s.table}>
        <Svg width={WIDE} height={118} viewBox="0 0 326 118">
          <Path d="M46 70L38 113M280 70L288 113M52 96H274" stroke={INK} strokeWidth={11} strokeLinecap="round" /><Path d="M46 70L38 113M280 70L288 113M52 96H274" stroke="#A9B5D3" strokeWidth={5.6} strokeLinecap="round" />
          <Path d="M24 3H302L323 58H3Z" fill="#E3E9F6" stroke={INK} strokeWidth={2.8} strokeLinejoin="round" /><Path d={box(2, 57, 322, 14, 3)} fill="#B9C6E0" stroke={INK} strokeWidth={2.8} />
          <Path d="M34 10H112" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
        </Svg>
        {/* Before the first meal counts, two iced teas are waiting. */}
        <View style={s.plates}>
          {laid.length ? laid.map((d, i) => <View key={d} style={{ transform: [{ rotate: tilt(i) }] }}><Decal of={foodStickers[d]} tier={1} size={plate} /></View>) : <Decal of={bondStickers[0]} tier={1} size={72} />}
        </View>
        {/* Whose side is whose: two friends can pick the same animal. */}
        <View style={s.cards}>
          {names.map((x, i) => <View key={i} style={s.half}><View style={s.name}><T kind="bold" color={INK} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 18 }}>{x}</T></View></View>)}
        </View>
      </View>
    </View>
  )
}

/** The four steps of a friendship, each with more on the table than the last. Where you are now is in yellow; what's ahead is only its shape. */
export function BondSteps({ level }: { level: number }) {
  const { t } = useStore()
  return (
    <View style={{ flexDirection: 'row' }}>
      {bondName.map((name, i) => {
        const now = i === level - 1
        return (
          <View key={name[0]} accessible accessibilityState={{ selected: now }} accessibilityLabel={`${t(...name)}, ${t(`${BONDS[i]} bữa`, `${BONDS[i]} ${BONDS[i] === 1 ? 'meal' : 'meals'}`)}`} style={s.step}>
            <View style={{ height: 76, justifyContent: 'center' }}><Decal of={bondStickers[i]} tier={i < level ? 1 : 0} blank={i >= level} size={now ? 76 : 58} live={now} /></View>
            {/* Room for two lines, so nothing moves between languages. */}
            <View style={{ height: 40, justifyContent: 'center' }}>
              <View style={now && s.now}><T kind="bold" color={now ? INK : c.soft} numberOfLines={2} maxFontSizeMultiplier={1.1} style={{ fontSize: 12.5, lineHeight: 17, textAlign: 'center' }}>{t(...name)}</T></View>
            </View>
          </View>
        )
      })}
    </View>
  )
}

const ROW = 86
/** Every meal together as stops on one street, the next one at the top and the first at the end. To begin with it's the latest two and the ones that brought you closer. */
export function BondTrail({ bond: b, onNext }: { bond: Bond; onNext: (id: string) => void }) {
  const { t, lang } = useStore()
  const [every, setEvery] = useState(false)
  const n = b.meals.length
  // Counting from the first meal: the 1st, 3rd, 6th and 10th each took you a step further.
  const stepOf = (i: number) => (BONDS as readonly number[]).indexOf(n - i)
  const all = b.meals.map((e, i) => ({ e, step: stepOf(i) }))
  const few = all.filter((x, i) => i < 2 || x.step >= 0)
  const hidden = n - few.length
  // Opening up a single meal isn't worth a tap.
  const tuck = hidden > 1
  const shown = every || !tuck ? all : few
  const stops = (b.next ? 1 : 0) + shown.length
  // The street sways from side to side past every stop.
  const x = (i: number) => (i % 2 ? 62 : 34)
  const y = (i: number) => i * ROW + ROW / 2
  const road = Array.from({ length: stops }, (_, i) => (i ? `C${x(i - 1)} ${y(i - 1) + ROW / 2} ${x(i)} ${y(i) - ROW / 2} ${x(i)} ${y(i)}` : `M${x(0)} ${y(0)}`)).join('')
  const place = (i: number) => ({ paddingLeft: x(i) - 30 })
  return (
    <View>
      <Svg width={100} height={stops * ROW} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Path d={road} fill="none" stroke={c.line} strokeWidth={14} strokeLinecap="round" /><Path d={road} fill="none" stroke={c.white} strokeWidth={2.4} strokeLinecap="round" strokeDasharray="7 9" />
      </Svg>
      {b.next && (
        <Pressable onPress={() => onNext(b.next!.id)} accessibilityRole="button" style={({ pressed }) => [s.stop, place(0), pressed && { opacity: 0.8 }]}>
          <Decal of={foodStickers[b.next.dish]} tier={1} size={60} live />
          <View style={s.next}>
            <View style={{ flex: 1 }}>
              <T kind="bold" color={INK} numberOfLines={1} style={{ fontSize: 12.5, lineHeight: 17 }}>{t('Bữa tiếp theo', 'Your next meal')}</T>
              <T kind="bold" color={INK} numberOfLines={1}>{b.next.title}</T>
              <T kind="small" color={INK} numberOfLines={1}>{when(b.next.at, lang)}</T>
            </View>
            <CaretRightIcon size={16} color={INK} weight="bold" />
          </View>
        </Pressable>
      )}
      {shown.map(({ e, step }, i) => (
        <View key={e.id} style={[s.stop, place(b.next ? i + 1 : i)]}>
          <View style={{ transform: [{ rotate: tilt(i) }] }}><Decal of={foodStickers[e.dish]} tier={1} size={60} /></View>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            {step >= 0 && <View style={s.tag}><T kind="bold" color={INK} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 17 }}>{step ? t(`Thành “${bondName[step][0]}”`, `Became “${bondName[step][1]}”`) : t('Bữa đầu tiên', 'Where it began')}</T></View>}
            <T kind="bold" numberOfLines={1}>{e.place || t(...dishName[e.dish])}</T>
            <T kind="small" color={c.soft} numberOfLines={1}>{`${day(e.at, lang)} · ${e.area}`}</T>
          </View>
        </View>
      ))}
      {tuck && <Pressable onPress={() => setEvery(!every)} accessibilityRole="button" style={({ pressed }) => [s.less, pressed && { opacity: 0.6 }]}><T kind="bold">{every ? t('Thu gọn', 'Show less') : t(`Xem cả ${n} bữa`, `See all ${n} meals`)}</T></Pressable>}
    </View>
  )
}

const s = sheet(() => ({
  scene: { height: 272, overflow: 'hidden', borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  pair: { position: 'absolute', left: 0, right: 0, bottom: 116, flexDirection: 'row', justifyContent: 'center', gap: 40 },
  table: { position: 'absolute', bottom: 8, width: WIDE, height: 118, alignSelf: 'center' },
  plates: { position: 'absolute', left: 12, right: 12, bottom: 63, flexDirection: 'row', justifyContent: 'center' },
  cards: { position: 'absolute', left: 0, right: 0, top: 55, flexDirection: 'row' },
  half: { flex: 1, alignItems: 'center' },
  name: { maxWidth: 140, backgroundColor: '#FFFFFF', borderWidth: 2.2, borderColor: INK, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 2 },
  step: { flex: 1, alignItems: 'center', gap: 4 },
  now: { backgroundColor: '#FFD65C', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  stop: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 12 },
  next: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFD65C', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12 },
  tag: { backgroundColor: '#FFD65C', borderRadius: 9, paddingHorizontal: 8, paddingVertical: 1, marginBottom: 2, maxWidth: '100%' },
  less: { minHeight: 46, marginTop: 6, borderRadius: 14, backgroundColor: c.well, alignItems: 'center', justifyContent: 'center' },
}))
