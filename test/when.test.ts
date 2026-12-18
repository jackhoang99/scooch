import assert from 'node:assert/strict'
import { test } from 'node:test'
import { timeLeft } from '../src/when.ts'

test('the countdown says hours and minutes, and seconds only in the last minute', () => {
  const H = 3600_000, M = 60_000
  assert.equal(timeLeft(5 * H + 19 * M, 'en'), '5 hrs 19 mins')
  assert.equal(timeLeft(5 * H + 18 * M + 30_000, 'en'), '5 hrs 19 mins')
  assert.equal(timeLeft(1 * H + 1 * M, 'en'), '1 hr 1 min')
  assert.equal(timeLeft(2 * H, 'en'), '2 hrs')
  assert.equal(timeLeft(49 * M, 'en'), '49 mins')
  assert.equal(timeLeft(60_000, 'en'), '1 min')
  assert.equal(timeLeft(45_000, 'en'), '45 secs')
  assert.equal(timeLeft(1000, 'en'), '1 sec')
  assert.equal(timeLeft(-5000, 'en'), '0 secs')
  assert.equal(timeLeft(5 * H + 19 * M, 'vi'), '5 giờ 19 phút')
  assert.equal(timeLeft(45_000, 'vi'), '45 giây')
})
