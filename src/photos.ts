import * as ImageManipulator from 'expo-image-manipulator'
import { SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useRef, useState } from 'react'
import { Alert, Linking } from 'react-native'
import { supabase } from './supabase'

/** Take or choose one photo, made small enough to load fast on a phone network. */
export async function pickPhoto(from: 'camera' | 'library', t: (vi: string, en: string) => string, { crop = true }: { crop?: boolean } = {}) {
  // Choosing from the library needs no permission: the phone's own picker hands over just the one photo.
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    Alert.alert(t('Scooch chưa được dùng máy ảnh', 'Scooch can’t use the camera'), t('Bật trong Cài đặt, hoặc chọn ảnh từ thư viện.', 'Turn it on in Settings, or pick a photo from your library.'), [
      { text: t('Để sau', 'Not now'), style: 'cancel' },
      { text: t('Mở Cài đặt', 'Open Settings'), onPress: () => void Linking.openSettings().catch(() => {}) },
    ])
    return null
  }
  // A story is the whole photo, as shot: no crop screen between the camera and the preview.
  const options: ImagePicker.ImagePickerOptions = crop ? { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 1 } : { mediaTypes: ['images'], quality: 1 }
  const got = await (from === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options))
  if (got.canceled || !got.assets[0]) return null
  const image = await ImageManipulator.ImageManipulator.manipulate(got.assets[0].uri).resize({ width: 1080 }).renderAsync()
  const saved = await image.saveAsync({ compress: 0.72, format: SaveFormat.JPEG })
  return saved.uri
}

/** Choose several photos from the library at once, each made small. Empty when cancelled. */
export async function pickPhotos(most: number) {
  const got = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: most, orderedSelection: true, quality: 1 })
  if (got.canceled) return []
  const out: string[] = []
  for (const a of got.assets.slice(0, most)) {
    const image = await ImageManipulator.ImageManipulator.manipulate(a.uri).resize({ width: 1440 }).renderAsync()
    out.push((await image.saveAsync({ compress: 0.75, format: SaveFormat.JPEG })).uri)
  }
  return out
}

/** Upload to the private photo store, in the person's own folder. The demo keeps the local file. */
export async function uploadPhoto(uri: string, person: string) {
  if (!supabase) return uri
  const body = await (await fetch(uri)).arrayBuffer()
  const path = `${person}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage.from('stories').upload(path, body, { contentType: 'image/jpeg' })
  if (error) throw new Error('offline')
  return path
}

/** Short-lived links to photos this person may see. */
export function usePhotoUrls(paths: string[]) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  // When each link was made. They work for an hour, so only missing or old ones are asked for again.
  const made = useRef<Record<string, number>>({})
  const key = paths.join('|')
  useEffect(() => {
    const need = key ? key.split('|').filter((p) => !p.startsWith('dish:')) : []
    if (!supabase) return setUrls(Object.fromEntries(need.map((p) => [p, p])))
    const due = need.filter((p) => !(Date.now() - (made.current[p] ?? 0) < 50 * 60_000))
    if (!due.length) return
    let on = true
    void supabase.storage.from('stories').createSignedUrls(due, 3600).then(({ data }) => {
      if (!on || !data) return
      for (const d of data) if (d.signedUrl && d.path) made.current[d.path] = Date.now()
      setUrls((old) => ({ ...old, ...Object.fromEntries(data.flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl]] : []))) }))
    })
    return () => void (on = false)
  }, [key])
  return urls
}
