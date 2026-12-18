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
import { Awake } from './awake'
import { play } from './sound'
import { dropDraft } from './drafts'
import { renewing, savedSignIn } from './supabase'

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
  /** Just signed in, and still finding out whether this account has a profile. */
  checking: boolean
  call: Call
  trouble: Trouble | null
  say: (p: Trouble | null) => void
  /** Load everything again, for pull to refresh. */
  refresh: () => void
  /** The phone couldn't reach the server and has nothing saved to show. */
  lost: boolean
}

/**
 * Goes up whenever something may have changed, and tells every screen to load
 * again. Kept outside React, so news that turns out to change nothing on a
 * screen doesn't draw that screen again.
 */
let version = 0
const watchers = new Set<() => void>()
/** Loads going on right now, so screens asking for the same thing share one request. */
const loads = new Map<string, Promise<{ data: unknown; text: string }>>()
/** The last good answer to each question, so a screen that asks again has something to show at once. Emptied on signing out. */
const kept = new Map<string, { data: unknown; text: string }>()
const changed = () => {
  version++
  loads.clear()
  watchers.forEach((f) => f())
}
/** News from the server often comes in bursts; load once for all of it. */
let soon: ReturnType<typeof setTimeout> | undefined
const nudged = () => {
  soon ??= setTimeout(() => {
    soon = undefined
    changed()
  }, 400)
}
const load = (call: AnyCall, action: Action, key: string | undefined) => {
  const id = `${action}|${key}`
  const going = loads.get(id)
  if (going) return going
  const p = call(action, key === undefined ? undefined : JSON.parse(key)).then((data) => ({ data, text: JSON.stringify(data) ?? '' }))
  loads.set(id, p)
  const done = () => void (loads.get(id) === p && loads.delete(id))
  p.then((answer) => {
    if (loads.get(id) === p) kept.set(id, answer)
    done()
  }, done)
  return p
}
const ME = 'scooch-me'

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
const listen = (id: string): RealtimeChannel[] => {
  void supabase!.realtime.setAuth()
  // Anything sent while the connection was down is gone, so load again each time it comes back.
  const back = () => {
    let first = true
    return (status: string) => {
      if (status !== 'SUBSCRIBED') return
      if (!first) nudged()
      first = false
    }
  }
  return [
    supabase!.channel(`user:${id}`, { config: { private: true } }).on('broadcast', { event: 'changed' }, nudged).subscribe(back()),
    supabase!.channel('tables').on('broadcast', { event: 'changed' }, nudged).subscribe(back()),
  ]
}

export const troubleOf = (e: unknown): Trouble => {
  if (e instanceof Nope) return e.problem
  if (e instanceof Error && (e.message === 'offline' || e.message === 'location')) return e.message
  // Something we didn't expect. Say so rather than leave a button that does nothing.
  console.warn(e)
  return 'offline'
}

