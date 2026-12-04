#!/usr/bin/env node
// LCP de laboratoire, mobile émulé (Pixel 7), sur un serveur `next start` local.
//
// Usage :  node scripts/measure-lcp.mjs http://localhost:3100 /salles/gaia /salles/aqua [--runs=5]
//
// Environnement émulé (via CDP, voir docs/PERF.md) : viewport/UA Pixel 7, CPU ralenti x4,
// réseau 1,6 Mbit/s descendant, 750 kbit/s montant, latence 150 ms (profil « Slow 4G » de Lighthouse).
// Chaque exécution utilise un contexte neuf (cache vide). Résultat : médiane et valeurs brutes.
// Ce sont des mesures de laboratoire, pas de terrain.
import { chromium, devices } from '@playwright/test'

const args = process.argv.slice(2)
const runs = Number((args.find((a) => a.startsWith('--runs=')) ?? '--runs=5').split('=')[1])
const [base, ...paths] = args.filter((a) => !a.startsWith('--'))
if (!base || paths.length === 0) {
  console.error('usage: node scripts/measure-lcp.mjs <baseUrl> <path>... [--runs=N]')
  process.exit(1)
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const browser = await chromium.launch()
console.log(`Chromium ${browser.version()} | ${runs} exécutions par route | contexte neuf (cache vide)`)

for (const path of paths) {
  const lcps = []
  const bytes = []
  let element = ''
  for (let i = 0; i < runs; i++) {
    const context = await browser.newContext({ ...devices['Pixel 7'] })
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    })
    let imgBytes = 0
    const sizes = new Map()
    const types = new Map()
    cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type))
    cdp.on('Network.loadingFinished', (e) => sizes.set(e.requestId, e.encodedDataLength))
    await page.addInitScript(() => {
      window.__lcp = { t: 0, el: '' }
      new PerformanceObserver((list) => {
        const e = list.getEntries().at(-1)
        window.__lcp = { t: e.startTime, el: e.element ? `${e.element.tagName.toLowerCase()} ${e.url || ''}`.trim() : '' }
      }).observe({ type: 'largest-contentful-paint', buffered: true })
    })
    await page.goto(base + path, { waitUntil: 'load' })
    await page.waitForTimeout(2500)
    const lcp = await page.evaluate(() => window.__lcp)
    for (const [id, size] of sizes) if (types.get(id) === 'Image') imgBytes += size
    lcps.push(Math.round(lcp.t))
    bytes.push(imgBytes)
    element = lcp.el
    await context.close()
  }
  console.log(`${path}: LCP médiane ${median(lcps)} ms (brut : ${lcps.join(', ')}) | octets image transférés médiane ${median(bytes)} | élément LCP : ${element}`)
}
await browser.close()
