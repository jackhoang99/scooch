import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import { AppState, Platform } from 'react-native'
import { MEAL, endOf } from '../shared/core'
import type { TableView } from '../shared/core'
import { useData, useStore } from './store'
import type { MealCountdownProps } from './widgets/MealCountdown'

/** The countdown shows from a day before a meal until it ends. */
const FROM = 24 * 3600_000
const KEY = 'scooch-live-2'

type Activity = { getId(): string; update(p: MealCountdownProps, stale?: Date): Promise<void>; end(policy?: 'default' | 'immediate'): Promise<void> }
type Factory = { start(p: MealCountdownProps, url?: string, stale?: Date): Activity; getInstances(): Activity[] }

// Only iPhones have Live Activities, and only builds that include the widget. Anywhere else this stays null.
let factory: Factory | null | undefined
const countdown = () => {
  if (factory !== undefined) return factory
  factory = null
  if (Platform.OS !== 'ios') return null
  try {
    factory = require('./widgets/MealCountdown').default as Factory
  } catch {
    factory = null
  }
  return factory
}

/** The logo, copied once into the folder the lock screen can read. Empty when that isn't possible. */
let logo: Promise<string> | null = null
const logoFile = () =>
  (logo ??= (async () => {
    const { widgetsDirectory } = require('expo-widgets') as { widgetsDirectory: string | null }
    if (!widgetsDirectory) return ''
    const { File } = require('expo-file-system') as typeof import('expo-file-system')
    const { Asset } = require('expo-asset') as typeof import('expo-asset')
    const target = new File(widgetsDirectory, 'scooch-logo-2.png')
    if (!target.exists) {
      const [asset] = await Asset.loadAsync(require('../assets/widget-logo.png'))
      if (!asset.localUri) return ''
      new File(asset.localUri).copySync(target)
    }
    return target.uri
  })().catch(() => ''))

/** Which countdown is for which table, and what each last showed. */
let current: Record<string, { activity: string; shown: string }> | null = null
/** One look at a time, so two quick looks never start the same countdown twice. */
let queue: Promise<void> = Promise.resolve()

/** Every meal to count down to: each one you have a seat at, from a day before until it ends. */
export const soonMeals = (mine: TableView[] | undefined, now: number) =>
  (mine ?? []).filter((x) => (x.mine === 'seated' || x.mine === 'host') && now >= x.at - FROM && now < endOf(x))

/** Keeps a lock-screen countdown for each meal coming up today and tomorrow, and takes each away when its meal ends. */
export function useMealCountdown() {
  const { me, t } = useStore()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const [tick, setTick] = useState(0)

  // Look again every minute and whenever the app comes back, so "Starts in" turns into "Started" and old ones go.
  useEffect(() => {
    if (!countdown()) return
    const id = setInterval(() => setTick((n) => n + 1), 60_000)
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setTick((n) => n + 1))
    return () => (clearInterval(id), sub.remove())
  }, [])

  const mine = data?.mine
  // While the app is open, look again right as a meal reaches its last minute, so the seconds show on time.
  const nextMinute = Math.min(...soonMeals(mine, Date.now()).map((x) => x.at - 60_000).filter((at) => at > Date.now()))
  useEffect(() => {
    if (!Number.isFinite(nextMinute)) return
    const id = setTimeout(() => setTick((n) => n + 1), nextMinute - Date.now() + 50)
    return () => clearTimeout(id)
  }, [nextMinute])
  useEffect(() => {
    const f = countdown()
    // Until your tables have loaded, leave what's on the lock screen alone.
    if (!f || !me || !mine) return
    const now = Date.now()
    const meals = soonMeals(mine, now)
    queue = queue.then(async () => {
      if (!current) {
        const saved = await AsyncStorage.getItem(KEY).catch(() => null)
        try {
          current = saved ? JSON.parse(saved) : {}
        } catch {
          current = {}
        }
      }
      const was = current!
      const next: NonNullable<typeof current> = {}
      const running = f.getInstances()
      const logoUri = await logoFile()
      // Each meal gets its own countdown.
      for (const x of meals) {
        const arrived = x.arrived ?? []
        const props: MealCountdownProps = {
          title: x.title,
          place: x.where?.place ?? x.area,
          at: x.at,
          from: x.at - FROM,
          line: `${x.title} · ${x.where?.place ?? x.area}`,
          label: now < x.at ? t('Bắt đầu sau', 'Starts in') : t('Đã bắt đầu', 'Started'),
          logo: logoUri,
          secs: now >= x.at - 60_000,
          here: arrived.length ? t(`${arrived.length}/${x.people.length} đã tới`, `${arrived.length} of ${x.people.length} here`) : t(`${x.people.length} người`, `${x.people.length} people`),
        }
        const shown = JSON.stringify(props)
        // Stale a minute before the meal, so the lock screen switches to showing seconds by itself.
        const stale = new Date(now < x.at - 60_000 ? x.at - 60_000 : endOf(x))
        const old = was[x.id]
        const live = old && running.find((a) => a.getId() === old.activity)
        if (live) {
          if (old.shown !== shown) await live.update(props, stale).catch(() => {})
          next[x.id] = { activity: old.activity, shown }
          continue
        }
        try {
          next[x.id] = { activity: f.start(props, `scooch://table/${x.id}`, stale).getId(), shown }
        } catch {
          // Live Activities turned off for Scooch in Settings, or too many running: the app works the same.
        }
      }
      // Anything else on the lock screen is a meal that's over, one you left, or left over from before.
      const keep = new Set(Object.values(next).map((v) => v.activity))
      for (const a of running) if (!keep.has(a.getId())) await a.end('immediate').catch(() => {})
      current = next
      void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {})
    }).catch(() => {})
  }, [mine, me, t, tick])
}
