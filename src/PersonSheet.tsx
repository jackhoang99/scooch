import type { Person } from '../shared/core'
import { PersonCard } from './PersonCard'
import { Sheet } from './ui'

/** Someone's whole profile, opened from a post, a comment or a face. */
export function PersonSheet({ person: p, onClose }: { person: Person | null; onClose: () => void }) {
  return <Sheet open={!!p} onClose={onClose}>{p && <PersonCard person={p} leave={onClose} />}</Sheet>
}
