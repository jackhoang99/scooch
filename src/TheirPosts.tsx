import { useData, useStore } from './store'
import type { City } from '../shared/places'
import type { Person } from '../shared/core'
import { ImagesIcon } from './icons'
import { userOf } from './Post'
import { c } from './theme'
import { Btn } from './ui'

/** The way to someone's posts, in search under their @username. Only there once they've posted something you can see. */
export function TheirPosts({ person: p, onOpen }: { person: Person; onOpen: (q: string, city: City) => void }) {
  const { t, me } = useStore()
  const mine = me?.city ?? 'Sài Gòn'
  const q = `@${userOf(p)}`
  // Posts belong to a city. Look in yours, then in the one that's open, which may not be the same.
  const { data: here } = useData('search', { city: mine, q })
  const { data: open } = useData('search', { city: 'Sài Gòn', q })
  const wrote = (x: typeof here) => !!x?.posts.some((y) => y.author.id === p.id)
  const city = wrote(here) ? mine : wrote(open) ? 'Sài Gòn' : null
  if (!city) return null
  return <Btn tone="white" icon={<ImagesIcon size={20} color={c.ink} weight="bold" />} label={t('Xem bài đăng', 'See their posts')} onPress={() => onOpen(q, city)} style={{ minHeight: 50 }} />
}
