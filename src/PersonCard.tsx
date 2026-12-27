import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { dishes, foodLevel, stickers } from '../shared/core'
import type { Person } from '../shared/core'
import { alwaysThere } from '../shared/badges'
import { dishArt, mascotArt, stickerArt } from './art'
import { badgeLook } from './badges'
import { BriefcaseIcon, CakeIcon, ChatsCircleIcon, HouseIcon, SealCheckIcon, SparkleIcon, TranslateIcon } from './icons'
import { useStore } from './store'
import { Face, pinTier, wornBy } from './Face'
import { Medal, metal } from './Medal'
import { Stagger } from './motion'
import { Stool } from './TableArt'
import { c, sheet } from './theme'
import { Pic, T } from './ui'
import { gen } from './when'
import { dietName, dishName, drinkName, languageName, milestone, pairs, prompts, signName, spiceName, stickerName, talkName } from './words'

/** Turned up to this share of their meals, or null before the first one. */
export const showUp = (p: Person) => (p.meals + p.absent ? Math.round((p.meals / (p.meals + p.absent)) * 100) : null)

/** Three or more meals, always there, never pulled out late: the record guests look for in a host. */
export const reliable = (p: Person) => p.meals >= 3 && p.absent === 0 && p.lateCancels === 0

/** Everything a host gets to see before saying yes, laid out like a dating profile: a big hero, the basics in one strip, then prompts. */
export function PersonCard({ person: p }: { person: Person }) {
  const { t, lang, me } = useStore()
  const got = stickers.filter((x) => p.stickers[x])
  const title = milestone(p.meals)
  const level = foodLevel(p.tasted)
  const worn = wornBy(p)
  // On someone else, only the picks you share. On your own card, all of yours.
  const other = !!me && me.id !== p.id
  const shared = (p.picks ?? []).filter((x) => !other || me.picks?.some((y) => y.q === x.q && y.a === x.a))
  const rate = showUp(p)
  const basics: [ReactNode, string][] = [
    [<CakeIcon key="c" size={20} color={c.ink} weight="bold" />, lang === 'vi' ? gen(p.birthYear, lang) : `Born ${p.birthYear}`],
    ...(p.work ? [[<BriefcaseIcon key="w" size={20} color={c.ink} weight="bold" />, p.work] as [ReactNode, string]] : []),
    ...(p.languages.length ? [[<TranslateIcon key="l" size={20} color={c.ink} weight="bold" />, p.languages.map((l) => t(...languageName[l])).join(', ')] as [ReactNode, string]] : []),
    ...(p.home ? [[<HouseIcon key="h" size={20} color={c.ink} weight="bold" />, p.home] as [ReactNode, string]] : []),
    [<ChatsCircleIcon key="t" size={20} color={c.ink} weight="bold" />, t(...talkName[p.talk])],
    ...(p.spice ? [['🌶', t(...spiceName[p.spice])] as [ReactNode, string]] : []),
    ...(p.drinks ? [['🍻', t(...drinkName[p.drinks])] as [ReactNode, string]] : []),
    ...(p.sign ? [[<SparkleIcon key="z" size={20} color={c.ink} weight="bold" />, t(...signName[p.sign])] as [ReactNode, string]] : []),
    ...(p.mbti ? [['🧠', p.mbti] as [ReactNode, string]] : []),
  ]
  return (
    <Stagger style={{ gap: 12 }}>
      <View style={[s.hero, { backgroundColor: `${c.stool[p.color]}47` }]}>
        <View style={[s.seat, worn && { top: 34 }]}>
          {!worn && level === 3 && <View style={[s.ring, { borderColor: metal[3] }]} />}
          {worn ? <Face person={p} size={158} live /> : <Stool size={150} color={p.color} />}
          {!worn && <Pic art={mascotArt[p.mascot]} size={118} style={{ position: 'absolute', top: 12 }} />}
        </View>
        <View style={s.plate}>
          <T kind="big" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 34, lineHeight: 46 }}>{p.name}</T>
          {p.username ? <T kind="bold" color={c.soft}>@{p.username}</T> : null}
          {worn && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -4 }}><Medal id={worn.id} tier={worn.tier} size={28} /><T kind="bold">{t(...badgeLook[worn.id].name)}</T></View>}
          {!worn && (title || level === 3) && <T kind="bold">{[title && t(...title), level === 3 && t(`Đủ ${dishes.length} món`, `All ${dishes.length} dishes`)].filter(Boolean).join(' · ')}</T>}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.basics} contentContainerStyle={s.basicsRow}>
        {basics.map(([icon, text], i) => (
          <Fragment key={i}>
            {i > 0 && <View style={s.rule} />}
            <View style={s.basic}>{typeof icon === 'string' ? <T style={{ fontSize: 17 }}>{icon}</T> : icon}<T kind="bold" style={{ fontSize: 15 }}>{text}</T></View>
          </Fragment>
        ))}
      </ScrollView>
      <Facts person={p} rate={rate} />
      {alwaysThere(p) && <View style={s.always}><Always /></View>}
      {!!p.pins?.length && (
        <View style={s.prompt}>
          <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{t('Huy hiệu', 'Badges')}</T>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {p.pins.map((pin) => (
              <View key={pin.id} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
                <Medal id={pin.id} tier={pinTier(pin)} size={88} live />
                <T kind="bold" style={{ textAlign: 'center', fontSize: 14 }}>{t(...badgeLook[pin.id].name)}</T>
              </View>
            ))}
          </View>
        </View>
      )}
      {shared.length > 0 && (
        <View style={s.prompt}>
          <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{other ? t('Hai bạn giống nhau', 'You both picked') : t('Chọn một', 'This or that')}</T>
          <View style={s.wrap}>
            {shared.map((x) => (
              <View key={x.q} style={[s.pick, other && s.pickBoth]}>
                <T kind="bold" color={other ? c.white : c.ink} style={{ fontSize: 14 }}>{t(...pairs[x.q][x.a])}</T>
              </View>
            ))}
          </View>
        </View>
      )}
      {p.prompts.map((x) => <Prompt key={x.q} q={t(...prompts[x.q])} a={x.a} />)}
      {p.signature && (
        <View style={[s.prompt, s.dish]}>
          <View style={[s.signature, { backgroundColor: c.ground[p.signature] }]}><Pic art={dishArt[p.signature]} size={42} /></View>
          <View style={{ flex: 1 }}>
            <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{t('Món tủ', 'Signature dish')}</T>
            <T kind="title" style={{ fontSize: 22, lineHeight: 32 }}>{t(...dishName[p.signature])}</T>
          </View>
        </View>
      )}
      {p.foods.length > 0 && (
        <View style={s.prompt}>
          <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{t('Ăn hoài không chán', 'Could eat every day')}</T>
          <View style={s.wrap}>{p.foods.map((f) => <Pic key={f} art={dishArt[f]} size={46} />)}</View>
          {p.diets.length > 0 && <T color={c.soft}>{p.diets.map((d) => t(...dietName[d])).join(', ')}</T>}
        </View>
      )}
      {got.length > 0 && (
        <View style={s.prompt}>
          <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{t('Sticker cả bàn tặng', 'Stickers from tables')}</T>
          <View style={s.wrap}>
            {got.map((x) => (
              <View key={x} style={s.sticker}>
                <Pic art={stickerArt[x]} size={34} />
                <T kind="bold" style={{ fontSize: 14 }}>{`${t(...stickerName[x])} ×${p.stickers[x]}`}</T>
              </View>
            ))}
          </View>
        </View>
      )}
    </Stagger>
  )
}

