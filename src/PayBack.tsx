import * as Clipboard from 'expo-clipboard'
import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import QRCode from 'react-native-qrcode-svg'
import { banks } from '../shared/core'
import type { TableView } from '../shared/core'
import { buzz } from './AskSheet'
import { CheckIcon } from './icons'
import { useDo, useStore } from './store'
import { c, sheet } from './theme'
import { Btn, T } from './ui'
import { money } from './when'
import { vietQr } from './vietqr'

/**
 * "Chia tiền": one person pays at the quán, the others scan the host's VietQR.
 * Scooch never holds money; it draws the host's own QR and keeps a tick list.
 */
export function PayBack({ table: x, style }: { table: TableView; style?: StyleProp<ViewStyle> }) {
  const { t, me, call } = useStore()
  const { go, busy } = useDo()
  const [copied, setCopied] = useState(false)
  const host = x.mine === 'host'
  if (x.pay !== 'split' && x.pay !== 'price') return null
  if (host) {
    const guests = x.people.filter((p) => p.id !== me?.id)
    return (
      <View style={[s.box, style]}>
        <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t('Chia tiền', 'Splitting the bill')}</T>
        {me?.bank ? (
          <T color={c.soft}>{t(`Khách quét VietQR của bạn (${banks[me.bank.bank][0]}) để trả lại phần mình.`, `Guests scan your VietQR (${banks[me.bank.bank][0]}) to pay you back.`)}</T>
        ) : (
          <T color={c.soft}>{t('Thêm tài khoản ngân hàng để khách quét VietQR trả lại bạn. Chỉ người trong bàn mới thấy.', 'Add your bank account so guests can pay you back by VietQR. Only your table sees it.')}</T>
        )}
        {guests.length > 0 && (
          <T kind="bold">{t(`${x.paid.length}/${guests.length} đã chuyển`, `${x.paid.length} of ${guests.length} paid back`)}{x.paid.length ? `: ${guests.filter((p) => x.paid.includes(p.id)).map((p) => p.name).join(', ')}` : ''}</T>
        )}
        <Btn tone="white" label={me?.bank ? t('Đổi tài khoản', 'Change account') : t('Thêm tài khoản', 'Add account')} onPress={() => router.push('/bank')} />
      </View>
    )
  }
  if (!x.payTo) return null
  const to = x.payTo
  const amount = x.pay === 'price' ? x.amount : null
  const mine = !!me && x.paid.includes(me.id)
  const code = vietQr(to, amount, `Scooch ${x.title} ${me?.name ?? ''}`)
  return (
    <View style={[s.box, style]}>
      <T kind="title" style={{ fontSize: 20, lineHeight: 30 }}>{t(`Trả lại ${x.host.name}`, `Pay ${x.host.name} back`)}</T>
      <T color={c.soft}>
        {amount
          ? t(`${money(amount)}, quét bằng app ngân hàng nào cũng được.`, `${money(amount)}. Scan with any banking app.`)
          : t('Nhập phần của bạn khi quét: tổng hoá đơn chia cho cả bàn.', 'Enter your share when you scan: the bill divided by the table.')}
      </T>
      <View style={{ alignItems: 'center', padding: 14, backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 2, borderColor: c.line }}>
        {/* Always dark on white: many banking apps can't read it the other way round. */}
        <QRCode value={code} size={196} color="#101A3A" backgroundColor="#FFFFFF" />
      </View>
      <T kind="bold" style={{ textAlign: 'center' }}>{`${banks[to.bank][0]} · ${to.account}\n${to.holder}`}</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn tone="white" style={{ flex: 1, minHeight: 50 }} label={copied ? t('Đã chép', 'Copied') : t('Chép số TK', 'Copy account')} onPress={async () => (await Clipboard.setStringAsync(to.account), setCopied(true))} />
        <Btn
          tone={mine ? 'white' : 'ink'}
          style={{ flex: 1, minHeight: 50 }}
          icon={mine ? <CheckIcon size={18} color={c.ink} weight="bold" /> : undefined}
          label={mine ? t('Đã chuyển', 'Paid') : t('Mình chuyển rồi', 'I’ve paid')}
          disabled={busy}
          onPress={() => go(async () => (await call('paid', { id: x.id, yes: !mine }), mine ? buzz() : buzz('success')))}
        />
      </View>
    </View>
  )
}

const s = sheet(() => ({ box: { backgroundColor: c.white, borderRadius: 26, padding: 18, gap: 12 } }))
