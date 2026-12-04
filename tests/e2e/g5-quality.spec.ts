import { expect, test } from './fixtures'
import type { Page } from './fixtures'

const INTRO_KEY = 'chronos-2046:intro-seen'

async function openMuseumPage(page: Page, route: string) {
  await page.addInitScript((key: string) => localStorage.setItem(key, '1'), INTRO_KEY)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  return page.goto(route, { waitUntil: 'networkidle' })
}

test.describe('G5 : sécurité et reflow', () => {
  test('headers de sécurité et CSP sans violation sur les routes majeures', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'une seule exécution suffit pour les headers HTTP')
    const messages: string[] = []
    page.on('console', (message) => {
      const text = message.text()
      if (/content security policy|refused to (load|execute|apply|connect)/i.test(text)) messages.push(text)
    })

    for (const route of ['/musee', '/exposition/grande-muraille-verte', '/labo', '/terre', '/capsule', '/batisseurs']) {
      const response = await openMuseumPage(page, route)
      expect(response?.ok(), route).toBe(true)
      const headers = response!.headers()
      expect(headers['content-security-policy'], route).toContain("default-src 'self'")
      expect(headers['x-content-type-options'], route).toBe('nosniff')
      expect(headers['referrer-policy'], route).toBe('strict-origin-when-cross-origin')
      expect(headers['x-frame-options'], route).toBe('DENY')
    }
    expect(messages).toEqual([])
  })

  for (const route of ['/musee', '/exposition/grande-muraille-verte', '/labo', '/terre', '/capsule', '/batisseurs']) {
    test(`agrandissement automatisé du texte à 200 % sans débordement horizontal : ${route}`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'contrôle dédié au profil bureau')
      await page.setViewportSize({ width: 720, height: 900 })
      await openMuseumPage(page, route)
      await page.addStyleTag({ content: 'html { font-size: 200% !important; }' })
      await page.waitForTimeout(250)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, route).toBeLessThanOrEqual(1)
      await expect(page.locator('main')).toBeVisible()
    })
  }

  test('mouvement réduit : aucune animation infinie active dans le Hall', async ({ page }) => {
    await openMuseumPage(page, '/musee')
    await page.waitForTimeout(250)
    const infiniteAnimations = await page.evaluate(() =>
      document.getAnimations().filter((animation) => animation.effect?.getTiming().iterations === Infinity).length,
    )
    expect(infiniteAnimations).toBe(0)
  })
})
