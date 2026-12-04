// EROOM : écrit eroom/image-weights.json à partir des variantes pré-générées par scripts/optimize-images.mjs.
// - src / bytes : variante AVIF 640 px (poids exact) servie aux niveaux de sobriété >= 1 ;
// - avif / webp / width : jeux srcset du niveau 0 en export statique (Firebase Hosting, sans optimiseur Next).
// Usage : node scripts/eroom-image-weights.mjs (à relancer après scripts/optimize-images.mjs).
import { createRequire } from 'node:module'
import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

// sharp est une dépendance de Next : résolu depuis Next, comme scripts/optimize-images.mjs.
const require = createRequire(import.meta.url)
const sharp = require(require.resolve('sharp', { paths: [dirname(require.resolve('next'))] }))

const dir = join(process.cwd(), 'public', 'images')
const out = {}
for (const f of readdirSync(dir).sort()) {
  const m = f.match(/^(.+)-640\.avif$/)
  if (!m) continue
  const name = m[1]
  const { width } = await sharp(join(dir, `${name}.avif`)).metadata()
  const set = (ext) => `/images/${name}-640.${ext} 640w, /images/${name}-960.${ext} 960w, /images/${name}.${ext} ${width}w`
  out[`/images/${name}.png`] = {
    src: `/images/${f}`,
    bytes: statSync(join(dir, f)).size,
    width,
    avif: set('avif'),
    webp: set('webp'),
    fallback: `/images/${name}-960.webp`,
  }
}
writeFileSync(join(process.cwd(), 'eroom', 'image-weights.json'), JSON.stringify(out, null, 2) + '\n')
console.log(`${Object.keys(out).length} images écrites dans eroom/image-weights.json`)
