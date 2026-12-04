#!/usr/bin/env node
// Génère les variantes WebP/AVIF responsives de public/images/*.png.
//
// Usage (depuis la racine du dépôt) :  node scripts/optimize-images.mjs
//
// `sharp` n'est pas une dépendance directe du projet (package.json inchangé) : il est déjà présent
// de façon transitive via Next. Le script le résout soit par `import('sharp')`, soit dans
// node_modules/.pnpm. Sinon : `npx --yes -p sharp node scripts/optimize-images.mjs`.
// Les PNG restent la source ; les sorties sont des fichiers statiques commités.
//
// Sorties pour chaque `nom.png` (ratio d'aspect conservé, jamais d'agrandissement) :
//   nom.webp, nom.avif              largeur native
//   nom-960.webp, nom-960.avif
//   nom-640.webp, nom-640.avif
import { createRequire } from 'node:module'
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dir = join(root, 'public', 'images')
const WIDTHS = [640, 960]
const WEBP = { quality: 75, effort: 6 }
const AVIF = { quality: 50, effort: 6 }

async function loadSharp() {
  try {
    return (await import('sharp')).default
  } catch {
    const pnpm = join(root, 'node_modules', '.pnpm')
    const hit = existsSync(pnpm) && readdirSync(pnpm).find((d) => d.startsWith('sharp@'))
    if (!hit) throw new Error('sharp introuvable : utiliser `npx --yes -p sharp node scripts/optimize-images.mjs`')
    return createRequire(import.meta.url)(join(pnpm, hit, 'node_modules', 'sharp'))
  }
}

const kb = (n) => (n / 1024).toFixed(1).padStart(8) + ' Ko'
const sharp = await loadSharp()
const sources = readdirSync(dir).filter((f) => f.endsWith('.png')).sort()
let totalIn = 0
let totalWebp = 0
let totalAvif = 0

for (const file of sources) {
  const name = basename(file, '.png')
  const src = readFileSync(join(dir, file))
  const meta = await sharp(src).metadata()
  totalIn += src.length
  const row = [`${file.padEnd(26)} ${meta.width}x${meta.height} png ${kb(src.length)}`]
  for (const w of [null, ...WIDTHS.filter((x) => x < meta.width)]) {
    const suffix = w ? `-${w}` : ''
    const base = () => (w ? sharp(src).resize({ width: w, withoutEnlargement: true }) : sharp(src))
    const webp = await base().webp(WEBP).toBuffer()
    const avif = await base().avif(AVIF).toBuffer()
    writeFileSync(join(dir, `${name}${suffix}.webp`), webp)
    writeFileSync(join(dir, `${name}${suffix}.avif`), avif)
    if (!w) {
      totalWebp += webp.length
      totalAvif += avif.length
    }
    row.push(`${w ?? meta.width}w webp ${kb(webp.length)} avif ${kb(avif.length)}`)
  }
  console.log(row.join(' | '))
}

const total = (n) => (n / 1024 / 1024).toFixed(2) + ' Mo'
console.log(`\nLargeur native, ${sources.length} images : png ${total(totalIn)} -> webp ${total(totalWebp)} (x${(totalIn / totalWebp).toFixed(1)}), avif ${total(totalAvif)} (x${(totalIn / totalAvif).toFixed(1)})`)
console.log('Octets réels des fichiers dans public/images :')
for (const f of readdirSync(dir).sort()) console.log(`${f.padEnd(30)} ${statSync(join(dir, f)).size}`)
