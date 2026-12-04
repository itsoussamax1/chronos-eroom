// Captures du hall à plusieurs paliers de progression. Usage : node scripts/living-states.mjs <baseURL> <outDir>
import { chromium, devices } from '@playwright/test'
import { mkdirSync, readFileSync } from 'node:fs'
const [base, out] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const src = readFileSync(new URL('../lib/museum-data.ts', import.meta.url), 'utf8')
const ids = [...src.matchAll(/^\s{4}id: '([a-z0-9-]+)',\n\s{4}room:/gm)].map((m) => m[1])
const b = await chromium.launch()
for (const [name, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', devices['Pixel 7']]]) {
  for (const pct of [0, 50, 100]) {
    const ctx = await b.newContext({ ...opts, reducedMotion: 'reduce' })
    const n = Math.round((ids.length * pct) / 100)
    const state = { v: 1, restored: ids.slice(0, n).map((id) => ({ id, at: '2026-01-01T00:00:00.000Z' })), visitedRooms: [], missions: [], capsule: null }
    await ctx.addInitScript((s) => { localStorage.setItem('chronos-2046:progress:v1', JSON.stringify(s)); localStorage.setItem('chronos-2046:intro-seen', '1') }, state)
    const p = await ctx.newPage()
    await p.goto(base + '/musee', { waitUntil: 'networkidle' })
    await p.waitForTimeout(3000)
    await p.screenshot({ path: `${out}/${name}-hall-${pct}.png` })
    await ctx.close()
  }
}
await b.close()
