import { StyleSheet, View } from 'react-native'
import type { Profile } from '../shared/core'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'

type Some = Pick<Profile, 'name' | 'foods' | 'languages' | 'prompts' | 'work'> & Partial<Pick<Profile, 'home' | 'sign' | 'mbti' | 'spice' | 'drinks' | 'picks'>>

/** How many of the basics strip someone has filled in, out of five. */
const basicsDone = (p: Some) => [p.home?.trim(), p.sign, p.mbti, p.spice, p.drinks].filter(Boolean).length

/** How complete a profile is. Hosts say yes more easily to people they can picture. */
export const strength = (p: Some) =>
  Math.min(
    100,
    (p.name.trim() ? 5 : 0) + (p.foods.length ? 10 : 0) + (p.languages.length ? 10 : 0) + (p.work.trim() ? 10 : 0) +
      Math.min(3, p.prompts.length) * 15 + basicsDone(p) * 2 + ((p.picks?.length ?? 0) >= 4 ? 10 : 0),
  )

/** A bar, and the one thing that would fill it most. */
export function Strength({ person: p }: { person: Some }) {
  const { t } = useStore()
  const n = strength(p)
  const tip =
    p.prompts.length < 3 ? t(`Thêm ${3 - p.prompts.length} câu nữa, chủ bàn dễ gật đầu hơn`, `Add ${3 - p.prompts.length} more ${3 - p.prompts.length === 1 ? 'prompt' : 'prompts'}: hosts say yes more often`)
    : (p.picks?.length ?? 0) < 4 ? t('Chơi vài câu "chọn một", ai cũng tò mò', 'Answer a few “this or that” picks: everyone reads them')
    : basicsDone(p) < 5 ? t('Thêm quê, cung, MBTI để người khác có chuyện hỏi', 'Add your hometown, sign or MBTI: easy openers')
    : !p.work.trim() ? t('Kể bạn làm gì để có chuyện mở lời', 'Say what you do, to give people an opener')
    : t('Hồ sơ đầy đủ rồi!', 'Your profile is complete!')
  return (
    <View style={{ gap: 6 }} accessibilityLabel={t(`Hồ sơ hoàn thành ${n}%`, `Profile ${n}% complete`)}>
      <View style={s.row}>
        <T kind="bold">{t('Độ đầy đủ', 'Profile strength')}</T>
        <T kind="bold">{`${n}%`}</T>
      </View>
      <View style={s.track}><View style={[s.fill, { width: `${n}%` }]} /></View>
      <T kind="small" color={c.soft}>{tip}</T>
    </View>
  )
}

const s = sheet(() => ({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 10, borderRadius: 5, backgroundColor: c.line, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: c.ink },
}))
