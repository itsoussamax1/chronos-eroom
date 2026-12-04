import { expect, test, type Page } from './fixtures'
import { ARCHIVES, TOTAL_ARCHIVES } from '../../lib/museum-data'

const KEY = 'chronos-2046:progress:v1'
const DEMO_KEY = 'chronos-2046:demo:v1'

const seed = (count: number) =>
  JSON.stringify({
    v: 1,
    restored: ARCHIVES.slice(0, count).map((a) => ({ id: a.id, at: '2026-12-02T10:00:00.000Z' })),
    visitedRooms: ['gaia'],
    missions: ['intro'],
    capsule: null,
  })

/** Charge `url` avec une progression réelle semée (une seule fois, avant le premier rendu). */
async function openWithProgress(page: Page, url: string, count: number) {
  await page.goto('/musee')
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, seed(count)])
  await page.goto(url)
}

const stored = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key)

test.describe('Passeport : données locales et réinitialisation', () => {
  test('affiche honnêtement le contenu stocké et des compteurs dérivés', async ({ page }) => {
    await openWithProgress(page, '/passeport', 3)
    await expect(page.getByRole('heading', { name: 'Vos données sur cet appareil' })).toBeVisible()
    await expect(page.getByText(KEY).first()).toBeVisible()
    await expect(page.getByText(`3/${TOTAL_ARCHIVES}`, { exact: true })).toBeVisible()
    await expect(page.getByText('/18')).toHaveCount(0)
  })

  test('réinitialisation : dialogue accessible, annulation puis confirmation', async ({ page }) => {
    await openWithProgress(page, '/passeport', 3)
    const trigger = page.getByRole('button', { name: 'Réinitialiser ma progression' })
    await trigger.click()

    const dialog = page.getByRole('dialog', { name: 'Réinitialiser votre progression ?' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(dialog.getByRole('button', { name: 'Annuler' })).toBeFocused()

    // Échap annule : rien n'est effacé, le focus revient au déclencheur.
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    expect(JSON.parse((await stored(page, KEY))!).restored).toHaveLength(3)

    // Confirmation : la progression est effacée.
    await trigger.click()
    await page.getByRole('dialog').getByRole('button', { name: 'Tout effacer' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    expect(JSON.parse((await stored(page, KEY))!).restored).toHaveLength(0)
    await expect(page.getByText(`0/${TOTAL_ARCHIVES}`, { exact: true })).toBeVisible()
  })

  test('stockage indisponible : message non bloquant, la page reste utilisable', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('quota', 'QuotaExceededError')
      }
    })
    await page.goto('/passeport')
    await expect(page.getByRole('status').filter({ hasText: 'stockage local' })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Passeport/ })).toBeVisible()
    await page.getByRole('link', { name: 'Retourner au hall' }).click()
    await expect(page).toHaveURL(/\/musee/)
  })
})

