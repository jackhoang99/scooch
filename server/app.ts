import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'
import type { WebSocket } from 'ws'
import { Nope, reads, run, tidy } from '../shared/core.ts'
import type { Action, Db } from '../shared/core.ts'

/** Other people only ever see this hash, never the secret it is made from. */
const idOf = (token: string) => createHash('sha256').update(token).digest('base64url').slice(0, 22)
const goodToken = (t: unknown): t is string => typeof t === 'string' && t.length >= 32 && t.length <= 200

type Options = { db: Db; save: () => void; now?: () => number; perMinute?: number }

/** POST /<action> runs one action. The socket only says "something changed". */
export function makeServer({ db, save, now = Date.now, perMinute = 240 }: Options) {
  const open = new Map<WebSocket, string>()
  const used = new Map<string, number>()
  const minute = setInterval(() => {
    used.clear()
    if (tidy(db, now())) save()
  }, 60_000)

  const server = createServer(async (req, res) => {
    const send = (status: number, body: unknown) => {
      res.writeHead(status, {
        'content-type': 'application/json',
        'access-control-allow-origin': '*',
        'access-control-allow-headers': 'authorization, content-type',
      })
      res.end(JSON.stringify(body ?? null))
    }
    if (req.method === 'OPTIONS') return send(204, null)
    if (req.url === '/health') return send(200, { ok: true })
    if (req.method !== 'POST') return send(404, { problem: 'bad-input' })
    try {
      const token = req.headers.authorization?.replace(/^Bearer /, '')
      if (!goodToken(token)) throw new Nope('sign-in')
      const id = idOf(token)
      const count = (used.get(id) ?? 0) + 1
      used.set(id, count)
      if (count > perMinute) throw new Nope('too-fast')

      let body = ''
      for await (const part of req) {
        body += part
        if (body.length > 10_000) throw new Nope('bad-input')
      }
      let args
      try {
        args = body ? JSON.parse(body) : undefined
      } catch {
        throw new Nope('bad-input')
      }
      const action = req.url!.slice(1) as Action
      const result = run(db, id, now(), action, args)
      send(200, result)
      if (!reads.includes(action)) {
        save()
        for (const [socket, who] of open) if (who !== id) socket.send('changed')
      }
    } catch (e) {
      if (e instanceof Nope) send(e.problem === 'sign-in' ? 401 : e.problem === 'too-fast' ? 429 : 400, { problem: e.problem })
      else {
        console.error(e)
        send(500, { problem: 'bad-input' })
      }
    }
  })

  const sockets = new WebSocketServer({ server, maxPayload: 500 })
  sockets.on('connection', (socket) => {
    // The secret comes as the first message, so it never shows up in a web address.
    const late = setTimeout(() => socket.close(), 5000)
    socket.once('message', (m) => {
      const token = String(m)
      if (!goodToken(token)) return socket.close()
      clearTimeout(late)
      open.set(socket, idOf(token))
    })
    socket.on('close', () => {
      clearTimeout(late)
      open.delete(socket)
    })
    socket.on('error', () => socket.close())
  })
  server.on('close', () => clearInterval(minute))
  return { server, stop: () => (open.forEach((_, s) => s.terminate()), sockets.close(), server.close()) }
}
