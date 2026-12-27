import { Pressable, View } from 'react-native'
import type { BadgeId } from '../shared/badges'
import type { Person } from '../shared/core'
import { badgeLook, tierOf } from './badges'
import type { Badge } from './badges'
import { Face } from './Face'
import { CheckIcon, LockSimpleIcon } from './icons'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

/** The frame a badge gives now, or the first one it would give. */
export const frameOf = (b: Badge) => ({ id: b.id, tier: tierOf(Math.max(1, b.level), b.levels.length) })

/**
 * Every badge's frame, on your own mascot. Earned ones can be worn; tapping a locked one
 * tries it on above and says how to earn it.
 */
export function FramePicker({ person, all, trying, wearing, clears, onTry }: { person: Pick<Person, 'mascot' | 'color' | 'pins' | 'tasted'>; all: Badge[]; trying: BadgeId | null; wearing: BadgeId | null; /** Going without also takes other badges off your profile. */ clears: boolean; onTry: (b: Badge | null) => void }) {
  const { t } = useStore()
  const at = all.find((b) => b.id === trying)
  const goal = at?.levels[0] ?? 1
  const hidden = !!at?.secret && !at.level
  const list = [...all.filter((b) => b.level), ...all.filter((b) => !b.level)]
  return (
    <View style={{ gap: 14 }}>
      <View style={s.about} accessibilityLiveRegion="polite">
        {!at ? (
          <T kind="bold">{clears ? t('Không khung. Huy hiệu cũng sẽ gỡ khỏi hồ sơ.', 'No frame. This also takes your badges off your profile.') : t('Không khung. Chọn một cái để thử.', 'No frame. Tap one to try it on.')}</T>
        ) : (
          <>
            <T kind="bold">{hidden ? t('Khung bí mật', 'Secret frame') : `${t(...at.name)}: ${t(...badgeLook[at.id].frame)}`}</T>
            {at.level ? (
              <T kind="small" color={c.good}>{t('Đã mở khoá. Lưu để đeo.', 'Unlocked. Save to wear it.')}</T>
            ) : (
              <>
                <T kind="small" color={c.soft}>{hidden ? t('Chưa mở khoá. Cứ ăn chung rồi sẽ biết.', 'Locked. Keep sharing meals to find out how.') : `${t('Mở khoá', 'To unlock')}: ${t(...at.how(goal))} · ${at.have}/${goal}`}</T>
                {!hidden && <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, (at.have / goal) * 100)}%` }]} /></View>}
              </>
            )}
          </>
        )}
      </View>
      <View style={s.grid}>
        <Pressable onPress={() => onTry(null)} accessibilityRole="button" accessibilityLabel={t('Không khung', 'No frame')} accessibilityState={{ selected: !trying }} style={[s.cell, !trying && { borderColor: c.ink }]}>
          <Face person={person} size={42} worn={null} still />
        </Pressable>
        {list.map((b) => {
          const name = b.secret && !b.level ? t('Khung bí mật', 'Secret frame') : t(...b.name)
          return (
            <Pressable key={b.id} onPress={() => onTry(b)} accessibilityRole="button" accessibilityLabel={b.level ? name : `${name}, ${t('chưa mở khoá', 'locked')}`} accessibilityState={{ selected: trying === b.id }} style={[s.cell, trying === b.id && { borderColor: c.ink }]}>
              <View style={!b.level && { opacity: 0.6 }}><Face person={person} size={58} worn={frameOf(b)} still /></View>
              {!b.level ? <View style={s.mark}><LockSimpleIcon size={13} color={c.white} weight="bold" /></View> : wearing === b.id && <View style={[s.mark, { backgroundColor: c.good }]}><CheckIcon size={13} color={c.white} weight="bold" /></View>}
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const s = sheet(() => ({
  about: { backgroundColor: c.white, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, gap: 6, minHeight: 84, justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: c.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  cell: { width: 72, height: 72, borderRadius: 22, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  mark: { position: 'absolute', right: -2, bottom: -2, width: 24, height: 24, borderRadius: 12, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' },
}))