/** One question and its answer, set big, the way the best dating profiles read. */
const Prompt = ({ q, a }: { q: string; a: string }) => (
  <View style={s.prompt}>
    <T kind="bold" color={c.soft} style={{ fontSize: 15 }}>{q}</T>
    <T kind="title" style={{ fontSize: 25, lineHeight: 36 }}>{a}</T>
  </View>
)

/** Meals, turning up, and giving up seats late: the numbers a host checks first. */
function Facts({ person: p, rate }: { person: Person; rate: number | null }) {
  const { t } = useStore()
  return (
    <View style={s.facts}>
      <Fact big={String(p.meals)} small={t('bữa đã ăn', p.meals === 1 ? 'meal eaten' : 'meals eaten')} />
      <Fact big={rate === null ? t('Mới', 'New') : `${rate}%`} small={t('có mặt đúng hẹn', 'showed up')} warn={rate !== null && rate < 85} />
      <Fact big={String(p.lateCancels)} small={t('lần huỷ sát giờ', 'late cancels')} warn={p.lateCancels > 1} />
    </View>
  )
}
const Fact = ({ big, small, warn }: { big: string; small: string; warn?: boolean }) => (
  <View style={s.fact}>
    <T kind="title" color={warn ? c.danger : c.ink} style={{ fontSize: 22, lineHeight: 30 }}>{big}</T>
    <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{small}</T>
  </View>
)

