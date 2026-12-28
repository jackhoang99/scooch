import { router } from 'expo-router'
import type { Person } from '../shared/core'
import type { City } from '../shared/places'
import { ChatCircleIcon, ImagesIcon } from './icons'
import { PersonCard } from './PersonCard'
import { searchFor, userOf } from './Post'
import { useData, useStore } from './store'
import { c } from './theme'
import { Btn, Sheet } from './ui'

/** Someone's whole profile, opened from a post or a comment, with their other posts, and a message if you're food friends. */
export function PersonSheet({ person: p, onClose }: { person: Person | null; onClose: () => void }) {
  const { t, me } = useStore()
  // Let the sheet slide away first: iPhones won't open a page over one that's closing.
  const then = (f: () => void) => (onClose(), setTimeout(f, 400))
  return (
    <Sheet open={!!p} onClose={onClose}>
      {p && (
        <>
          <PersonCard person={p} />
          {me?.friends.some((f) => f.id === p.id) && <Btn icon={<ChatCircleIcon size={20} color={c.white} weight="bold" />} label={t(`Nhắn ${p.name}`, `Message ${p.name}`)} onPress={() => then(() => router.push(`/friend/${p.id}`))} />}
          {me && <TheirPosts key={p.id} person={p} city={me.city} onPress={() => then(() => searchFor(`@${userOf(p)}`, 'recent'))} />}
        </>
      )}
    </Sheet>
  )
}

/** The way to their posts, only once they have one there for you to see. */
function TheirPosts({ person: p, city, onPress }: { person: Person; city: City; onPress: () => void }) {
  const { t } = useStore()
  const { data } = useData('search', { city, q: `@${userOf(p)}` })
  if (!data?.posts.some((x) => x.author.id === p.id)) return null
  return <Btn tone="white" icon={<ImagesIcon size={20} color={c.ink} weight="bold" />} label={t('Xem bài đăng', 'See their posts')} onPress={onPress} />
}
