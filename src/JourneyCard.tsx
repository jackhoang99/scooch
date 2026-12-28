import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { areas } from '../shared/places'
import { streak } from './badges'
import { Decal, Medal } from './Medal'
import { CaretRightIcon } from './icons'
import { stickers } from './badgeArt'
import { useBadges } from './newBadges'
import { useStore } from './store'
import { Flame } from './Streak'
import { c, sheet } from './theme'
import { T } from './ui'
import { anywhere } from './wardArt'

/** The way in to your journey: three numbers, and a badge you've just earned. */
export function JourneyCard({ onPress }: { onPress: () => void }) {
  const { t, me } = useStore()
  const { all, fresh } = useBadges()
  if (!me) return null
  const h = me.passport.history
  const { weeks } = streak(h, Date.now())
  const earned = all.filter((b) => b.level > 0).length
  const here = areas[me.city] as readonly string[]
  const been = here.filter((a) => h.some((e) => e.area === a)).length
  const facts: { key: string; art: ReactNode; n: string; text: string }[] = [
    { key: 'weeks', art: <Flame n={weeks} size={44} bare />, n: `${weeks}`, text: t('tuần', weeks === 1 ? 'week' : 'weeks') },
    { key: 'badges', art: <Decal of={stickers.stickers} tier={1} size={48} />, n: `${earned}/${all.length}`, text: t('huy hiệu', 'badges') },
    { key: 'wards', art: <Decal of={anywhere} tier={1} size={48} />, n: `${been}/${here.length}`, text: t('phường', 'wards') },
  ]
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${t('Hành trình của bạn', 'Your journey')}: ${facts.map((x) => `${x.n} ${x.text}`).join(', ')}`} style={({ pressed }) => [s.box, pressed && { opacity: 0.8 }]}>
      <View style={s.line}>
        <T kind="title" style={{ flex: 1, fontSize: 20, lineHeight: 30 }}>{t('Hành trình', 'Journey')}</T>
        <CaretRightIcon size={17} color={c.soft} weight="bold" />
      </View>
      {fresh.length > 0 && <View style={s.new}><Medal id={fresh[0].id} tier={1} size={30} /><T kind="bold" color="#101A3A" style={{ flexShrink: 1, fontSize: 14 }}>{`${t('Huy hiệu mới', 'New badge')}: ${t(...fresh[0].name)}${fresh.length > 1 ? ` +${fresh.length - 1}` : ''}`}</T></View>}
      <View style={{ flexDirection: 'row' }}>
        {facts.map((x) => (
          <View key={x.key} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ height: 50, justifyContent: 'center' }}>{x.art}</View>
            <T kind="title" style={{ fontSize: 18, lineHeight: 26 }}>{x.n}</T>
            <T kind="small" color={c.soft} style={{ fontSize: 12.5, lineHeight: 16 }}>{x.text}</T>
          </View>
        ))}
      </View>
    </Pressable>
  )
}

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 16, padding: 18, gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  new: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFC21A', borderRadius: 17, paddingLeft: 8, paddingRight: 14, paddingVertical: 2 },
}))
