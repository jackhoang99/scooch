import { useState } from 'react'
import { View } from 'react-native'
import { BADGE_PINS } from '../shared/badges'
import type { BadgeId } from '../shared/badges'
import { tierOf } from './badges'
import type { Badge } from './badges'
import { PencilSimpleIcon, PlusIcon } from './icons'
import { Medal } from './Medal'
import { Press } from './motion'
import { useBadges } from './newBadges'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Sheet, T } from './ui'

const tier = (b: Badge) => tierOf(b.level, b.levels.length)

/** The three badges you wear, with a place for each one missing. The same on your profile and your journey; a tap changes them. Nothing before the first is earned. */
export function WornBadges({ size = 102, title }: { size?: number; /** With its name and a pencil above. */ title?: boolean }) {
  const { t, me, call } = useStore()
  const { go, busy } = useDo()
  const { all } = useBadges()
  const [picking, setPicking] = useState(false)
  const earned = all.filter((b) => b.level > 0)
  // Servers from before pins don't send any, so there's nowhere to put one.
  if (!me?.pins || !earned.length) return null
  const pins = me.pins.map((p) => p.id)
  const pinned = pins.map((id) => all.find((b) => b.id === id)).filter((b) => !!b)
  const save = (ids: BadgeId[]) => go(() => call('pins', { ids }))
  const drop = (id: BadgeId) => save(pins.filter((x) => x !== id))
  return (
    <>
      <Press onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={`${t('Đang đeo', 'Wearing')}: ${pinned.map((b) => t(...b.name)).join(', ')}`} accessibilityHint={t('Chọn huy hiệu để đeo', 'Choose badges to wear')} style={{ gap: 14 }}>
        {title && (
          <View style={s.line}>
            <T kind="bold" style={{ flex: 1 }}>{t('Đang đeo', 'Wearing')}</T>
            {/* Its tip points right, like the one on your profile. */}
            <View style={s.pen}><View style={{ transform: [{ scaleX: -1 }] }}><PencilSimpleIcon size={17} color={c.ink} weight="bold" /></View></View>
          </View>
        )}
        <View style={{ flexDirection: 'row' }}>
          {Array.from({ length: BADGE_PINS }, (_, i) => {
            const b = pinned[i]
            return (
              <View key={b?.id ?? i} style={{ flex: 1, alignItems: 'center', gap: title ? 8 : 4 }}>
                <View style={{ height: size + 2, justifyContent: 'center' }}>
                  {b ? <Medal id={b.id} tier={tier(b)} size={size} live /> : earned.length > i && <View style={[s.empty, { width: size * 0.75, height: size * 0.75, borderRadius: size * 0.22 }]}><PlusIcon size={size * 0.24} color={c.ink} weight="bold" /></View>}
                </View>
                {/* Room for two lines, so nothing moves between languages. */}
                <T kind="bold" numberOfLines={2} maxFontSizeMultiplier={1.1} style={[s.worn, !title && { fontSize: 13.5, lineHeight: 18, minHeight: 36 }]}>{b ? t(...b.name) : earned.length > i ? t('Khoe', 'Show off') : ''}</T>
              </View>
            )
          })}
        </View>
      </Press>
      <Sheet open={picking} onClose={() => setPicking(false)}>
        <T kind="title">{t('Đeo huy hiệu', 'Wear badges')}</T>
        <T color={c.soft}>{t(`Đeo tối đa ${BADGE_PINS} cái. Cái số 1 là khung của bạn.`, `Wear up to ${BADGE_PINS}. Number 1 is your frame.`)}</T>
        <View style={s.grid}>
          {earned.map((b) => {
            const i = pins.indexOf(b.id)
            const full = i < 0 && pins.length >= BADGE_PINS
            return (
              <Press key={b.id} disabled={full || busy} onPress={() => (i < 0 ? save([...pins, b.id]) : drop(b.id))} accessibilityRole="button" accessibilityState={{ selected: i >= 0, disabled: full }} accessibilityLabel={t(...b.name)} style={[s.cell, { minHeight: 0 }, i >= 0 && { borderWidth: 2, borderColor: c.ink }, full && { opacity: 0.35 }]}>
                <Medal id={b.id} tier={tier(b)} size={76} />
                <T kind="bold" style={s.name} numberOfLines={2}>{t(...b.name)}</T>
                {i >= 0 && <View style={s.spot}><T kind="bold" color={c.white} style={{ fontSize: 13, lineHeight: 18 }}>{i + 1}</T></View>}
              </Press>
            )
          })}
        </View>
        <Btn label={t('Xong', 'Done')} onPress={() => setPicking(false)} />
      </Sheet>
    </>
  )
}

const s = sheet(() => ({
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: c.soft, alignItems: 'center', justifyContent: 'center' },
  worn: { fontSize: 15, lineHeight: 20, minHeight: 40, textAlign: 'center', paddingHorizontal: 2 },
  pen: { width: 34, height: 34, borderRadius: 17, backgroundColor: c.well, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  spot: { position: 'absolute', top: 7, right: 7, width: 24, height: 24, borderRadius: 12, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' },
  cell: { flexGrow: 1, flexBasis: '30%', maxWidth: '32.4%', minHeight: 158, alignItems: 'center', gap: 4, borderRadius: 20, backgroundColor: c.well, paddingVertical: 12, paddingHorizontal: 6, overflow: 'hidden' },
  name: { textAlign: 'center', fontSize: 14, lineHeight: 19, marginTop: 2 },
}))
