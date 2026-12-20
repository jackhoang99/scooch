import * as ImagePicker from 'expo-image-picker'
import * as Location from 'expo-location'
import * as Notifications from 'expo-notifications'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { findMe, mayFind } from '../src/here'
import { BellRingingIcon, CameraIcon, CheckIcon, NavigationArrowIcon } from '../src/icons'
import { Pop, Rise } from '../src/motion'
import { turnOnPush } from '../src/push'
import { play } from '../src/sound'
import { useStore } from '../src/store'
import { c, sheet } from '../src/theme'
import { Btn, T } from '../src/ui'

type Kind = 'push' | 'place' | 'photo'
type State = 'ask' | 'on' | 'off'

/**
 * Shown once, right after sign-up, like Hinge and Tinder: what each permission
 * is for, then the phone's own question. Notifications matter most, so a host
 * hears the moment someone asks for a stool. Anything turned down is offered
 * again later at the moment it's needed.
 */
export default function Allow() {
  const { t, call, lang } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const [state, setState] = useState<Record<Kind, State>>({ push: 'ask', place: 'ask', photo: 'ask' })
  const [busy, setBusy] = useState(false)

  // Anything already allowed shows as on.
  useEffect(() => {
    void (async () => {
      const [n, l, cam, lib] = await Promise.all([
        Notifications.getPermissionsAsync(), Location.getForegroundPermissionsAsync(),
        ImagePicker.getCameraPermissionsAsync(), ImagePicker.getMediaLibraryPermissionsAsync(),
      ])
      setState({ push: n.granted ? 'on' : 'ask', place: l.granted ? 'on' : 'ask', photo: cam.granted && lib.granted ? 'on' : 'ask' })
    })().catch(() => {})
  }, [])

  const ask: Record<Kind, () => Promise<boolean>> = {
    push: () => turnOnPush(call, lang),
    // Allowed counts as on, even if the phone can't get a position indoors.
    place: async () => !!(await findMe(true)) || (await mayFind()),
    photo: async () => {
      const cam = await ImagePicker.requestCameraPermissionsAsync()
      const lib = await ImagePicker.requestMediaLibraryPermissionsAsync()
      return cam.granted && lib.granted
    },
  }
  const one = async (k: Kind) => {
    const ok = await ask[k]().catch(() => false)
    setState((s) => ({ ...s, [k]: ok ? 'on' : 'off' }))
    if (ok) play('pop')
    return ok
  }
  const done = () => (router.canGoBack() ? router.back() : router.replace('/'))
  const all = async () => {
    setBusy(true)
    for (const k of ['push', 'place', 'photo'] as Kind[]) if (state[k] === 'ask') await one(k)
    setBusy(false)
    done()
  }
  const left = Object.values(state).some((s) => s === 'ask')

  const rows: [Kind, ReactNode, string, string][] = [
    ['push', <BellRingingIcon key="i" size={24} color={c.ink} weight="bold" />, t('Thông báo', 'Notifications'),
      t('Biết ngay khi có người xin ghế ở bàn bạn mở, khi chủ bàn cho bạn vào, và tin nhắn trong bàn. Không quảng cáo.', 'Hear the moment someone asks for a stool at your table, when a host lets you in, and your table’s chat. No ads.')],
    ['place', <NavigationArrowIcon key="i" size={24} color={c.ink} weight="bold" />, t('Vị trí', 'Location'),
      t('Xếp bàn gần bạn lên trước. Không ai thấy vị trí của bạn.', 'Puts the tables near you first. Nobody else sees where you are.')],
    ['photo', <CameraIcon key="i" size={24} color={c.ink} weight="bold" />, t('Máy ảnh và ảnh', 'Camera and photos'),
      t('Để đăng một tấm ảnh trong bữa ăn.', 'To post a photo during your meal.')],
  ]

  return (
    <View style={[s.page, { paddingTop: top + 28, paddingBottom: bottom + 16 }]}>
      <ScrollView contentContainerStyle={{ gap: 14 }}>
        <T kind="big">{t('Bước cuối: đừng bỏ lỡ bàn nào', 'Last step: don’t miss a table')}</T>
        <T color={c.soft}>{t('Scooch hỏi một lần, giải thích rõ từng thứ. Bạn đổi lại được trong Cài đặt của điện thoại.', 'Scooch asks once and says what each is for. You can change them any time in your phone’s Settings.')}</T>
        {rows.map(([k, icon, title, why], i) => (
          <Rise key={k} i={i}>
            {/* The reason gets the card's full width, so it reads in two or three lines instead of six. */}
            <View style={s.row}>
              <View style={s.head}>
                <View style={s.icon}>{icon}</View>
                <T kind="bold" style={{ flex: 1 }}>{title}</T>
                {state[k] === 'on' ? (
                  <Pop when={state[k]} big={1.3}><View style={s.on} accessibilityLabel={t('Đã bật', 'On')}><CheckIcon size={18} color={c.good} weight="bold" /></View></Pop>
                ) : (
                  <Btn tone="white" label={state[k] === 'off' ? t('Đã tắt', 'Off') : t('Bật', 'Turn on')} disabled={busy || state[k] === 'off'} onPress={() => void one(k)} style={s.small} />
                )}
              </View>
              <T kind="small" color={c.soft}>{why}</T>
            </View>
          </Rise>
        ))}
      </ScrollView>
      <View style={{ gap: 6 }}>
        {left ? (
          <>
            <Btn label={t('Bật tất cả', 'Turn them all on')} disabled={busy} onPress={all} />
            <Btn tone="plain" label={t('Để sau', 'Not now')} disabled={busy} onPress={done} />
          </>
        ) : (
          <Btn label={t('Xem bàn nào còn chỗ', 'See who has room')} onPress={done} />
        )}
      </View>
    </View>
  )
}

const s = sheet(() => ({
  page: { flex: 1, backgroundColor: c.paper, paddingHorizontal: 22, gap: 16 },
  row: { gap: 10, padding: 16, borderRadius: 22, backgroundColor: c.white },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 42, height: 42, borderRadius: 14, backgroundColor: c.well, alignItems: 'center', justifyContent: 'center' },
  on: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' },
  small: { minHeight: 40, paddingHorizontal: 14, backgroundColor: c.well },
}))
