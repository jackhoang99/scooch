import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useMemo, useState } from 'react'
import { badges, factsOf, unseenBadges } from './badges'
import { useStore } from './store'

/**
 * The badge levels already celebrated on this phone, per person, so each one gets its moment once.
 * A phone that has never kept any starts from what's earned now, rather than celebrating old badges.
 */
const KEY = 'scooch-badges'
let marks: Record<string, Record<string, number>> = {}
let loaded = false
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((f) => f())
const load = AsyncStorage.getItem(KEY).then((s) => {
  try {
    marks = { ...JSON.parse(s ?? '{}'), ...marks }
  } catch {
    // Unreadable marks start again from what's earned now.
  }
  loaded = true
  tell()
})

/** Your badges, the ones nobody has shown you yet, and a way to say they've been shown. */
export function useBadges() {
  const { me } = useStore()
  const [n, bump] = useState(0)
  useEffect(() => {
    const f = () => bump((x) => x + 1)
    listeners.add(f)
    return () => void listeners.delete(f)
  }, [])
  const all = useMemo(() => (me ? badges(factsOf(me)) : []), [me])
  const mine = me ? marks[me.id] : undefined
  const fresh = useMemo(() => (loaded && mine ? unseenBadges(all, mine) : []), [all, mine, n]) // eslint-disable-line react-hooks/exhaustive-deps
  const seen = () => {
    if (!me || !loaded) return
    marks = { ...marks, [me.id]: Object.fromEntries(all.map((b) => [b.id, b.level])) }
    void load.then(() => AsyncStorage.setItem(KEY, JSON.stringify(marks)))
    tell()
  }
  useEffect(() => {
    if (me && loaded && !marks[me.id]) seen()
  }, [me, n]) // eslint-disable-line react-hooks/exhaustive-deps
  return { all, fresh, seen }
}
