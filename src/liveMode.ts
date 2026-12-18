import { useEffect, useState, useSyncExternalStore } from 'react'
import { HERE_FROM, endOf } from '../shared/core'
import type { TableView } from '../shared/core'
import { useData, useStore } from './store'

/** The app turns to the table from half an hour before the meal until it ends. */
export const LIVE_FROM = 30 * 60_000

/**
 * The table you're at right now, if any: one you have a seat at, from half an hour
 * before until it ends, or from when you checked in early.
 */
export const liveTable = (mine: TableView[] | undefined, now: number, me?: string) =>
  (mine ?? [])
    .filter((x) => (x.mine === 'seated' || x.mine === 'host') && now < endOf(x) && (now >= x.at - LIVE_FROM || (!!me && now >= x.at - HERE_FROM && !!x.arrived?.includes(me))))
    .sort((a, b) => a.at - b.at)[0] ?? null

// Which live table you stepped away from to see the rest of Scooch. Coming back to the app clears it.
let away: string | null = null
const subs = new Set<() => void>()
const tell = () => subs.forEach((f) => f())
export const leaveLive = (id: string) => ((away = id), tell())
export const backToLive = () => ((away = null), tell())
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f))

/**
 * Like a ride or an order in progress: while you're at a meal, the app is about
 * that meal. `focused` is true unless you chose to look at everything else.
 */
export function useLive() {
  const { me } = useStore()
  const { data } = useData('tables', { city: me?.city ?? 'Sài Gòn' })
  const leftFor = useSyncExternalStore(subscribe, () => away)
  // Looks again every half minute, so live mode starts and ends on time by itself.
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  // The time now, not at the last tick, so a meal the host just ended leaves live mode straight away.
  const table = liveTable(data?.mine, Date.now(), me?.id)
  return { table, focused: !!table && leftFor !== table.id }
}
