import AxeBuilder from '@axe-core/playwright'
import { expect, test } from './fixtures'

const ROUTES = ['/musee', '/salles/gaia', '/salles/vita', '/exposition/grande-muraille-verte', '/flux', '/labo', '/terre', '/archives-humaines', '/capsule', '/passeport', '/final', '/batisseurs']

test.describe('axe : aucune violation critique ou sérieuse (WCAG 2.2 AA, règles axe)', () => {
  for (const route of ROUTES) {
    test(route, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('chronos-2046:intro-seen', '1'))
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(route, { waitUntil: 'networkidle' })
      await page.waitForTimeout(500)
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
      expect(
        blocking.map((v) => `${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`),
      ).toEqual([])
      // les violations modérées/mineures sont listées pour le suivi
      if (violations.length) console.log(route, violations.map((v) => `${v.id}:${v.impact}`).join(', '))
    })
  }
})
