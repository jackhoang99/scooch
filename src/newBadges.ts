import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useMemo, useState } from 'react'
import { badges, factsOf, tierOf, unseenBadges } from './badges'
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

/** People whose first badge this phone has already put on. */
const WORN = 'scooch-first-worn'
let asked: Promise<string[]> | null = null
const wornFor = () => (asked ??= AsyncStorage.getItem(WORN).then((s) => {
  try {
    return JSON.parse(s ?? '[]') as string[]
  } catch {
    return []
  }
}))

/**
 * Puts someone's first badge on for them, so earning one shows without having to find where to choose it.
 * Only once: someone who takes it off, or wears another, is left alone.
 */
export function useFirstWear() {
  const { me, call } = useStore()
  const best = useMemo(() => {
    if (!me?.pins) return undefined
    return badges(factsOf(me)).filter((b) => b.level > 0).sort((a, b) => tierOf(b.level, b.levels.length) - tierOf(a.level, a.levels.length))[0]?.id
  }, [me])
  const id = me?.id
  const bare = !me?.pins?.length
  useEffect(() => {
    if (!id || !best) return
    let on = true
    void wornFor().then(async (ids) => {
      if (!on || ids.includes(id)) return
      ids.push(id)
      try {
        if (bare) await call('pins', { ids: [best] })
        await AsyncStorage.setItem(WORN, JSON.stringify(ids))
      } catch {
        // Offline, say. Next time then.
        ids.splice(ids.indexOf(id), 1)
      }
    })
    return () => void (on = false)
  }, [id, best, bare]) // eslint-disable-line react-hooks/exhaustive-deps
}
