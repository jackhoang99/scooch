import { router } from 'expo-router'

/**
 * Tapping something twice quickly would open its screen twice, one on top of
 * the other, and the phone stutters building both. A second push within a
 * moment of the last one is dropped, everywhere in the app at once.
 *
 * expo-router fills in the real `router.push` only after the first render (and
 * again if the navigator remounts), so the guard can't hold on to the push it
 * finds at startup: `push` becomes a property that keeps whatever expo-router
 * sets and hands out a guarded version of it.
 */
const GAP = 600
let last = 0
let real: typeof router.push = router.push
const guarded = ((...args: Parameters<typeof router.push>) => {
  const now = Date.now()
  if (now - last < GAP) return
  last = now
  return real(...args)
}) as typeof router.push
Object.defineProperty(router, 'push', {
  configurable: true,
  enumerable: true,
  get: () => guarded,
  set: (fn: typeof router.push) => {
    real = fn
  },
})

/**
 * Open a chat from a message notification or banner with Messages underneath
 * it, so Back lands in Messages rather than wherever the phone happened to be.
 */
export function openChat(path: string) {
  last = Date.now()
  real('/inbox')
  real(path as never)
}

/**
 * Run a navigation as soon as the app can navigate. A notification tapped
 * while the app was closed is handled as the app starts, a moment before its
 * screens exist, and the router refuses to move until they do.
 */
export function whenReady(go: () => void, tries = 40) {
  try {
    go()
  } catch (e) {
    if (tries <= 0) throw e
    setTimeout(() => whenReady(go, tries - 1), 50)
  }
}
