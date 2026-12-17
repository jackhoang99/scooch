import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ArrowLeftIcon } from './icons'
import { useStore } from './store'
import { supabase } from './supabase'
import { c, sheet } from './theme'
import { Btn, Field, Round, T } from './ui'

/** 090 123 4567 and +84 90 123 4567 are the same number. */
export const toPhone = (typed: string) => {
  const digits = typed.replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) return digits.slice(1)
  if (digits.startsWith('0')) return '84' + digits.slice(1)
  return digits
}

/** A phone number and a texted code: one account per number, so bans stick. */
export function PhoneSignIn({ onBack }: { onBack: () => void }) {
  const { t } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const [typed, setTyped] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState<string | null>(null)
  const phone = toPhone(typed)
  const okPhone = /^\d{9,15}$/.test(phone)

  const send = async () => {
    setBusy(true)
    setWrong(null)
    const { error } = await supabase!.auth.signInWithOtp({ phone: '+' + phone })
    setBusy(false)
    if (error) return setWrong(t('Chưa gửi được mã. Kiểm tra số rồi thử lại sau ít phút.', 'Couldn’t send the code. Check the number and try again in a few minutes.'))
    setSent(phone)
    setCode('')
  }
  const check = async () => {
    setBusy(true)
    setWrong(null)
    const { error } = await supabase!.auth.verifyOtp({ phone: '+' + sent, token: code, type: 'sms' })
    setBusy(false)
    if (error) setWrong(t('Mã chưa đúng hoặc đã hết hạn.', 'That code is wrong or has expired.'))
    // Once it works, the app moves on by itself.
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (sent ? setSent(null) : onBack())}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.in, { paddingBottom: bottom + 24 }]}>
        {!sent ? (
          <>
            <T kind="big">{t('Số điện thoại của bạn', 'Your phone number')}</T>
            <T color={c.soft}>{t('Mình nhắn một mã để biết đây đúng là bạn. Không ai khác thấy số này.', 'We text you a code to check it’s really you. Nobody else sees this number.')}</T>
            <Field label={t('Số điện thoại', 'Phone number')} value={typed} onChangeText={setTyped} placeholder="090 123 4567" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={20} />
            <Btn label={t('Gửi mã', 'Send the code')} disabled={!okPhone || busy} onPress={send} />
          </>
        ) : (
          <>
            <T kind="big">{t('Nhập mã', 'Enter the code')}</T>
            <T color={c.soft}>{t(`Mã 6 số vừa gửi tới +${sent}.`, `A 6-digit code just went to +${sent}.`)}</T>
            <Field label={t('Mã', 'Code')} value={code} onChangeText={(c) => setCode(c.replace(/\D/g, ''))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} autoFocus />
            <Btn label={t('Xong', 'Done')} disabled={code.length !== 6 || busy} onPress={check} />
            <Btn tone="plain" label={t('Gửi lại mã', 'Send it again')} disabled={busy} onPress={send} />
          </>
        )}
        {wrong && <T kind="bold" color={c.danger} accessibilityLiveRegion="assertive">{wrong}</T>}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = sheet(() => ({
  top: { paddingHorizontal: 18, paddingBottom: 6 },
  in: { padding: 24, gap: 18 },
}))
