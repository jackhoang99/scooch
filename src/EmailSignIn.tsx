import { useEffect, useRef, useState } from 'react'
import type { ComponentRef } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native'
import type { TextInput } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { checkEmail } from '../shared/emailCheck'
import { buzz } from './AskSheet'
import { CodeBoxes } from './CodeBoxes'
import { ArrowLeftIcon, WarningCircleIcon } from './icons'
import { useStore } from './store'
import { supabase } from './supabase'
import { c, sheet } from './theme'
import { MailArt } from './MailArt'
import { Btn, Field, Round, T } from './ui'

const WAIT = 60

/**
 * "Pull up a stool": your email, then the 6-digit code the Scooch team sends.
 * New people get an account, people coming back get theirs, with the same two steps.
 */
export function EmailSignIn({ onBack }: { onBack: () => void }) {
  const { t } = useStore()
  const { top, bottom } = useSafeAreaInsets()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [left, setLeft] = useState(0)
  const [busy, setBusy] = useState(false)
  const [wrong, setWrong] = useState<string | null>(null)
  // Each code sent replaces the one before it, so after a second one we say which email to use.
  const [sends, setSends] = useState<{ to: string; n: number; at: number } | null>(null)
  const again = !!sends && sends.to === sentTo && sends.n > 1
  const sentAt = sends ? new Date(sends.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
  const box = useRef<ComponentRef<typeof TextInput>>(null)
  // Checked only when you press send; typing again clears what was said.
  const check = checkEmail(email)
  const addr = check.ok ? check.address : email.trim().toLowerCase()
  const [told, setTold] = useState(false)
  const [offered, setOffered] = useState<string | null>(null)
  const why = !check.ok && told && check.why !== 'empty' ? check.why : null
  const fix = check.suggest && offered === check.suggest ? check.suggest : null
  const tryToSend = () => {
    setTold(true)
    if (!check.ok || busy) return
    // A likely typo gets one look before the code goes ("Did you mean …@gmail.com?").
    if (check.suggest && offered !== check.suggest) return setOffered(check.suggest)
    void send()
  }

  useEffect(() => {
    if (left <= 0) return
    const id = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(id)
  }, [left])

  // Straight to the code screen, like Slack and Notion: the email goes in the background (it can
  // take a few seconds), the frog pops out once it's sent, and a failure brings you back with why.
  const [sending, setSending] = useState(false)
  const send = async () => {
    const to = sentTo ?? addr
    const first = !sentTo
    setSending(true)
    setWrong(null)
    setSentTo(to)
    setCode('')
    if (first) setTimeout(() => box.current?.focus(), 350)
    const { error } = await supabase!.auth.signInWithOtp({ email: to, options: { shouldCreateUser: true } })
    setSending(false)
    if (error) {
      if (first) setSentTo(null)
      return setWrong(
        error.status === 429
          ? t('Gửi nhiều quá rồi. Đợi một chút rồi thử lại nhé.', 'That’s a lot of codes. Wait a moment and try again.')
          : t('Chưa gửi được mã. Kiểm tra email rồi thử lại.', 'Couldn’t send the code. Check the address and try again.'),
      )
    }
    setSends((p) => ({ to, n: p?.to === to ? p.n + 1 : 1, at: Date.now() }))
    setLeft(WAIT)
  }
  const verify = async (token: string) => {
    setBusy(true)
    setWrong(null)
    const { error } = await supabase!.auth.verifyOtp({ email: sentTo!, token, type: 'email' })
    setBusy(false)
    if (error) {
      setCode('')
      setWrong(
        again
          ? t(`Mã chưa đúng hoặc đã cũ. Dùng mã trong thư mới nhất, gửi lúc ${sentAt}.`, `That code is wrong or old. Use the one in the newest email, sent at ${sentAt}.`)
          : t('Mã chưa đúng hoặc đã hết hạn.', 'That code is wrong or has run out.'),
      )
      return
    }
    buzz('success')
    // Signed in: the app moves on to the profile by itself.
  }
  const type = (d: string) => {
    setCode(d)
    if (d.length === 6) void verify(d)
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.paper }}>
      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Round label={t('Quay lại', 'Back')} onPress={() => (sentTo ? (setSentTo(null), setCode(''), setWrong(null)) : onBack())}><ArrowLeftIcon size={22} color={c.ink} weight="bold" /></Round>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.in, { paddingBottom: bottom + 24 }]}>
        {!sentTo ? (
          <>
            <View style={s.art}><MailArt sent={false} /></View>
            <T kind="big">{t('Email của bạn', 'Your email')}</T>
            <T color={c.soft}>{t('Đội Scooch gửi bạn một mã 6 số để vào. Không cần mật khẩu, và email không hiện trên hồ sơ.', 'The Scooch team emails you a 6-digit code to get in. No password, and your email never shows on your profile.')}</T>
            <View>
            <Field
              label="Email"
              value={email}
              onChangeText={(v) => (setEmail(v), setTold(false), setOffered(null))}
              placeholder="scooch@gmail.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              maxLength={254}
              autoFocus
              returnKeyType="send"
              onSubmitEditing={tryToSend}
              style={[s.box, why ? s.bad : fix ? s.maybe : null]}
              accessibilityHint={why ? problemText(why, t) : undefined}
            />
            <View style={s.mark} pointerEvents="none">
              {why ? <WarningCircleIcon size={24} color={c.danger} weight="fill" /> : null}
            </View>
            </View>
            {why && (
              <T kind="bold" color={c.danger} accessibilityLiveRegion="polite" style={s.note}>{problemText(why, t)}</T>
            )}
            {fix && (
              <Pressable onPress={() => (setEmail(fix), setOffered(null))} accessibilityRole="button" style={s.fix}>
                <T>
                  {t('Ý bạn là ', 'Did you mean ')}
                  <T kind="bold" color={c.link}>{fix}</T>
                  {'?'}
                </T>
                {fix && <T kind="small" color={c.soft}>{t('Chạm để sửa, hoặc bấm gửi lần nữa nếu email đã đúng.', 'Tap to fix it, or press send again if yours is right.')}</T>}
              </Pressable>
            )}
            <Btn label={t('Gửi mã', 'Send me a code')} disabled={!email.trim() || busy} onPress={tryToSend} />
          </>
        ) : (
          <>
            <View style={s.art}><MailArt sent={!sending} sending={sending} /></View>
            <T kind="big">{t('Nhập mã', 'Enter the code')}</T>
            <T color={c.soft} accessibilityLiveRegion="polite">{sending ? t(`Đang gửi mã 6 số tới ${sentTo}…`, `Sending a 6-digit code to ${sentTo}…`) : t(`Mã 6 số vừa gửi tới ${sentTo}.`, `We just sent a 6-digit code to ${sentTo}.`)}</T>
            <CodeBoxes ref={box} code={code} onChange={type} busy={busy} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <Btn tone="plain" label={t('Đổi email', 'Change email')} onPress={() => (setSentTo(null), setCode(''), setWrong(null))} style={{ minHeight: 44 }} />
              <Btn tone="plain" label={sending ? t('Đang gửi…', 'Sending…') : left > 0 ? t(`Gửi lại sau ${left}s`, `Resend in ${left}s`) : t('Gửi lại mã', 'Resend code')} disabled={busy || sending || left > 0} onPress={send} style={{ minHeight: 44 }} />
            </View>
            {again && !sending && (
              <T kind="bold" accessibilityLiveRegion="polite">{t(`Đã gửi mã mới lúc ${sentAt}. Mã trong các thư trước không còn dùng được.`, `New code sent at ${sentAt}. Codes in earlier emails no longer work.`)}</T>
            )}
            <T kind="small" color={c.soft}>{t('Không thấy thư? Xem trong mục Quảng cáo hoặc Spam.', 'Can’t see it? Check Promotions or Spam.')}</T>
          </>
        )}
        {wrong && <T kind="bold" color={c.danger} accessibilityLiveRegion="assertive">{wrong}</T>}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** What's wrong with the address, in words. */
