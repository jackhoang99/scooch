import AsyncStorage from '@react-native-async-storage/async-storage'
import { openChat, whenReady } from './nav'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { AppState, Linking, Platform } from 'react-native'
import { isDemo, useStore } from './store'

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
})

/** Expo's push service needs the EAS project id, which `eas init` writes into app.json. */
const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId
/** Push can work here at all: a real phone, a store or development build, and a server to send it. */
const able = () => !isDemo && !!projectId && Device.isDevice && Platform.OS !== 'web'

const register = async (call: ReturnType<typeof useStore>['call'], lang: 'vi' | 'en') => {
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('default', { name: 'Scooch', importance: Notifications.AndroidImportance.HIGH })
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: projectId! })
  await call('push', { token, lang })
}

/** Before logging out: stop sending this phone someone's messages. Best effort, so it never holds up logging out. */
export const stopPush = async (call: ReturnType<typeof useStore>['call']) => {
  if (!able()) return
  try {
    if ((await Notifications.getPermissionsAsync()).status !== 'granted') return
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: projectId! })
    await call('push', { token, off: true })
  } catch {
    // No connection: logging out says so itself.
  }
}

/**
 * Notifications are never asked for on first launch. iOS only lets an app ask
 * once, so Scooch waits for a moment where they obviously help (you've just
 * asked for a seat or hosted) and explains first. Until
 * then it registers only if permission was already given.
 */
export function usePush() {
  const { me, call, lang } = useStore()
  const id = me?.id

  useEffect(() => {
    if (!id || !able()) return
    void (async () => {
      if ((await Notifications.getPermissionsAsync()).status === 'granted') await register(call, lang)
    })().catch(() => {
      // No notifications is fine: the app still updates while it is open.
    })
  }, [id, lang, call])

  useEffect(() => {
    if (Platform.OS === 'web') return
    const open = (r: Notifications.NotificationResponse | null) => whenReady(() => {
      const { table, friend, asks, story, stickers } = r?.notification.request.content.data ?? {}
      // A friend's message or invite opens the chat, where the answer buttons are.
      if (typeof friend === 'string') openChat(`/friend/${friend}`)
      // Someone asking to be food friends: their request waits at the top of the Food friends list.
      else if (asks) router.navigate('/you?friends=1')
      // A like, reply, mention or a friend's new post: open the post with its replies.
      else if (typeof story === 'string') router.push(`/thread/${story}`)
      else if (stickers) router.push('/inbox?tab=scooch')
      else if (typeof table === 'string') router.push(`/table/${table}`)
    })
    const last = Notifications.getLastNotificationResponse()
    if (last) open(last)
    const sub = Notifications.addNotificationResponseReceivedListener(open)
    return () => sub.remove()
  }, [])
}

const ASKED = 'scooch-push-asked'

/** Ask the phone right away (the welcome step after sign-up). True when notifications are on. */
export const turnOnPush = async (call: ReturnType<typeof useStore>['call'], lang: 'vi' | 'en') => {
  if (!able()) return false
  void AsyncStorage.setItem(ASKED, String(Date.now()))
  try {
    if ((await Notifications.requestPermissionsAsync()).status !== 'granted') return false
    await register(call, lang)
    return true
  } catch {
    return false
  }
}

/** Whether notifications are on, for Settings, checked again after a trip to the phone's own settings. Null where push can't work. */
export function usePushSetting() {
  const { call, lang } = useStore()
  const [on, setOn] = useState<boolean | null>(null)
  useEffect(() => {
    if (!able()) return
    const look = () => void Notifications.getPermissionsAsync().then((p) => setOn(p.status === 'granted')).catch(() => {})
    look()
    const sub = AppState.addEventListener('change', (s) => s === 'active' && look())
    return () => sub.remove()
  }, [])
  // The phone asks only once. After that, its settings are the only place to change it.
  const change = async () => {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync()
    if (status === 'granted' || !canAskAgain) return void (await Linking.openSettings())
    await turnOnPush(call, lang)
    // What the phone says, even if signing up for them has to wait for a connection.
    setOn((await Notifications.getPermissionsAsync()).status === 'granted')
  }
  return { on, change: () => void change().catch(() => {}) }
}

export type PushWhy = 'ask' | 'host'
let listener: ((why: PushWhy) => void) | null = null
/** Offer notifications at a moment they matter. Says nothing if they're on, unavailable, or were turned down in the last week. */
export const offerPush = (why: PushWhy) => {
  if (!able() || !listener) return
  void (async () => {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync()
    if (status === 'granted' || !canAskAgain) return
    const last = Number(await AsyncStorage.getItem(ASKED))
    if (last && Date.now() - last < 7 * 86400_000) return
    listener?.(why)
  })().catch(() => {})
}

/** The sheet's state: which moment opened it, saying yes, and saying not now. */
export function usePushOffer() {
  const { call, lang } = useStore()
  const [why, setWhy] = useState<PushWhy | null>(null)
  useEffect(() => {
    listener = setWhy
    return () => void (listener = null)
  }, [])
  const later = () => {
    void AsyncStorage.setItem(ASKED, String(Date.now()))
    setWhy(null)
  }
  const yes = async () => {
    setWhy(null)
    void AsyncStorage.setItem(ASKED, String(Date.now()))
    try {
      if ((await Notifications.requestPermissionsAsync()).status === 'granted') await register(call, lang)
    } catch {
      // Turned down or unavailable: the app still works while it's open.
    }
  }
  return { why, yes, later }
}