/** The perk of the "Always there" badge: hosts see it next to a request. */
function Always() {
  const { t } = useStore()
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <SealCheckIcon size={17} color={c.good} weight="fill" />
      <T kind="bold" color={c.good} style={{ fontSize: 13.5 }}>{t('Luôn có mặt', 'Always shows up')}</T>
    </View>
  )
}

/** One line on someone, for lists: enough to decide whether to look closer. */
export function PersonGlance({ person: p, note, asking, onPress }: { person: Person; note?: string; /** They're asking for a stool, so say if they always turn up. */ asking?: boolean; onPress?: () => void }) {
  const { t, lang, me } = useStore()
  const both = me && me.id !== p.id ? p.foods.filter((f) => me.foods.includes(f)).slice(0, 2) : []
  const rate = showUp(p)
  const top = stickers.filter((x) => p.stickers[x]).sort((a, b) => (p.stickers[b] ?? 0) - (p.stickers[a] ?? 0))[0]
  const facts = [
    gen(p.birthYear, lang),
    p.languages.map((l) => l.toUpperCase()).join('/'),
    rate === null ? t('mới', 'new') : t(`${p.meals} bữa · ${rate}% có mặt`, `${p.meals} ${p.meals === 1 ? 'meal' : 'meals'} · ${rate}% showed up`),
  ].filter(Boolean)
  const inside = (
    <>
      <Face person={p} size={wornBy(p) ? 64 : 54} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T kind="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</T>
          {p.username ? <T kind="small" color={c.soft} numberOfLines={1} style={{ flexShrink: 2 }}>@{p.username}</T> : null}
          {top && <Pic art={stickerArt[top]} size={20} />}
        </View>
        <T kind="small" color={rate !== null && rate < 85 ? c.danger : c.soft} numberOfLines={1}>{facts.join(' · ')}</T>
        {asking && alwaysThere(p) && <Always />}
        {both.length > 0 && <T kind="small" color={c.good} numberOfLines={1}>{t(`Cùng mê ${both.map((f) => dishName[f][0].toLowerCase()).join(', ')}`, `You both love ${both.map((f) => dishName[f][1].toLowerCase()).join(', ')}`)}</T>}
        {note ? <T numberOfLines={3}>{note}</T> : p.prompts[0] && <T kind="small" numberOfLines={2}>{`${t(...prompts[p.prompts[0].q])}: ${p.prompts[0].a}`}</T>}
      </View>
    </>
  )
  // Only a glance that opens something is a button.
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t(`Xem hồ sơ ${p.name}`, `See ${p.name}’s profile`)} style={s.glance}>{inside}</Pressable>
  ) : (
    <View style={s.glance}>{inside}</View>
  )
}

const s = sheet(() => ({
  hero: { height: 300, borderRadius: 30, overflow: 'hidden', justifyContent: 'flex-end', padding: 14 },
  seat: { position: 'absolute', top: 26, left: 0, right: 0, alignItems: 'center' },
  ring: { position: 'absolute', top: -14, width: 168, height: 168, borderRadius: 52, borderWidth: 7 },
  signature: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  always: { backgroundColor: c.goodFill, borderRadius: 18, paddingVertical: 10, alignItems: 'center' },
  dish: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  plate: { backgroundColor: c.white, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 8, alignSelf: 'flex-start', maxWidth: '100%' },
  basics: { flexGrow: 0, backgroundColor: c.white, borderRadius: 22 },
  basicsRow: { alignItems: 'center', paddingHorizontal: 16, minHeight: 56 },
  basic: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  rule: { width: 1.5, height: 24, backgroundColor: c.line, marginHorizontal: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  prompt: { backgroundColor: c.white, borderRadius: 26, padding: 22, gap: 10 },
  pick: { backgroundColor: c.well, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  pickBoth: { backgroundColor: c.ink },
  sticker: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.well, borderRadius: 14, paddingVertical: 5, paddingLeft: 7, paddingRight: 12 },
  facts: { flexDirection: 'row', gap: 8 },
  fact: { flex: 1, backgroundColor: c.white, borderRadius: 22, paddingVertical: 10, paddingHorizontal: 6, alignItems: 'center' },
  glance: { flexDirection: 'row', alignItems: 'center', gap: 12 },
}))
