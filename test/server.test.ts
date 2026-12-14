import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { after, test } from 'node:test'
import WebSocket from 'ws'
import { makeServer } from '../server/app.ts'
import { emptyDb } from '../shared/core.ts'

let saves = 0
const db = emptyDb()
const { server, stop } = makeServer({ db, save: () => saves++, perMinute: 30 })
await new Promise<void>((r) => server.listen(0, r))
const port = (server.address() as AddressInfo).port
after(stop)
const token = (name: string) => name.padEnd(40, '-')
const call = async (who: string, action: string, body?: unknown) => {
  const r = await fetch(`http://localhost:${port}/${action}`, {
    method: 'POST', headers: { authorization: `Bearer ${token(who)}` }, body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  return { status: r.status, body: await r.json() }
}
const me = { name: 'An', mascot: 'cat', color: 'red', birthYear: 2001, gender: 'woman', city: 'Hà Nội', foods: [], diets: [], talk: 2 }

test('signing up, saving, and telling the others', async () => {
  assert.equal((await call('an', 'me')).status, 401)
  assert.equal((await call('an', 'save', me)).status, 200)
  await call('binh', 'save', { ...me, name: 'Bình' })
  const ws = new WebSocket(`ws://localhost:${port}`)
  await new Promise((r) => ws.once('open', r))
  ws.send(token('binh'))
  await new Promise((r) => setTimeout(r, 50))
  const heard = new Promise((r) => ws.once('message', (m) => r(String(m))))
  const made = await call('an', 'host', {
    dish: 'pho', title: 'Breakfast phở', city: 'Hà Nội', area: 'Ba Đình', place: 'Quán', address: '1 Example', at: Date.now() + 3600_000, seats: 4, pay: 'each', amount: 50_000, womenOnly: false, question: 'Hm?',
  })
  assert.equal(made.status, 200)
  assert.equal(await heard, 'changed')
  assert.ok(saves >= 3)
  const seen = JSON.stringify((await call('binh', 'tables', { city: 'Hà Nội' })).body)
  assert.ok(seen.includes('Breakfast') && !seen.includes(token('an')) && !seen.includes('1 Example'))
  ws.close()
})

test('bad requests are refused without breaking the server', async () => {
  assert.equal((await fetch(`http://localhost:${port}/me`, { method: 'POST' })).status, 401)
  assert.equal((await call('an', 'nothing')).status, 400)
  assert.equal((await call('an', 'host', '{oops')).status, 400)
  assert.equal((await call('an', 'host', '"x"')).status, 400)
  assert.equal((await call('an', 'host', null)).status, 400)
  assert.equal((await call('an', 'say', { id: 'x'.repeat(20_000) })).status, 400)
  let last = 0
  for (let i = 0; i < 31; i++) last = (await call('flood', 'me')).status
  assert.equal(last, 429)
  assert.equal((await fetch(`http://localhost:${port}/health`)).status, 200)
})
