import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from './fixtures'
import { ARCHIVES, TOTAL_ARCHIVES } from '../../lib/museum-data'
import { REGIONS } from '../../components/earth/earth-data'

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
  await page.addInitScript(() => localStorage.setItem('chronos-2046:intro-seen', '1'))
  await page.emulateMedia({ reducedMotion })
  await page.goto('/terre', { waitUntil: 'networkidle' })
}

test.describe('Terre 2046 : lentille', () => {
  test('curseur natif nommé, valeur textuelle explicite, utilisable au clavier', async ({ page }) => {
    await open(page)
    const slider = page.getByRole('slider', { name: /Lentille temporelle/ })
    await expect(slider).toBeVisible()
    await expect(slider).toHaveAttribute('type', 'range')
    await expect(slider).toHaveAttribute('aria-valuetext', /50 % du globe en 2046, scénario fictif, et 50 % en 2026, monde réel/)
    await slider.focus()
    await page.keyboard.press('Home')
    await expect(slider).toHaveAttribute('aria-valuetext', /^2026 seulement/)
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuetext', /5 % du globe en 2046/)
    await page.keyboard.press('End')
    await expect(slider).toHaveAttribute('aria-valuetext', /^2046 seulement.*fictif/)
  })

  test('chaque région : faits sourcés avec liens sûrs, scénarios étiquetés', async ({ page }) => {
    await open(page)
    for (const r of REGIONS) {
      await page.getByRole('button', { name: r.label, exact: true }).click()
      await expect(page.getByRole('heading', { name: new RegExp(`Lentille · ${r.label}`) })).toBeVisible()
      // Les constats de toutes les régions sont dans le HTML ; une seule région est visible à la fois.
      const facts = page.locator('li[data-constat="fait"]:visible')
      await expect(facts).toHaveCount(r.now.length)
      const scenarios = page.locator('li[data-constat="scenario"]:visible')
      await expect(scenarios).toHaveCount(r.future.length)
      await expect(facts.first()).toContainText('Fait sourcé')
      await expect(scenarios.first()).toContainText('Scénario fictif')
      for (const f of r.now) {
        for (const s of f.sources) {
          const link = page.locator(`a[href="${s.url}"]`).first()
          await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
          await expect(link).toHaveAttribute('target', '_blank')
        }
      }
    }
  })

  test('sans mouvement réduit, le globe pivote vers la région choisie puis s’arrête (pas de rotation automatique)', async ({ page }) => {
    await open(page, 'no-preference')
    // Le globe est un module chargé à la demande : attendre qu'il soit monté.
    const svg = page.locator('svg[data-globe="ready"]')
    await svg.scrollIntoViewIfNeeded()
    await expect(svg).toBeVisible()
    const snap = async () => (await svg.innerHTML()).length + ':' + (await svg.locator('path').first().getAttribute('d'))
    const before = await snap()
    await page.waitForTimeout(1200)
    expect(await snap()).toBe(before)
    await page.getByRole('button', { name: 'Océanie', exact: true }).click()
    await page.waitForTimeout(900)
    const after = await snap()
    expect(after).not.toBe(before)
    await page.waitForTimeout(800)
    expect(await snap()).toBe(after)
  })
})

