/**
 * Download the host model (DeepSeek-chan, 大肥鱼) into the notes vault.
 *
 *   node tools/fetch-model.mjs [vaultDir]
 *
 * The file is 33 MB, licensed CC BY-NC-SA 4.0 by tegnike — it is *not* part of
 * this repository and is not committed. The salon loads it at runtime from
 * `<vault>/models/deepseek-chan.vrm` and falls back to its built-in doll when the
 * file is missing.
 *
 * The download is chunked and resumable: a proxy that drops a long connection
 * still leaves `.part` on disk, and the next run continues from its size.
 */
import { createWriteStream } from 'node:fs'
import { appendFile, mkdir, rename, stat } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const URL_MODEL = 'https://raw.githubusercontent.com/tegnike/deepseek-chan-vrm/main/DeepSeek-chan.vrm'
const MIRRORS = [(url) => url, (url) => `https://gh-proxy.com/${url}`]
const CHUNK = 2 * 1024 * 1024

const here = dirname(fileURLToPath(import.meta.url))
const vault = resolve(process.argv[2] ?? join(here, '..', '..', 'notes-vault'))
const target = join(vault, 'models', 'deepseek-chan.vrm')
const part = `${target}.part`

const done = await stat(target).catch(() => null)
if (done !== null && done.size > 30 * 1024 * 1024) {
  console.log(`already there: ${target} (${Math.round(done.size / 1024 / 1024)} MB)`)
  process.exit(0)
}

await mkdir(dirname(target), { recursive: true })
let offset = (await stat(part).catch(() => null))?.size ?? 0
let total = 0

for (const mirror of MIRRORS) {
  console.log(`source ${mirror(URL_MODEL)}`)
  while (true) {
    try {
      const response = await fetch(mirror(URL_MODEL), {
        headers: { range: `bytes=${offset}-${offset + CHUNK - 1}` },
        signal: AbortSignal.timeout(120000),
      })
      if (response.ok === false) throw new Error(`HTTP ${response.status}`)
      const range = response.headers.get('content-range') ?? ''
      const match = range.match(/bytes (\d+)-(\d+)\/(\d+)/)
      if (match !== null) total = Number(match[3])
      const chunk = Buffer.from(await response.arrayBuffer())
      if (chunk.length === 0) throw new Error('empty chunk')
      await new Promise((resolveWrite, reject) => {
        const stream = createWriteStream(part, { flags: 'a' })
        stream.on('error', reject)
        stream.on('finish', resolveWrite)
        stream.end(chunk)
      })
      offset += chunk.length
      console.log(`  ${offset} / ${total || '?'} bytes`)
      if (total > 0 && offset >= total) break
      if (total === 0 && chunk.length < CHUNK) break
    } catch (error) {
      console.log(`  chunk failed: ${error.message}`)
      await new Promise((wait) => setTimeout(wait, 1500))
    }
  }
  if (total > 0 && offset >= total) break
}

if (total > 0 && offset < total) {
  console.error(`incomplete: ${offset} / ${total}`)
  process.exit(1)
}
await rename(part, target)
const info = await stat(target)
console.log(`wrote ${target} (${Math.round(info.size / 1024 / 1024)} MB)`)
console.log('license: CC BY-NC-SA 4.0 — attribution to tegnike/deepseek-chan-vrm required')
