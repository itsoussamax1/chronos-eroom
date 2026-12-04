import { expect, test, type Page } from './fixtures'

const SIZES = [
  { name: '320×640', width: 320, height: 640 },
  { name: '1440×900', width: 1440, height: 900 },
]

async function open(page: Page, size = { width: 1440, height: 900 }) {
  await page.addInitScript(() => localStorage.setItem('chronos-2046:intro-seen', '1'))
  await page.setViewportSize({ width: size.width, height: size.height })
  await page.goto('/flux')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('temps')
}

const cards = (page: Page) => page.locator('main li[data-year] button[aria-haspopup="dialog"]')

test.describe('Timeline : mise en page', () => {
  for (const size of SIZES) {
    test(`${size.name} : pas de débordement horizontal, bandeaux sans recouvrement, cibles >= 44 px`, async ({ page }) => {
      await open(page, size)

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)

      // Défile jusqu'au milieu : l'en-tête fixe et le bandeau de repères collant sont tous deux actifs.
      await page.evaluate(() => window.scrollTo(0, 2400))
      await page.waitForTimeout(300)
      const header = await page.locator('header').first().boundingBox()
      const rail = await page.getByRole('navigation', { name: 'Repères temporels' }).boundingBox()
      expect(header && rail).toBeTruthy()
      expect(rail!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 0.5)
      expect(rail!.x + rail!.width).toBeLessThanOrEqual(size.width + 0.5)

      // Les contrôles du bandeau restent dans l'écran et sont assez grands.
      const railControls = page.getByRole('navigation', { name: 'Repères temporels' }).locator('button:visible, select:visible')
      for (const c of await railControls.all()) {
        const b = (await c.boundingBox())!
        expect(b.height, 'hauteur contrôle bandeau').toBeGreaterThanOrEqual(44)
        expect(b.width, 'largeur contrôle bandeau').toBeGreaterThanOrEqual(44)
        expect(b.x).toBeGreaterThanOrEqual(0)
        expect(b.x + b.width).toBeLessThanOrEqual(size.width + 0.5)
      }

      // Aucune zone masquée par l'en-tête : une année atteinte par saut se trouve sous le bandeau.
      await page.evaluate(() => window.scrollTo(0, 0))
      const target = page.locator(size.width < 768 ? '#annee-2022' : '#annee-2016')
      if (size.width < 768) {
        await page.getByRole('combobox', { name: "Aller à l'année" }).selectOption('2022')
      } else {
        await page.getByRole('button', { name: 'Aller à 2016' }).click()
      }
      await page.waitForTimeout(800)
      const t = (await target.boundingBox())!
      const railBox = (await page.getByRole('navigation', { name: 'Repères temporels' }).boundingBox())!
      expect(t.y).toBeGreaterThanOrEqual(railBox.y + railBox.height - 1)
    })

    test(`${size.name} : filtres et cartes d'au moins 44 px, texte dans l'écran`, async ({ page }) => {
      await open(page, size)
      const filterButtons = page.locator('section[aria-labelledby="flux-filtres"] button')
      expect(await filterButtons.count()).toBeGreaterThanOrEqual(9)
      for (const b of await filterButtons.all()) {
        const box = (await b.boundingBox())!
        expect(box.height).toBeGreaterThanOrEqual(43.9) // tolérance de rendu sous-pixel
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(size.width + 0.5)
      }
      for (const c of (await cards(page).all()).slice(0, 6)) {
        await c.scrollIntoViewIfNeeded()
        const box = (await c.boundingBox())!
        expect(box.height).toBeGreaterThanOrEqual(43.9) // tolérance de rendu sous-pixel
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(size.width + 0.5)
      }
    })
  }

  test('passé et futur sont distincts par le texte et la forme, pas seulement la couleur', async ({ page }) => {
    await open(page)
    await expect(page.getByRole('heading', { level: 2, name: /Faits vérifiés/ })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: /Scénarios fictifs/ })).toBeVisible()
    await expect(page.getByText('Frontière du présent')).toBeVisible()
    const past = page.locator('section[aria-labelledby="ere-passe"] button[aria-haspopup="dialog"]').first()
    const future = page.locator('section[aria-labelledby="ere-futur"] button[aria-haspopup="dialog"]').first()
    await expect(past).toContainText('Fait historique')
    await expect(future).toContainText('Scénario fictif')
    await expect(past).toHaveCSS('border-top-style', 'solid')
    await expect(future).toHaveCSS('border-top-style', 'dashed')
  })

  test('le total affiché est dérivé des données', async ({ page }) => {
    await open(page)
    const status = page.getByRole('status').filter({ hasText: 'archives affichées sur' })
    const m = (await status.textContent())!.match(/(\d+) archives affichées sur (\d+)/)!
    expect(m[1]).toBe(m[2])
    expect(await cards(page).count()).toBe(Number(m[2]))
  })
})

