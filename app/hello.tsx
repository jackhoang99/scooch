import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { EmailSignIn } from '../src/EmailSignIn'
import { MailArt } from '../src/MailArt'
import { sendWelcome } from '../src/email'
import { PhoneSignIn } from '../src/PhoneSignIn'
import { askPhone } from '../src/supabase'
import { ProfileForm } from '../src/ProfileForm'
import { keepInvite, markWelcome } from '../src/welcome'
import { Stagger } from '../src/motion'
import { CART, Cart, StoolRow } from '../src/momentArt'
import type { Sitter } from '../src/momentArt'
import { WideSign } from '../src/StreetMoment'
import { Backdrop } from '../src/StreetTable'
import { pavement } from '../src/wardScene'
import { isDemo, useStore } from '../src/store'
import { c, sheet } from '../src/theme'
import { Btn, T } from '../src/ui'
import { useFrame } from '../src/frame'

const friends = [
  { id: 'a', name: 'Linh', mascot: 'cat', color: 'red' },
  { id: 'b', name: 'Khoa', mascot: 'frog', color: 'blue' },
  { id: 'c', name: 'Mai Chi', mascot: 'chick', color: 'green' },
  { id: 'd', name: 'Duy', mascot: 'tiger', color: 'pink' },
] satisfies Sitter[]
/** The street you arrive on. */
const STREET = 'Bến Thành'

export default function Hello() {
  const { t, lang, setLang, signedIn, checking } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { width, height } = useFrame()
  // A link to a table brings its id along when it turns into this screen.
  const { id: table } = useLocalSearchParams<{ id?: string }>()
  useEffect(() => {
    if (table) keepInvite(table)
  }, [table])
  const [room, setRoom] = useState({ y: 0, height: 0 })
  const [started, setStarted] = useState(false)
  // Sign in with an emailed code (or a texted one, once phone sign-in is back on).
  if (started && !signedIn) return askPhone ? <PhoneSignIn onBack={() => setStarted(false)} /> : <EmailSignIn onBack={() => setStarted(false)} />
  // The code worked: people who already have an account go straight in (this screen gives way
  // the moment their profile arrives); new people go on to make one.
  if (started && checking) return <Checking />
  if (started) return <ProfileForm onBack={() => setStarted(false)} onSaved={() => (sendWelcome(lang), markWelcome())} />
  const inner = width - 40
  // The row of stools stands in front of the cart, a little over its wheels.
  const stools = Math.min(92, (inner / 5) * 0.96) + Math.min(58, (inner / 5) * 0.74) * 0.8
  const cart = Math.min(inner, (room.height - stools * 0.72) / CART)
  return (
    <View style={[s.page, { backgroundColor: pavement(STREET), paddingBottom: bottom + 16 }]}>
      {room.height > 0 && <Backdrop width={width} height={height} floor={room.y + room.height - stools * 0.72 - 12} deep={stools * 0.72 + 16} drop={top} dish="pho" area={STREET} color="#FFE27A" />}
      <View style={[s.middle, { marginTop: top + 44 }]} onLayout={(e) => e.nativeEvent.layout.height > 0 && setRoom(e.nativeEvent.layout)}>
        {room.height > 0 && (
          <>
            {cart > 110 && <View accessible accessibilityRole="header" accessibilityLabel="Scooch" style={{ alignSelf: 'center', marginBottom: -stools * 0.28 }}><Cart width={cart} sign="Scooch" /></View>}
            <StoolRow people={friends} seats={5} width={inner} scooch onFree={() => setStarted(true)} />
          </>
        )}
      </View>
      <Stagger style={{ gap: 8, paddingTop: 22 }}>
        {/* The same height in both languages, so nothing above moves when you switch. */}
        <T kind="title" style={{ fontSize: 22, lineHeight: 32, minHeight: width < 370 ? 64 : 32 }}>{t('Xích vô cho mình ngồi ké với!', 'Room for one more at lunch?')}</T>
        <T style={{ minHeight: width < 350 ? 48 : 24 }}>{t('Tìm bàn có chuyện hợp bạn, rồi xin một ghế.', 'Find a table you like and ask for a stool.')}</T>
        <View style={{ marginTop: 8 }}><WideSign label={t('Kéo ghế vào', 'Pull up a stool')} onPress={() => setStarted(true)} /></View>
        <Btn tone="plain" label={lang === 'vi' ? 'English' : 'Tiếng Việt'} onPress={() => setLang(lang === 'vi' ? 'en' : 'vi')} style={{ minHeight: 44 }} />
        {isDemo && <T kind="small" style={{ textAlign: 'center' }}>{t('Bản dùng thử: người và quán đều là ví dụ.', 'Demo: the people and places are made up.')}</T>}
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

const s = sheet(() => ({
  page: { flex: 1, backgroundColor: c.paper, paddingHorizontal: 20 },
  middle: { flex: 1, justifyContent: 'flex-end' },
}))
