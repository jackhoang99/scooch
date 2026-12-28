import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated'
import { mascotArt } from './art'
import { makeFront } from './front'
import { useSlowWork, useStore } from './store'
import { Stool } from './StreetCorner'
import { c } from './theme'
import { Pic, T, sheetLayers } from './ui'

const LINE = 150

const useFront = makeFront()

/**
 * The small card for something you sent that's taking a while: your mascot
 * scooches side to side on its stool, a line runs underneath, and the screen
 * behind waits instead of taking a second tap. Quick work never shows it.
 * Mounted on the screen in front and inside every sheet, since a sheet sits
 * above everything else, but drawn once.
 */
export function BusyPop() {
  const work = useSlowWork()
  const front = useFront()
  const slow = front ? work : null
  const { me, t } = useStore()
  const still = useReducedMotion()
  const scoot = useSharedValue(0)
  const run = useSharedValue(0)
  useEffect(() => {
    if (!slow || still) return
    const ease = { duration: 340, easing: Easing.inOut(Easing.quad) }
    scoot.value = withRepeat(withSequence(withTiming(1, ease), withTiming(-1, { ...ease, duration: 680 }), withTiming(0, ease)), -1)
    run.value = 0
    run.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }), -1)
  }, [slow, still, scoot, run])
  // A shuffle along the stool, leaning into each step.
  const body = useAnimatedStyle(() => ({ transform: [{ translateX: scoot.value * 9 }, { rotate: `${scoot.value * 8}deg` }] }))
  // A short bar sliding across the line, again and again.
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: still ? LINE * 0.3 : -LINE * 0.4 + run.value * LINE * 1.2 }] }))
  if (!slow) return null
  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={s.back} accessibilityViewIsModal>
      <Animated.View entering={ZoomIn.springify().damping(14)} style={s.card} accessibilityRole="progressbar" accessibilityLiveRegion="polite">
        <View style={{ alignItems: 'center' }}>
          <Animated.View style={[{ zIndex: 1 }, body]}><Pic still art={mascotArt[me?.mascot ?? 'frog']} size={52} /></Animated.View>
          <View style={{ marginTop: -6 }}><Stool size={44} color={c.stool[me?.color ?? 'green']} /></View>
        </View>
        <T kind="bold" style={{ textAlign: 'center' }}>{slow.words ? t(...slow.words) : t('Một chút nhé…', 'One sec…')}</T>
        <View style={s.line}><Animated.View style={[s.bar, bar]} /></View>
      </Animated.View>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  back: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(16,26,58,0.25)', alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  card: { backgroundColor: c.white, borderRadius: 18, paddingVertical: 18, paddingHorizontal: 22, alignItems: 'center', gap: 8, minWidth: 190, maxWidth: 260, shadowColor: '#101A3A', shadowOpacity: 0.18, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  line: { width: LINE, height: 4, borderRadius: 2, backgroundColor: c.line, overflow: 'hidden' },
  bar: { width: LINE * 0.4, height: 4, borderRadius: 2, backgroundColor: c.ink },
})

// Sheets sit above every screen, so the card is drawn inside them too.
sheetLayers.push(BusyPop)
