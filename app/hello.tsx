import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Path } from 'react-native-svg'
import { PhoneSignIn, QuickSignIn } from '../src/PhoneSignIn'
import { askPhone } from '../src/supabase'
import { ProfileForm } from '../src/ProfileForm'
import { markWelcome } from '../src/welcome'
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
  const { t, lang, setLang, signedIn } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const { width } = useFrame()
  const [room, setRoom] = useState(0)
  const [started, setStarted] = useState(false)
  if (started && !signedIn) return askPhone ? <PhoneSignIn onBack={() => setStarted(false)} /> : <QuickSignIn onBack={() => setStarted(false)} />
  if (started) return <ProfileForm onBack={() => setStarted(false)} onSaved={markWelcome} />
  return (
    <View style={[s.page, { paddingBottom: bottom + 20 }]}>
      <Awning width={width} height={top + 74} />
      <View style={s.middle} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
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
