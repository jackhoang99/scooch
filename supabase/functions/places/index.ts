// Restaurants and ratings from Google Maps, for signed-in people only.
//
// Google's terms don't allow copying its places into our own database, so the
// app searches Google live through here, and a table keeps only the place id
// and coordinates. The key stays on the server: set it once with
//
//   supabase secrets set GOOGLE_MAPS_KEY=...
//   supabase functions deploy places
//
// Every call first asks the database whether this person may make it, which
// also counts it against their daily limit, since each Google call costs money.
import { createClient } from 'npm:@supabase/supabase-js@2'

const KEY = Deno.env.get('GOOGLE_MAPS_KEY') ?? ''
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

// Kept in step with shared/places.ts.
const middles: Record<string, [number, number]> = {
  'Sài Gòn': [10.7769, 106.7009],
  'Hà Nội': [21.0278, 105.8342],
  'Đà Nẵng': [16.0544, 108.2022],
}
const PRICES: Record<string, number> = {
  PRICE_LEVEL_FREE: 0, PRICE_LEVEL_INEXPENSIVE: 1, PRICE_LEVEL_MODERATE: 2, PRICE_LEVEL_EXPENSIVE: 3, PRICE_LEVEL_VERY_EXPENSIVE: 4,
}
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
/** Problems go back the way the app's actions report them. */
const problem = (p: string) => json({ problem: p })
const known = ['sign-in', 'banned', 'too-fast', 'bad-input', 'gone']
const fromDb = (e: { message?: string }) => problem(known.includes(e.message ?? '') ? e.message! : 'offline')

