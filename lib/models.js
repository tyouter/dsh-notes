/**
 * The one large file the salon may need: a VRM model for the host.
 *
 * Notes assets are capped at 12 MB and limited to images, so a 33 MB character
 * model does not belong in `assets/`. It lives in `<vault>/models/` untouched,
 * and a single read-only route streams it back. The file is never written by the
 * plugin, never backed up implicitly (the backup copies notes + assets), and if
 * it is absent the salon simply draws its built-in doll instead.
 */
import { readFile, readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'

export const MODELS_DIR = 'models'

/** The default the salon looks for; any other `.vrm` in the folder is not guessed at. */
export const HOST_MODEL = 'deepseek-chan.vrm'

export function modelsDirectory(store) {
  return join(store.resolveDirectory(), MODELS_DIR)
}

/** Flat file name, `.vrm` only — the route is reachable from the page, so keep it strict. */
export function safeModelName(raw) {
  const name = String(raw ?? '').trim()
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.vrm$/i.test(name)) return null
  return name
}

/** Read the host model, or throw 404 with a message the client can show once. */
export async function readHostModel(store, name = HOST_MODEL) {
  const safe = safeModelName(name)
  if (safe === null) throw Object.assign(new Error('模型文件名不合法。'), { code: 'BAD_REQUEST', status: 400 })
  const path = join(modelsDirectory(store), safe)
  try {
    const info = await stat(path)
    if (info.isFile() === false) throw new Error('not a file')
    const body = await readFile(path)
    return { body, name: safe, type: 'model/vrm' }
  } catch {
    throw Object.assign(new Error('没有找到会客厅的人偶模型。'), { code: 'MODEL_MISSING', status: 404 })
  }
}

/** Everything in <vault>/models/ that ends in .vrm, newest last. */
export async function listModels(store) {
  try {
    const names = await readdir(modelsDirectory(store))
    const out = []
    for (const name of names) {
      if (/\.vrm$/i.test(name) === false) continue
      try {
        const info = await stat(join(modelsDirectory(store), name))
        if (info.isFile()) out.push({ name, size: info.size })
      } catch {
        /* a file that vanished mid-listing is not an error */
      }
    }
    return out.sort((a, b) => a.name.localeCompare(b.name))
  } catch {
    return []
  }
}