test.describe('Timeline : filtres au clavier', () => {
  test('état annoncé (aria-pressed), compteur, réinitialisation', async ({ page }) => {
    await open(page)
    const total = await cards(page).count()
    const filters = page.locator('section[aria-labelledby="flux-filtres"]')
    const gaia = filters.getByRole('button', { name: /GAÏA/ })
    await gaia.focus()
    await expect(gaia).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Space')
    await expect(gaia).toHaveAttribute('aria-pressed', 'true')
    const n = await cards(page).count()
    expect(n).toBeGreaterThan(0)
    expect(n).toBeLessThan(total)
    await expect(page.getByRole('status').filter({ hasText: 'sur' })).toContainText(`${n} archives affichées sur ${total}`)
    for (const c of await cards(page).all()) await expect(c).toContainText('GAÏA')

    const fiction = filters.getByRole('button', { name: /Fiction/ })
    await fiction.focus()
    await page.keyboard.press('Enter')
    await expect(fiction).toHaveAttribute('aria-pressed', 'true')
    await expect(filters.getByRole('button', { name: /Tout/ })).toHaveAttribute('aria-pressed', 'false')
    for (const c of await cards(page).all()) await expect(c).toContainText('Scénario fictif')

    await filters.getByRole('button', { name: 'Réinitialiser' }).click()
    await expect(gaia).toHaveAttribute('aria-pressed', 'false')
    expect(await cards(page).count()).toBe(total)
  })
})

test.describe('Timeline : aperçu sur le Dialog commun', () => {
  for (const size of SIZES) {
    test(`${size.name} : focus piégé, Échap, restitution du focus, aria-modal`, async ({ page }) => {
      await open(page, size)
      const card = cards(page).first()
      await card.scrollIntoViewIfNeeded()
      await card.focus()
      const title = (await card.locator('span.font-display').textContent())!.trim()
      await page.keyboard.press('Enter')

      const dialog = page.getByRole('dialog', { name: title })
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveAttribute('aria-modal', 'true')
      await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
      await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused()

      const inside = () => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab')
        expect(await inside()).toBe(true)
      }
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Shift+Tab')
        expect(await inside()).toBe(true)
      }

      // Le panneau reste lisible et dans l'écran.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)
      const box = (await dialog.getByRole('button', { name: 'Fermer' }).boundingBox())!
      expect(box.height).toBeGreaterThanOrEqual(43.9) // tolérance de rendu sous-pixel
      expect(box.x + box.width).toBeLessThanOrEqual(size.width + 0.5)

      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(card).toBeFocused()
      await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
    })
  }

  test('une connexion change d’archive, le focus passe au titre ; Échap rend le focus à la carte d’origine', async ({ page }) => {
    await open(page)
    const card = cards(page).first()
    await card.scrollIntoViewIfNeeded()
    await card.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const firstName = await dialog.getAttribute('aria-labelledby')
    expect(firstName).toBe('apercu-titre')
    const before = await dialog.getByRole('heading', { level: 2 }).textContent()
    await dialog.locator('ul[aria-labelledby] button').first().click()
    await expect(dialog.getByRole('heading', { level: 2 })).not.toHaveText(before!)
    await expect(dialog.getByRole('heading', { level: 2 })).toBeFocused()
    await expect(page.getByRole('dialog', { name: (await dialog.getByRole('heading', { level: 2 }).textContent())! })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(card).toBeFocused()
  })

  test('le lien « Ouvrir l’exposition » mène à une exposition existante', async ({ page }) => {
    await open(page)
    const fictionCard = page.locator('section[aria-labelledby="ere-futur"] button[aria-haspopup="dialog"]').first()
    await fictionCard.scrollIntoViewIfNeeded()
    await fictionCard.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Scénario imaginé')
    const link = dialog.getByRole('link', { name: /Ouvrir l.exposition/ })
    const href = (await link.getAttribute('href'))!
    expect(href).toMatch(/^\/exposition\/[a-z0-9-]+$/)
    await link.click()
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText('Cette page est introuvable')).toHaveCount(0)
  })
})

test.describe('Timeline : mouvement réduit', () => {
  test('le saut vers une année est immédiat avec prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page)
    await page.getByRole('button', { name: 'Aller à 2036' }).click()
    // Immédiat : pas d'animation à attendre, la ligne 2036 est déjà au centre de la fenêtre.
    const top = await page.evaluate(() => document.getElementById('annee-2036')!.getBoundingClientRect().top)
    expect(top).toBeGreaterThan(100)
    expect(top).toBeLessThan(900)
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500)
  })
})
