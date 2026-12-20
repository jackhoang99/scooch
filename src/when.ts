import type { Lang } from './words'

const DAY = 86400_000
const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0)
export const clockTime = (t: number) => new Date(t).toTimeString().slice(0, 5)
const daysAway = (t: number) => Math.round((midnight(t) - midnight(Date.now())) / DAY)

/** "Trưa nay 12:00", "Tối mai 19:00", "T7 19/12, 18:30". */
export const when = (t: number, lang: Lang) => {
  const d = daysAway(t)
  const h = new Date(t).getHours() + new Date(t).getMinutes() / 60
  const i = h < 10.5 ? 0 : h < 14 ? 1 : h < 17.5 ? 2 : 3
  if (d === 0 || d === 1) {
    const part = lang === 'vi' ? ['Sáng', 'Trưa', 'Chiều', 'Tối'][i] + (d ? ' mai' : ' nay') : d ? 'Tomorrow' : ['This morning', 'Lunch today', 'This afternoon', 'Tonight'][i]
    return `${part} ${clockTime(t)}`
  }
  return `${day(t, lang)}, ${clockTime(t)}`
}
export const day = (t: number, lang: Lang) => {
  const d = new Date(t)
  const away = daysAway(t)
  if (away === 0) return lang === 'vi' ? 'Hôm nay' : 'Today'
  if (away === 1) return lang === 'vi' ? 'Ngày mai' : 'Tomorrow'
  const name = lang === 'vi' ? ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]
  return `${name} ${d.getDate()}/${d.getMonth() + 1}`
}
export const money = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}tr` : `${Math.round(n / 1000)}k`)
/** In Vietnamese, 1998 is "98" and 2001 is "2k1". In English, "’01". */
export const gen = (year: number, lang: Lang) => (lang === 'en' ? `’${String(year).slice(2)}` : year >= 2000 ? `2k${year - 2000 || ''}` : String(year).slice(2))
/** "5 phút trước", "3h ago", "2 ngày trước". */
export const ago = (t: number, lang: Lang) => {
  const m = Math.max(1, Math.round((Date.now() - t) / 60_000))
  if (m < 60) return lang === 'vi' ? `${m} phút trước` : `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return lang === 'vi' ? `${h} giờ trước` : `${h}h ago`
  const d = Math.round(h / 24)
  return lang === 'vi' ? `${d} ngày trước` : `${d}d ago`
}

/** "5 hrs 19 mins", then "49 mins", then "45 secs" in the last minute. */
export const timeLeft = (ms: number, lang: Lang) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  if (s < 60) return lang === 'vi' ? `${s} giây` : `${s} sec${s === 1 ? '' : 's'}`
  const m = Math.ceil(s / 60)
  const h = Math.floor(m / 60)
  const mm = m % 60
  if (lang === 'vi') return h ? `${h} giờ${mm ? ` ${mm} phút` : ''}` : `${m} phút`
  const hrs = `${h} hr${h === 1 ? '' : 's'}`
  const mins = (n: number) => `${n} min${n === 1 ? '' : 's'}`
  return h ? (mm ? `${hrs} ${mins(mm)}` : hrs) : mins(m)
}

/** How long a meal is: "1 hour", "1.5 hours"; "1 tiếng", "1 tiếng rưỡi". Short: "1.5h". */
export const long = (ms: number, lang: Lang, short = false) => {
  const h = ms / 3600_000
  if (short) return `${h}h`
  if (lang === 'vi') return `${Math.floor(h)} tiếng${h % 1 ? ' rưỡi' : ''}`
  return `${h} hour${h === 1 ? '' : 's'}`
}
