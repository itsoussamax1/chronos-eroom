import { expect, test } from './fixtures'

test.describe('Bâtisseurs de demain', () => {
  test('état résilient, capsule privée et aucun faux chiffre', async ({ page }) => {
    await page.goto('/batisseurs')
    await expect(page.getByRole('heading', { name: /Les bâtisseurs/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /capsule privée/ })).toHaveAttribute('href', '/capsule')
    await expect(page.getByText(/Aucun contenu de remplacement n’est inventé/)).toBeVisible()
    await expect(page.getByLabel('Statistiques communautaires vérifiées')).toHaveCount(0)
  })

  test('mode démo : bannière et aucune requête de contribution', async ({ page }) => {
    const writes: string[] = []
    page.on('request', (request) => { if (request.method() !== 'GET') writes.push(request.url()) })
    await page.addInitScript(() => sessionStorage.setItem('chronos-2046:demo:v1', JSON.stringify({ v: 1, restored: [] })))
    await page.goto('/batisseurs')
    await expect(page.getByText(/consultation seulement, aucune écriture réseau/)).toBeVisible()
    const form = page.getByRole('heading', { name: 'Capsule publique' }).locator('..')
    await form.getByLabel('Titre').fill('Trace de démonstration')
    await form.getByLabel('Message à 2046').fill('Cette trace ne doit jamais quitter le navigateur.')
    await form.getByRole('checkbox').check()
    await form.getByRole('button', { name: 'Envoyer pour modération' }).click()
    await expect(page.getByRole('status').last()).toContainText('mode démonstration')
    expect(writes).toEqual([])
  })

  test('320 px : pas de débordement horizontal', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 320, height: 800 } })
    await page.goto('/batisseurs')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
    await page.close()
  })
})
