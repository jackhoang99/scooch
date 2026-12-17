import { router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { banks } from '../shared/core'
import type { BankCode } from '../shared/core'
import { XIcon } from '../src/icons'
import { useDo, useStore } from '../src/store'
import { c } from '../src/theme'
import { Btn, Chip, Chips, Field, Round, T } from '../src/ui'
import { plain } from '../src/vietqr'

/** The host's own account, for VietQR. Shown only to guests seated at their tables. */
export default function BankScreen() {
  const { t, me, call } = useStore()
  const { go, busy } = useDo()
  const { top, bottom } = useSafeAreaInsets()
  const [bank, setBank] = useState<BankCode | null>(me?.bank?.bank ?? null)
  const [account, setAccount] = useState(me?.bank?.account ?? '')
  const [holder, setHolder] = useState(me?.bank?.holder ?? '')
  const close = () => (router.canGoBack() ? router.back() : router.replace('/you'))
  const ok = bank && /^[0-9A-Za-z]{4,19}$/.test(account) && plain(holder).length >= 2
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: top + 12, paddingBottom: bottom + 24, gap: 18 }}>
        <Round label={t('Đóng', 'Close')} onPress={close}><XIcon size={21} color={c.ink} weight="bold" /></Round>
        <T kind="big">{t('Nhận tiền chia', 'Getting paid back')}</T>
        <T color={c.soft}>{t('Khi bạn trả trước cho cả bàn, khách quét VietQR để trả lại. Scooch không giữ tiền và không thấy giao dịch. Chỉ người có ghế ở bàn bạn mới thấy số tài khoản.', 'When you pay for the table, guests scan your VietQR to pay you back. Scooch never holds the money or sees the transfer. Only people seated at your table see the account.')}</T>
        <T kind="bold">{t('Ngân hàng', 'Bank')}</T>
        <Chips>{(Object.keys(banks) as BankCode[]).map((b) => <Chip key={b} label={banks[b][0]} on={bank === b} onPress={() => setBank(b)} />)}</Chips>
        <Field label={t('Số tài khoản', 'Account number')} value={account} onChangeText={(v) => setAccount(v.replace(/\s/g, ''))} keyboardType="number-pad" maxLength={19} />
        <Field label={t('Tên chủ tài khoản', 'Account holder')} value={holder} onChangeText={setHolder} autoCapitalize="characters" maxLength={50} />
        <Btn label={t('Lưu', 'Save')} disabled={busy || !ok} onPress={async () => (await go(() => call('bank', { bank: { bank: bank!, account, holder: plain(holder) } }))) && close()} />
        {me?.bank && <Btn tone="plain" label={t('Gỡ tài khoản', 'Remove account')} disabled={busy} onPress={async () => (await go(() => call('bank', { bank: null }))) && close()} />}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
