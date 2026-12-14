import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { emptyDb } from '../shared/core.ts'
import type { Db } from '../shared/core.ts'
import { makeServer } from './app.ts'

const port = Number(process.env.PORT ?? 4000)
const file = process.env.DATA_FILE ?? 'data/scooch.json'
mkdirSync(dirname(file), { recursive: true })

let db: Db
try {
  db = JSON.parse(readFileSync(file, 'utf8'))
} catch (e) {
  // Start fresh only when there is no file. A damaged one must not be overwritten.
  if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
  db = emptyDb()
}

// Write a new file, then swap it in, so a crash never leaves half a file.
const write = () => {
  waiting = undefined
  writeFileSync(file + '.new', JSON.stringify(db), { mode: 0o600 })
  renameSync(file + '.new', file)
}
let waiting: NodeJS.Timeout | undefined
const { server, stop } = makeServer({ db, save: () => (waiting ??= setTimeout(write, 200)) })
server.listen(port, () => console.log(`Scooch server on http://localhost:${port}, saving to ${file}`))

for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.on(signal, () => {
    if (waiting) {
      clearTimeout(waiting)
      write()
    }
    stop()
    process.exit()
  })
