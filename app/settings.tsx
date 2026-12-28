import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { banks } from '../shared/core'
import { ArrowLeftIcon, BellRingingIcon, CircleHalfIcon, EnvelopeSimpleIcon, FlagIcon, ForkKnifeIcon, GlobeIcon, ProhibitIcon, QrCodeIcon, ShieldCheckIcon, SignOutIcon, SpeakerHighIcon, TrashIcon, UserIcon } from '../src/icons'
import { stopPush, usePushSetting } from '../src/push'
import { useScheme } from '../src/scheme'
import type { Look } from '../src/scheme'
import { useSounds } from '../src/sound'
import { isDemo, useDo, useStore } from '../src/store'
import { c, sheet, paint } from '../src/theme'
import { Btn, Group, Round, Row, Sheet, T } from '../src/ui'

/** A few choices side by side, for a setting you can change right on its row. */
function Pick<V extends string | boolean>({ value, options, onPick }: { value: V; options: [value: V, label: string, spoken?: string][]; onPick: (v: V) => void }) {
  return (
    <View style={s.picks} accessibilityRole="radiogroup">
      {options.map(([v, label, spoken]) => (
        <Pressable key={label} onPress={() => onPick(v)} accessibilityRole="radio" accessibilityState={{ checked: value === v }} accessibilityLabel={spoken ?? label} style={[s.pick, value === v && { backgroundColor: c.ink }]}>
          <T kind="bold" color={value === v ? c.white : c.ink} style={{ fontSize: 14 }}>{label}</T>
        </Pressable>
      ))}
    </View>
  )
}