test.describe('Terre 2046 : liste alternative', () => {
  test('toutes les archives, par continent, avec lien vers chaque exposition, au clavier', async ({ page }) => {
    await open(page)
    const list = page.locator('#liste-archives')
    await expect(list.getByRole('heading', { level: 3 })).toHaveCount(6)
    const links = list.locator('a[href^="/exposition/"]')
    await expect(links).toHaveCount(TOTAL_ARCHIVES)
    for (const a of ARCHIVES) await expect(list.locator(`a[href="/exposition/${a.id}"]`)).toHaveCount(1)
    // coordonnées au format officiel, jamais de signe négatif combiné à N/S/E/O
    const text = await list.innerText()
    expect(text).toMatch(/\d{2}\.\d{2}°[NS] · \d{2,3}\.\d{2}°[EO]/)
    expect(text).not.toMatch(/-\d+\.\d+°[NSEO]/)

    // lien d'accès direct puis tabulation vers la première exposition
    await page.getByRole('link', { name: /Aller à la liste des archives/ }).press('Enter')
    // Sur mobile, le premier arrêt de tabulation est le bouton de continent (divulgation) ; sur bureau, un lien.
    await page.keyboard.press('Tab')
    if (await page.locator(':focus').evaluate((n) => n.tagName === 'BUTTON')) await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toHaveAttribute('href', /^\/exposition\//)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/exposition\//)
  })

  test('les filtres s’appliquent à la liste (équivalente au globe)', async ({ page }) => {
    await open(page)
    await page.getByLabel('Thème').selectOption('gaia')
    const gaia = ARCHIVES.filter((a) => a.room === 'gaia')
    await expect(page.locator('#liste-archives a[href^="/exposition/"]')).toHaveCount(gaia.length)
    await expect(page.getByRole('status').filter({ hasText: 'archives sur' })).toHaveText(`${gaia.length} archives sur ${TOTAL_ARCHIVES}`)
    await expect(page.getByRole('img', { name: new RegExp(`${gaia.length} archives affichées`) })).toBeVisible()
  })
})

test.describe('Terre 2046 : mobile 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true })

  test('pas de défilement horizontal, cibles ≥ 44 px, globe redimensionné', async ({ page }) => {
    await open(page)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const globe = await page.getByRole('img', { name: /Globe terrestre décoratif/ }).boundingBox()
    expect(globe!.width).toBeLessThanOrEqual(320)
    expect(globe!.width).toBeGreaterThan(200)
    // Une fois chargé, le globe occupe exactement l'emplacement réservé (aucun décalage de mise en page).
    await page.getByRole('img', { name: /Globe terrestre décoratif/ }).scrollIntoViewIfNeeded()
    await expect(page.locator('svg[data-globe="ready"]')).toBeVisible()
    const ready = await page.locator('svg[data-globe="ready"]').boundingBox()
    expect(Math.abs(ready!.width - globe!.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(ready!.height - globe!.height)).toBeLessThanOrEqual(1)
    expect((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))).toBeLessThanOrEqual(0)

    const small: string[] = []
    const targets = page.locator('main button, main select, main input[type="range"], #liste-archives a, main a[href^="/exposition/"]')
    for (const el of await targets.all()) {
      const b = await el.boundingBox()
      if (b && (b.height < 43.5 || b.width < 43.5)) small.push(`${await el.evaluate((n) => n.outerHTML.slice(0, 80))} ${b.width}x${b.height}`)
    }
    expect(small).toEqual([])
  })
})

test('axe : aucune violation critique ou sérieuse sur /terre (320 px et bureau)', async ({ page }) => {
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
    expect(
      blocking.map((v) => `${width}px ${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`),
    ).toEqual([])
    if (violations.length) console.log('terre', width, violations.map((v) => `${v.id}:${v.impact}`).join(', '))
  }
})

type Cls = { __cls: number }

