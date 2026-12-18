import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import { AppState, Platform } from 'react-native'

const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY

/** Where the sign-in is kept on the phone. The same name the library picks by itself. */
const kept = url ? `sb-${new URL(url).hostname.split('.')[0]}-auth-token` : ''

/** Give up on a request that gets no answer, rather than leave a button waiting forever. Photos get longer. */
const patient: typeof fetch = async (input, init) => {
  const to = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const stop = new AbortController()
  const id = setTimeout(() => stop.abort(), to.includes('/storage/') ? 90_000 : 15_000)
  const outer = init?.signal
  if (outer?.aborted) stop.abort()
  outer?.addEventListener('abort', () => stop.abort())
  try {
    return await fetch(input, { ...init, signal: stop.signal })
  } finally {
    clearTimeout(id)
  }
}

/** Without these the app runs as the demo, entirely on the phone. */
export const supabase = url && key
  ? createClient(url, key, {
      global: { fetch: patient },
      auth: { storage: AsyncStorage, storageKey: kept, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null

/** Who was signed in on this phone last, even when the sign-in can't be renewed right now. */
export const savedSignIn = async (): Promise<string | null> => {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(kept)) ?? 'null') as { user?: { id?: string } } | null
    return saved?.user?.id ?? null
  } catch {
    return null
  }
}

/** Someone is signed in on this phone, but the sign-in ran out and hasn't been renewed yet. */
export const renewing = async () => {
  if (!supabase) return false
  const { data } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }))
  return !data.session && (await savedSignIn()) !== null
}

// Keep the sign-in fresh only while the app is open.
if (supabase && Platform.OS !== 'web')
  AppState.addEventListener('change', (s) => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()))

/**
 * While texting codes isn't set up, people get in without a phone number:
 * an account kept on this phone. Turn back on before launch, so bans stick
 * to a number.
 */
export const askPhone = false
