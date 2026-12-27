import { problemText } from '../../src/words'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { buzz } from '../../src/AskSheet'
import { mascotArt } from '../../src/art'
import { CaretRightIcon, ImagesIcon, TextAaIcon, XIcon } from '../../src/icons'
import { pickPhoto, uploadPhoto } from '../../src/photos'
import { useData, useDo, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { Loading } from '../../src/motion'
import { Pic, Stuck, T } from '../../src/ui'

/**
 * A photo from the meal, the way Instagram does it: opening this goes straight
 * to the camera, then the shot fills the screen with the caption on top of it.
 * It's a post for the feed, or with ?as=story, a story that's gone in a day.
 */
export default function Post() {
  const { id, as } = useLocalSearchParams<{ id: string; as?: string }>()
  const story = as === 'story'
  const { t, call, me } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { data: x, problem } = useData('table', { id })
  const [photo, setPhoto] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [writing, setWriting] = useState(false)
  const close = () => (router.canGoBack() ? router.back() : router.replace('/explore'))

  /** Shoot (or choose) a photo. Backing out of the camera before there's any photo leaves, like closing Instagram's camera. */
  const shoot = async (from: 'camera' | 'library') => {
    let got: string | null = null
    try {
      got = await pickPhoto(from, t, { crop: false })
    } catch {
      // No camera here (a simulator, a laptop): the library is the next best thing.
      if (from === 'camera') return shoot('library')
      Alert.alert(t('Không mở được ảnh đó', 'That photo didn’t open'), t('Thử ảnh khác nhé.', 'Try another photo.'))
    }
    if (got) setPhoto(got)
    else if (!photo) close()
  }

  // Straight to the camera, once, as soon as the table is known.
  const opened = useRef(false)
  useEffect(() => {
    if (!x || opened.current) return
    opened.current = true
    void shoot('camera')
  }, [x]) // eslint-disable-line react-hooks/exhaustive-deps

  const post = async () => {
    const ok = await go(async () => {
      const path = await uploadPhoto(photo!, me!.id)
      await call('post', { id, photo: path, caption: caption.trim(), kind: story ? 'story' : 'post' })
    }, story ? ['Đang đăng tin…', 'Adding to your story…'] : ['Đang đăng bài…', 'Posting…'])
    if (ok) {
      buzz('success')
      // Back to the tabs already there: replacing this page would put a second set on top.
      if (router.canDismiss()) router.dismissAll()
      router.navigate('/explore')
    }
  }

  if (!x) return problem ? <Stuck problem={problem} /> : <Loading top={top} />
  // Black until the camera hands a photo back, so closing it doesn't flash a half-made screen.
  if (!photo) return <View style={s.black} />
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.black}>
      <View style={[s.stage, { marginTop: top }]}>
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" />

        {/* The caption sits where the story viewer shows it, so this is exactly what people will see. */}
        {caption.trim() !== '' && !writing && (
          <Pressable onPress={() => setWriting(true)} style={s.caption} accessibilityRole="button" accessibilityLabel={t('Sửa chữ', 'Edit text')}>
            <T kind="bold" color="#FFFFFF" style={{ fontSize: 17, lineHeight: 24 }}>{caption.trim()}</T>
          </Pressable>
        )}

        <View style={s.bar}>
          <Pressable onPress={() => void shoot('camera')} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Bỏ ảnh này, chụp lại', 'Discard and retake')} style={s.tool}>
            <XIcon size={24} color="#FFFFFF" weight="bold" />
          </Pressable>
          <Pressable onPress={() => setWriting(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Thêm chữ', 'Add text')} style={s.tool}>
            <TextAaIcon size={26} color="#FFFFFF" weight="bold" />
          </Pressable>
        </View>

        {writing && (
          <Pressable onPress={() => setWriting(false)} style={s.writing} accessibilityLabel={t('Xong', 'Done')}>
            <Pressable onPress={() => setWriting(false)} hitSlop={10} style={[s.done, { top: 14 }]} accessibilityRole="button">
              <T kind="bold" color="#FFFFFF">{t('Xong', 'Done')}</T>
            </Pressable>
            <TextInput
              autoFocus
              multiline
              value={caption}
              onChangeText={setCaption}
              maxLength={200}
              placeholder={t('Viết gì đó…', 'Say something…')}
              placeholderTextColor="#FFFFFFAA"
              selectionColor="#FFFFFF"
              style={s.input}
              accessibilityLabel={t('Chữ trên ảnh', 'Text on the photo')}
            />
          </Pressable>
        )}
      </View>

      <View style={[s.bottom, { paddingBottom: Math.max(bottom, 12) }]}>
        <Pressable onPress={() => void shoot('library')} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('Chọn ảnh khác trong thư viện', 'Pick another from your library')} style={s.library}>
          <ImagesIcon size={24} color="#FFFFFF" weight="bold" />
        </Pressable>
        <View style={{ flex: 1 }}>
          {x.over ? (
            <T kind="small" color="#FFFFFFCC">{t(...problemText['meal-over'])}</T>
          ) : (
            <T kind="small" color="#FFFFFF99" numberOfLines={2}>{story ? t('Mọi người ở thành phố này thấy trong 24 giờ.', 'Everyone in this city sees it for 24 hours.') : t('Lên Khám phá, ai ở thành phố này cũng thấy trong 7 ngày.', 'Goes on Explore, where everyone in this city sees it for 7 days.')}</T>
          )}
        </View>
        <Pressable onPress={() => void post()} disabled={busy || x.over} accessibilityRole="button" accessibilityLabel={story ? t('Đăng lên tin của bạn', 'Share to your story') : t('Đăng bài', 'Post')} style={({ pressed }) => [s.share, (busy || x.over) && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.96 }] }]}>
          {me && (
            <View style={[s.face, { backgroundColor: c.stool[me.color] }]}><Pic still art={mascotArt[me.mascot]} size={22} /></View>
          )}
          <T kind="bold" color={c.ink} style={{ fontSize: 15 }}>{story ? t('Tin của bạn', 'Your story') : t('Đăng bài', 'Post')}</T>
          <CaretRightIcon size={16} color={c.ink} weight="bold" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  )
}

const s = sheet(() => ({
  black: { flex: 1, backgroundColor: '#000000' },
  stage: { flex: 1, borderRadius: 18, overflow: 'hidden', backgroundColor: '#111111' },
  bar: { position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' },
  tool: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.28)' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingTop: 40, backgroundColor: 'rgba(5,7,15,0.4)' },
  writing: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', paddingHorizontal: 24 },
  done: { position: 'absolute', right: 18, paddingHorizontal: 6, paddingVertical: 4 },
  input: { color: '#FFFFFF', fontSize: 26, lineHeight: 34, fontWeight: '700', textAlign: 'center', minHeight: 60 },
  bottom: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingTop: 12 },
  library: { width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  share: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 6, paddingRight: 14, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF' },
  face: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
}))