test.describe('Mode démonstration (CHR-17) : isolé de la progression réelle', () => {
  test('la démonstration ne modifie jamais la progression réelle', async ({ page }) => {
    await openWithProgress(page, '/passeport', 3)
    const before = await stored(page, KEY)
    expect(before).toBe(seed(3))

    await expect(page.getByText("Mode démonstration — votre progression n'est pas modifiée")).toHaveCount(0)
    await page.getByRole('button', { name: 'Lancer la démonstration' }).click()

    // Bandeau explicite ; l'état de démonstration est dans sessionStorage uniquement.
    const banner = page.getByRole('region', { name: 'Mode démonstration' })
    await expect(banner).toContainText("Mode démonstration — votre progression n'est pas modifiée")
    await expect(page.getByText(`${TOTAL_ARCHIVES}/${TOTAL_ARCHIVES}`, { exact: true })).toBeVisible()
    expect(await stored(page, KEY)).toBe(before)
    expect(await page.evaluate((k) => sessionStorage.getItem(k), DEMO_KEY)).not.toBeNull()
    expect(await stored(page, DEMO_KEY)).toBeNull()

    // Épilogue complet en démonstration, toujours étiqueté, toujours sans écriture réelle.
    await page.goto('/final')
    await expect(page.getByRole('region', { name: 'Mode démonstration' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Épilogue complet' })).toBeAttached()
    await expect(page.getByRole('button', { name: /Partager/ })).toHaveCount(0)
    expect(await stored(page, KEY)).toBe(before)

    // Sortie en un geste : la progression réelle est intacte.
    await page.getByRole('button', { name: 'Quitter la démonstration' }).first().click()
    await expect(page.getByRole('region', { name: 'Mode démonstration' })).toHaveCount(0)
    expect(await stored(page, KEY)).toBe(before)
    await page.goto('/passeport')
    await expect(page.getByText(`3/${TOTAL_ARCHIVES}`, { exact: true })).toBeVisible()
  })

  test('sans progression existante, la démonstration ne crée aucune clé réelle', async ({ page }) => {
    await page.goto('/passeport')
    expect(await stored(page, KEY)).toBeNull()
    await page.getByRole('button', { name: 'Lancer la démonstration' }).click()
    await expect(page.getByRole('region', { name: 'Mode démonstration' })).toBeVisible()
    expect(await stored(page, KEY)).toBeNull()
  })
})

test.describe('Épilogue (CHR-12)', () => {
  test('conclusion courte accessible dès 0 %, épilogue complet verrouillé', async ({ page }) => {
    await page.goto('/final')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Le futur ne se prédit pas')
    await expect(page.getByRole('link', { name: 'Construire mon futur' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Épilogue complet' })).toBeVisible()
    await expect(page.getByText(`0 mémoire restaurée sur ${TOTAL_ARCHIVES}`)).toBeVisible()
    await expect(page.getByText('/18')).toHaveCount(0)
    await expect(page.getByText('Vous avez exploré notre passé.')).toHaveCount(0)
  })

  test('à 100 %, l’épilogue complet s’ajoute à la conclusion', async ({ page }) => {
    await openWithProgress(page, '/final', TOTAL_ARCHIVES)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Le futur ne se prédit pas')
    await expect(page.getByText('Il commence avec vous.')).toBeAttached()
    await expect(page.getByRole('button', { name: /Partager/ })).toBeVisible()
  })

  test('mouvement réduit : l’épilogue complet est visible immédiatement', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await openWithProgress(page, '/final', TOTAL_ARCHIVES)
    await expect(page.getByText('Il commence avec vous.')).toHaveCSS('opacity', '1')
    await ctx.close()
  })
})

test.describe('Archives humaines : contenu honnête', () => {
  test('pas de citation pour Karikó, mention d’image visible, sources affichées', async ({ page }) => {
    await page.goto('/archives-humaines')
    const kariko = page.locator('article', { hasText: 'Katalin Karikó' })
    await expect(kariko.locator('blockquote')).toHaveCount(0)
    await expect(kariko.getByText('Illustration abstraite dessinée en code ; ne représente pas Katalin Karikó')).toBeVisible()
    await expect(kariko.getByRole('link', { name: /Nobel Prize/ })).toBeVisible()
    // Les récits fictifs gardent leur citation et leur mention.
    const mariem = page.locator('article', { hasText: 'Mariem Ould' })
    await expect(mariem.locator('blockquote')).toHaveCount(1)
    await expect(mariem.getByText('Illustration générée, personnage fictif')).toBeVisible()
    await expect(page.getByRole('link', { name: /Wangari Maathai/ }).first()).toBeVisible()
  })
})

test.describe('320 px : aucun débordement horizontal', () => {
  for (const route of ['/passeport', '/final', '/archives-humaines', '/capsule']) {
    test(`${route}`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' })
      const page = await ctx.newPage()
      await openWithProgress(page, route, 3)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)
      await ctx.close()
    })
  }
})
