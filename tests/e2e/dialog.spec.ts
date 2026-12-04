import { expect, test } from './fixtures'

test.describe('Menu (Dialog) au clavier', () => {
  test('ouverture, piège de focus, Échap et restitution du focus', async ({ page }) => {
    await page.goto('/musee')
    const trigger = page.getByRole('button', { name: 'Explorer' })
    await trigger.focus()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('dialog', { name: 'Navigation du musée' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')

    // Le focus entre dans le dialogue.
    await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused()

    // Piège de focus : après de nombreux Tab / Maj+Tab, le focus ne quitte jamais le dialogue.
    const insideDialog = () => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab')
      expect(await insideDialog()).toBe(true)
    }
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Shift+Tab')
      expect(await insideDialog()).toBe(true)
    }

    // Échap ferme, le focus revient au déclencheur, le scroll est rétabli.
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  })

  test('naviguer depuis le menu ferme le dialogue', async ({ page }) => {
    await page.goto('/musee')
    await page.getByRole('button', { name: 'Explorer' }).click()
    const dialog = page.getByRole('dialog', { name: 'Navigation du musée' })
    await dialog.getByRole('link', { name: /Flux temporel/ }).click()
    await expect(page).toHaveURL(/\/flux/)
    await expect(dialog).toBeHidden()
  })

  test('le bouton Fermer ferme le menu et rend le focus au déclencheur', async ({ page }) => {
    await page.goto('/musee')
    const trigger = page.getByRole('button', { name: 'Explorer' })
    await trigger.click()
    const dialog = page.getByRole('dialog', { name: 'Navigation du musée' })
    await dialog.getByRole('button', { name: 'Fermer' }).click()
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })
})
