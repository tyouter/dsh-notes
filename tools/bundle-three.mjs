/**
 * Generate the vendor bundle: three + GLTFLoader + three-vrm, as one IIFE.
 *
 *   node tools/bundle-three.mjs
 *
 * Why a bundle at all: three-vrm and GLTFLoader are ES modules, while this
 * plugin's client is a single classic script assembled by concatenation. The
 * IIFE exposes one global (`__DSH_THREE`) that build.mjs destructures inside the
 * panel factory, so `client.js` stays reload-safe (no loader registration, no
 * top-level module execution that a hot reload could duplicate).
 *
 * three is pinned to 0.149.0 — the version the previous UMD vendor shipped, and
 * a version three-vrm 3.x supports (peer: three >= 0.137).
 */

import { build } from 'esbuild'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')

const entry = `
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'

export { THREE, GLTFLoader, SkeletonUtils, OrbitControls, VRMLoaderPlugin, VRMUtils }
`

const result = await build({
  stdin: { contents: entry, resolveDir: root, sourcefile: 'vendor-entry.js', loader: 'js' },
  bundle: true,
  format: 'iife',
  globalName: '__DSH_THREE',
  minify: true,
  legalComments: 'none',
  target: ['chrome100'],
  write: false,
})

const text = result.outputFiles[0].text
await writeFile(join(root, 'src', 'vendor', 'three.bundle.js'), text, 'utf8')
console.log(`three.bundle.js written (${text.length} bytes)`)
