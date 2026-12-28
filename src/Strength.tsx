import { Pressable, View } from 'react-native'
import type { Profile } from '../shared/core'
import { CaretRightIcon } from './icons'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'
import { topicOf } from './words'
import type { Two } from './words'

/** How many of the three topics have an answer. */
const topicsDone = (p: Pick<Profile, 'prompts'>) => new Set(p.prompts.map((x) => topicOf(x.q))).size

type Some = Pick<Profile, 'name' | 'languages' | 'prompts' | 'work'> & Partial<Pick<Profile, 'home' | 'spice' | 'drinks'>>

/** How many of the basics strip someone has filled in, out of three. A star sign is optional, so it doesn't count. */
const basicsDone = (p: Some) => [p.home?.trim(), p.spice, p.drinks].filter(Boolean).length

/** How complete a profile is. Hosts say yes more easily to people they can picture. */
export const strength = (p: Some) =>
  Math.round(
    (p.name.trim() ? 5 : 0) + (p.languages.length ? 10 : 0) + (p.work.trim() ? 15 : 0) +
      topicsDone(p) * 15 + (basicsDone(p) * 25) / 3,
  )

/** What's missing most, and which page of the profile form fills it. Null once everything is there. */
const missing = (p: Some): { tip: Two; step: number } | null => {
  const left = 3 - topicsDone(p)
  if (left > 0) return { tip: [`Thêm ${left} câu nữa, chủ bàn dễ gật đầu hơn`, `Add ${left} more ${left === 1 ? 'prompt' : 'prompts'}: hosts like that`], step: 4 }
  if (!p.home?.trim()) return { tip: ['Thêm quê để người khác có chuyện hỏi', 'Add your hometown: an easy opener'], step: 3 }
  if (!p.work.trim()) return { tip: ['Kể bạn làm gì để có chuyện mở lời', 'Say what you do, to give people an opener'], step: 3 }
  if (!p.spice || !p.drinks) return { tip: ['Bạn ăn cay, uống bia tới đâu? Thêm vào nhé', 'Add how much chilli you take and whether you drink'], step: 2 }
  return null
}
/** Where a tap on the bar leads: the page with what's missing, or just the pages that count towards it when nothing is. */
export const improve = (p: Some) => {
  const next = missing(p)
  return next ? (`/edit?step=${next.step}` as const) : ('/edit?from=2' as const)
}

/** A bar, and the one thing that would fill it most. */
export function Strength({ person: p, onPress }: { person: Some; onPress?: () => void }) {
  const { t } = useStore()
  const n = strength(p)
  const next = missing(p)
  const tip = next ? t(...next.tip) : t('Hồ sơ đầy đủ rồi!', 'Your profile is complete!')
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${t(`Hồ sơ hoàn thành ${n}%`, `Profile ${n}% complete`)}. ${tip}`} style={({ pressed }) => [{ gap: 6 }, pressed && { opacity: 0.7 }]}>
      <View style={s.row}>
        <T kind="bold">{t('Độ đầy đủ', 'Profile strength')}</T>
        <T kind="bold">{`${n}%`}</T>
      </View>
      <View style={s.track}><View style={[s.fill, { width: `${n}%` }]} /></View>
      <View style={[s.row, { alignItems: 'center', gap: 8 }]}>
        <T kind="small" color={c.soft} style={{ flex: 1 }}>{tip}</T>
        {onPress && <T kind="bold" style={{ fontSize: 14, lineHeight: 20 }}>{next ? t('Thêm', 'Add') : t('Sửa', 'Edit')}</T>}
        {onPress && <CaretRightIcon size={14} color={c.ink} weight="bold" />}
      </View>
    </Pressable>
  )
}

const s = sheet(() => ({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 10, borderRadius: 5, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: c.ink },
}))
