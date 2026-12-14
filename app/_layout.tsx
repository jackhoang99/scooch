import { DelaGothicOne_400Regular } from '@expo-google-fonts/dela-gothic-one'
import { Lexend_400Regular, Lexend_600SemiBold } from '@expo-google-fonts/lexend'
import { useFonts } from 'expo-font'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useCallback } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StoreProvider, useStore } from '../src/store'
import { paper } from '../src/theme'
import { Trouble } from '../src/ui'

void SplashScreen.preventAutoHideAsync()

export default function Layout() {
  const [loaded, failed] = useFonts({ DelaGothicOne_400Regular, Lexend_400Regular, Lexend_600SemiBold })
  const ready = useCallback(() => void SplashScreen.hideAsync(), [])
  if (!loaded && !failed) return null
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <StoreProvider onReady={ready}>
        <Screens />
        <Trouble />
      </StoreProvider>
    </SafeAreaProvider>
  )
}

function Screens() {
  const { me } = useStore()
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: paper } }}>
      <Stack.Protected guard={!me}>
        <Stack.Screen name="hello" />
      </Stack.Protected>
      <Stack.Protected guard={!!me}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="table/[id]" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="thanks/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  )
}
