import { dishes, lengths, pays, tableLangs, vibes } from '../shared/core.ts'
import type { Dish, Pay, TableLang, Vibe } from '../shared/core.ts'
import { areas, cities } from '../shared/places.ts'
import type { City } from '../shared/places.ts'

/** A table someone started to open and hasn't finished. */
export type Draft = {
  step: number; dish: Dish; city: City; area: string; place: string; address: string; date: number; hour: number | null
  title: string; seats: number; womenOnly: boolean; pay: Pay; amount: string; question: string; talk: TableLang
  /** Older drafts have none of these. */
  lgbtq?: boolean
  mins?: number
  vibe?: Vibe | null
}
/** The draft as the phone keeps it: whose it is, and when they last touched it. */
export type Kept = { by: string; at: number; draft: Draft }

const WEEK = 7 * 86400_000
const str = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '')

/**
 * A saved draft, made safe to carry on with: only for the person who wrote it,
 * for a week, with a day that has passed taken off. Null when there's nothing to resume.
 */
export const revive = (saved: unknown, by: string, days: number[], now: number): Draft | null => {
  const k = saved as Partial<Kept> | null
  const d = k?.draft
  if (!k || !d || typeof d !== 'object' || k.by !== by || typeof k.at !== 'number' || now - k.at > WEEK) return null
  if (!dishes.includes(d.dish) || !cities.includes(d.city) || !pays.includes(d.pay) || !tableLangs.includes(d.talk)) return null
  const sameDay = days.includes(d.date)
  const draft: Draft = {
    dish: d.dish, city: d.city, pay: d.pay, talk: d.talk,
    area: (areas[d.city] as readonly string[]).includes(d.area) ? d.area : '',
    place: str(d.place, 60), address: str(d.address, 120), title: str(d.title, 60), question: str(d.question, 120), amount: str(d.amount, 4),
    date: sameDay ? d.date : days[0], hour: sameDay && typeof d.hour === 'number' ? d.hour : null,
    seats: Number.isInteger(d.seats) ? Math.min(8, Math.max(2, d.seats)) : 4,
    womenOnly: d.womenOnly === true,
    ...(d.lgbtq === true ? { lgbtq: true } : {}),
    ...(vibes.includes(d.vibe as Vibe) ? { vibe: d.vibe } : {}),
    ...(lengths.includes(d.mins as number) ? { mins: d.mins } : {}),
    step: [0, 1, 2, 3].includes(d.step) ? d.step : 0,
  }
  // Back to the step with the missing piece, rather than failing at the very end.
  const at = draft.hour === null ? 0 : new Date(draft.date).setHours(Math.floor(draft.hour), (draft.hour % 1) * 60)
  if (at < now + 20 * 60_000 || !draft.area || draft.place.trim().length < 2 || draft.address.trim().length < 5) draft.step = Math.min(draft.step, 1)
  return draft
}
