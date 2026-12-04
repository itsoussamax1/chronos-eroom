// Captures de référence + erreurs console/CSP. Usage : node scripts/capture.mjs <baseURL> <outDir>
import { chromium, devices } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const [base = 'http://localhost:3100', out = 'captures'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const routes = ['/', '/musee', '/salles/gaia', '/salles/vita', '/exposition/grande-muraille-verte', '/flux', '/labo', '/terre', '/archives-humaines', '/capsule', '/passeport', '/final', '/inexistante']
const profiles = { desktop: { viewport: { width: 1440, height: 900 } }, mobile: devices['Pixel 7'] }
const browser = await chromium.launch()
let problems = 0
for (const [name, opts] of Object.entries(profiles)) {
  const ctx = await browser.newContext({ ...opts, reducedMotion: 'reduce' })
  await ctx.addInitScript(() => localStorage.setItem('chronos-2046:intro-seen', '1'))
  for (const r of routes) {
    const page = await ctx.newPage()
    const msgs = []
    page.on('console', (m) => ['error', 'warning'].includes(m.type()) && msgs.push(`${m.type()}: ${m.text()}`))
    page.on('pageerror', (e) => msgs.push(`pageerror: ${e.message}`))
    await page.goto(base + r, { waitUntil: 'networkidle' })
    await page.waitForTimeout(600)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    const file = `${out}/${name}${r === '/' ? '-home' : r.replaceAll('/', '_')}.png`
    await page.screenshot({ path: file, fullPage: false })
    if (msgs.length || overflow > 0) problems++
    console.log(`${name} ${r} overflowX=${overflow}px ${msgs.length ? '\n  ' + msgs.join('\n  ') : 'console OK'}`)
    await page.close()
  }
  await ctx.close()
}
await browser.close()
console.log(`routes avec problème : ${problems}`)
