import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkEmail } from '../shared/emailCheck.ts'

test('good addresses pass, trimmed and lowercased', () => {
  assert.deepEqual(checkEmail('  Jack.Hoang@Gmail.com '), { ok: true, address: 'jack.hoang@gmail.com' })
  assert.equal(checkEmail('an@fpt.edu.vn').ok, true)
  assert.equal(checkEmail('team@joinscooch.com').ok, true)
})

test('says what is wrong', () => {
  assert.deepEqual(checkEmail(''), { ok: false, why: 'empty' })
  assert.equal((checkEmail('jack gmail.com') as { why: string }).why, 'spaces')
  assert.equal((checkEmail('jackgmail.com') as { why: string }).why, 'no-at')
  assert.equal((checkEmail('jack@gmail') as { why: string }).why, 'no-domain')
  assert.equal((checkEmail('jack@@gmail.com') as { why: string }).why, 'shape')
  assert.equal((checkEmail('jack@gmail..com') as { why: string }).why, 'shape')
  assert.equal((checkEmail('x@mailinator.com') as { why: string }).why, 'throwaway')
})

test('offers a fix for typo\'d inboxes, never for real ones', () => {
  for (const [typed, fixed] of [['jack@gmial.com', 'jack@gmail.com'], ['jack@gmai.com', 'jack@gmail.com'], ['jack@gamil.com', 'jack@gmail.com'], ['jack@yaho.com', 'jack@yahoo.com'], ['jack@hotmial.com', 'jack@hotmail.com'], ['jack@iclod.com', 'jack@icloud.com'], ['jack@outlok.com', 'jack@outlook.com'], ['jack@gmail.con', 'jack@gmail.com'], ['jack@company.con', 'jack@company.com'], ['jack@gmail.com.com', 'jack@gmail.com'], ['jack@yahoo.com.vn.vn', 'jack@yahoo.com.vn']])
    assert.equal(checkEmail(typed).suggest, fixed, typed)
  for (const real of ['jack@gmail.com', 'jack@mail.com', 'jack@gmx.com', 'jack@joinscooch.com', 'jack@fpt.vn', 'jack@school.edu.vn', 'jack@ymail.com'])
    assert.equal(checkEmail(real).suggest, undefined, real)
})
