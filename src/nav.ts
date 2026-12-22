import { router } from 'expo-router'

/**
 * Tapping something twice quickly would open its screen twice, one on top of
 * the other, and the phone stutters building both. A second push within a
 * moment of the last one is dropped, everywhere in the app at once.
 */
const GAP = 600
let last = 0
const push = router.push.bind(router)
router.push = ((...args: Parameters<typeof push>) => {
  const now = Date.now()
  if (now - last < GAP) return
  last = now
  return push(...args)
}) as typeof router.push
