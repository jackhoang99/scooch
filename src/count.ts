import type { Message } from '../shared/core.ts'

/** How many messages at the end of a chat are from other people and came after `read`. Anything before your own last one counts as read. */
export const newSince = (chat: Pick<Message, 'from' | 'at'>[], me: string | undefined, read: number) =>
  chat.slice(chat.findLastIndex((m) => m.from === me) + 1).filter((m) => m.at > read).length

/** The number as a small badge says it. */
export const upToNine = (n: number) => (n > 9 ? '9+' : `${n}`)
