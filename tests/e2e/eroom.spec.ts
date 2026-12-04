import { expect, test, type Page } from '@playwright/test'

/** Défi EROOM : la règle poids(n) <= max(plancher, 2/3 x poids(n-1)) tient à chaque changement de page. */
type EroomPage = { u: string; l: number; b: number }

async function go(page: Page, href: string) {
  await page.getByRole('button', { name: 'Explorer' }).click()
  await page.locator(`[role="dialog"] a[href="${href}"]`).first().click()
  await page.waitForURL((u) => new URL(u).pathname === href)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(800)
}

test('EROOM : chaque page est plus légère que les 2/3 de la précédente ou sous le plancher', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/musee')
  await page.waitForLoadState('networkidle')

  // Indicateur visible, accessible (région nommée), présent dès la première page ; aucune région role=status ajoutée.
  const bar = page.locator('eroom-bar')
  await expect(bar).toHaveCount(1)
  await expect(page.getByRole('region', { name: 'Indicateur EROOM' })).toBeVisible()
  await expect(bar.locator('[role="status"], [aria-live]')).toHaveCount(0)
  await expect(bar.getByText(/EROOM · Étape 1 · Sobriété 0\/4/)).toBeVisible()

  // 9 navigations avec revisites (le budget suit l'étape, pas la page).
  for (const href of ['/salles/gaia', '/flux', '/musee', '/terre', '/musee', '/labo', '/salles/gaia', '/catalogue', '/musee']) {
    await go(page, href)
  }
  await page.waitForTimeout(1500)

  const { pages, floor } = await page.evaluate(() => {
    const e = (window as unknown as { EROOM: { pages: EroomPage[]; floor: number } }).EROOM
    return { pages: e.pages, floor: e.floor }
  })
  expect(pages).toHaveLength(10)
  expect(pages.map((p) => p.l)).toEqual([0, 1, 2, 3, 4, 4, 4, 4, 4, 4])
  for (let i = 1; i < pages.length; i++) {
    const budget = Math.max(floor, (2 / 3) * pages[i - 1].b)
    expect.soft(pages[i].b, `étape ${i + 1} (${pages[i].u})`).toBeLessThanOrEqual(budget)
  }
  // Le niveau est posé sur <html> (CSS : polices système dès le niveau 2).
  await expect(page.locator('html')).toHaveAttribute('data-eroom-level', '4')
  await expect(bar.getByText(/Étape 10 · Sobriété 4\/4/)).toBeVisible()
})
