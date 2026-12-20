import * as Haptics from 'expo-haptics'
import { useEffect, useRef, useState } from 'react'
import { Linking, Platform, Pressable, View } from 'react-native'
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { makeFront } from './front'
import { WarningCircleIcon, WifiSlashIcon, XIcon } from './icons'
import { troubleWords, useStore } from './store'
import { sheet } from './theme'
import { T, sheetLayers } from './ui'

const useFront = makeFront()
/** Long enough to read it: a moment, plus a little for each letter. */
const readTime = (words: string) => Math.min(8000, 2800 + words.length * 45)
const AWAY = -170
/** One smooth slide, no bounce. */
const SLIDE = { duration: 260, easing: Easing.out(Easing.cubic) }

/**
 * What went wrong, in a calm dark card that drops in under the clock, clear of
 * the keyboard and the buttons. It never moves while it's up: a second message
 * changes the words, and the same one again gives a small shake. Flick it up,
 * or tap the cross, to put it away.
 * Mounted on the app, on pages that slide up and in every sheet, but drawn once.
 */
export function Toast() {
  const { trouble, say, t } = useStore()
  const front = useFront()
  const { top } = useSafeAreaInsets()
  const still = useReducedMotion()
  const y = useSharedValue(AWAY)
  const x = useSharedValue(0)
  // Stays while it slides away, after the trouble itself is over.
  const [shown, setShown] = useState<typeof trouble>(null)
  const last = useRef<typeof trouble>(null)
  const gone = useRef(() => setShown(null)).current
  useEffect(() => {
    if (!front) return setShown(null)
    if (!trouble) {
      last.current = null
      y.value = withTiming(AWAY, { duration: still ? 0 : 200 }, (ok) => ok && scheduleOnRN(gone))
      return
    }
    const again = last.current?.what === trouble.what
    last.current = trouble
    setShown(trouble)
    y.value = still ? 0 : withTiming(0, SLIDE)
    if (again && !still) x.value = withSequence(withTiming(-7, { duration: 50 }), withTiming(7, { duration: 80 }), withTiming(-4, { duration: 70 }), withTiming(0, { duration: 60 }))
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {})
    const id = setTimeout(() => say(null), readTime(t(...troubleWords[trouble.what])))
    return () => clearTimeout(id)
  }, [trouble, front]) // eslint-disable-line react-hooks/exhaustive-deps
  const look = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { translateX: x.value }] }))
  if (!shown || !front) return null
  const close = () => say(null)
  const flick = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onUpdate((g) => {
      y.value = Math.min(0, g.translationY)
    })
    .onEnd((g) => {
      if (g.translationY < -24 || g.velocityY < -500) scheduleOnRN(close)
      else y.value = withTiming(0, SLIDE)
    })
  const Icon = shown.what === 'offline' ? WifiSlashIcon : WarningCircleIcon
  return (
    // Its own gesture root, since a sheet is drawn outside the app's.
    <GestureHandlerRootView pointerEvents="box-none" style={[s.layer, { top: top + 6 }]}>
      <GestureDetector gesture={flick}>
        <Animated.View style={[s.card, look]} accessibilityLiveRegion="assertive" role="alert">
          <Icon size={24} color="#FFC83D" weight="fill" />
          <View style={{ flex: 1, gap: 6 }}>
            <T color="#FFFFFF" style={{ fontSize: 15, lineHeight: 21 }}>{t(...troubleWords[shown.what])}</T>
            {shown.what === 'location' && Platform.OS !== 'web' && (
              <Pressable onPress={() => (close(), void Linking.openSettings())} hitSlop={8} accessibilityRole="button">
                <T kind="bold" color="#FFC83D" style={{ fontSize: 15, lineHeight: 21 }}>{t('Mở Cài đặt', 'Open Settings')}</T>
              </Pressable>
            )}
          </View>
          <Pressable onPress={close} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Đóng', 'Dismiss')}><XIcon size={18} color="#FFFFFFB3" weight="bold" /></Pressable>
        </Animated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  )
}
// A sheet covers everything under it, so each one carries a copy.
sheetLayers.push(Toast)

const s = sheet(() => ({
  layer: { position: 'absolute', left: 12, right: 12, zIndex: 1100, alignItems: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', maxWidth: 456, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#1B2340', boxShadow: '0 10px 30px rgba(16,26,58,0.35)' },
}))
