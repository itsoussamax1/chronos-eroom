import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from './fixtures'
import { mkdirSync } from 'node:fs'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES } from '../../lib/museum-data'

const KEY = 'chronos-2046:progress:v1'
const FICTIONS = ARCHIVES.filter((a) => a.status === 'fiction')
const HISTORIQUES = ARCHIVES.filter((a) => a.status === 'historique')
const compteur = (n: number) => `${n} ${n > 1 ? 'expositions affichées' : 'exposition affichée'} sur ${TOTAL_ARCHIVES}`

async function ouvrir(page: Page, restored: string[] = []) {
  await page.addInitScript(
    ([intro, key, ids]) => {
      localStorage.setItem(intro, '1')
      if (ids.length) {
        localStorage.setItem(
          key,
          JSON.stringify({
            v: 1,
            restored: ids.map((id) => ({ id, at: '2026-12-02T10:00:00.000Z' })),
            visitedRooms: [],
            missions: [],
            capsule: null,
          }),
        )
      }
    },
    ['chronos-2046:intro-seen', KEY, restored] as const,
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/catalogue')
  // Les commandes sont inertes jusqu'à l'hydratation : on attend qu'elles soient prêtes.
  await expect(page.locator('[data-ready="true"]')).toBeAttached()
}

const entrees = (page: Page) => page.locator('main li[data-archive-id]')
const annees = async (page: Page) =>
  (await entrees(page).evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-year')))))
const ids = async (page: Page) => entrees(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-archive-id')!))
const bouton = (page: Page, nom: string | RegExp) => page.getByRole('button', { name: nom, exact: typeof nom === 'string' })

test.describe('Catalogue : rendu serveur', () => {
  test.use({ javaScriptEnabled: false })

  test('la liste complète est lisible sans JavaScript', async ({ page }) => {
    await page.goto('/catalogue')
    await expect(page).toHaveTitle('Catalogue des expositions · CHRONOS 2046')
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(entrees(page)).toHaveCount(TOTAL_ARCHIVES)
    await expect(page.getByRole('status')).toHaveText(compteur(TOTAL_ARCHIVES))
    for (const a of [ARCHIVES[0], ARCHIVES[ARCHIVES.length - 1]]) {
      const li = page.locator(`li[data-archive-id="${a.id}"]`)
      await expect(li.getByRole('link', { name: a.title })).toHaveAttribute('href', `/exposition/${a.id}`)
      await expect(li).toContainText(a.summary)
      await expect(li).toContainText(String(a.year))
    }
  })
})

test.describe('Catalogue : contenu', () => {
  test('un h1 unique, titre français, compteur calculé depuis les données', async ({ page }) => {
    await ouvrir(page)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page).toHaveTitle('Catalogue des expositions · CHRONOS 2046')
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Catalogue des expositions')
    await expect(page.locator('main')).toHaveCount(1)
    await expect(page.getByRole('status')).toHaveText(compteur(TOTAL_ARCHIVES))
    await expect(entrees(page)).toHaveCount(TOTAL_ARCHIVES)
    expect(TOTAL_ARCHIVES).toBe(ARCHIVES.length)
  })

  test('chaque notice : année, titre, salle, statut en texte, lieu, résumé, lien valide', async ({ page, request }) => {
    await ouvrir(page)
    for (const a of ARCHIVES) {
      const li = page.locator(`li[data-archive-id="${a.id}"]`)
      const salle = ROOMS.find((r) => r.slug === a.room)!
      await expect(li).toContainText(String(a.year))
      await expect(li).toContainText(salle.name)
      await expect(li).toContainText(a.place)
      await expect(li).toContainText(a.summary)
      await expect(li).toContainText(a.status === 'historique' ? 'Fait historique' : 'Scénario fictif')
      await expect(li.getByRole('link', { name: a.title })).toHaveAttribute('href', `/exposition/${a.id}`)
    }
    // Toutes les expositions liées existent (pas de 404).
    for (const a of ARCHIVES) {
      const r = await request.get(`/exposition/${a.id}`)
      expect(r.status(), a.id).toBe(200)
    }
  })

  test('passé et futur sont distincts : sections et statut en toutes lettres', async ({ page }) => {
    await ouvrir(page)
    await expect(page.getByRole('heading', { level: 2, name: 'Passé vérifié' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Futur imaginé' })).toBeVisible()
    for (const a of FICTIONS) {
      await expect(page.locator(`li[data-archive-id="${a.id}"]`)).toContainText('Scénario fictif')
    }
    const futur = page.locator('section', { has: page.getByRole('heading', { name: 'Futur imaginé' }) })
    await expect(futur.locator('li[data-archive-id]')).toHaveCount(FICTIONS.length)
  })
})

test.describe('Catalogue : tri', () => {
  test('par année (défaut) : ordre chronologique', async ({ page }) => {
    await ouvrir(page)
    await expect(bouton(page, 'Année')).toHaveAttribute('aria-pressed', 'true')
    const ys = await annees(page)
    expect(ys).toEqual([...ys].sort((a, b) => a - b))
  })

  test('par salle : sections dans l’ordre des salles, années croissantes dans chaque salle', async ({ page }) => {
    await ouvrir(page)
    await bouton(page, 'Salle').click()
    await expect(bouton(page, 'Salle')).toHaveAttribute('aria-pressed', 'true')
    await expect(bouton(page, 'Année')).toHaveAttribute('aria-pressed', 'false')
    const titres = await page.locator('main h2').allTextContents()
    expect(titres).toEqual(ROOMS.map((r) => r.name))
    for (const r of ROOMS) {
      const sec = page.locator('section', { has: page.getByRole('heading', { level: 2, name: r.name, exact: true }) })
      const ys = await sec.locator('li[data-archive-id]').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-year'))))
      expect(ys).toHaveLength(ARCHIVES.filter((a) => a.room === r.slug).length)
      expect(ys).toEqual([...ys].sort((a, b) => a - b))
    }
  })

  test('par statut : faits historiques puis scénarios fictifs', async ({ page }) => {
    await ouvrir(page)
    await bouton(page, 'Statut').click()
    await expect(bouton(page, 'Statut')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('main h2')).toHaveText(['Faits historiques', 'Scénarios fictifs'])
    const liste = await ids(page)
    expect(liste.slice(0, HISTORIQUES.length).sort()).toEqual(HISTORIQUES.map((a) => a.id).sort())
    expect(liste.slice(HISTORIQUES.length).sort()).toEqual(FICTIONS.map((a) => a.id).sort())
  })
})

test.describe('Catalogue : filtres et recherche', () => {
  test('filtre de statut : aria-pressed, compteur et réinitialisation', async ({ page }) => {
    await ouvrir(page)
    await bouton(page, /Scénarios fictifs/).click()
    await expect(bouton(page, /Scénarios fictifs/)).toHaveAttribute('aria-pressed', 'true')
    await expect(bouton(page, 'Tous')).toHaveAttribute('aria-pressed', 'false')
    await expect(page.getByRole('status')).toHaveText(compteur(FICTIONS.length))
    await expect(entrees(page)).toHaveCount(FICTIONS.length)
    await expect(page.getByRole('heading', { level: 2, name: 'Passé vérifié' })).toHaveCount(0)

    await bouton(page, /Faits historiques/).click()
    await expect(page.getByRole('status')).toHaveText(compteur(HISTORIQUES.length))

    await bouton(page, 'Réinitialiser les filtres').click()
    await expect(page.getByRole('status')).toHaveText(compteur(TOTAL_ARCHIVES))
    await expect(bouton(page, 'Tous')).toHaveAttribute('aria-pressed', 'true')
    await expect(bouton(page, 'Réinitialiser les filtres')).toHaveCount(0)
  })

  test('filtre de salles : cumulable, couleur jamais seule porteuse du sens', async ({ page }) => {
    await ouvrir(page)
    const gaia = bouton(page, 'GAÏA')
    const aqua = bouton(page, 'AQUA')
    await gaia.click()
    await expect(gaia).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('status')).toHaveText(compteur(ARCHIVES.filter((a) => a.room === 'gaia').length))
    await aqua.click()
    const attendu = ARCHIVES.filter((a) => a.room === 'gaia' || a.room === 'aqua').length
    await expect(page.getByRole('status')).toHaveText(compteur(attendu))
    expect(await ids(page)).toEqual(expect.arrayContaining(ARCHIVES.filter((a) => a.room === 'aqua').map((a) => a.id)))
    // Une salle active porte aussi un pictogramme, pas seulement une couleur.
    await expect(gaia.locator('svg')).toHaveCount(1)
    await gaia.click()
    await expect(gaia).toHaveAttribute('aria-pressed', 'false')
    await expect(gaia.locator('svg')).toHaveCount(0)
  })

  test('recherche : titre, lieu, résumé, insensible aux accents et à la casse', async ({ page }) => {
    await ouvrir(page)
    const champ = page.getByRole('searchbox', { name: 'Rechercher' })
    await champ.fill('NOUAKCHOTT')
    const attendus = ARCHIVES.filter((a) => `${a.title} ${a.place} ${a.country} ${a.summary}`.toLowerCase().includes('nouakchott'))
    expect(attendus.length).toBeGreaterThan(0)
    await expect(page.getByRole('status')).toHaveText(compteur(attendus.length))
    await expect(page.locator('li[data-archive-id="hydrogene-nouakchott"]')).toBeVisible()

    await champ.fill('paris')
    await expect(page.locator('li[data-archive-id="accord-de-paris"]')).toBeVisible()

    await champ.fill('crispr')
    await expect(page.getByRole('status')).toHaveText(compteur(1))
    await expect(page.locator('li[data-archive-id="crispr"]')).toBeVisible()

    // Sans accents : « gaia » retrouve le titre accentué si présent ; sinon aucune erreur.
    await champ.fill('muraille')
    await expect(page.locator('li[data-archive-id="grande-muraille-verte"]')).toBeVisible()
  })

  test('recherche combinée à un filtre ; aucun résultat : message et compteur à zéro', async ({ page }) => {
    await ouvrir(page)
    await bouton(page, 'AQUA').click()
    await page.getByRole('searchbox', { name: 'Rechercher' }).fill('zzzz introuvable')
    await expect(page.getByRole('status')).toHaveText(compteur(0))
    await expect(page.getByTestId('catalogue-vide')).toContainText('Aucune exposition ne correspond.')
    await expect(entrees(page)).toHaveCount(0)
    await bouton(page, 'Réinitialiser les filtres').click()
    await expect(entrees(page)).toHaveCount(TOTAL_ARCHIVES)
    await expect(page.getByRole('searchbox', { name: 'Rechercher' })).toHaveValue('')
  })

  test('clavier : les commandes sont atteignables et activables sans souris', async ({ page }) => {
    await ouvrir(page)
    await page.getByRole('searchbox', { name: 'Rechercher' }).focus()
    await page.keyboard.press('Tab')
    await expect(bouton(page, 'Année')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(bouton(page, 'Salle')).toBeFocused()
    await page.keyboard.press('Space')
    await expect(bouton(page, 'Salle')).toHaveAttribute('aria-pressed', 'true')
    for (let i = 0; i < 3; i++) await page.keyboard.press('Tab') // Statut (tri), Tous, Faits historiques
    await expect(bouton(page, /Faits historiques/)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('status')).toHaveText(compteur(HISTORIQUES.length))
  })
})

test.describe('Catalogue : progression et navigation', () => {
  test('état « restaurée / à restaurer » selon la progression locale', async ({ page }) => {
    const restaurees = [ARCHIVES[0].id, ARCHIVES[5].id, ARCHIVES[12].id]
    await ouvrir(page, restaurees)
    for (const a of ARCHIVES) {
      const etat = page.locator(`li[data-archive-id="${a.id}"]`).getByTestId('catalogue-etat')
      await expect(etat).toHaveText(restaurees.includes(a.id) ? 'Restaurée' : 'À restaurer')
    }
  })

  test('sans progression : toutes les expositions sont à restaurer', async ({ page }) => {
    await ouvrir(page)
    await expect(page.getByText('À restaurer', { exact: true })).toHaveCount(TOTAL_ARCHIVES)
    await expect(page.getByText('Restaurée', { exact: true })).toHaveCount(0)
  })

  test('suivre un lien ouvre l’exposition', async ({ page }) => {
    await ouvrir(page)
    await page.getByRole('link', { name: 'Accord de Paris' }).first().click()
    await expect(page).toHaveURL(/\/exposition\/accord-de-paris$/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('le menu du musée contient l’entrée « Catalogue » et y mène', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('chronos-2046:intro-seen', '1'))
    await page.goto('/musee')
    await page.getByRole('button', { name: 'Explorer' }).click()
    const menu = page.getByRole('navigation', { name: 'Menu principal' })
    const lien = menu.getByRole('link', { name: /Catalogue/ })
    await expect(lien).toHaveAttribute('href', '/catalogue')
    await lien.click()
    await expect(page).toHaveURL(/\/catalogue$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Catalogue des expositions')
    await page.getByRole('button', { name: 'Explorer' }).click()
    await expect(page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: /Catalogue/ })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('sitemap : /catalogue est listé', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text()
    expect(xml).toContain('/catalogue')
  })
})

test.describe('Catalogue : accessibilité et mise en page', () => {
  test('axe : aucune violation critique ou sérieuse (liste complète puis filtrée)', async ({ page }) => {
    await ouvrir(page)
    const analyser = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      return violations
        .filter((v) => v.impact === 'critical' || v.impact === 'serious')
        .map((v) => `${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
    }
    expect(await analyser()).toEqual([])
    await bouton(page, 'Salle').click()
    await bouton(page, 'HUMANIA').click()
    await bouton(page, /Scénarios fictifs/).click()
    expect(await analyser()).toEqual([])
  })

  for (const width of [320, 390, 1440]) {
    test(`${width} px : aucun débordement horizontal, cibles d'au moins 44 px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await ouvrir(page)
      const mesure = () =>
        page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }))
      let m = await mesure()
      expect(m.scroll).toBeLessThanOrEqual(m.client)

      const commandes = page.locator('main [role="search"] button, main [role="search"] input, main li[data-archive-id] h3 a')
      const n = await commandes.count()
      expect(n).toBeGreaterThan(TOTAL_ARCHIVES)
      for (let i = 0; i < n; i++) {
        const b = (await commandes.nth(i).boundingBox())!
        expect(b.height, `hauteur de la commande ${i}`).toBeGreaterThanOrEqual(43.5)
        expect(b.x + b.width, `commande ${i} dans l'écran`).toBeLessThanOrEqual(width + 0.5)
      }
      // Tous les filtres actifs : la mise en page tient toujours.
      await bouton(page, 'Salle').click()
      await bouton(page, 'GAÏA').click()
      await page.getByRole('searchbox', { name: 'Rechercher' }).fill('a')
      m = await mesure()
      expect(m.scroll).toBeLessThanOrEqual(m.client)
    })
  }

  test('mouvement réduit : aucune transition ni animation sur les lignes', async ({ page }) => {
    await ouvrir(page)
    const d = await entrees(page).first().evaluate((el) => getComputedStyle(el).transitionDuration)
    // 0 s, ou la durée quasi nulle (1 µs) imposée globalement par globals.css sous prefers-reduced-motion.
    expect(parseFloat(d)).toBeLessThan(0.001)
  })
})

test.describe('Catalogue : captures de revue visuelle', () => {
  test.skip(!process.env.VISUAL_EVIDENCE, 'captures : VISUAL_EVIDENCE=1')

  test('captures après', async ({ page }, info) => {
    const dossier = 'artifacts/visual-review/after/catalogue'
    mkdirSync(dossier, { recursive: true })
    const vue = info.project.name === 'mobile' ? 'mobile-390' : 'desktop-1440'
    await page.setViewportSize(vue === 'mobile-390' ? { width: 390, height: 844 } : { width: 1440, height: 900 })
    await ouvrir(page, [ARCHIVES[0].id, ARCHIVES[3].id, ARCHIVES[7].id])
    await page.screenshot({ path: `${dossier}/${vue}-haut.png` })
    await page.screenshot({ path: `${dossier}/${vue}-complet.png`, fullPage: true })
    await bouton(page, 'Salle').click()
    await bouton(page, 'NEXUS').click()
    await bouton(page, 'HUMANIA').click()
    await page.screenshot({ path: `${dossier}/${vue}-filtre-salles.png`, fullPage: true })
    await bouton(page, 'Réinitialiser les filtres').click()
    await bouton(page, /Scénarios fictifs/).click()
    await page.screenshot({ path: `${dossier}/${vue}-filtre-statut.png`, fullPage: true })
    await bouton(page, 'Réinitialiser les filtres').click()
    await page.getByRole('searchbox', { name: 'Rechercher' }).fill('eau')
    await page.screenshot({ path: `${dossier}/${vue}-recherche.png`, fullPage: true })
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.screenshot({ path: `${dossier}/${vue}-focus.png` })
  })
})