const problemText = (why: Exclude<ReturnType<typeof checkEmail>, { ok: true }>['why'], t: (vi: string, en: string) => string) =>
  ({
    empty: t('Nhập email của bạn.', 'Type your email.'),
    spaces: t('Email không có dấu cách.', 'Emails can’t have spaces.'),
    'no-at': t('Thiếu dấu @, ví dụ scooch@gmail.com.', 'It’s missing the @, like scooch@gmail.com.'),
    'no-domain': t('Thiếu phần sau @, ví dụ gmail.com.', 'Add what comes after the @, like gmail.com.'),
    shape: t('Email này trông chưa đúng. Kiểm tra lại nhé.', 'That doesn’t look like an email address. Check it again.'),
    throwaway: t('Email tạm sẽ biến mất, và tài khoản cũng vậy. Dùng email bạn hay dùng nhé.', 'Throwaway inboxes disappear, and your account would too. Use one you keep.'),
  })[why]

const s = sheet(() => ({
  top: { paddingHorizontal: 18, paddingBottom: 6 },
  in: { padding: 24, gap: 16 },
  art: { alignItems: 'center', marginTop: -8, marginBottom: -4 },
  box: { paddingRight: 48 },
  maybe: { borderColor: c.link },
  bad: { borderColor: c.danger },
  mark: { position: 'absolute', right: 16, bottom: 15 },
  note: { marginTop: -8 },
  fix: { marginTop: -6, padding: 12, borderRadius: 14, backgroundColor: c.well, gap: 2 },
}))
