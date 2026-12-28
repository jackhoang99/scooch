import { Fragment, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import { badgeGoals, badgeIds } from '../shared/badges'
import type { BadgeId, Pin } from '../shared/badges'
import type { Person } from '../shared/core'
import { badgeLook, badges, factsOf } from './badges'
import { pinTier } from './Face'
import { Medal } from './Medal'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

/** The badges someone chose to show, three at most, and the rest of what they've earned behind "See all". Tap one for how it's earned, and how close you are to it. */
export function BadgesEarned({ person: p }: { person: Person }) {
  const { t } = useStore()
  const [open, setOpen] = useState<BadgeId | null>(null)
  const [all, setAll] = useState(false)
  const pins = p.pins ?? []
  if (!pins.length) return null
  const list = [...pins, ...(p.earned ?? []).filter((x) => !pins.some((y) => y.id === x.id))]
  const shown = all ? list : pins
  const rows = Array.from({ length: Math.ceil(shown.length / 3) }, (_, i) => shown.slice(i * 3, i * 3 + 3))
  return (
    <View style={s.box}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <T kind="title" accessibilityRole="header">{t('Huy hiệu đã có', 'Badges earned')}</T>
        <T kind="bold" color={c.soft}>{`${list.length}/${badgeIds.length}`}</T>
      </View>
      {rows.map((row) => {
        const about = row.find((x) => x.id === open)
        return (
          <Fragment key={row[0].id}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {row.map((pin) => {
                const on = pin.id === open
                return (
                  <Pressable
                    key={pin.id}
                    onPress={() => setOpen(on ? null : pin.id)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: on }}
                    accessibilityLabel={t(...badgeLook[pin.id].name)}
                    style={({ pressed }) => [s.badge, on && { backgroundColor: c.well }, pressed && { transform: [{ scale: 0.95 }] }]}
                  >
                    <Medal id={pin.id} tier={pinTier(pin)} size={84} live />
                    <T kind="bold" style={{ textAlign: 'center', fontSize: 14 }}>{t(...badgeLook[pin.id].name)}</T>
                  </Pressable>
                )
              })}
              {/* Kept in line with the rows above. */}
              {rows.length > 1 && Array.from({ length: 3 - row.length }, (_, i) => <View key={i} style={s.badge} />)}
            </View>
            {about && <About pin={about} person={p} />}
          </Fragment>
        )
      })}
      {list.length > pins.length && (
        <Pressable onPress={() => (setAll(!all), setOpen(null))} accessibilityRole="button" accessibilityState={{ expanded: all }} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}>
          <T kind="bold">{all ? t('Thu gọn', 'Show fewer') : t(`Xem cả ${list.length} huy hiệu`, `See all ${list.length} badges`)}</T>
        </Pressable>
      )}
      {!open && <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Bấm vào huy hiệu để xem cách có được.', 'Tap a badge to see how it’s earned.')}</T>}
    </View>
  )
}

function About({ pin, person: p }: { pin: Pin; person: Person }) {
  const { t, me } = useStore()
  const mine = useMemo(() => (me ? badges(factsOf(me)).find((b) => b.id === pin.id) : undefined), [me, pin.id])
  if (!me || !mine) return null
  const other = me.id !== p.id
  const goals = badgeGoals(me.city)[pin.id]
  // What they reached, as a goal of yours. Cities differ in how many wards there are, so all of them is said in words.
  const goal = goals[Math.min(pin.level, goals.length) - 1]
  const every = pin.id === 'areas' && pin.level >= goals.length
  // Someone else's secret badge stays a secret until you've earned it too.
  const hidden = other && mine.secret && !mine.level
  const got = mine.level >= pin.level
  return (
    <View style={s.about}>
      {goals.length > 1 && <T kind="bold" color={c.soft} style={{ fontSize: 13.5 }}>{t(`Bậc ${pin.level}/${goals.length}`, `Level ${pin.level} of ${goals.length}`)}</T>}
      <T kind="bold" style={{ fontSize: 16 }}>{hidden ? t('Huy hiệu bí mật. Cứ ăn rồi biết.', 'A secret badge. Keep eating to find out.') : every ? t('Ăn ở mọi phường trong thành phố', 'Eat in every ward of the city') : t(...badgeLook[pin.id].how(goal))}</T>
      {other && !hidden && (got ? (
        <T kind="bold" color={c.good} style={{ fontSize: 14 }}>{t('Bạn cũng có rồi!', 'You have this too!')}</T>
      ) : (
        <View style={s.line}>
          <T kind="bold" style={{ fontSize: 14 }}>{t('Bạn', 'You')}</T>
          <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, (mine.have / goal) * 100)}%`, backgroundColor: badgeLook[pin.id].to }]} /></View>
          <T kind="bold" color={c.soft} style={{ fontSize: 14 }}>{`${mine.have}/${goal}`}</T>
        </View>
      ))}
    </View>
  )
}

/** The same in one line, for a glance at someone: the badge they wear by name, the others beside it. */
export function BadgeLine({ pins, bare }: { pins?: Pin[]; /** Pictures only: next to who's hosting, a guest wearing “Host” would read as a second one. */ bare?: boolean }) {
  const { t } = useStore()
  if (!pins?.length) return null
  const [worn, ...rest] = pins
  const name = t(...badgeLook[worn.id].name)
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -3 }}>
      <View accessibilityLabel={bare ? t(`Huy hiệu ${name}`, `${name} badge`) : undefined}><Medal id={worn.id} tier={pinTier(worn)} size={26} /></View>
      {!bare && <T kind="bold" numberOfLines={1} style={{ fontSize: 13.5, flexShrink: 1 }}>{name}</T>}
      {rest.map((x) => <View key={x.id} accessibilityLabel={t(...badgeLook[x.id].name)}><Medal id={x.id} tier={pinTier(x)} size={26} /></View>)}
    </View>
  )
}

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 16, padding: 22, gap: 10 },
  badge: { flex: 1, alignItems: 'center', gap: 5, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 2 },
  about: { backgroundColor: c.well, borderRadius: 18, padding: 14, gap: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
}))
