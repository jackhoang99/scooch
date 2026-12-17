import assert from 'node:assert/strict'
import { test } from 'node:test'
import { crc16, plain, vietQr } from '../src/vietqr.ts'

test('VietQR codes follow the EMV layout and checksum', () => {
  const q = vietQr({ bank: 'VCB', account: '0123456789', holder: 'NGUYEN AN' }, 60000, 'Scooch Phở tối thứ Tư')
  assert.ok(q.startsWith('000201010212'))
  assert.ok(q.includes('0010A000000727'))
  assert.ok(q.includes('0006970436'))
  assert.ok(q.includes('01100123456789'))
  assert.ok(q.includes('540560000'))
  assert.ok(q.includes('5802VN'))
  assert.match(q, /6304[0-9A-F]{4}$/)
  assert.equal(plain('Phở Đêm, quận 1!'), 'Pho Dem quan 1')
  // The standard check value for CRC-16/CCITT-FALSE.
  assert.equal(crc16('123456789'), '29B1')
  assert.equal(vietQr({ bank: 'MB', account: '1234', holder: 'X' }, null, '').startsWith('000201010211'), true)
})
