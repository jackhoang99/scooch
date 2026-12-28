import type { Me, Person, TableView } from '../shared/core'
import type { Sticker } from '../shared/core'
import { extra, stickerArt } from './art'
import { unseen } from './unread'
import type { Two } from './words'
import { noteName, offWords, softNotes, stickerName } from './words'

/** One line in the inbox's Scooch tab: what's going on at your tables and with your friends, newest first. */
export type Notice = {
  key: string
  /** Where a tap goes. Nowhere for a note from a table of two, since opening it would say who wrote it. */
  to?: string
  title: string
  body: string
  at: number
  who?: Pick<Person, 'mascot' | 'color'>
  /** A picture when there's no person to show. */
  art?: number
  /** A message from Scooch with room for a few lines, rather than one. */
  long?: boolean
  /** Something waiting on you, counted in the badge. */
  todo?: boolean
}

type T = (vi: string, en: string) => string

/**
 * Built from what's true right now, the same moments the drop-in banners and
 * pushes cover: people asking at your tables, friend requests, invites
 * answered, meals to hand out stickers for, tables called off, new matches.
 */
/** A sticker you got, as act_got_stickers gives it. */
export type GotSticker = { meal: string; title: string; sticker: Sticker; at: number }

/** A note someone left about you, as act_got_feedback gives it. */
export type GotNote = { notes: string[]; text: string; at: number; meal?: string }

export function noticesFor(mine: TableView[], me: Me, t: T, got: GotSticker[] = [], notes: GotNote[] = []): Notice[] {
  const out: Notice[] = []
  const two = (x: Two) => t(...x)
  for (const x of mine) {
    const at = `/table/${x.id}`
    if (x.mine === 'host')
      for (const a of x.asks)
        if (a.state === 'waiting')
          out.push({
            key: `ask:${x.id}:${a.person.id}`, to: at, who: a.person, at: a.at, todo: true,
            title: a.plus ? t(`${a.person.name} và ${a.plus.name} xin hai ghế`, `${a.person.name} and ${a.plus.name} asked for two stools`) : t(`${a.person.name} xin một ghế`, `${a.person.name} asked for a stool`),
            body: `“${a.answer}” · ${x.title}`,
          })
    for (const i of x.invites ?? [])
      if (i.state !== 'waiting')
        out.push({
          key: `invite:${x.id}:${i.person.id}`, to: at, who: i.person, at: x.at - 1,
          title: i.state === 'accepted' ? t(`${i.person.name} nhận lời rồi!`, `${i.person.name} is coming!`) : t(`${i.person.name} không đi được`, `${i.person.name} can’t make it`),
          body: x.title,
        })
    if (x.heir === me.id) out.push({ key: `heir:${x.id}`, to: at, who: x.host, at: x.at, todo: true, title: t(`${x.host.name} nhờ bạn làm chủ bàn`, `${x.host.name} wants you to host`), body: x.title })
    if (x.mine === 'standby' && !x.over) out.push({ key: `standby:${x.id}`, to: at, art: extra.eyes, at: x.at, title: t('Bạn đang trong hàng chờ', 'You’re on the waitlist'), body: x.title })
    if (x.mine === 'expired' && !x.over) out.push({ key: `expired:${x.id}`, to: at, art: extra.sleep, at: x.at, title: t('Yêu cầu xin ghế đã hết hạn', 'Your request ran out'), body: x.title })
    if (x.toThank.length > 0)
      out.push({ key: `thank:${x.id}`, to: `/thanks/${x.id}`, art: extra.party, at: x.at, todo: true, title: t(`Bữa “${x.title}” thế nào?`, `How was “${x.title}”?`), body: t('Dán sticker cho từng người trong bàn.', 'Give everyone at the table a sticker.') })
  }
  for (const f of me.friendAsks ?? [])
    out.push({ key: `befriend:${f.id}`, to: '/friends', who: f, at: Date.now(), todo: true, title: t(`${f.name} muốn làm bạn ăn với bạn`, `${f.name} wants to be food friends`), body: t('Bấm để trả lời', 'Tap to answer') })
  for (const n of me.notices ?? [])
    out.push({
      key: `off:${n.id}`, to: '/plans', art: extra.sleep, at: Date.now() - 1,
      title: n.removed ? t('Bạn không còn ghế ở bàn này', 'You no longer have a stool here') : two(offWords(n).title),
      body: n.removed ? n.title : two(offWords(n).why),
    })
  for (const id of me.alertTables ?? [])
    out.push({ key: `match:${id}`, to: `/table/${id}`, art: extra.bell, at: Date.now() - 2, title: t('Có bàn mới hợp với bạn!', 'A table you’d like just opened'), body: t('Bấm để xem trước khi kín chỗ.', 'Have a look before it fills up.') })
  // Stickers people gave you: new until you've looked at this tab.
  for (const g of got)
    out.push({ key: `sticker:${g.meal}:${g.sticker}:${g.at}`, to: `/table/${g.meal}`, art: stickerArt[g.sticker], at: g.at, todo: unseen('stickers', g.at), title: t(`Bạn nhận được sticker “${two(stickerName[g.sticker])}”`, `You got a “${two(stickerName[g.sticker])}” sticker`), body: t(`Từ một người ở bàn ${g.title}`, `From someone at ${g.title}`) })
  // Notes people left about you, passed along by Scooch: what they ticked (kind words first) and their line.
  for (const n of notes) {
    const ticked = [...n.notes].sort((a, b) => Number(softNotes.has(a)) - Number(softNotes.has(b))).map((x) => two(noteName[x as keyof typeof noteName] ?? [x, x]))
    out.push({
      key: `note:${n.at}:${n.notes.join(',')}:${n.text.length}`, to: n.meal && `/table/${n.meal}`, art: extra.party, at: n.at, long: true, todo: unseen('notes', n.at),
      title: t('Scooch: một người ăn cùng bạn nhắn', 'Scooch: someone you ate with says'),
      body: [ticked.join(' · '), n.text && `“${n.text}”`].filter(Boolean).join('\n'),
    })
  }
  // Things waiting on you first, then the newest.
  return out.sort((a, b) => Number(!!b.todo) - Number(!!a.todo) || b.at - a.at)
}
