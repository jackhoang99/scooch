import { useEffect, useState } from 'react'
import { Nope, isProblem } from '../shared/core'
import type { City, Spot } from '../shared/places'
import { demoDetails, demoRating, demoSearch } from './demoPlaces'
import { supabase } from './supabase'

/**
 * Restaurants from Google Maps. Google doesn't allow copying its places into
 * our own database, so hosts search Google live, and a table keeps only the
 * place's Google id and where it is. Ratings are fetched fresh each time.
 * The Google key lives in the "places" Supabase function, never in the app.
 */
export type Found = Spot & {
  placeId: string; name: string; address: string; rating: number | null; count: number; price: number | null
  /** Google's name for the place's first photo (or `dish:<dish>` in the demo), and who took it. */
  photo?: string | null; photoBy?: string | null
  /** A ready address for that photo at thumbnail size, sent along with the search results. */
  thumb?: string | null
}
/** The thumbnail width the places function fetches with search results. */
const THUMB = 170
/** What Google says about a place, for a host deciding where to eat. */
export type Details = {
  placeId: string
  url: string | null
  summary: string | null
  openNow: boolean | null
  hours: string[]
  photos: { name: string; by: string | null }[]
  reviews: { by: string; face: string | null; rating: number | null; when: string; text: string }[]
}
/** A table's place on Google. The link only comes back to people at the table. */
export type Rating = { rating: number | null; count: number; price: number | null; url: string | null }

async function ask<T>(body: object): Promise<T> {
  const { data, error } = await supabase!.functions.invoke('places', { body })
  if (error) throw new Error('offline')
  if (data && typeof data === 'object' && 'problem' in data) throw isProblem(data.problem) ? new Nope(data.problem) : new Error('offline')
  return data as T
}

/** Restaurants and cafés matching what the host typed, near the city. */
export const searchPlaces = async (text: string, city: City, lang: 'vi' | 'en'): Promise<Found[]> => {
  if (!supabase) return demoSearch(text, city, lang)
  const found = await ask<Found[]>({ kind: 'search', text, city, lang })
  // Thumbnails that came with the results are ready at once, for the list and the picked place.
  for (const f of found) if (f.photo && f.thumb) for (const w of [THUMB, 160]) photos.set(`${f.photo}@${w}`, Promise.resolve(f.thumb))
  return found
}

/** The Google rating of a table's place, for anyone who can see the table. */
export const ratingOf = (table: string, lang: 'vi' | 'en'): Promise<Rating | null> =>
  supabase ? ask({ kind: 'rating', table, lang }) : Promise.resolve(demoRating(table))

/** Photos, hours and reviews of one place. */
export const placeDetails = (placeId: string, lang: 'vi' | 'en'): Promise<Details> =>
  supabase ? ask({ kind: 'details', placeId, lang }) : Promise.resolve(demoDetails(placeId, lang))

// Each photo is fetched once per size while the app is open: every one costs a Google call.
const photos = new Map<string, Promise<string | null>>()
/** A short-lived address for a Google photo. Demo photos (`dish:...`) have none. */
export const photoUrl = (name: string, width: number): Promise<string | null> => {
  if (!supabase || name.startsWith('dish:')) return Promise.resolve(null)
  const key = `${name}@${width}`
  if (!photos.has(key)) {
    const p = ask<{ url: string | null }>({ kind: 'photo', name, width }).then((r) => r.url, () => (photos.delete(key), null))
    photos.set(key, p)
  }
  return photos.get(key)!
}

export function usePhotoUrl(name: string | null | undefined, width: number) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    setUrl(null)
    if (!name) return
    let on = true
    void photoUrl(name, width).then((u) => on && setUrl(u))
    return () => void (on = false)
  }, [name, width])
  return url
}

export function useRating(table: string, rated: boolean, lang: 'vi' | 'en') {
  const [rating, setRating] = useState<Rating | null>(null)
  useEffect(() => {
    if (!rated) return setRating(null)
    let on = true
    ratingOf(table, lang).then((r) => on && setRating(r), () => on && setRating(null))
    return () => void (on = false)
  }, [table, rated, lang])
  return rating
}
