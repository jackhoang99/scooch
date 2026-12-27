import { useEffect, useState } from 'react'
import { View } from 'react-native'
import type { Dish } from '../shared/core'
import { areaMiddle, metres } from '../shared/places'
import type { City } from '../shared/places'
import { searchPlaces } from './google'
import type { Found } from './google'
import { howFar } from './here'
import { Map } from './Map'
import { PlacePhoto, PlaceSheet, stars } from './PlaceSheet'
import { troubleOf, useStore } from './store'
import { c, sheet } from './theme'
import { Btn, Field, T } from './ui'
import { dishName } from './words'

export { stars } from './PlaceSheet'

type Props = {
  city: City
  area: string
  dish: Dish
  picked: Found | null
  onPick: (f: Found | null) => void
  place: string
  setPlace: (s: string) => void
  address: string
  setAddress: (s: string) => void
}

/** Pick the place from Google Maps, with its rating, or type it in by hand. */
export function PlacePicker({ city, area, dish, picked, onPick, place, setPlace, address, setAddress }: Props) {
  const { t, lang, say } = useStore()
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<Found[] | null>(null)
  const [busy, setBusy] = useState(false)
  // Coming back to this step with a typed place shows it, not an empty search.
  const [byHand, setByHand] = useState(!picked && place !== '')
  // Google didn't answer. The table can still go ahead with a typed address.
  const [down, setDown] = useState(false)
  // Results open in a sheet over the form, like a maps app.
  const [showing, setShowing] = useState(false)

  // A fresh search to suggest whenever the dish or the neighbourhood changes.
  useEffect(() => {
    setQuery(area ? `${dishName[dish][lang === 'vi' ? 0 : 1].split(',')[0]} ${area}` : '')
    setFound(null)
  }, [dish, area, lang])

  const search = async () => {
    if (query.trim().length < 2 || busy) return
    setBusy(true)
    setDown(false)
    setFound(null)
    setShowing(true)
    try {
      // The sheet shows its own grey boxes meanwhile, so no "one sec" card on top of them.
      setFound(await searchPlaces(query.trim(), city, lang))
    } catch (e) {
      setShowing(false)
      const p = troubleOf(e)
      // Let the sheet slide away before the message shows under the search.
      if (p === 'offline') setTimeout(() => setDown(true), 350)
      else say(p)
    } finally {
      setBusy(false)
    }
  }
  const pick = (f: Found) => {
    onPick(f)
    setPlace(f.name.slice(0, 60))
    // A few places have almost no address on Google; the district makes it long enough to save.
    setAddress((f.address.trim().length >= 5 ? f.address : [f.address.trim(), area, city].filter(Boolean).join(', ')).slice(0, 120))
  }
  const middle = areaMiddle[area]

  if (picked)
    return (
      <View style={s.box}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <PlacePhoto name={picked.photo} width={64} height={64} />
          <View style={{ flex: 1, gap: 2 }}>
            <T kind="bold">{picked.name}</T>
            <T color={c.soft}>{picked.address}</T>
            <T kind="small">{stars(picked.rating, picked.count, picked.price, lang)}{t(' trên Google Maps', ' on Google Maps')}</T>
          </View>
        </View>
        <Map height={150} center={picked} pins={[{ id: picked.placeId, lat: picked.lat, lng: picked.lng, label: picked.name }]} label={t(`Bản đồ: ${picked.name}`, `Map: ${picked.name}`)} />
        {middle && metres(middle, picked) > 2500 && (
          <T kind="small" color={c.danger}>{t(`Quán này cách phường ${area} ${howFar(metres(middle, picked), true)}. Chọn đúng phường để khách tìm cho dễ nhé.`, `This place is ${howFar(metres(middle, picked), true)} from ${area}. Pick the right ward so guests can find it.`)}</T>
        )}
        <Btn tone="white" label={t('Đổi quán', 'Pick another place')} onPress={() => (onPick(null), setPlace(''), setAddress(''))} style={s.edge} />
      </View>
    )

  if (byHand)
    return (
      <View style={{ gap: 14 }}>
        <Field label={t('Tên quán', 'Name of the place')} value={place} onChangeText={setPlace} maxLength={60} />
        <Field label={t('Địa chỉ', 'Address')} value={address} onChangeText={setAddress} maxLength={120} note={t('Chọn quán công cộng. Chỉ người bạn cho ngồi mới thấy tên quán và địa chỉ.', 'Pick a public place. Only people you let in see its name and address.')} />
        <Btn tone="plain" label={t('Tìm trên Google Maps', 'Search Google Maps instead')} onPress={() => (setByHand(false), setPlace(''), setAddress(''))} />
      </View>
    )

  return (
    <View style={{ gap: 12 }}>
      <Field
        label={t('Tìm quán trên Google Maps', 'Find the place on Google Maps')}
        value={query}
        onChangeText={setQuery}
        maxLength={80}
        returnKeyType="search"
        onSubmitEditing={search}
        note={area ? undefined : t('Chọn phường trước nhé.', 'Pick a ward first.')}
      />
      <Btn label={t('Tìm', 'Search')} disabled={!area || query.trim().length < 2 || busy} onPress={search} />
      {down && <T kind="bold" accessibilityLiveRegion="polite">{t('Google Maps chưa trả lời. Thử lại, hoặc tự nhập tên quán và địa chỉ bên dưới.', 'Google Maps isn’t answering. Try again, or type the name and address in below.')}</T>}
      {found && found.length > 0 && !showing && <Btn tone="plain" label={t(`Xem lại ${found.length} quán tìm được`, `See the ${found.length} places found again`)} onPress={() => setShowing(true)} />}
      <PlaceSheet open={showing} onClose={() => setShowing(false)} query={query} setQuery={setQuery} onSearch={search} area={area} found={found} onPick={pick} />
      <Btn tone={down ? 'white' : 'plain'} label={t('Không thấy quán? Tự nhập', 'Not there? Type it in')} onPress={() => setByHand(true)} />
      <T kind="small" color={c.soft}>{t('Chỉ người bạn cho ngồi mới thấy tên quán và địa chỉ. Người khác chỉ thấy phường và số sao.', 'Only people you let in see the name and address. Others see only the ward and the stars.')}</T>
    </View>
  )
}

const s = sheet(() => ({
  box: { backgroundColor: c.white, borderRadius: 22, padding: 16, gap: 8 },
  edge: { borderWidth: 2, borderColor: c.ink },
}))
