import { DelaGothicOne_400Regular } from '@expo-google-fonts/dela-gothic-one'
import '../src/nav'
import { Lexend_400Regular, Lexend_600SemiBold } from '@expo-google-fonts/lexend'
import { useFonts } from 'expo-font'
import { Stack, router } from 'expo-router'
import type { ErrorBoundaryProps } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useCallback, useEffect } from 'react'
import { Pressable, Text, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { usePush } from '../src/push'
import { PushAsk } from '../src/PushAsk'
import { FRAME, framed } from '../src/frame'
import { SchemeProvider, useScheme } from '../src/scheme'
import { StoreProvider, useStore } from '../src/store'
import { c } from '../src/theme'
import { Stage } from '../src/stage'
import { Toast } from '../src/Toast'
import { Stuck } from '../src/ui'
import { YoureIn } from '../src/YoureIn'
import { takeInvite, takeWelcome } from '../src/welcome'
import { Alerts } from '../src/Alerts'
import { useMealCountdown } from '../src/live'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

void SplashScreen.preventAutoHideAsync()

export default function Layout() {
  const [loaded, failed] = useFonts({ DelaGothicOne_400Regular, Lexend_400Regular, Lexend_600SemiBold })
  const ready = useCallback(() => void SplashScreen.hideAsync(), [])
  if (!loaded && !failed) return null
  return (
    // Lets the table cards be swiped on the animation thread.
    <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <SchemeProvider>
      <Bar />
      <StoreProvider onReady={ready}>
        {framed ? (
          // In a wide browser: a phone-sized column in the middle, on a slightly darker backdrop.
          <View style={{ flex: 1, backgroundColor: c.backdrop }}>
            <View style={{ flex: 1, width: '100%', maxWidth: FRAME, alignSelf: 'center', backgroundColor: c.paper, boxShadow: '0 0 40px #0000002A', overflow: 'hidden' }}>
              <Screens />
              <Toast />
            </View>
          </View>
        ) : (
          <>
            <Screens />
            <Toast />
          </>
        )}
      </StoreProvider>
      </SchemeProvider>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

/** Dark clock and battery on a light screen, light ones on a dark screen. */
function Bar() {
  const { scheme } = useScheme()
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
}

function Screens() {
  const { me, lost } = useStore()
  const { scheme } = useScheme()
  usePush()
  useMealCountdown()
  // Right after someone signs up, once: how the app works, and from there (on phones) what notifications and the rest are for.
  const id = me?.id
  useEffect(() => {
    if (!id) return
    const table = takeInvite()
    const welcome = takeWelcome()
    if (table || welcome)
      setTimeout(() => {
        if (table) router.push(`/table/${table}`)
        if (welcome) router.push('/tour?first=1')
      }, 400)
  }, [id])
  // Signed in, but no connection and nothing saved: not the same as someone new.
  if (lost) return <Stuck problem="offline" />
  return (
    <>
    <Stack screenOptions={{ headerShown: false, statusBarStyle: scheme === 'dark' ? 'light' : 'dark', contentStyle: { backgroundColor: c.paper } }} screenLayout={({ children, route }) => <Stage name={route.name}>{children}</Stage>}>
      <Stack.Protected guard={!me}>
        <Stack.Screen name="hello" />
      </Stack.Protected>
      <Stack.Screen name="terms" options={{ presentation: 'modal' }} />
      <Stack.Protected guard={!!me}>
        <Stack.Screen name="(tabs)" />
        {/* Swiped right, a table turns in from the edge the card just left, like the next page of a book. Opened any other way, it rises softly into place. */}
        <Stack.Screen name="table/[id]" options={({ route }) => ((route.params as { from?: string } | undefined)?.from === 'swipe' ? { animation: 'slide_from_right' } : { animation: 'fade_from_bottom', animationDuration: 280 })} />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="play/[id]" />
        <Stack.Screen name="friend/[id]" />
        <Stack.Screen name="thread/[id]" />
        <Stack.Screen name="search" />
        <Stack.Screen name="thanks/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit" options={{ presentation: 'modal' }} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="inbox" />
        <Stack.Screen name="reports" />
        <Stack.Screen name="bank" options={{ presentation: 'modal' }} />
        <Stack.Screen name="email" options={{ presentation: 'modal' }} />
        <Stack.Screen name="post/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="journey" />
        <Stack.Screen name="friends" />
        <Stack.Screen name="add" />
        <Stack.Screen name="bond/[id]" />
        <Stack.Screen name="tour" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
        <Stack.Screen name="allow" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
      </Stack.Protected>
    </Stack>
    {me && <PushAsk />}
    {me && <YoureIn />}
    {me && <Alerts />}
    </>
  )
}

/**
 * If a screen ever crashes, show a way back instead of a blank page. It sits
 * outside the store, so it speaks both languages at once.
 */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: c.paper, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 }}>
      <Text style={{ fontSize: 56 }}>🥢</Text>
      <Text style={{ fontFamily: 'DelaGothicOne_400Regular', fontSize: 24, lineHeight: 34, color: c.ink, textAlign: 'center' }}>Ối, rơi đũa rồi{'\n'}Oops, dropped the chopsticks</Text>
      <Text style={{ fontFamily: 'Lexend_400Regular', fontSize: 15, lineHeight: 22, color: c.soft, textAlign: 'center' }}>
        Có gì đó trục trặc. Thử lại nhé.{'\n'}Something went wrong. Give it another go.
      </Text>
      <Pressable onPress={() => void retry()} accessibilityRole="button" style={({ pressed }) => ({ backgroundColor: c.ink, borderRadius: 18, minHeight: 56, paddingHorizontal: 28, justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
        <Text style={{ fontFamily: 'Lexend_600SemiBold', fontSize: 16, color: c.white }}>Thử lại · Try again</Text>
      </Pressable>
    </View>
  )
}
