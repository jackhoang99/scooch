import { router } from 'expo-router'
import type { Person } from '../shared/core'
import { ChatCircleIcon, ImagesIcon } from './icons'
import { PersonCard } from './PersonCard'
import { searchFor, userOf } from './Post'
import { useStore } from './store'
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
          <Btn tone="white" icon={<ImagesIcon size={20} color={c.ink} weight="bold" />} label={t('Xem bài đăng', 'See their posts')} onPress={() => then(() => searchFor(`@${userOf(p)}`, 'recent'))} />
        </>
      )}
    </Sheet>
  )
}
