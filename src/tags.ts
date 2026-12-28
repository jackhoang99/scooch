import type { Person } from '../shared/core'
import { fold } from './search.ts'

/**
 * Tagging someone in a table's chat. A message keeps "@username", which is unique, and everyone reads it as
 * the person's name. While typing it's the name too, so "@Bảo Anh" becomes "@baoanh" on the way out.
 */
type Who = Pick<Person, 'id' | 'name' | 'username'>

const TAG = /@([a-z0-9._]*[a-z0-9_])/gi
const LETTER = /[\p{L}\p{M}\p{N}_]/u

/** What goes in the box for someone: their name, or their username when two people at the table share a name. */
export const tagFor = (p: Who, people: Who[]) => `@${people.some((x) => x.id !== p.id && fold(x.name) === fold(p.name)) ? p.username : p.name}`

/** The message in pieces, with who each tag is for. Someone who isn't at the table stays as plain words. */
export const tagParts = <P extends Who>(text: string, people: P[]): { text: string; person?: P }[] => {
  const out: { text: string; person?: P }[] = []
  let from = 0
  for (const m of text.matchAll(TAG)) {
    const person = people.find((p) => p.username === m[1].toLowerCase())
    // "an@linh" is an address, not a tag.
    if (!person || (m.index > 0 && LETTER.test(text[m.index - 1]))) continue
    if (m.index > from) out.push({ text: text.slice(from, m.index) })
    out.push({ text: `@${person.name}`, person })
    from = m.index + m[0].length
  }
  if (from < text.length) out.push({ text: text.slice(from) })
  return out
}

/** The same message in one line, for previews. */
export const readTags = (text: string, people: Who[]) => tagParts(text, people).map((x) => x.text).join('')
export const tags = (text: string, id: string | undefined, people: Who[]) => tagParts(text, people).some((x) => x.person?.id === id)

/** Names back into usernames, longest first so "@Linh Đan" isn't taken for "@Linh". */
export const sendTags = (text: string, people: Who[]) =>
  people
    .filter((p) => p.username && tagFor(p, people) === `@${p.name}`)
    .sort((a, b) => b.name.length - a.name.length)
    .reduce((s, p) => s.split(`@${p.name}`).reduce((done, rest) => done + (LETTER.test(rest[0] ?? '') ? `@${p.name}` : `@${p.username}`) + rest), text)

/** What's being typed after the last "@", or null when nobody is being tagged. */
export const tagging = (text: string) => {
  const m = /(?:^|\s)@([\p{L}\p{M}\p{N}._ ]{0,20})$/u.exec(text)
  return m && !m[1].endsWith(' ') ? m[1] : null
}
export const tagMatches = <P extends Who>(q: string, people: P[]) =>
  people.filter((p) => p.username && (fold(p.name).startsWith(fold(q)) || fold(p.name).split(' ').some((w) => w.startsWith(fold(q))) || p.username.startsWith(q.toLowerCase())))
/** Swaps what was being typed for the whole tag. */
export const putTag = (text: string, p: Who, people: Who[]) => text.replace(/@[\p{L}\p{M}\p{N}._ ]*$/u, () => `${tagFor(p, people)} `)
