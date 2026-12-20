import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import type { ComponentRef } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native'
import type { TextInput } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { EMAIL } from '../shared/core'
import type { Mascot, Color } from '../shared/core'
import { buzz } from '../src/AskSheet'
import { mascotArt } from '../src/art'
import { checkCode, sendCode } from '../src/email'
import { XIcon } from '../src/icons'
import { Confetti, Pop } from '../src/motion'
import { useDo, useStore } from '../src/store'
import { c, sheet } from '../src/theme'
import { CodeBoxes } from '../src/CodeBoxes'
import { MailArt } from '../src/MailArt'
import { Btn, Field, Pic, Round, T } from '../src/ui'

const WAIT = 60

/** Your own mascot on its stool, the way Scooch draws people. */
const Stool = ({ mascot, color }: { mascot: Mascot; color: Color }) => (
  <View style={[s.stool, { backgroundColor: c.stool[color] }]}>
    <Pic art={mascotArt[mascot]} size={74} />
  </View>
)

/**
 * Add an email: type it, get a six-digit code from the Scooch team, type the code.
 * Like the code screens people know: one box per digit, the address shown with a way
 * to change it, how long the code lasts, and a resend that waits a minute.
 * Once it's proved, a welcome email is on its way.
 */
export default function Email() {
  const { t, lang, me, call, refresh } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const [email, setEmail] = useState(me?.email ?? '')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [demo, setDemo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [left, setLeft] = useState(0)
  const [done, setDone] = useState(false)
  const box = useRef<ComponentRef<typeof TextInput>>(null)
  const close = () => (router.canGoBack() ? router.back() : router.replace('/you'))

  useEffect(() => {
    if (left <= 0) return
    const id = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(id)
  }, [left])

  // Straight to the code screen while the email goes in the background; a failure brings you back.
  const [sending, setSending] = useState(false)
  const send = async () => {
    const first = !sentTo
    setSending(true)
    setSentTo(sentTo ?? email.trim().toLowerCase())
    setCode('')
    if (first) setTimeout(() => box.current?.focus(), 350)
    const ok = await go(async () => {
      const r = await sendCode(email.trim(), lang, call)
      setSentTo(r.email)
      setDemo(r.demo ?? null)
      setLeft(WAIT)
    })
    setSending(false)
    if (!ok && first) setSentTo(null)
  }
  const verify = (c6: string) =>
    go(async () => {
      try {
        await checkCode(c6, lang, call)
      } catch (e) {
        setCode('')
        throw e
      }
      buzz('success')
      setDone(true)
      refresh()
    })
  const type = (d: string) => {
    setCode(d)
    if (d.length === 6) void verify(d)
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.bar, { paddingTop: top + 10 }]}>
        <Round label={t('Đóng', 'Close')} onPress={close}><XIcon size={21} color={c.ink} weight="bold" /></Round>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.in, { paddingBottom: bottom + 20 }]}>
        {done ? (
          <View style={s.done}>
            <Pop when={done}>{me ? <Stool mascot={me.mascot} color={me.color} /> : null}</Pop>
            <T kind="big" style={{ textAlign: 'center' }}>{t('Đã xác nhận email!', 'Email confirmed!')}</T>
            <T color={c.soft} style={{ textAlign: 'center' }}>{t(`Thư chào mừng từ đội Scooch đang tới ${sentTo}.`, `A welcome from the Scooch team is on its way to ${sentTo}.`)}</T>
            <Btn label={t('Xong', 'Done')} onPress={close} style={{ alignSelf: 'stretch' }} />
            <Confetti play="email" />
          </View>
        ) : !sentTo ? (
          <>
            <MailArt sent={false} />
            <T kind="big">{me?.email ? t('Đổi email', 'Change your email') : t('Thêm email của bạn', 'Add your email')}</T>
            <T color={c.soft}>{t('Đội Scooch sẽ gửi mã 6 số để xác nhận. Email không hiện trên hồ sơ, chỉ dùng để liên lạc và lấy lại tài khoản.', 'The Scooch team will send a 6-digit code to confirm it. Your email never shows on your profile: it’s only for reaching you and getting your account back.')}</T>
            {me?.email && <T kind="bold">{t(`Hiện tại: ${me.email}`, `Now: ${me.email}`)}</T>}
            <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" maxLength={254} onSubmitEditing={() => EMAIL.test(email.trim().toLowerCase()) && send()} />
            <Btn label={t('Gửi mã', 'Send code')} disabled={busy || !EMAIL.test(email.trim().toLowerCase())} onPress={send} />
          </>
        ) : (
          <>
            <MailArt sent={!sending} sending={sending} />
            <T kind="big">{t('Nhập mã', 'Enter the code')}</T>
            <T color={c.soft} accessibilityLiveRegion="polite">{sending ? t(`Đang gửi mã 6 số tới ${sentTo}…`, `Sending a 6-digit code to ${sentTo}…`) : t(`Đã gửi mã 6 số tới ${sentTo}. Mã hết hạn sau 10 phút.`, `We sent a 6-digit code to ${sentTo}. It runs out in 10 minutes.`)}</T>
            {demo && <View style={s.demo}><T kind="bold">{t(`Bản thử không gửi email thật. Mã của bạn: ${demo}`, `The demo sends no real email. Your code: ${demo}`)}</T></View>}
            <CodeBoxes ref={box} code={code} onChange={type} busy={busy} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <Btn tone="plain" label={t('Đổi email', 'Change email')} onPress={() => (setSentTo(null), setCode(''))} style={{ minHeight: 44 }} />
              <Btn tone="plain" label={sending ? t('Đang gửi…', 'Sending…') : left > 0 ? t(`Gửi lại sau ${left}s`, `Resend in ${left}s`) : t('Gửi lại mã', 'Resend code')} disabled={busy || sending || left > 0} onPress={send} style={{ minHeight: 44 }} />
            </View>
            <T kind="small" color={c.soft}>{t('Không thấy thư? Xem trong mục Quảng cáo hoặc Spam.', 'Can’t see it? Check Promotions or Spam.')}</T>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = sheet(() => ({
  bar: { flexDirection: 'row', paddingHorizontal: 16 },
  in: { padding: 22, gap: 16 },
  demo: { backgroundColor: '#FFF4CC', borderRadius: 16, padding: 12 },
  stool: { width: 96, height: 96, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 6, borderBottomColor: 'rgba(16,26,58,0.18)' },
  done: { alignItems: 'center', gap: 16, paddingTop: 40 },
}))
