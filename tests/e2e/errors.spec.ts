import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures'

const INCONNUE = '/salle-qui-nexiste-pas'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chronos-2046:intro-seen', '1'))
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test.describe('404 en français', () => {
  test('statut 404, contenu français, langue fr, un seul main', async ({ page }) => {
    const reponse = await page.goto(INCONNUE)
    expect(reponse?.status()).toBe(404)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Cette salle n.existe pas/)
    await expect(page).toHaveTitle(/Salle introuvable · CHRONOS 2046/)
    await expect(page.locator('main')).toHaveCount(1)
    await expect(page.locator('main#contenu')).toHaveCount(1)
    await expect(page.getByText('This page could not be found')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Retourner au hall du musée' })).toHaveAttribute('href', '/musee')
    const salles = page.getByRole('navigation', { name: 'Salles du musée' }).getByRole('link')
    await expect(salles).toHaveCount(6)
  })

  test('une exposition inconnue donne aussi la 404 française', async ({ page }) => {
    const reponse = await page.goto('/exposition/archive-inexistante')
    expect(reponse?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Cette salle n.existe pas/)
    await expect(page.locator('main')).toHaveCount(1)
    await expect(page.getByRole('link', { name: 'Aller au contenu' })).toHaveCount(1)
  })

  test('le lien d’évitement est le premier élément focalisable et devient visible', async ({ page }) => {
    await page.goto(INCONNUE)
    await page.keyboard.press('Tab')
    const lien = page.getByRole('link', { name: 'Aller au contenu' })
    await expect(lien).toBeFocused()
    await expect(lien).toBeVisible()
    const boite = await lien.boundingBox()
    expect(boite && boite.width > 40 && boite.height > 20).toBeTruthy()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#contenu$/)
  })

  test('retour au hall depuis la 404', async ({ page }) => {
    await page.goto(INCONNUE)
    await page.getByRole('link', { name: 'Retourner au hall du musée' }).click()
    await expect(page).toHaveURL(/\/musee$/)
    await expect(page.getByRole('heading', { level: 1, name: /Hall des mémoires/ })).toBeVisible()
  })

  test('axe : aucune violation critique ou sérieuse', async ({ page }) => {
    await page.goto(INCONNUE, { waitUntil: 'networkidle' })
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    const bloquantes = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    expect(
      bloquantes.map((v) => `${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`),
    ).toEqual([])
  })

  test('320 px : aucun débordement horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(INCONNUE, { waitUntil: 'networkidle' })
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }))
    expect(scroll).toBeLessThanOrEqual(client)
    await expect(page.getByRole('link', { name: 'Retourner au hall du musée' })).toBeVisible()
  })
})

test.describe('navigation du hall', () => {
  test('le lien d’évitement du musée est le premier élément focalisable', async ({ page }) => {
    await page.goto('/musee')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Aller au contenu' })).toBeFocused()
    await expect(page.locator('main')).toHaveCount(1)
  })

  test('« Revoir l’introduction » mène à /?intro=1', async ({ page }) => {
    await page.goto('/musee')
    const lien = page.getByRole('link', { name: /Revoir l.introduction/  })
    await expect(lien).toHaveAttribute('href', '/?intro=1')
    await lien.click()
    await expect(page).toHaveURL(/\/\?intro=1$/)
  })
})

test.describe('robots et sitemap', () => {
  test('robots.txt autorise l’exploration', async ({ request }) => {
    const r = await request.get('/robots.txt')
    expect(r.status()).toBe(200)
    expect(await r.text()).toMatch(/User-Agent: \*[\s\S]*Allow: \//i)
  })

  test('sitemap.xml liste les routes statiques, les salles et les expositions', async ({ request }) => {
    const r = await request.get('/sitemap.xml')
    expect(r.status()).toBe(200)
    const xml = await r.text()
    for (const chemin of ['/musee', '/labo', '/salles/gaia', '/exposition/grande-muraille-verte']) {
      expect(xml).toContain(chemin)
    }
  })
})
