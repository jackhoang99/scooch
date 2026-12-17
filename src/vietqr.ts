import { banks } from '../shared/core.ts'
import type { Bank } from '../shared/core.ts'

/** CRC-16/CCITT-FALSE, the checksum EMV QR codes end with. */
export const crc16 = (s: string) => {
  let crc = 0xffff
  for (const ch of new TextEncoder().encode(s)) {
    crc ^= ch << 8
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}
const field = (id: string, value: string) => id + String(value.length).padStart(2, '0') + value

/** Plain letters only: some bank apps reject accents in the transfer note. */
export const plain = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim()

/**
 * A NAPAS VietQR code any Vietnamese bank app can scan: the host's own account,
 * an amount, and a note. Made on the phone, so account numbers never leave it.
 */
export function vietQr(to: Bank, amount: number | null, note: string) {
  const account = field('00', 'A000000727') + field('01', field('00', banks[to.bank][1]) + field('01', to.account)) + field('02', 'QRIBFTTA')
  const body =
    field('00', '01') +
    field('01', amount ? '12' : '11') +
    field('38', account) +
    field('53', '704') +
    (amount ? field('54', String(Math.round(amount))) : '') +
    field('58', 'VN') +
    field('62', field('08', plain(note).slice(0, 50))) +
    '6304'
  return body + crc16(body)
}