/** Everything you can set, on one page. */
export default function Settings() {
  const { me, call, t, lang, setLang, signOut } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const { look, setLook } = useScheme()
  const sounds = useSounds()
  const push = usePushSetting()
  const [sure, setSure] = useState(false)
  const [leaving, setLeaving] = useState(false)
  if (!me) return null
  const back = () => (router.canGoBack() ? router.back() : router.replace('/you'))
  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 8 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={back}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
        <T kind="title" accessibilityRole="header">{t('Cài đặt', 'Settings')}</T>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottom + 32, gap: 22 }}>
        {!me.email && (
          <Pressable onPress={() => router.push('/email')} accessibilityRole="button" style={({ pressed }) => [s.email, pressed && { opacity: 0.85 }]}>
            <EnvelopeSimpleIcon size={28} color={c.ink} weight="fill" />
            <View style={{ flex: 1 }}>
              <T kind="bold">{t('Xác nhận email của bạn', 'Confirm your email')}</T>
              <T kind="small" color={c.soft}>{t('Để lấy lại tài khoản nếu đổi số điện thoại. Mất 30 giây.', 'So you can get your account back if your number changes. Takes 30 seconds.')}</T>
            </View>
            <View style={s.todo} />
          </Pressable>
        )}
        <Group title={t('Tài khoản', 'Account')}>
          <Row icon={<UserIcon size={20} color={c.ink} weight="bold" />} label={t('Sửa hồ sơ', 'Edit profile')} onPress={() => router.push('/edit')} />
          {me.email && <Row icon={<EnvelopeSimpleIcon size={20} color={c.ink} weight="bold" />} label="Email" value={me.email} onPress={() => router.push('/email')} />}
          <Row icon={<QrCodeIcon size={20} color={c.ink} weight="bold" />} label={t('Nhận tiền qua VietQR', 'Get paid back by VietQR')} value={me.bank ? banks[me.bank.bank][0] : t('Chưa thêm', 'Not set')} onPress={() => router.push('/bank')} />
        </Group>

        <Group title={t('Ứng dụng', 'App')}>
          <Row icon={<GlobeIcon size={20} color={c.ink} weight="bold" />} label={t('Ngôn ngữ', 'Language')} right={<Pick value={lang} options={[['vi', 'VI', 'Tiếng Việt'], ['en', 'EN', 'English']]} onPick={setLang} />} />
          <Row
            icon={<CircleHalfIcon size={20} color={c.ink} weight="bold" />}
            label={t('Giao diện', 'Appearance')}
            right={<Pick<Look> value={look} options={[['system', t('Tự động', 'Auto'), t('Tự động, theo điện thoại', 'Auto, same as your phone')], ['light', t('Sáng', 'Light')], ['dark', t('Tối', 'Dark')]]} onPick={setLook} />}
          />
          <Row icon={<SpeakerHighIcon size={20} color={c.ink} weight="bold" />} label={t('Âm thanh', 'Sounds')} right={<Pick value={sounds.on} options={[[true, t('Bật', 'On')], [false, t('Tắt', 'Off')]]} onPick={sounds.setSounds} />} />
          {push.on !== null && <Row icon={<BellRingingIcon size={20} color={c.ink} weight="bold" />} label={t('Thông báo', 'Notifications')} value={push.on ? t('Bật', 'On') : t('Tắt', 'Off')} onPress={push.change} />}
        </Group>

        <Group title={t('An toàn và trợ giúp', 'Safety and help')}>
          <Row icon={<ForkKnifeIcon size={20} color={c.ink} weight="bold" />} label={t('Cách dùng Scooch', 'How Scooch works')} onPress={() => router.push('/tour')} />
          <Row icon={<ShieldCheckIcon size={20} color={c.ink} weight="bold" />} label={t('Quy tắc, riêng tư và trợ giúp', 'Rules, privacy and help')} onPress={() => router.push('/terms')} />
          {me.admin && <Row icon={<FlagIcon size={20} color={c.ink} weight="bold" />} label={t('Báo cáo cần xem', 'Reports to review')} onPress={() => router.push('/reports')} />}
        </Group>

        <Group title={t('Đã chặn', 'Blocked')}>
          {me.blockedPeople.map((b) => (
            <Row
              key={b.id}
              icon={<ProhibitIcon size={20} color={c.ink} weight="bold" />}
              label={b.name}
              right={
                <Pressable onPress={() => void go(() => call('unblock', { person: b.id }))} disabled={busy} accessibilityRole="button" style={({ pressed }) => [s.small, pressed && { opacity: 0.7 }]}>
                  <T kind="bold" style={{ fontSize: 14 }}>{t('Bỏ chặn', 'Unblock')}</T>
                </Pressable>
              }
            />
          ))}
        </Group>

        <Btn tone="white" icon={<SignOutIcon size={20} color={c.ink} weight="bold" />} label={t('Đăng xuất', 'Log out')} onPress={() => setLeaving(true)} />
        <Group>
          <Row danger icon={<TrashIcon size={20} color={c.danger} weight="bold" />} label={t('Xoá tài khoản', 'Delete account')} onPress={() => setSure(true)} />
        </Group>
        {isDemo && <T kind="small" color={c.soft} style={{ textAlign: 'center', paddingHorizontal: 12 }}>{t('Đây là bản dùng thử. Người, quán và câu trả lời đều là ví dụ, mọi thứ chỉ lưu trên máy này.', 'This is the demo. The people, places and replies are made up, and everything stays on this device.')}</T>}
      </ScrollView>
      <Sheet open={leaving} onClose={() => setLeaving(false)}>
        <T kind="title">{t('Đăng xuất khỏi Scooch?', 'Log out of Scooch?')}</T>
        <T>{isDemo ? t('Bản dùng thử không có tài khoản nên không cần đăng xuất.', 'The demo has no account, so there’s nothing to log out of.') : t('Hồ sơ và các bàn của bạn vẫn còn đó. Đăng nhập lại lúc nào cũng được.', 'Your profile and tables stay as they are. You can log back in any time.')}</T>
        {!isDemo && <Btn label={t('Đăng xuất', 'Log out')} disabled={busy} onPress={() => go(async () => (await stopPush(call), await signOut()))} />}
        <Btn tone="white" label={isDemo ? t('Đóng', 'Close') : t('Ở lại', 'Stay logged in')} onPress={() => setLeaving(false)} />
      </Sheet>
      <Sheet open={sure} onClose={() => setSure(false)}>
        <T kind="title">{t('Xoá hết thật không?', 'Really delete everything?')}</T>
        <T>{t('Hồ sơ, tin nhắn và các bàn bạn mở sẽ biến mất. Không lấy lại được.', 'Your profile, messages and any tables you host will be gone. This can’t be undone.')}</T>
        <Btn tone="danger" label={t('Xoá tài khoản', 'Delete account')} disabled={busy} onPress={() => go(async () => (await call('forget'), await signOut()))} />
        <Btn tone="white" label={t('Giữ lại', 'Keep it')} onPress={() => setSure(false)} />
      </Sheet>
    </View>
  )
}

const s = sheet(() => ({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  email: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.white, borderRadius: 16, padding: 16 },
  todo: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E8412F' },
  small: { borderRadius: 11, backgroundColor: c.well, paddingHorizontal: 12, minHeight: 38, justifyContent: 'center' },
  picks: { flexDirection: 'row', backgroundColor: c.well, borderRadius: 12, padding: 3, gap: 2 },
  pick: { borderRadius: 10, paddingHorizontal: 10, minHeight: 34, justifyContent: 'center' },
}))
