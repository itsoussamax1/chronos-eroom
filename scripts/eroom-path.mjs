// Défi EROOM : parcours de preuve, dans un profil neuf (cache vide), en CLIQUANT sur les liens du site comme un visiteur.
// Pour chaque étape : niveau, poids mesuré par l'indicateur (window.EROOM), budget, conformité,
// et contre-mesure indépendante : octets reçus vus par Chrome (CDP Network.loadingFinished).
//
// Usage : node scripts/eroom-path.mjs [http://localhost:3210] [--channel=chrome] [--out=artifacts/eroom/path.json]
// (serveur de production : pnpm build && pnpm start -p 3210)
import { chromium } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const args = process.argv.slice(2)
const base = args.find((a) => a.startsWith('http')) ?? 'http://localhost:3210'
const channel = args.find((a) => a.startsWith('--channel='))?.slice(10)
const out = args.find((a) => a.startsWith('--out='))?.slice(6) ?? 'artifacts/eroom/path.json'

// Revisite de / (3 fois) et /musee (3 fois) : le budget suit l'étape, pas la page.
const DEFAULT_PATH = ['/', '/musee', '/salles/gaia', '/', '/musee', '/terre', '/', '/musee', '/labo', '/archives-humaines', '/exposition/grande-muraille-verte']
// --path=/musee,/flux,... : autre parcours (ex. pages visitées pour la première fois au plancher).
const PATH = args.find((a) => a.startsWith('--path='))?.slice(7).split(',') ?? DEFAULT_PATH

const browser = await chromium.launch(channel ? { channel } : {})
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()
const cdp = await ctx.newCDPSession(page)
await cdp.send('Network.enable')
let wire = 0
cdp.on('Network.loadingFinished', (e) => (wire += e.encodedDataLength))
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

/** Laisse la page se stabiliser et fait défiler jusqu'en bas : les ressources différées comptent aussi. */
async function settle() {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
  })
  await page.waitForTimeout(2500)
}

/** Navigation par l'interface : lien visible, sinon menu « Explorer », sinon passage de l'introduction. */
async function go(path) {
  const target = path === '/' ? '/?intro=1' : path
  const link = page.locator(`main a[href="${path}"], a[href="${path}"]`).filter({ visible: true }).first()
  if (await link.count()) return link.click()
  const explorer = page.getByRole('button', { name: 'Explorer' })
  if (await explorer.count()) {
    await explorer.click()
    return page.locator(`[role="dialog"] a[href="${target}"]`).first().click()
  }
  // Introduction animée : « Passer l'introduction » mène au panneau de mission, qui porte le lien vers le hall.
  await page.getByRole('button', { name: "Passer l'introduction" }).click()
  await page.locator(`a[href="${path}"]`).filter({ visible: true }).first().click()
}

const wireAt = []
for (let i = 0; i < PATH.length; i++) {
  wireAt.push(wire)
  if (i === 0) await page.goto(base + PATH[0])
  else await go(PATH[i])
  await page.waitForURL((u) => new URL(u).pathname === PATH[i], { timeout: 20_000 })
  await settle()
}
wireAt.push(wire)

const pages = await page.evaluate(() => window.EROOM.pages)
const md = await page.evaluate(() => window.EROOM.md())
const floor = await page.evaluate(() => window.EROOM.floor)
const rows = pages.map((p, i) => {
  const budget = i === 0 ? null : Math.max(floor, (2 / 3) * pages[i - 1].b)
  return { step: i + 1, page: p.u, level: p.l, bytes: p.b, budget, ok: budget === null || p.b <= budget, cdpBytes: wireAt[i + 1] - wireAt[i], cached: p.c, unmeasured: p.x }
})
const kb = (b) => (b / 1000).toFixed(1)
console.log('Étape | Page                              | Niv | Poids (Ko) | Budget (Ko) | OK | CDP (Ko)')
for (const r of rows) {
  console.log(`${String(r.step).padStart(5)} | ${r.page.padEnd(33)} | ${r.level}   | ${kb(r.bytes).padStart(10)} | ${(r.budget === null ? 'référence' : kb(r.budget)).padStart(11)} | ${r.ok ? '✅' : '❌'} | ${kb(r.cdpBytes).padStart(8)}`)
}
console.log(`\nSession : ${kb(rows.reduce((s, r) => s + r.bytes, 0))} Ko (indicateur) / ${kb(wire)} Ko (CDP)`)
console.log(`Conforme à chaque étape : ${rows.every((r) => r.ok) ? 'OUI' : 'NON'}`)
console.log(`Erreurs console / page : ${errors.length ? '\n  ' + errors.join('\n  ') : 'aucune'}`)
console.log('\n' + md)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, JSON.stringify({ base, date: new Date().toISOString(), browser: browser.version(), rows, errors }, null, 2) + '\n')
await browser.close()
process.exit(rows.every((r) => r.ok) && rows.length === PATH.length ? 0 : 1)
