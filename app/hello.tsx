import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { EmailSignIn } from '../src/EmailSignIn'
import { MailArt } from '../src/MailArt'
import { sendWelcome } from '../src/email'
import { PhoneSignIn } from '../src/PhoneSignIn'
import { askPhone } from '../src/supabase'
import { ProfileForm } from '../src/ProfileForm'
import { keepInvite, markWelcome } from '../src/welcome'
import { Stagger } from '../src/motion'
import { TableArt } from '../src/TableArt'
import { isDemo, useStore } from '../src/store'
import { c, sheet } from '../src/theme'
import { Btn, T } from '../src/ui'
import { useFrame } from '../src/frame'

const friends = [
  { id: 'a', name: 'Linh', mascot: 'cat', color: 'red' },
  { id: 'b', name: 'Khoa', mascot: 'frog', color: 'blue' },
  { id: 'c', name: 'Mai Chi', mascot: 'chick', color: 'green' },
  { id: 'd', name: 'Duy', mascot: 'tiger', color: 'pink' },
] as const

export default function Hello() {
  const { t, lang, setLang, signedIn, checking } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { width } = useFrame()
  // A link to a table brings its id along when it turns into this screen.
  const { id: table } = useLocalSearchParams<{ id?: string }>()
  useEffect(() => {
    if (table) keepInvite(table)
  }, [table])
  const [room, setRoom] = useState(0)
  const [started, setStarted] = useState(false)
  // Sign in with an emailed code (or a texted one, once phone sign-in is back on).
  if (started && !signedIn) return askPhone ? <PhoneSignIn onBack={() => setStarted(false)} /> : <EmailSignIn onBack={() => setStarted(false)} />
  // The code worked: people who already have an account go straight in (this screen gives way
  // the moment their profile arrives); new people go on to make one.
  if (started && checking) return <Checking />
  if (started) return <ProfileForm onBack={() => setStarted(false)} onSaved={() => (sendWelcome(lang), markWelcome())} />
  return (
    <View style={[s.page, { paddingBottom: bottom + 20 }]}>
      <Awning width={width} height={top + 74} />
      <View style={s.middle} onLayout={(e) => e.nativeEvent.layout.height > 0 && setRoom(e.nativeEvent.layout.height)}>
        {room > 0 && <TableArt size={Math.min(width - 24, room)} dish="pho" people={[...friends]} seats={5} onEmpty={() => setStarted(true)} bounce />}
      </View>
      <Stagger style={{ gap: 12 }}>
        <T style={s.name} accessibilityRole="header">Scooch</T>
        <T kind="title" style={{ fontSize: 22, lineHeight: 33 }}>{t('Xích vô cho mình ngồi ké với!', 'Room for one more at lunch?')}</T>
        <T color={c.soft}>{t('Tìm một bàn ăn có chuyện bạn muốn nghe, rồi xin một ghế.', 'Find a table talking about something you like, and ask for a seat.')}</T>
        <Btn label={t('Kéo ghế vào', 'Pull up a stool')} onPress={() => setStarted(true)} style={{ marginTop: 6 }} />
        <Btn tone="plain" label={lang === 'vi' ? 'English' : 'Tiếng Việt'} onPress={() => setLang(lang === 'vi' ? 'en' : 'vi')} style={{ minHeight: 44 }} />
        {isDemo && <T kind="small" color={c.soft} style={{ textAlign: 'center' }}>{t('Bản dùng thử: người và quán đều là ví dụ.', 'Demo: the people and places are made up.')}</T>}
      </Stagger>
    </View>
  )
}

/** A moment while we look for this account's profile. */
function Checking() {
  const { t } = useStore()
  return (
    <View style={[s.page, { alignItems: 'center', justifyContent: 'center', gap: 14 }]}>
      <MailArt sent />
      <T kind="title" style={{ textAlign: 'center' }}>{t('Đang tìm tài khoản của bạn…', 'Finding your account…')}</T>
      <ActivityIndicator color={c.ink} accessibilityLabel={t('Đang tải', 'Loading')} />
    </View>
  )
}

/** The striped tarp that shades every street kitchen. */
function Awning({ width, height }: { width: number; height: number }) {
  const n = 9, w = width / n
  const tint = ['#F2402F', c.white, '#2F6BFF', c.white]
  return (
    <Svg width={width} height={height + 22} style={{ marginHorizontal: -24 }}>
      {Array.from({ length: n }, (_, i) => (
        <Path key={i} d={`M${i * w} 0h${w}v${height}a${w / 2} ${w / 2} 0 0 1 -${w} 0z`} fill={tint[i % 4]} />
      ))}
    </Svg>
  )
}

const s = sheet(() => ({
  page: { flex: 1, backgroundColor: c.paper, paddingHorizontal: 24 },
  middle: { flex: 1, marginVertical: 4, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: 'DelaGothicOne_400Regular', fontSize: 54, lineHeight: 68 },
}))
