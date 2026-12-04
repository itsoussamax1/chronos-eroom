// Preuves visuelles du Memory Challenge (états initial, réponse incorrecte, restauration réussie).
// Exécuté seulement avec VISUAL_EVIDENCE=1 : `VISUAL_EVIDENCE=1 pnpm exec playwright test tests/e2e/visual-evidence.spec.ts`
import { test } from './fixtures'
import { mkdirSync } from 'node:fs'
import { CHALLENGES } from '../../lib/challenge-data'
import { correctAnswer, type Challenge } from '../../lib/challenges'
import { fillChallenge, skipIntro } from './challenge-helpers'

test.skip(!process.env.VISUAL_EVIDENCE, 'preuves visuelles : VISUAL_EVIDENCE=1')

const PICKS = ['cadre-kunming-montreal--fact-or-fiction', 'm-pesa--timeline', 'hydrogene-nouakchott--decision']

function wrongAnswer(c: Challenge): unknown {
  const good = correctAnswer(c) as never
  if (c.type === 'fact-or-fiction') return Object.fromEntries(Object.entries(good as Record<string, string>).map(([k, v]) => [k, v === 'fait' ? 'fiction' : 'fait']))
  return good
}

for (const id of PICKS) {
  test(`Memory Challenge : ${id}`, async ({ page }, info) => {
    const evidenceRoot = process.env.VISUAL_EVIDENCE_DIR ?? 'artifacts/visual-review'
    const dir = `${evidenceRoot}/${info.project.name}`
    mkdirSync(dir, { recursive: true })
    const c = CHALLENGES.find((x) => x.id === id)!
    await skipIntro(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`/exposition/${c.archiveId}`)
    const root = page.locator(`[data-challenge-id="${c.id}"]`)
    await root.scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    const base = `${dir}/memory-challenge-${c.type}`
    // Un header fixe est normalement utile pendant la visite, mais Playwright
    // l'inclut au milieu d'une capture d'élément après scroll. On le masque
    // uniquement pour ces deux gros plans afin que la preuve montre le défi.
    const header = page.locator('header').first()
    await header.evaluate((element) => { element.style.visibility = 'hidden' })
    await root.screenshot({ path: `${base}-1-initial.png` })
    // réponse incorrecte : vraie inversion pour fait/fiction ; pour les autres types, validation sans réponse correcte
    if (c.type === 'fact-or-fiction') {
      await fillChallenge(page, c, wrongAnswer(c) as never)
      await root.getByTestId('challenge-validate').click()
    } else if (c.type === 'timeline') {
      await root.getByTestId('challenge-validate').click() // l'ordre de départ n'est jamais la solution
    } else {
      await root.getByRole('radiogroup', { name: /Ton choix/ }).getByRole('radio').first().check()
      await root.getByRole('radiogroup', { name: /valeur/ }).getByRole('radio').last().check()
      await root.getByTestId('challenge-validate').click()
    }
    await page.waitForTimeout(500)
    await root.screenshot({ path: `${base}-2-reponse-incorrecte.png` })
    await header.evaluate((element) => { element.style.visibility = '' })
    await fillChallenge(page, c)
    await root.getByTestId('challenge-validate').click()
    await page.waitForTimeout(2600)
    await page.screenshot({ path: `${base}-3-restauration-reussie.png`, fullPage: false })
  })
}
