import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import { AppState, Platform } from 'react-native'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY

/** Without these the app runs as the demo, entirely on the phone. */
export const supabase = url && key
  ? createClient(url, key, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null

// Keep the sign-in fresh only while the app is open.
if (supabase && Platform.OS !== 'web')
  AppState.addEventListener('change', (s) => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()))

/**
 * While texting codes isn't set up, people get in without a phone number:
 * an account kept on this phone. Turn back on before launch, so bans stick
 * to a number.
 */
export const askPhone = false
