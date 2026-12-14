import AsyncStorage from '@react-native-async-storage/async-storage'
import { getRandomBytes } from 'expo-crypto'
import { getLocales } from 'expo-localization'
import * as SecureStore from 'expo-secure-store'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AppState, Platform } from 'react-native'
import { Nope, isProblem, reads } from '../shared/core'
import type { Action, Args, Me, Problem, Result } from '../shared/core'
import { makeDemo } from './demo'
import { problemText } from './words'
import type { Lang, Two } from './words'

const server = process.env.EXPO_PUBLIC_SERVER_URL?.replace(/\/$/, '')
export const isDemo = !server
export type Trouble = Problem | 'offline'
type Call = <K extends Action>(action: K, ...args: Args<K> extends undefined ? [] : [Args<K>]) => Promise<Result<K>>
type AnyCall = (action: Action, args?: unknown) => Promise<unknown>

type Store = {
  lang: Lang
  setLang: (l: Lang) => void
  t: (...two: Two) => string
  /** null until a profile exists. */
  me: Me | null
  call: Call
  version: number
  trouble: Trouble | null
  say: (p: Trouble | null) => void
}
const Ctx = createContext<Store>(null!)
export const useStore = () => useContext(Ctx)

const secret = async () => {
  const native = Platform.OS !== 'web'
  const old = native ? await SecureStore.getItemAsync('scooch-key') : await AsyncStorage.getItem('scooch-key')
  if (old) return old
  const made = Array.from(getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('')
  await (native ? SecureStore.setItemAsync('scooch-key', made) : AsyncStorage.setItem('scooch-key', made))
  return made
}

const online = async (changed: () => void): Promise<AnyCall> => {
  const key = await secret()
  let wait = 1000
  const listen = () => {
    const ws = new WebSocket(server!.replace(/^http/, 'ws'))
    ws.onopen = () => {
      wait = 1000
      ws.send(key)
      changed()
    }
    ws.onmessage = changed
    ws.onclose = () => setTimeout(listen, (wait = Math.min(wait * 2, 30_000)))
  }
  listen()
  return async (action, args) => {
    let r: Response
    try {
      r = await fetch(`${server}/${action}`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify(args) })
    } catch {
      throw new Error('offline')
    }
    const out = await r.json().catch(() => ({}))
    if (!r.ok) throw isProblem(out?.problem) ? new Nope(out.problem) : new Error('offline')
    return out
  }
}

export const troubleOf = (e: unknown): Trouble => {
  if (e instanceof Nope) return e.problem
  if (e instanceof Error && e.message === 'offline') return 'offline'
  throw e
}

export function StoreProvider({ children, onReady }: { children: ReactNode; onReady: () => void }) {
  const [lang, setLangState] = useState<Lang>('vi')
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  const [version, setVersion] = useState(0)
  const [trouble, say] = useState<Trouble | null>(null)
  const backend = useRef<AnyCall>(null)
  const changed = useCallback(() => setVersion((v) => v + 1), [])

  const start = useCallback(async (l: Lang) => {
    const key = 'scooch-demo'
    return isDemo ? (makeDemo(await AsyncStorage.getItem(key), l, (db) => void AsyncStorage.setItem(key, db), changed) as AnyCall) : online(changed)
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
    if (!backend.current) return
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
  }, [version])

  const ready = me !== undefined
  useEffect(() => {
    if (ready) onReady()
  }, [ready, onReady])

  const store = useMemo<Store>(
    () => ({
      lang, me: me ?? null, version, trouble, say,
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
    [lang, me, version, trouble, start, changed],
  )
  return <Ctx.Provider value={store}>{ready ? children : null}</Ctx.Provider>
}

/** Load something, and load it again whenever anything changes. */
export function useData<K extends 'tables' | 'table'>(action: K, args: Args<K>) {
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
