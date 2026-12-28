import { useState } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated'
import { reactions } from '../shared/core'
import type { Reaction } from '../shared/core'
import { buzz } from './AskSheet'
import { HeartIcon, SmileyIcon } from './icons'
import { useStore } from './store'
import { c, sheet } from './theme'
import { T } from './ui'
import { reactionEmoji, reactionName } from './words'

type Counts = Partial<Record<Reaction, number>>

/** What people left, most used first, the way Instagram shows it: the faces together, then how many. Tap one to join in. */
export function ReactionChips({ counts, mine, onReact }: { counts: Counts; mine: Reaction | null; onReact: (r: Reaction | null) => void }) {
  const { t } = useStore()
  const got = reactions.filter((r) => counts[r]).sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0))
  if (!got.length) return null
  return (
    <View style={s.chips}>
      {got.map((r) => (
        <Pressable key={r} onPress={() => onReact(mine === r ? null : r)} hitSlop={4} accessibilityRole="button" accessibilityState={{ selected: mine === r }} accessibilityLabel={`${t(...reactionName[r])}: ${counts[r]}`} style={[s.chip, mine === r && s.chipOn]}>
          <T style={{ fontSize: 14, lineHeight: 20 }}>{reactionEmoji[r]}</T>
          <T kind="bold" color={mine === r ? c.white : c.ink} style={{ fontSize: 13, lineHeight: 18 }}>{counts[r]}</T>
        </Pressable>
      ))}
    </View>
  )
}

/**
 * The heart and the smiley beside it. The heart likes in one tap, as everywhere;
 * the smiley, or holding the heart, opens every reaction. Shared by posts and comments.
 */
export function ReactButtons({ mine, counts, onReact, size = 22 }: { mine: Reaction | null; counts: Counts; onReact: (r: Reaction | null) => void; size?: number }) {
  const { t } = useStore()
  const [picking, setPicking] = useState(false)
  const pop = useSharedValue(1)
  const heart = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))
  const total = Object.values(counts).reduce((n, k) => n + (k ?? 0), 0)
  const react = (r: Reaction | null) => {
    buzz()
    setPicking(false)
    if (r) pop.value = withSequence(withSpring(1.35, { damping: 6 }), withSpring(1))
    onReact(r)
  }
  const pick = () => (buzz(), setPicking((v) => !v))
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Pressable
        onPress={() => react(mine ? null : 'love')}
        onLongPress={pick}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={mine ? t('Bỏ thích', 'Unlike') : t('Thích', 'Like')}
        style={s.act}
      >
        <Animated.View style={heart}>
          {mine && mine !== 'love' ? <T style={{ fontSize: size * 0.86, lineHeight: size * 1.1 }}>{reactionEmoji[mine]}</T> : <HeartIcon size={size} color={mine ? c.stool.red : c.ink} weight={mine ? 'fill' : 'regular'} />}
        </Animated.View>
        {total > 0 && <T kind="small" color={c.ink}>{total}</T>}
      </Pressable>
      <Pressable onPress={pick} hitSlop={4} accessibilityRole="button" accessibilityState={{ expanded: picking }} accessibilityLabel={t('Chọn cảm xúc', 'Choose a reaction')} style={s.act}>
        <SmileyIcon size={size} color={c.ink} weight={picking ? 'fill' : 'regular'} />
      </Pressable>
      {picking && (
        <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(100)} style={s.picker}>
          {reactions.map((r) => (
            <Pressable key={r} onPress={() => react(mine === r ? null : r)} accessibilityRole="button" accessibilityState={{ selected: mine === r }} accessibilityLabel={t(...reactionName[r])} style={({ pressed }) => [s.pick, mine === r && { backgroundColor: c.well }, pressed && { transform: [{ scale: 1.25 }] }]}>
              <T style={{ fontSize: 25, lineHeight: 32 }}>{reactionEmoji[r]}</T>
            </Pressable>
          ))}
        </Animated.View>
      )}
    </View>
  )
}

const s = sheet(() => ({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 14, backgroundColor: c.white },
  chipOn: { backgroundColor: c.ink },
  act: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 38, paddingHorizontal: 8, borderRadius: 19 },
  // Floats just above the buttons, over whatever is there.
  picker: { position: 'absolute', left: 0, bottom: 42, zIndex: 20, flexDirection: 'row', gap: 2, padding: 5, borderRadius: 28, backgroundColor: c.white, borderWidth: 1, borderColor: c.line, boxShadow: '0 6px 20px rgba(16,26,58,0.18)' },
  pick: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
}))
