import { Image } from 'expo-image'
import { useEffect, useState } from 'react'
import { ScrollView, View } from 'react-native'
import type { Dish } from '../shared/core'
import { areaMiddle, metres } from '../shared/places'
import { dishArt } from './art'
import { placeDetails, usePhotoUrl } from './google'
import type { Details, Found } from './google'
import { howFar } from './here'
import { ArrowLeftIcon, CaretRightIcon, MagnifyingGlassIcon, MapPinIcon, StarIcon } from './icons'
import { Map } from './Map'
import { Appear, Bone, Press, Rise } from './motion'
import { openLink } from './open'
import { useStore } from './store'
import { c, sheet } from './theme'
import { INPUT, Btn, Input, Pic, Round, Sheet, T } from './ui'
import { useFrame } from './frame'

/** "★ 4.6 (1.203) · ₫₫" */
export const stars = (rating: number | null, count: number, price: number | null, lang: 'vi' | 'en') =>
  [rating !== null ? `★ ${rating.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} (${count.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-GB')})` : null, price ? '₫'.repeat(price) : null]
    .filter(Boolean)
    .join(' · ')

/** A place's photo from Google, or in the demo its dish. Shimmers while it loads. */
export function PlacePhoto({ name, width, height, radius = 14, px }: { name: string | null | undefined; width: number; height: number; radius?: number; /** How wide to ask Google for. */ px?: number }) {
  const url = usePhotoUrl(name && !name.startsWith('dish:') ? name : null, px ?? Math.min(1600, Math.round(width * 2.5)))
  const box = { width, height, borderRadius: radius, overflow: 'hidden' as const }
  if (name?.startsWith('dish:')) {
    const dish = name.slice(5) as Dish
    return (
      <View style={[box, { backgroundColor: c.ground[dish] ?? c.line, alignItems: 'center', justifyContent: 'center' }]}>
        <Pic still art={dishArt[dish] ?? dishArt.pho} size={Math.min(width, height) * 0.7} />
      </View>
    )
  }
  if (!name) return <View style={[box, { backgroundColor: c.line, alignItems: 'center', justifyContent: 'center' }]}><MapPinIcon size={Math.min(width, height) * 0.35} color={c.soft} weight="fill" /></View>
  if (!url) return <Bone style={box} />
  return <Image source={{ uri: url }} style={box} contentFit="cover" transition={250} accessible={false} />
}

type Props = {
  open: boolean
  onClose: () => void
  query: string
  setQuery: (s: string) => void
  onSearch: () => void
  area: string
  found: Found[] | null
  onPick: (f: Found) => void
}

/**
 * Search results in a sheet, like a maps app: a photo of each place, then tap one
 * for its photos, opening hours and what people say, or to check it on Google Maps.
 */
export function PlaceSheet({ open, onClose, query, setQuery, onSearch, area, found, onPick }: Props) {
  const { t } = useStore()
  const [looking, setLooking] = useState<Found | null>(null)
  // A new search starts back at the list.
  useEffect(() => setLooking(null), [found])
  const close = () => (setLooking(null), onClose())
  return (
    <Sheet open={open} onClose={close}>
      {looking ? (
        <PlaceView key={looking.placeId} f={looking} area={area} onBack={() => setLooking(null)} onPick={() => (close(), onPick(looking))} />
      ) : (
        <>
          <View style={{ gap: 2, paddingRight: 44 }}>
            <T kind="title">{t('Quán tìm được', 'Places found')}</T>
            <T color={c.soft}>{t('Từ Google Maps', 'From Google Maps')}</T>
          </View>
          <View style={s.search}>
            <Input value={query} onChangeText={setQuery} onSubmitEditing={onSearch} returnKeyType="search" maxLength={80} clearButtonMode="while-editing" placeholder={t('Tên quán hoặc món', 'Restaurant name or dish')} placeholderTextColor={c.soft} accessibilityLabel={t('Tìm quán', 'Search restaurants')} style={s.searchField} />
            <Round label={t('Tìm', 'Search')} onPress={onSearch} disabled={!found || query.trim().length < 2} style={{ backgroundColor: c.ink }}><MagnifyingGlassIcon size={20} color={c.white} weight="bold" /></Round>
          </View>
          {!found ? (
            [0, 1, 2, 3].map((i) => <Bone key={i} style={{ height: 88, borderRadius: 18 }} />)
          ) : found.length === 0 ? (
            <T color={c.soft}>{t('Không thấy quán nào. Thử tên khác, hoặc tự nhập.', 'Nothing found. Try another name, or type it in.')}</T>
          ) : (
            found.map((f, i) => <Row key={f.placeId} i={i} f={f} area={area} onPress={() => setLooking(f)} />)
          )}
          {found && found.length > 0 && <T kind="small" color={c.soft}>{t('Kết quả, ảnh và đánh giá từ Google Maps', 'Results, photos and ratings from Google Maps')}</T>}
        </>
      )}
    </Sheet>
  )
}