type Place = {
  id: string
  displayName?: { text: string }
  formattedAddress?: string
  shortFormattedAddress?: string
  location?: { latitude: number; longitude: number }
  rating?: number
  userRatingCount?: number
  priceLevel?: string
  googleMapsUri?: string
  businessStatus?: string
  photos?: { name: string; authorAttributions?: { displayName?: string }[] }[]
  reviews?: { rating?: number; text?: { text?: string }; originalText?: { text?: string }; relativePublishTimeDescription?: string; authorAttribution?: { displayName?: string; photoUri?: string } }[]
  currentOpeningHours?: { openNow?: boolean }
  regularOpeningHours?: { weekdayDescriptions?: string[] }
  editorialSummary?: { text?: string }
}
// A photo's name looks like places/<place id>/photos/<photo id>. Nothing else goes to Google's photo URL.
const PHOTO = /^places\/[A-Za-z0-9_-]{1,300}\/photos\/[A-Za-z0-9_-]{1,1000}$/
const PLACE = /^[A-Za-z0-9_-]{1,300}$/
/** How wide the search list's thumbnails are, in pixels (src/google.ts asks for the same). */
const THUMB = 170
const firstPhoto = (p: Place) => (p.photos?.[0] ? { photo: p.photos[0].name, photoBy: p.photos[0].authorAttributions?.[0]?.displayName ?? null } : { photo: null, photoBy: null })
const google = async (url: string, fields: string, body?: unknown) => {
  const r = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY, 'X-Goog-FieldMask': fields },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!r.ok) {
    // Only the status and Google's own reason, never the key or what was searched.
    const e = (await r.json().catch(() => null))?.error
    const why = e?.details?.find((d: { reason?: string }) => d.reason)?.reason
    console.error(`google ${r.status} ${e?.status ?? ''} ${why ?? ''}`)
    throw new Error(`google ${r.status}`)
  }
  return r.json()
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (!KEY) return problem('offline')
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: auth } = await admin.auth.getUser(token)
  const who = auth?.user?.id
  if (!who) return problem('sign-in')
  let a: Record<string, unknown>
  try {
    a = await req.json()
  } catch {
    return problem('bad-input')
  }
  const lang = a.lang === 'en' ? 'en' : 'vi'

  try {
    if (a.kind === 'search') {
      const text = typeof a.text === 'string' ? a.text.replace(/\s+/g, ' ').trim() : ''
      const middle = typeof a.city === 'string' ? middles[a.city] : undefined
      if (text.length < 2 || text.length > 80 || !middle) return problem('bad-input')
      const { error } = await admin.rpc('google_ok', { who })
      if (error) return fromDb(error)
      const out = await google(
        'https://places.googleapis.com/v1/places:searchText',
        'places.id,places.displayName,places.formattedAddress,places.shortFormattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.businessStatus,places.photos',
        {
          textQuery: `${text} ${a.city}`,
          languageCode: lang,
          regionCode: 'VN',
          pageSize: 10,
          locationBias: { circle: { center: { latitude: middle[0], longitude: middle[1] }, radius: 25000 } },
        },
      )
      const places = ((out.places ?? []) as Place[])
        .filter((p) => p.location && p.displayName && p.businessStatus !== 'CLOSED_PERMANENTLY')
        .map((p) => ({
          placeId: p.id,
          name: p.displayName!.text.slice(0, 60),
          address: (p.shortFormattedAddress ?? p.formattedAddress ?? '').slice(0, 120),
          lat: p.location!.latitude,
          lng: p.location!.longitude,
          rating: p.rating ?? null,
          count: p.userRatingCount ?? 0,
          price: p.priceLevel ? (PRICES[p.priceLevel] ?? null) : null,
          ...firstPhoto(p),
        }))
      // The list's thumbnails come with the results, fetched side by side here, instead of the
      // phone asking for each one after the list shows (one round trip each, seconds on a slow line).
      const thumbs = await Promise.all(
        places.map((p) => (p.photo ? google(`https://places.googleapis.com/v1/${p.photo}/media?maxWidthPx=${THUMB}&skipHttpRedirect=true`, 'photoUri').then((o) => (typeof o.photoUri === 'string' ? o.photoUri : null), () => null) : null)),
      )
      return json(places.map((p, i) => ({ ...p, thumb: thumbs[i] })))
    }

    // A thumbnail or a big photo. Google hands back a short-lived picture address without our key in it.
    if (a.kind === 'photo') {
      const name = typeof a.name === 'string' ? a.name : ''
      const w = Math.round(Number(a.width))
      if (!PHOTO.test(name) || !(w >= 64 && w <= 1600)) return problem('bad-input')
      const { error } = await admin.rpc('google_ok', { who })
      if (error) return fromDb(error)
      const out = await google(`https://places.googleapis.com/v1/${name}/media?maxWidthPx=${w}&skipHttpRedirect=true`, 'photoUri')
      return json({ url: typeof out.photoUri === 'string' ? out.photoUri : null })
    }

    // Everything a host wants to know before choosing a place: photos, opening hours and what people say.
    if (a.kind === 'details') {
      const id = typeof a.placeId === 'string' ? a.placeId : ''
      if (!PLACE.test(id)) return problem('bad-input')
      const { error } = await admin.rpc('google_ok', { who })
      if (error) return fromDb(error)
      const p = (await google(
        `https://places.googleapis.com/v1/places/${id}?languageCode=${lang}`,
        'id,displayName,formattedAddress,location,rating,userRatingCount,priceLevel,googleMapsUri,photos,reviews,currentOpeningHours.openNow,regularOpeningHours.weekdayDescriptions,editorialSummary',
      )) as Place
      return json({
        placeId: p.id,
        url: p.googleMapsUri ?? null,
        summary: p.editorialSummary?.text ?? null,
        openNow: p.currentOpeningHours?.openNow ?? null,
        hours: (p.regularOpeningHours?.weekdayDescriptions ?? []).slice(0, 7),
        photos: (p.photos ?? []).slice(0, 6).map((x) => ({ name: x.name, by: x.authorAttributions?.[0]?.displayName ?? null })),
        reviews: (p.reviews ?? []).slice(0, 5).map((r) => ({
          by: r.authorAttribution?.displayName ?? '',
          face: r.authorAttribution?.photoUri ?? null,
          rating: r.rating ?? null,
          when: r.relativePublishTimeDescription ?? '',
          text: (r.text?.text ?? r.originalText?.text ?? '').slice(0, 600),
        })),
      })
    }

    if (a.kind === 'rating') {
      // The database says whether this person may see the table, and whether they're at it.
      const { data, error } = await admin.rpc('place_of', { who, meal: typeof a.table === 'string' ? a.table : '' })
      if (error) return fromDb(error)
      if (!data) return json(null)
      const p = (await google(
        `https://places.googleapis.com/v1/places/${encodeURIComponent(data.placeId)}?languageCode=${lang}`,
        'rating,userRatingCount,priceLevel,googleMapsUri',
      )) as Place
      return json({
        rating: p.rating ?? null,
        count: p.userRatingCount ?? 0,
        price: p.priceLevel ? (PRICES[p.priceLevel] ?? null) : null,
        // The link would give the place away, so only people at the table get it.
        url: data.inside ? (p.googleMapsUri ?? null) : null,
      })
    }
  } catch {
    return problem('offline')
  }
  return problem('bad-input')
})
