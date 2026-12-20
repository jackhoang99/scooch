import { problemText } from '../../src/words'
import { Image } from 'expo-image'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { buzz } from '../../src/AskSheet'
import { CameraIcon, ImagesIcon, XIcon } from '../../src/icons'
import { pickPhoto, uploadPhoto } from '../../src/photos'
import { useData, useDo, useStore } from '../../src/store'
import { c, sheet } from '../../src/theme'
import { Loading } from '../../src/motion'
import { Btn, Field, Round, Stuck, T } from '../../src/ui'
import { useFrame } from '../../src/frame'

/** One photo of the meal, from someone who is there, while the meal is on. */
export default function Post() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { t, call, me } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { width } = useFrame()
  const { data: x, problem } = useData('table', { id })
  const [photo, setPhoto] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const close = () => (router.canGoBack() ? router.back() : router.replace('/explore'))
  const pick = async (from: 'camera' | 'library') => {
    try {
      setPhoto((await pickPhoto(from, t)) ?? photo)
    } catch {
      Alert.alert(from === 'camera' ? t('Không mở được máy ảnh', 'The camera didn’t open') : t('Không mở được ảnh đó', 'That photo didn’t open'), t('Thử ảnh khác hoặc cách khác nhé.', 'Try another photo, or the other button.'))
    }
  }
  const post = async () => {
    const ok = await go(async () => {
      const path = await uploadPhoto(photo!, me!.id)
      await call('post', { id, photo: path, caption })
    }, ['Đang đăng ảnh…', 'Posting your photo…'])
    if (ok) {
      buzz('success')
      router.replace('/explore')
    }
  }
  if (!x) return problem ? <Stuck problem={problem} /> : <Loading top={top} />
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.ground[x.dish] }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: top + 10, paddingHorizontal: 20, paddingBottom: bottom + 24, gap: 18 }}>
        <Round label={t('Đóng', 'Close')} onPress={close}><XIcon size={21} color={c.ink} weight="bold" /></Round>
        <T kind="big">{t('Bữa này thế nào?', 'How was it?')}</T>
        <T>{x.title}</T>
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: width - 40, height: (width - 40) * 1.25, borderRadius: 24 }} contentFit="cover" />
        ) : (
          <View style={[s.empty, { height: (width - 40) * 0.8 }]}>
            <T color={c.soft} style={{ textAlign: 'center' }}>{t('Chụp món ăn, cái bàn, hay cả nhóm nếu ai cũng đồng ý.', 'The food, the table, or the group if everyone’s happy to be in it.')}</T>
          </View>
        )}
        <View style={s.row}>
          <Btn tone="white" icon={<CameraIcon size={20} color={c.ink} weight="bold" />} label={t('Chụp', 'Camera')} style={s.half} onPress={() => pick('camera')} />
          <Btn tone="white" icon={<ImagesIcon size={20} color={c.ink} weight="bold" />} label={t('Thư viện', 'Library')} style={s.half} onPress={() => pick('library')} />
        </View>
        <Field label={t('Vài chữ (không bắt buộc)', 'A few words (optional)')} value={caption} onChangeText={setCaption} maxLength={200} multiline />
        <T kind="small" color={c.soft}>{t('Mọi người ở thành phố này thấy ảnh trong 7 ngày. Bạn gỡ lúc nào cũng được.', 'Everyone in this city sees it for 7 days. You can delete it any time.')}</T>
        {x.over && <T kind="bold">{t(...problemText['meal-over'])}</T>}
        <Btn label={t('Đăng', 'Post')} disabled={!photo || busy || x.over} onPress={post} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = sheet(() => ({
  empty: { borderRadius: 24, borderWidth: 3, borderStyle: 'dashed', borderColor: c.line, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#FFFFFF66' },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
}))
