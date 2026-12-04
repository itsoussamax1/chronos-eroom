#!/usr/bin/env node
// Preuves visuelles pour artifacts/visual-review/ (desktop 1440×900, mobile Pixel 7).
// Usage : node scripts/visual-evidence.mjs <baseURL> [outDir=artifacts/visual-review]
// Produit : pages majeures, musée vivant à 0/25/50/75/100 %, Future Lab avant/après simulation,
// (si disponible) Memory Challenge : état initial, réponse incorrecte, restauration réussie.
import { chromium, devices } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'

const [base = 'http://localhost:3100', out = 'artifacts/visual-review'] = process.argv.slice(2)
const src = readFileSync(new URL('../lib/museum-data.ts', import.meta.url), 'utf8')
const ids = [...src.matchAll(/^\s{4}id: '([a-z0-9-]+)',\n\s{4}room:/gm)].map((m) => m[1])
const PAGES = [
  ['intro', '/?intro=1'], ['hall', '/musee'], ['salle-gaia', '/salles/gaia'], ['salle-energia', '/salles/energia'],
  ['salle-vita', '/salles/vita'], ['salle-nexus', '/salles/nexus'], ['salle-humania', '/salles/humania'], ['salle-aqua', '/salles/aqua'],
  ['exposition', '/exposition/grande-muraille-verte'], ['timeline', '/flux'], ['future-lab', '/labo'], ['terre-2046', '/terre'],
  ['archives-humaines', '/archives-humaines'], ['capsule', '/capsule'], ['passeport', '/passeport'], ['epilogue', '/final'], ['404', '/inexistante'],
]
const profiles = { desktop: { viewport: { width: 1440, height: 900 } }, mobile: devices['Pixel 7'] }
const seed = (n) => ({ v: 1, restored: ids.slice(0, Math.round((ids.length * n) / 100)).map((id) => ({ id, at: '2026-01-01T00:00:00.000Z' })), visitedRooms: [], missions: [], capsule: null })
const browser = await chromium.launch()
const log = []
const shot = async (page, file, full = false) => { await page.screenshot({ path: file, fullPage: full }); log.push(file) }

for (const [name, opts] of Object.entries(profiles)) {
  mkdirSync(`${out}/${name}`, { recursive: true })
  // Pages majeures (introduction : première scène ; autres pages : progression à 50 % pour montrer l'état vivant)
  for (const [slug, path] of PAGES) {
    const ctx = await browser.newContext({ ...opts, reducedMotion: slug === 'intro' ? 'no-preference' : 'reduce' })
    await ctx.addInitScript(([s, intro]) => { if (!intro) localStorage.setItem('chronos-2046:intro-seen', '1'); localStorage.setItem('chronos-2046:progress:v1', JSON.stringify(s)) }, [seed(50), slug === 'intro'])
    const page = await ctx.newPage()
    await page.goto(base + path, { waitUntil: 'networkidle' })
    await page.waitForTimeout(slug === 'intro' ? 6000 : 900)
    await shot(page, `${out}/${name}/page-${slug}.png`, slug !== 'intro' && slug !== 'hall')
    await ctx.close()
  }
  // Musée vivant
  for (const pct of [0, 25, 50, 75, 100]) {
    const ctx = await browser.newContext({ ...opts, reducedMotion: 'reduce' })
    await ctx.addInitScript((s) => { localStorage.setItem('chronos-2046:progress:v1', JSON.stringify(s)); localStorage.setItem('chronos-2046:intro-seen', '1') }, seed(pct))
    const page = await ctx.newPage()
    await page.goto(base + '/musee', { waitUntil: 'networkidle' })
    await page.waitForTimeout(2500)
    await shot(page, `${out}/${name}/living-museum-${String(pct).padStart(3, '0')}.png`)
    await ctx.close()
  }
  // Future Lab avant / après
  {
    const ctx = await browser.newContext({ ...opts, reducedMotion: 'reduce' })
    await ctx.addInitScript(() => localStorage.setItem('chronos-2046:intro-seen', '1'))
    const page = await ctx.newPage()
    await page.goto(base + '/labo', { waitUntil: 'networkidle' })
    await shot(page, `${out}/${name}/future-lab-1-avant.png`, true)
    await page.getByRole('button', { name: 'Équilibre' }).click()
    await page.getByRole('button', { name: 'Enregistrer ce futur' }).click()
    await page.waitForTimeout(800)
    await shot(page, `${out}/${name}/future-lab-2-apres-simulation.png`, true)
    await ctx.close()
  }
}
await browser.close()
console.log(log.length + ' captures écrites dans ' + out)
