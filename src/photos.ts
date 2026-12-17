import * as ImageManipulator from 'expo-image-manipulator'
import { SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

/** Take or choose one photo, made small enough to load fast on a phone network. */
export async function pickPhoto(from: 'camera' | 'library') {
  const ask = from === 'camera' ? ImagePicker.requestCameraPermissionsAsync : ImagePicker.requestMediaLibraryPermissionsAsync
  if (!(await ask()).granted) return null
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 1 }
  const got = await (from === 'camera' ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options))
  if (got.canceled || !got.assets[0]) return null
  const image = await ImageManipulator.ImageManipulator.manipulate(got.assets[0].uri).resize({ width: 1080 }).renderAsync()
  const saved = await image.saveAsync({ compress: 0.72, format: SaveFormat.JPEG })
  return saved.uri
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
  const key = paths.join('|')
  useEffect(() => {
    const need = key ? key.split('|').filter((p) => !p.startsWith('dish:')) : []
    if (!supabase) return setUrls(Object.fromEntries(need.map((p) => [p, p])))
    if (!need.length) return
    let on = true
    void supabase.storage.from('stories').createSignedUrls(need, 3600).then(({ data }) => {
      if (on && data) setUrls((old) => ({ ...old, ...Object.fromEntries(data.flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl]] : []))) }))
    })
    return () => void (on = false)
  }, [key])
  return urls
}
