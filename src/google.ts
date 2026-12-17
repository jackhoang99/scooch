import { useEffect, useState } from 'react'
import { Nope, isProblem } from '../shared/core'
import type { City, Spot } from '../shared/places'
import { demoRating, demoSearch } from './demoPlaces'
import { supabase } from './supabase'

/**
 * Restaurants from Google Maps. Google doesn't allow copying its places into
 * our own database, so hosts search Google live, and a table keeps only the
 * place's Google id and where it is. Ratings are fetched fresh each time.
 * The Google key lives in the "places" Supabase function, never in the app.
 */
export type Found = Spot & { placeId: string; name: string; address: string; rating: number | null; count: number; price: number | null }
/** A table's place on Google. The link only comes back to people at the table. */
export type Rating = { rating: number | null; count: number; price: number | null; url: string | null }

async function ask<T>(body: object): Promise<T> {
  const { data, error } = await supabase!.functions.invoke('places', { body })
  if (error) throw new Error('offline')
  if (data && typeof data === 'object' && 'problem' in data) throw isProblem(data.problem) ? new Nope(data.problem) : new Error('offline')
  return data as T
}

/** Restaurants and cafés matching what the host typed, near the city. */
export const searchPlaces = (text: string, city: City, lang: 'vi' | 'en'): Promise<Found[]> =>
  supabase ? ask({ kind: 'search', text, city, lang }) : Promise.resolve(demoSearch(text, city, lang))

/** The Google rating of a table's place, for anyone who can see the table. */
export const ratingOf = (table: string, lang: 'vi' | 'en'): Promise<Rating | null> =>
  supabase ? ask({ kind: 'rating', table, lang }) : Promise.resolve(demoRating(table))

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
