import type { TableView } from '../shared/core'
import { MEAL } from '../shared/core'

const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/**
 * A Google Calendar "add event" link for a table you have a seat at. It opens
 * in the browser or the Calendar app, so it needs no calendar permission.
 */
export const calendarLink = (x: TableView, details: string) => {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Scooch · ${x.title}`,
    dates: `${stamp(x.at)}/${stamp(x.at + MEAL)}`,
    details,
    location: x.where ? [x.where.place, x.where.address, x.city].filter(Boolean).join(', ') : `${x.area}, ${x.city}`,
  })
  return `https://calendar.google.com/calendar/render?${q}`
}