function Row({ i, f, area, onPress }: { i: number; f: Found; area: string; onPress: () => void }) {
  const { t, lang } = useStore()
  const middle = areaMiddle[area]
  const far = middle ? t(`cách ${area} ${howFar(metres(middle, f), true)}`, `${howFar(metres(middle, f), true)} from ${area}`) : null
  return (
    <Rise i={Math.min(i, 6)}>
      <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={`${f.name}, ${stars(f.rating, f.count, f.price, lang)}`} depth={0.97} style={s.row}>
        <PlacePhoto name={f.photo} width={68} height={68} />
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="bold" numberOfLines={1}>{f.name}</T>
          <T kind="small" color={c.soft} numberOfLines={1}>{f.address}</T>
          <T kind="small" numberOfLines={1}>{[stars(f.rating, f.count, f.price, lang), far].filter(Boolean).join(' · ')}</T>
        </View>
        <CaretRightIcon size={18} color={c.soft} weight="bold" />
      </Press>
    </Rise>
  )
}

function PlaceView({ f, area, onBack, onPick }: { f: Found; area: string; onBack: () => void; onPick: () => void }) {
  const { t, lang } = useStore()
  const { width } = useFrame()
  const [d, setD] = useState<Details | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let on = true
    placeDetails(f.placeId, lang).then((x) => on && setD(x), () => on && setFailed(true))
    return () => void (on = false)
  }, [f.placeId, lang])
  // The search's photo first, then the rest Google has.
  const pics = [...(f.photo ? [{ name: f.photo, by: f.photoBy ?? null }] : []), ...(d?.photos ?? []).filter((p) => p.name !== f.photo)]
  const w = Math.min(width - 44, 420)
  const google = d?.url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${f.name} ${f.address}`)}${f.placeId.startsWith('demo-') ? '' : `&query_place_id=${f.placeId}`}`
  const middle = areaMiddle[area]
  return (
    <>
      <Press onPress={onBack} accessibilityRole="button" style={s.back}>
        <ArrowLeftIcon size={18} color={c.ink} weight="bold" />
        <T kind="bold">{t('Tất cả kết quả', 'All results')}</T>
      </Press>
      <Appear>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={(pics.length > 1 ? w * 0.82 : w) + 10} decelerationRate="fast" contentContainerStyle={{ gap: 10 }}>
          {pics.map((p, i) => (
            <View key={p.name + i}>
              <PlacePhoto name={p.name} width={pics.length > 1 ? w * 0.82 : w} height={190} radius={20} px={1000} />
              {p.by && <T kind="small" color="#FFFFFF" numberOfLines={1} style={s.credit}>{t(`Ảnh: ${p.by}`, `Photo: ${p.by}`)}</T>}
            </View>
          ))}
          {!d && !failed && pics.length < 2 && <Bone style={{ width: w * 0.82, height: 190, borderRadius: 20 }} />}
        </ScrollView>
      </Appear>
      <Appear delay={60} style={{ gap: 4 }}>
        <T kind="title">{f.name}</T>
        <View style={s.line}>
          {f.rating !== null && <StarIcon size={16} color="#F4A100" weight="fill" />}
          <T kind="bold">{stars(f.rating, f.count, f.price, lang).replace('★ ', '')}</T>
          {d?.openNow != null && (
            <View style={[s.pill, { backgroundColor: d.openNow ? '#DDF5E5' : '#FDE2DE' }]}>
              <T kind="bold" color={d.openNow ? '#137A3E' : '#B3261E'} style={{ fontSize: 13, lineHeight: 18 }}>{d.openNow ? t('Đang mở', 'Open now') : t('Đang đóng', 'Closed now')}</T>
            </View>
          )}
        </View>
        <T color={c.soft}>{f.address}</T>
        {middle && <T kind="small" color={c.soft}>{t(`Cách ${area} ${howFar(metres(middle, f), true)}`, `${howFar(metres(middle, f), true)} from ${area}`)}</T>}
        {d?.summary && <T>{d.summary}</T>}
      </Appear>
      <Appear delay={120}>
        <Map still height={140} center={f} pins={[{ id: f.placeId, lat: f.lat, lng: f.lng, label: f.name }]} label={t(`Bản đồ: ${f.name}`, `Map: ${f.name}`)} />
      </Appear>
      <View style={s.buttons}>
        <Btn label={t('Chọn quán này', 'Choose this place')} onPress={onPick} />
        <Btn tone="white" style={s.edge} icon={<MapPinIcon size={18} color={c.ink} weight="fill" />} label={t('Xem trên Google Maps', 'Open in Google Maps')} onPress={() => openLink(google)} />
      </View>

      <View style={{ gap: 10 }}>
        <T kind="title" style={{ fontSize: 20, lineHeight: 28 }}>{t('Mọi người nói gì', 'What people say')}</T>
        {failed ? (
          <T color={c.soft}>{t('Google Maps chưa trả lời. Mở Google Maps để xem đánh giá.', 'Google Maps isn’t answering. Open Google Maps to read the reviews.')}</T>
        ) : !d ? (
          [0, 1].map((i) => <Bone key={i} style={{ height: 96, borderRadius: 18 }} />)
        ) : d.reviews.length === 0 ? (
          <T color={c.soft}>{t('Chưa có đánh giá nào.', 'No reviews yet.')}</T>
        ) : (
          d.reviews.map((r, i) => (
            <Rise key={i} i={i}>
              <View style={s.review}>
                <View style={s.line}>
                  {r.face ? <Image source={{ uri: r.face }} style={s.face} accessible={false} /> : <View style={[s.face, { backgroundColor: c.line }]} />}
                  <View style={{ flex: 1 }}>
                    <T kind="bold" numberOfLines={1}>{r.by}</T>
                    <T kind="small" color={c.soft}>{[r.rating !== null ? '★'.repeat(Math.max(1, Math.min(5, Math.round(r.rating)))) : null, r.when].filter(Boolean).join(' · ')}</T>
                  </View>
                </View>
                {!!r.text && <T numberOfLines={5}>{r.text}</T>}
              </View>
            </Rise>
          ))
        )}
        {d && d.reviews.length > 0 && <T kind="small" color={c.soft}>{t('Đánh giá từ Google Maps', 'Reviews from Google Maps')}</T>}
      </View>
    </>
  )
}

const s = sheet(() => ({
  row: { backgroundColor: c.white, borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderColor: c.line },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchField: { flex: 1, minWidth: 0, height: 48, borderRadius: 24, backgroundColor: c.white, borderWidth: 2, borderColor: c.line, paddingHorizontal: 18, fontFamily: 'Lexend_400Regular', fontSize: INPUT, color: c.ink },
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, marginLeft: 4 },
  credit: { position: 'absolute', left: 10, bottom: 8, right: 10, textShadowColor: '#000000aa', textShadowRadius: 4 },
  buttons: { gap: 10 },
  edge: { borderWidth: 2, borderColor: c.ink },
  review: { backgroundColor: c.white, borderRadius: 18, padding: 14, gap: 8, borderWidth: 2, borderColor: c.line },
  face: { width: 32, height: 32, borderRadius: 16 },
}))