export function StoreProvider({ children, onReady }: { children: ReactNode; onReady: () => void }) {
  const [lang, setLangState] = useState<Lang>('vi')
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  // Whose profile `me` is, so a fresh sign-in isn't mistaken for "no profile yet".
  const [meOf, setMeOf] = useState<string | null | undefined>(undefined)
  const [lost, setLost] = useState(false)
  // Coming back to the app draws everything again, since "in 2 hours" may have moved on.
  const [visit, setVisit] = useState(0)
  const [trouble, setTrouble] = useState<Trouble | null>(null)
  const say = useCallback((p: Trouble | null) => {
    if (p) play('error')
    setTrouble(p)
  }, [])
  const [user, setUser] = useState<string | null | undefined>(isDemo ? 'me' : undefined)
  const backend = useRef<AnyCall>(null)

  const start = useCallback(async (l: Lang) => {
    const key = 'scooch-demo'
    return isDemo ? (makeDemo(await AsyncStorage.getItem(key), l, (db) => void AsyncStorage.setItem(key, db), changed) as AnyCall) : online
  }, [])

  // Follow the phone sign-in, and listen for changes while signed in.
  useEffect(() => {
    if (isDemo) return
    let channels: RealtimeChannel[] = []
    let current: string | null | undefined
    const { data } = supabase!.auth.onAuthStateChange(async (event, session) => {
      // Opening the app offline can't renew an old sign-in. That isn't signing out, so go by the saved one.
      let id = session?.user.id ?? null
      if (!id && event === 'INITIAL_SESSION') {
        id = await savedSignIn()
        // Someone signed in or out while we were looking.
        if (current !== undefined) return
      }
      if (id === current) return
      current = id
      channels.forEach((c) => void supabase!.removeChannel(c))
      // Wait a moment, since the client must not be called from inside this callback.
      setTimeout(() => {
        if (current === id) channels = id ? listen(id) : []
      }, 0)
      setUser(id)
      changed()
    })
    return () => {
      data.subscription.unsubscribe()
      channels.forEach((c) => void supabase!.removeChannel(c))
    }
  }, [])

  useEffect(() => {
    void (async () => {
      const saved = (await AsyncStorage.getItem('scooch-lang')) as Lang | null
      const l = saved ?? (getLocales()[0]?.languageCode === 'vi' ? 'vi' : 'en')
      setLangState(l)
      backend.current = await start(l)
      changed()
    })()
    const sub = AppState.addEventListener('change', (s) => s === 'active' && (setVisit((v) => v + 1), changed()))
    return () => sub.remove()
  }, [start])

  useEffect(() => {
    let on = true
    let again: ReturnType<typeof setTimeout> | undefined
    let last = ''
    let told = false
    const look = () => {
      clearTimeout(again)
      if (!backend.current || user === undefined) return
      if (!user) {
        last = ''
        kept.clear()
        setLost(false)
        if (!isDemo) void AsyncStorage.removeItem(ME)
        dropDraft()
        setMeOf(null)
        return setMe(null)
      }
      const at = version
      load(backend.current, 'me', undefined).then(
        ({ data, text }) => {
          if (!on || at < version) return
          setLost(false)
          told = false
          if (text === last) return
          last = text
          setMe(data as Me | null)
          setMeOf(user)
          // Kept on the phone, so opening the app without a connection doesn't look like signing up again.
          if (!isDemo) void AsyncStorage.setItem(ME, JSON.stringify({ user, me: data }))
        },
        async (e) => {
          if (!on || at < version) return
          const p = troubleOf(e)
          const saved = isDemo ? null : await AsyncStorage.getItem(ME).catch(() => null)
          if (!on || at < version) return
          const stored = saved ? (JSON.parse(saved) as { user: string; me: Me | null }) : null
          // Refused: signed out or deleted, unless the sign-in is only waiting for a connection to renew itself.
          const waiting = p === 'sign-in' && !isDemo && (await renewing())
          if (!on || at < version) return
          if (p === 'sign-in' && !waiting) return setMeOf(user), setMe(null)
          setMe((m) => (m !== undefined ? m : ((stored?.user === user ? stored.me : null) ?? undefined)))
          if (!told) say('offline')
          told = true
          setLost(true)
          again = setTimeout(look, 5000)
        },
      )
    }
    look()
    watchers.add(look)
    return () => {
      on = false
      clearTimeout(again)
      watchers.delete(look)
    }
  }, [user, say])

  const ready = me !== undefined || lost
  useEffect(() => {
    if (ready) onReady()
  }, [ready, onReady])

  const store = useMemo<Store>(
    () => ({
      lang, me: me ?? null, trouble, say, refresh: changed, lost: lost && me === undefined,
      signedIn: !!user,
      checking: !!user && !isDemo && meOf !== user && !lost,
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
    [lang, me, meOf, trouble, say, start, user, lost, visit], // eslint-disable-line react-hooks/exhaustive-deps
  )
  return <Ctx.Provider value={store}>{ready ? children : null}</Ctx.Provider>
}

/**
 * Load something, and load it again whenever anything changes. A screen nobody
 * is looking at waits until it's back in view. Losing the connection keeps
 * what's already on screen; `problem` is only set when there's nothing to show.
 */
export function useData<K extends 'tables' | 'table' | 'reports' | 'stories' | 'thread' | 'search'>(action: K, args: Args<K>) {
  const { call } = useStore()
  const awake = useContext(Awake)
  const key = JSON.stringify(args)
  const [data, setData] = useState(() => kept.get(`${action}|${key}`)?.data as Result<K> | undefined)
  const [problem, setProblem] = useState<Trouble>()
  const latest = useRef(call)
  latest.current = call
  // Which version and which question the data on screen answers.
  const got = useRef({ key: data === undefined ? '' : `${action}|${key}`, at: -1, text: kept.get(`${action}|${key}`)?.text ?? '' })
  useEffect(() => {
    let on = true
    let again: ReturnType<typeof setTimeout> | undefined
    const id = `${action}|${key}`
    const look = () => {
      clearTimeout(again)
      const at = version
      load(latest.current as AnyCall, action, key).then(
        ({ data: d, text }) => {
          // A slow old answer never replaces a newer one.
          if (!on || (got.current.key === id && at < got.current.at)) return
          if (got.current.key !== id || got.current.text !== text) setData(d as Result<K>)
          got.current = { key: id, at, text }
          setProblem(undefined)
        },
        (e) => {
          if (!on) return
          const p = troubleOf(e)
          setProblem(p)
          if (p === 'offline') again = setTimeout(look, 5000)
        },
      )
    }
    if (got.current.key !== id || (awake && got.current.at !== version)) look()
    if (awake) watchers.add(look)
    return () => {
      on = false
      clearTimeout(again)
      watchers.delete(look)
    }
  }, [action, key, awake])
  return { data, problem: data !== undefined && problem === 'offline' ? undefined : problem }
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
