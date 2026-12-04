import { expect, test, type Page } from './fixtures'

const PROGRESS_KEY = 'chronos-2046:progress:v1'
const LAB_MISSIONS_KEY = 'chronos-2046:lab-missions:v1'

async function missions(page: Page): Promise<string[]> {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key)
    return raw ? ((JSON.parse(raw) as { missions?: string[] }).missions ?? []) : []
  }, PROGRESS_KEY)
}

async function openLab(page: Page) {
  await page.goto('/labo')
  await page.evaluate(() => window.localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lab')
}

const slider = (page: Page, label: string) => page.getByRole('slider', { name: label })
const saveButton = (page: Page) => page.getByRole('button', { name: 'Enregistrer ce futur' })

test.describe('Future Lab', () => {
  test('aucun score global et six indicateurs avec compromis', async ({ page }) => {
    await openLab(page)
    await expect(page.getByText(/Indice d.espérance/i)).toHaveCount(0)
    await expect(page.getByText(/Simulation fictive et pédagogique/)).toBeVisible()
    const items = page.locator('#lab-indicators ~ ul > li')
    await expect(items).toHaveCount(6)
    for (const li of await items.all()) await expect(li.locator('p').last()).not.toBeEmpty()
  })

  test('un seul role=status, résumé concis, gains et pertes lisibles en texte', async ({ page }) => {
    await openLab(page)
    await page.getByRole('button', { name: 'Tout technologique' }).click()
    await expect(page.locator('[role=status]')).toHaveCount(1)
    const summary = page.locator('[aria-labelledby=lab-summary]')
    await expect(summary).toBeVisible()
    await expect(summary).toContainText('Ce que vous gagnez')
    await expect(summary).toContainText('Ce que vous sacrifiez')
    await expect(summary).toContainText('Prix principal : la technologie retire')
    // chaque indicateur : niveau en texte, gain et perte en texte (pas la couleur seule)
    const first = page.locator('#lab-indicators ~ ul > li').first()
    await expect(first).toContainText(/Solide|Moyen|Fragile/)
    await expect(first).toContainText('Gagné')
    await expect(first).toContainText('Perdu')
    await expect(page.getByText(/score global|prédiction/i).first()).toBeVisible()
  })

  test('explications détaillées dépliables, état annoncé par le navigateur', async ({ page }) => {
    await openLab(page)
    await page.getByRole('button', { name: 'Équilibre' }).click()
    const summary = page.locator('#lab-indicators ~ ul > li').first().locator('summary')
    const details = page.locator('#lab-indicators ~ ul > li').first().locator('details')
    await expect(details).not.toHaveAttribute('open', '')
    await summary.click()
    await expect(details).toHaveAttribute('open', '')
    await expect(details.locator('p')).toBeVisible()
    await summary.focus()
    await page.keyboard.press('Enter') // clavier : replie
    await expect(details).not.toHaveAttribute('open', '')
  })

  test('diorama : alternative textuelle et couches qui réagissent aux leviers', async ({ page }) => {
    await openLab(page)
    const svg = page.locator('figure svg[role=img]')
    await expect(svg).toHaveAttribute('aria-label', /Monde simulé en 2046 \(modèle fictif\)/)
    const before = await svg.innerHTML()
    await slider(page, 'Technologie').fill('40')
    await expect.poll(async () => svg.innerHTML()).not.toBe(before)
    await page.getByText('Le diorama en texte').click()
    await expect(page.getByText(/antennes?, .*drones?, .*capteurs/)).toBeVisible()
  })

  test('mouvement réduit : diorama statique sans animation continue', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openLab(page)
    await page.getByRole('button', { name: 'Tout technologique' }).click()
    const svg = page.locator('figure svg[role=img]')
    await expect(svg).toHaveAttribute('data-reduced-motion', 'true')
    await expect(svg.locator('.lab-bob, .lab-flow, .lab-blink')).toHaveCount(0)
    await expect(svg.locator('style')).toHaveCount(0)
  })

  test('missions du laboratoire : échec constructif puis réussite conservée localement', async ({ page }) => {
    await openLab(page)
    const eau = page.locator('[data-mission=eau]')
    await expect(page.getByRole('heading', { name: 'Missions du laboratoire' })).toBeVisible()
    await expect(page.locator('[data-mission]')).toHaveCount(4)
    // budget incomplet : pas de réussite possible
    await slider(page, 'Eau & agriculture').fill('30')
    await eau.getByRole('button', { name: 'Vérifier ma répartition' }).click()
    await expect(page.locator('[data-feedback=eau]')).toContainText('Répartissez encore 70 unités')
    // allocation complète non gagnante (préréglage) : retour constructif
    await page.getByRole('button', { name: 'Équilibre' }).click()
    await eau.getByRole('button', { name: 'Vérifier ma répartition' }).click()
    await expect(page.locator('[data-feedback=eau]')).toContainText('levier le plus efficace')
    await expect(page.locator('[role=status]')).toContainText('pas encore atteinte')
    await expect(page.locator('[role=status]')).not.toContainText('levier le plus efficace')
    expect(await page.evaluate((k) => window.localStorage.getItem(k), LAB_MISSIONS_KEY)).toBeNull()
    // une solution : Santé 5, Éducation 5, Énergie 5, Eau 20, Technologie 40, Environnement 25
    const values: Record<string, string> = { 'Santé': '5', 'Éducation': '5', 'Énergie propre': '5', 'Eau & agriculture': '20', 'Technologie': '40', 'Environnement': '25' }
    for (const [label, v] of Object.entries(values)) await slider(page, label).fill(v)
    await expect(page.getByText('0 / 100 restantes')).toBeVisible()
    await eau.getByRole('button', { name: 'Vérifier ma répartition' }).click()
    await expect(page.locator('[role=status]')).toContainText('réussie')
    await expect(eau).toContainText('Réussie')
    await expect(page.locator('[role=status]')).toHaveCount(1)
    // clé dédiée ; jamais la progression du musée, et la mission globale reste non validée
    expect(await page.evaluate((k) => window.localStorage.getItem(k), LAB_MISSIONS_KEY)).toContain('eau')
    expect(await missions(page)).not.toContain('lab')
    expect(await missions(page)).not.toContain('eau')
    await page.reload()
    await expect(page.locator('[data-mission=eau]')).toContainText('Réussie')
  })

  test('un mouvement de curseur ne valide pas la mission', async ({ page }) => {
    await openLab(page)
    await slider(page, 'Santé').fill('40')
    await expect(page.getByText('60 / 100 restantes')).toBeVisible()
    expect(await missions(page)).not.toContain('lab')
  })

  test('le budget est plafonné à 100 et l’enregistrement est bloqué tant que la somme n’est pas 100', async ({ page }) => {
    await openLab(page)
    await slider(page, 'Santé').fill('100')
    await expect(page.getByText('0 / 100 restantes')).toBeVisible()
    await slider(page, 'Éducation').fill('50')
    await expect(slider(page, 'Éducation')).toHaveValue('0')

    await slider(page, 'Santé').fill('60')
    await expect(saveButton(page)).toHaveAttribute('aria-disabled', 'true')
    await expect(page.getByText(/Répartissez encore 40 unités/)).toBeVisible()
    await saveButton(page).click({ force: true }) // aria-disabled : le clic ne doit rien enregistrer
    expect(await missions(page)).not.toContain('lab')
    await expect(page.getByText(/Futur A/)).toHaveCount(0)
  })

  test('une simulation valide enregistrée valide la mission', async ({ page }) => {
    await openLab(page)
    await page.getByRole('button', { name: 'Équilibre' }).click()
    await expect(page.getByText('0 / 100 restantes')).toBeVisible()
    expect(await missions(page)).not.toContain('lab')
    await saveButton(page).click()
    await expect(page.locator('[role=status]')).toContainText('Futur A enregistré')
    expect(await missions(page)).toContain('lab')
    await expect(page.getByText('Mission du Laboratoire accomplie.')).toBeVisible()
  })

  test('comparaison de deux futurs enregistrés', async ({ page }) => {
    await openLab(page)
    await page.getByRole('button', { name: 'Équilibre' }).click()
    await saveButton(page).click()
    await page.getByRole('button', { name: 'Sobriété verte' }).click()
    await saveButton(page).click()
    await expect(page.getByRole('heading', { name: /Comparaison : Futur A puis Futur B/ })).toBeVisible()
  })

  test('clavier : les flèches modifient la valeur', async ({ page }) => {
    await openLab(page)
    const s = slider(page, 'Technologie')
    await s.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    await expect(s).toHaveValue('2')
    await page.keyboard.press('ArrowLeft')
    await expect(s).toHaveValue('1')
  })

  test('320 px : pas de débordement horizontal, cibles de 44 px minimum', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await openLab(page)
    await page.getByRole('button', { name: 'Équilibre' }).click()
    await saveButton(page).click()
    await page.getByRole('button', { name: 'Tout technologique' }).click()
    await saveButton(page).click()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const controls = [
      ...(await page.getByRole('slider').all()),
      ...(await page.getByRole('button', { name: /Équilibre|Tout technologique|Sobriété verte|Réinitialiser|Enregistrer|Vérifier ma répartition/ }).all()),
      ...(await page.locator('summary').all()),
    ]
    expect(controls.length).toBeGreaterThanOrEqual(24)
    for (const c of controls) {
      const box = await c.boundingBox()
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    }
  })
})