test.describe('Terre 2046 : texte immédiat, globe différé, divulgation par continent', () => {
  test('sans JavaScript : constats de toutes les régions et liste complète sont dans le HTML', async ({ browser }) => {
    // Viewport mobile : c'est là que la divulgation par continent cache des panneaux ; sans JS, tout doit rester lisible.
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 800 } })
    const page = await context.newPage()
    await page.goto('/terre')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Terre')
    for (const r of REGIONS) {
      await expect(page.locator(`#panneau-${r.id} li[data-constat="fait"]`)).toHaveCount(r.now.length)
      await expect(page.locator(`#panneau-${r.id} li[data-constat="scenario"]`)).toHaveCount(r.future.length)
      await expect(page.locator(`#panneau-${r.id}`)).toBeVisible()
      await expect(page.locator(`#panneau-${r.id}`)).toContainText(`Région : ${r.label}`)
    }
    await expect(page.locator('#liste-archives a[href^="/exposition/"]')).toHaveCount(TOTAL_ARCHIVES)
    for (const a of ARCHIVES) await expect(page.locator(`#liste-archives a[href="/exposition/${a.id}"]`)).toBeVisible()
    await expect(page.locator('#liste-archives h3 button:visible')).toHaveCount(0)
    await expect(page.locator('#liste-archives h3').first()).toContainText('Afrique')
    // le globe n'est pas requis : le contenu textuel est complet, l'emplacement décrit le globe
    await expect(page.locator('[data-globe="pending"]')).toHaveAttribute('aria-label', /Globe terrestre décoratif/)
    await context.close()
  })

  test('le globe se charge à la demande et occupe l’emplacement réservé (CLS 0)', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('chronos-2046:intro-seen', '1')
      ;(window as unknown as Cls).__cls = 0
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as unknown as { hadRecentInput: boolean; value: number }[])
          if (!e.hadRecentInput) (window as unknown as Cls).__cls += e.value
      }).observe({ type: 'layout-shift', buffered: true })
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/terre', { waitUntil: 'networkidle' })
    const slot = page.getByRole('img', { name: /Globe terrestre décoratif/ })
    const before = await slot.boundingBox()
    await page.getByRole('button', { name: 'Océanie', exact: true }).click()
    await expect(page.locator('svg[data-globe="ready"]')).toBeVisible()
    const after = await slot.boundingBox()
    expect(Math.abs(after!.height - before!.height)).toBeLessThanOrEqual(1)
    expect(Math.abs(after!.width - before!.width)).toBeLessThanOrEqual(1)
    expect(await page.evaluate(() => (window as unknown as Cls).__cls)).toBe(0)
  })

  test('la lentille ne recalcule ni ne re-rend la géométrie du globe', async ({ page }) => {
    await open(page)
    const svg = page.locator('svg[data-globe="ready"]')
    await svg.scrollIntoViewIfNeeded()
    await expect(svg).toBeVisible()
    const geometry = () => svg.locator('defs path').evaluateAll((els) => els.map((e) => e.getAttribute('d')).join('|'))
    const before = await geometry()
    // marque le premier nœud de géométrie : s'il est re-créé, la marque disparaît
    await svg.locator('defs path').first().evaluate((n) => n.setAttribute('data-mark', '1'))
    const slider = page.getByRole('slider', { name: /Lentille temporelle/ })
    await slider.focus()
    await page.keyboard.press('End')
    await expect(slider).toHaveAttribute('aria-valuetext', /^2046 seulement/)
    expect(await geometry()).toBe(before)
    await expect(svg.locator('defs path').first()).toHaveAttribute('data-mark', '1')
  })

  test('lien direct par région et par continent (hash), adresse mise à jour', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('chronos-2046:intro-seen', '1'))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/terre#region-oceanie', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { name: /Lentille · Océanie/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Océanie', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('status').filter({ hasText: 'Constats affichés pour : Océanie' })).toHaveCount(1)
    await page.getByRole('button', { name: 'Europe', exact: true }).click()
    await expect(page).toHaveURL(/#region-europe$/)
  })
})

test.describe('Terre 2046 : liste par continent sur mobile (un continent à la fois)', () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true })

  test('boutons accessibles, aria-expanded, un seul continent déplié, lien direct #continent-', async ({ page }) => {
    await open(page)
    const list = page.locator('#liste-archives')
    await expect(list.getByRole('button')).toHaveCount(6)
    // Afrique ouverte par défaut (continent de la Mauritanie) ; les autres repliés mais présents dans le DOM
    await expect(list.getByRole('button', { name: /^Afrique/ })).toHaveAttribute('aria-expanded', 'true')
    await expect(list.getByRole('button', { name: /^Europe/ })).toHaveAttribute('aria-expanded', 'false')
    await expect(list.locator('#liste-europe')).toBeHidden()
    await expect(list.locator('a[href^="/exposition/"]')).toHaveCount(TOTAL_ARCHIVES)
    await list.getByRole('button', { name: /^Europe/ }).click()
    await expect(list.getByRole('button', { name: /^Europe/ })).toHaveAttribute('aria-expanded', 'true')
    await expect(list.getByRole('button', { name: /^Afrique/ })).toHaveAttribute('aria-expanded', 'false')
    await expect(list.locator('#liste-europe')).toBeVisible()
    await expect(list.locator('#liste-afrique')).toBeHidden()
    await expect(page.getByRole('status').filter({ hasText: 'Europe : liste dépliée' })).toHaveCount(1)
    // clavier : Entrée replie
    await list.getByRole('button', { name: /^Europe/ }).press('Enter')
    await expect(list.getByRole('button', { name: /^Europe/ })).toHaveAttribute('aria-expanded', 'false')
    // lien direct
    await page.goto('/terre#continent-ameriques', { waitUntil: 'networkidle' })
    await expect(page.locator('#liste-archives').getByRole('button', { name: /^Amériques/ })).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('#liste-ameriques')).toBeVisible()
    for (const b of await page.locator('#liste-archives').getByRole('button').all()) {
      const box = await b.boundingBox()
      expect(box!.height).toBeGreaterThanOrEqual(43.5)
    }
  })
})
