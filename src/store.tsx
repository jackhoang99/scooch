import AsyncStorage from '@react-native-async-storage/async-storage'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { getLocales } from 'expo-localization'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AppState } from 'react-native'
import { Nope, isProblem, reads } from '../shared/core'
import type { Action, Args, Me, Problem, Result } from '../shared/core'
import { makeDemo } from './demo'
import { supabase } from './supabase'
import { problemText } from './words'
import type { Lang, Two } from './words'
import { useScheme } from './scheme'

export const isDemo = !supabase
export type Trouble = Problem | 'offline' | 'location'
type Call = <K extends Action>(action: K, ...args: Args<K> extends undefined ? [] : [Args<K>]) => Promise<Result<K>>
type AnyCall = (action: Action, args?: unknown) => Promise<unknown>

type Store = {
  lang: Lang
  setLang: (l: Lang) => void
  t: (...two: Two) => string
  /** Signed in with a phone number. Always true in the demo. */
  signedIn: boolean
  signOut: () => Promise<void>
  /** null until a profile exists. */
  me: Me | null
  call: Call
  version: number
  trouble: Trouble | null
  say: (p: Trouble | null) => void
  /** Load everything again, for pull to refresh. */
  refresh: () => void
}
const Ctx = createContext<Store>(null!)
export const useStore = () => {
  // Every screen reads the store, so every screen draws again when light and dark switch.
  useScheme()
  return useContext(Ctx)
}

/** Every action is a Postgres function that checks the rules itself. */
const online: AnyCall = async (action, args) => {
  // reportStory is act_report_story in Postgres.
  const name = 'act_' + action.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())
  const { data, error } = await supabase!.rpc(name, { a: args ?? {} })
  if (!error) return data
  if (error.code === 'P0001' && isProblem(error.message)) throw new Nope(error.message)
  // Not signed in, so the function isn't ours to call.
  if (error.code === '42501') throw new Nope('sign-in')
  throw new Error('offline')
}

/** The database nudges each person on their own channel, and everyone when tables change. */
const listen = (id: string, changed: () => void): RealtimeChannel[] => {
  void supabase!.realtime.setAuth()
  return [
    supabase!.channel(`user:${id}`, { config: { private: true } }).on('broadcast', { event: 'changed' }, changed).subscribe(),
    supabase!.channel('tables').on('broadcast', { event: 'changed' }, changed).subscribe(),
  ]
}

export const troubleOf = (e: unknown): Trouble => {
  if (e instanceof Nope) return e.problem
  if (e instanceof Error && (e.message === 'offline' || e.message === 'location')) return e.message
  throw e
}

export function StoreProvider({ children, onReady }: { children: ReactNode; onReady: () => void }) {
  const [lang, setLangState] = useState<Lang>('vi')
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  const [version, setVersion] = useState(0)
  const [trouble, say] = useState<Trouble | null>(null)
  const [user, setUser] = useState<string | null | undefined>(isDemo ? 'me' : undefined)
  const backend = useRef<AnyCall>(null)
  const changed = useCallback(() => setVersion((v) => v + 1), [])

  const start = useCallback(async (l: Lang) => {
    const key = 'scooch-demo'
    return isDemo ? (makeDemo(await AsyncStorage.getItem(key), l, (db) => void AsyncStorage.setItem(key, db), changed) as AnyCall) : online
  }, [changed])

  // Follow the phone sign-in, and listen for changes while signed in.
  useEffect(() => {
    if (isDemo) return
    let channels: RealtimeChannel[] = []
    let current: string | null | undefined
    const { data } = supabase!.auth.onAuthStateChange((_, session) => {
      const id = session?.user.id ?? null
      if (id === current) return
      current = id
      channels.forEach((c) => void supabase!.removeChannel(c))
      // Wait a moment, since the client must not be called from inside this callback.
      setTimeout(() => {
        if (current === id) channels = id ? listen(id, changed) : []
      }, 0)
      setUser(id)
      changed()
    })
    return () => {
      data.subscription.unsubscribe()
      channels.forEach((c) => void supabase!.removeChannel(c))
    }
  }, [changed])

  useEffect(() => {
    void (async () => {
      const saved = (await AsyncStorage.getItem('scooch-lang')) as Lang | null
      const l = saved ?? (getLocales()[0]?.languageCode === 'vi' ? 'vi' : 'en')
      setLangState(l)
      backend.current = await start(l)
      changed()
    })()
    const sub = AppState.addEventListener('change', (s) => s === 'active' && changed())
    return () => sub.remove()
  }, [start, changed])

  useEffect(() => {
    if (!backend.current || user === undefined) return
    if (!user) return setMe(null)
    backend.current('me').then(
      (m) => setMe(m as Me),
      (e) => {
        const p = troubleOf(e)
        if (p === 'sign-in') setMe(null)
        else {
          say(p)
          setMe((m) => m ?? null)
        }
      },
    )
  }, [version, user])

  const ready = me !== undefined
  useEffect(() => {
    if (ready) onReady()
  }, [ready, onReady])

  const store = useMemo<Store>(
    () => ({
      lang, me: me ?? null, version, trouble, say, refresh: changed,
      signedIn: !!user,
      signOut: async () => void (await supabase?.auth.signOut()),
      setLang: (l) => {
        setLangState(l)
        void AsyncStorage.setItem('scooch-lang', l)
        // Before there is a profile, the sample tables can still switch language.
        if (isDemo && !me) void AsyncStorage.removeItem('scooch-demo').then(async () => ((backend.current = await start(l)), changed()))
      },
      t: (vi, en) => (lang === 'vi' ? vi : en),
      call: (async (action: Action, args?: unknown) => {
        const out = await backend.current!(action, args)
        if (!isDemo && !reads.includes(action)) changed()
        return out
      }) as Call,
    }),
    [lang, me, version, trouble, start, changed, user],
  )
  return <Ctx.Provider value={store}>{ready ? children : null}</Ctx.Provider>
}

/** Load something, and load it again whenever anything changes. */
export function useData<K extends 'tables' | 'table' | 'reports' | 'stories'>(action: K, args: Args<K>) {
  const { call, version } = useStore()
  const [data, setData] = useState<Result<K>>()
  const [problem, setProblem] = useState<Trouble>()
  const key = JSON.stringify(args)
  const latest = useRef(call)
  latest.current = call
  useEffect(() => {
    let on = true
    ;(latest.current as AnyCall)(action, JSON.parse(key)).then(
      (d) => on && (setData(d as Result<K>), setProblem(undefined)),
      (e) => on && setProblem(troubleOf(e)),
    )
    return () => void (on = false)
  }, [action, key, version])
  return { data, problem }
}

/** Run something once at a time, and show what went wrong if it does. */
export function useDo() {
  const { say } = useStore()
  const [busy, setBusy] = useState(false)
  const running = useRef(false)
  const go = async (f: () => Promise<unknown>) => {
    if (running.current) return false
    running.current = true
    setBusy(true)
    say(null)
    try {
      await f()
      return true
    } catch (e) {
      say(troubleOf(e))
      return false
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  return { go, busy }
}
export const troubleWords = problemText

/** Pull to refresh: reload, and let the spinner show for a moment so it feels like something happened. */
export function usePull() {
  const { refresh } = useStore()
  const [pulling, setPulling] = useState(false)
  const pull = () => {
    setPulling(true)
    refresh()
    setTimeout(() => setPulling(false), 700)
  }
  return { pulling, pull }
}
