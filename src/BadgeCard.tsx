import { Pressable, View } from 'react-native'
import { badgeLook, nextUps, recap, spanOf, tierOf } from './badges'
import { FrameLook, Perk } from './BadgeBoard'
import { CaretRightIcon } from './icons'
import { Medal } from './Medal'
import { useBadges } from './newBadges'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'
import { plural } from './words'

const SHOWN = 5

/** Your badges in short, for your profile: the ones you wear, then your best, then what's closest. A way in to the journey page. */
export function BadgeCard({ onPress }: { onPress: () => void }) {
  const { t, me } = useStore()
  const { all, fresh } = useBadges()
  if (!all.length) return null
  const tier = (b: (typeof all)[number]) => tierOf(b.level, b.levels.length)
  const pins = (me?.pins ?? []).map((p) => p.id)
  const place = (b: (typeof all)[number]) => (pins.includes(b.id) ? pins.indexOf(b.id) : pins.length)
  const earned = all.filter((b) => b.level > 0).sort((a, b) => place(a) - place(b) || tier(b) - tier(a))
  const row = [...earned, ...nextUps(all, SHOWN).filter((b) => !b.level)].slice(0, SHOWN)
  const next = nextUps(all, 1)[0]
  const goal = next?.levels[next.level]
  const today = new Date()
  const month = me ? recap(me.passport.history, spanOf('month', today.getFullYear(), today.getMonth())).meals : 0
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t(`Huy hiệu, ${earned.length}/${all.length}. Xem hành trình của bạn`, `Badges, ${earned.length} of ${all.length}. See your journey`)} style={({ pressed }) => [s.box, pressed && { opacity: 0.85 }]}>
      <View style={s.line}>
        <T kind="title" style={{ flex: 1, fontSize: 20, lineHeight: 30 }}>{t('Huy hiệu', 'Badges')}</T>
        <T kind="bold" color={c.soft}>{`${earned.length}/${all.length}`}</T>
      </View>
      {fresh.length > 0 && <View style={s.new}><Medal id={fresh[0].id} tier={1} size={30} /><T kind="bold" color="#101A3A" style={{ flexShrink: 1, fontSize: 14 }}>{`${t('Huy hiệu mới', 'New badge')}: ${t(...fresh[0].name)}${fresh.length > 1 ? ` +${fresh.length - 1}` : ''}`}</T></View>}
      <View style={s.row}>{row.map((b) => <Medal key={b.id} id={b.id} tier={tier(b)} size={70} />)}</View>
      {next && goal !== undefined && (
        <View style={[s.line, { gap: 24, paddingLeft: 10, paddingVertical: 8 }]}>
          <FrameLook badge={next} level={next.level + 1} size={76} />
          <View style={{ flex: 1, gap: 6 }}>
            <View style={s.line}>
              <T kind="bold" style={{ flex: 1 }}>{`${t(...next.name)}: ${t(...next.how(goal))}`}</T>
              {goal > 1 && <T kind="small" color={c.soft}>{`${next.have}/${goal}`}</T>}
            </View>
            {/* A bar only says something when there's more than one step. */}
            {goal > 1 && <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, (next.have / goal) * 100)}%`, backgroundColor: badgeLook[next.id].to }]} /></View>}
            {next.perks[next.level + 1] && <Perk words={next.perks[next.level + 1]!} on={false} />}
          </View>
        </View>
      )}
      {me && (
        <View style={s.journey}>
          <T kind="small" color={c.soft} style={{ flex: 1 }}>{t(`${month} bữa tháng này`, `${plural(month, 'meal')} this month`)}</T>
          <T kind="bold" style={{ fontSize: 14.5 }}>{t('Xem hành trình', 'See your journey')}</T>
          <CaretRightIcon size={14} color={c.ink} weight="bold" />
        </View>
      )}
    </Pressable>
  )
}

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 16, padding: 18, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  new: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFC21A', borderRadius: 17, paddingLeft: 8, paddingRight: 14, paddingVertical: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -6 },
  journey: { flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: 1.5, borderTopColor: c.line, paddingTop: 12 },
  track: { height: 10, borderRadius: 5, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
}))
