#!/usr/bin/env node
// Illustration abstraite « ARN messager » (sans visage, sans personne réelle), dessinée en code.
// Sortie : public/images/illustration-mrna.png (1408×768), puis `node scripts/optimize-images.mjs` pour les variantes.
import { createRequire } from 'node:module'
import { readdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pnpm = join(root, 'node_modules', '.pnpm')
const sharp = createRequire(import.meta.url)(join(pnpm, readdirSync(pnpm).find((d) => d.startsWith('sharp@')), 'node_modules', 'sharp'))

let seed = 2046
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
const W = 1408, H = 768
const strand = []
for (let i = 0; i <= 140; i++) {
  const t = i / 140
  const x = 80 + t * (W - 160)
  const y = H / 2 + Math.sin(t * Math.PI * 3.2) * 150 + Math.sin(t * Math.PI * 9) * 18
  strand.push([x, y])
}
const path = strand.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
const beads = strand
  .map(([x, y], i) => {
    if (i % 3) return ''
    const c = ['#54E6E7', '#E9C77B', '#6EA8FE', '#F2A541'][Math.floor(rnd() * 4)]
    return `<circle cx="${x.toFixed(1)}" cy="${(y + Math.sin(i) * 6).toFixed(1)}" r="${(4 + rnd() * 4).toFixed(1)}" fill="${c}" opacity="0.9"/>`
  })
  .join('')
const spheres = Array.from({ length: 16 }, () => {
  const x = 60 + rnd() * (W - 120), y = 40 + rnd() * (H - 80), r = 14 + rnd() * 46
  return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="url(#g)" stroke="#54E6E7" stroke-opacity="0.35"/>`
}).join('')
const stars = Array.from({ length: 120 }, () => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" r="${(0.6 + rnd() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.15 + rnd() * 0.5).toFixed(2)}"/>`).join('')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
<radialGradient id="bg" cx="50%" cy="50%" r="75%"><stop offset="0" stop-color="#10233a"/><stop offset="1" stop-color="#080D16"/></radialGradient>
<radialGradient id="g"><stop offset="0" stop-color="#54E6E7" stop-opacity="0.22"/><stop offset="1" stop-color="#54E6E7" stop-opacity="0.02"/></radialGradient>
<filter id="b"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>${stars}${spheres}
<path d="${path}" fill="none" stroke="#54E6E7" stroke-width="10" opacity="0.35" filter="url(#b)"/>
<path d="${path}" fill="none" stroke="#E9C77B" stroke-width="2.5"/>${beads}
</svg>`
writeFileSync(join(root, 'scripts', 'mrna-illustration.svg'), svg)
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(join(root, 'public/images/illustration-mrna.png'))
console.log('illustration-mrna.png générée')
