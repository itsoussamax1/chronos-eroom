import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Browser, type Page } from './fixtures'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES } from '../../lib/museum-data'

const PROGRESS_KEY = 'chronos-2046:progress:v1'
const INTRO_KEY = 'chronos-2046:intro-seen'
const SEEN_KEY = 'chronos-2046:restoration-seen'

/** Pré-remplit la progression réelle une seule fois (un rechargement conserve l'état et la clé de séquence). */
async function seed(page: Page, count: number) {
  await page.addInitScript(
    ([key, introKey, ids]) => {
      localStorage.setItem(introKey, '1')
      if (localStorage.getItem(key) === null) {
        localStorage.setItem(
          key,
          JSON.stringify({
            v: 1,
            restored: ids.map((id) => ({ id, at: '2026-01-01T00:00:00.000Z' })),
            visitedRooms: [],
            missions: [],
            capsule: null,
          }),
        )
      }
    },
    [PROGRESS_KEY, INTRO_KEY, ARCHIVES.slice(0, count).map((a) => a.id)] as const,
  )
}

const seen = (page: Page) => page.evaluate((k) => localStorage.getItem(k), SEEN_KEY)
const moment = (page: Page) => page.getByTestId('restoration-moment')

async function fresh(browser: Browser, opts: Parameters<Browser['newContext']>[0] = {}) {
  const ctx = await browser.newContext(opts)
  return { ctx, page: await ctx.newPage() }
}

test.describe('Musée vivant : séquence de restauration à 100 %', () => {
  test('jouée une seule fois : salles allumées à tour de rôle, portail scellé, puis invitation vers l’épilogue', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')
    await expect(page.getByRole('button', { name: 'Passer la séquence' })).toBeVisible()
    // L'invitation n'est pas encore atteignable pendant la séquence.
    await expect(page.getByRole('link', { name: /Ouvrir l.épilogue/ })).toBeHidden()

    // Relève l'instant où chaque porte quitte l'état « éteinte » : l'ordre est celui des salles.
    const order = await page.evaluate(
      (slugs) =>
        new Promise<string[]>((resolve) => {
          const got: string[] = []
          const t0 = performance.now()
          const iv = setInterval(() => {
            for (const s of slugs) {
              const el = document.querySelector(`[data-testid="door-${s}"]`)
              if (el && el.getAttribute('data-light') !== 'dim' && !got.includes(s)) got.push(s)
            }
            if (got.length === slugs.length || performance.now() - t0 > 8000) {
              clearInterval(iv)
              resolve(got)
            }
          }, 40)
        }),
      ROOMS.map((r) => r.slug),
    )
    expect(order).toEqual(ROOMS.map((r) => r.slug))

    await expect(moment(page)).toHaveAttribute('data-phase', 'done', { timeout: 8000 })
    await expect(moment(page).getByRole('heading', { name: 'Portail restauré.' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Ouvrir l.épilogue/ })).toBeVisible()
    await expect(page.getByTestId('hall-percent')).toHaveText('100%')
    expect(await seen(page)).toBe('1')
    // Aucune porte n'est restée éteinte, la progression est intacte.
    await expect(page.locator('[data-testid^="door-"][data-light]')).toHaveCount(0)
    await expect(page.getByTestId('hall-count')).toContainText(`${TOTAL_ARCHIVES}/${TOTAL_ARCHIVES}`)

    // Rechargement : état final immédiat, aucune séquence.
    await page.reload()
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    await page.waitForTimeout(1200)
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    await expect(page.locator('[data-testid^="door-"][data-light]')).toHaveCount(0)
    await ctx.close()
  })

  test('la séquence dure entre 4 et 6 s', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')
    const t0 = Date.now()
    await expect(moment(page)).toHaveAttribute('data-phase', 'done', { timeout: 9000 })
    const ms = Date.now() - t0
    expect(ms).toBeGreaterThan(3500)
    expect(ms).toBeLessThan(6500)
    await ctx.close()
  })

  test('sautable au bouton : focus conservé, le hall reste utilisable, pas de rejeu au rechargement', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    const skip = page.getByRole('button', { name: 'Passer la séquence' })
    await skip.focus()
    await page.keyboard.press('Enter')
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    // Le même bouton devient « Revoir la restauration » : le focus clavier n'est pas perdu.
    const replay = page.getByRole('button', { name: 'Revoir la restauration' })
    await expect(replay).toBeFocused()
    await expect(page.locator('[data-testid^="door-"][data-light]')).toHaveCount(0)
    await page.reload()
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    await ctx.close()
  })

  test('sautable à la touche Échap', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')
    await page.keyboard.press('Escape')
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    await ctx.close()
  })

  test('jamais bloquante : une porte reste cliquable pendant la séquence', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')
    await page.getByTestId('door-vita').click()
    await expect(page).toHaveURL(/\/salles\/vita$/)
    await ctx.close()
  })

  test('rejouable via « Revoir la restauration », sans réécrire la progression', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await page.getByRole('button', { name: 'Passer la séquence' }).click()
    const before = await page.evaluate((k) => localStorage.getItem(k), PROGRESS_KEY)
    await page.getByRole('button', { name: 'Revoir la restauration' }).click()
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')
    await expect(page.getByTestId('door-gaia')).toHaveAttribute('data-light', 'dim')
    await expect(moment(page)).toHaveAttribute('data-phase', 'done', { timeout: 8000 })
    expect(await page.evaluate((k) => localStorage.getItem(k), PROGRESS_KEY)).toBe(before)
    expect(await seen(page)).toBe('1')
    // Le rejeu ne change pas le comportement au rechargement.
    await page.reload()
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    await ctx.close()
  })

  test('mouvement réduit : état final statique, ni séquence, ni consommation de la clé, ni lien de rejeu', async ({ browser }) => {
    const { ctx, page } = await fresh(browser, { reducedMotion: 'reduce' })
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    await expect(moment(page).getByRole('heading', { name: 'Portail restauré.' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Ouvrir l.épilogue/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Passer la séquence' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Revoir la restauration' })).toHaveCount(0)
    await expect(page.locator('[data-testid^="door-"][data-light]')).toHaveCount(0)
    await expect(page.locator('[data-portal-state="4"]').first()).toBeVisible()
    expect(await seen(page)).toBeNull()
    await ctx.close()
  })

  test('mode démo : ne déclenche ni ne consomme jamais la séquence réelle', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await page.addInitScript((k) => localStorage.setItem(k, '1'), INTRO_KEY)
    await page.goto('/passeport')
    await page.getByRole('button', { name: 'Lancer la démonstration' }).click()
    await expect(page.getByRole('region', { name: 'Mode démonstration' })).toBeVisible()
    await page.goto('/musee')
    // Le hall lit la progression réelle (vide) : aucun bandeau, aucune clé.
    await expect(page.getByTestId('hall-count')).toContainText(`0/${TOTAL_ARCHIVES}`)
    await expect(moment(page)).toHaveCount(0)
    expect(await seen(page)).toBeNull()
    // L'épilogue en démonstration n'écrit pas non plus la clé.
    await page.goto('/final')
    await expect(page.getByTestId('final-lit-rooms')).toBeVisible()
    expect(await seen(page)).toBeNull()
    await ctx.close()
  })

  test('mode démo actif avec progression réelle complète : la séquence réelle reste inchangée et unique', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    const demo = JSON.stringify({ v: 1, restored: [{ id: ARCHIVES[0].id, at: '2026-01-01T00:00:00.000Z' }], visitedRooms: [], missions: [], capsule: null })
    await page.addInitScript((d) => sessionStorage.setItem('chronos-2046:demo:v1', d), demo)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')
    await page.getByRole('button', { name: 'Passer la séquence' }).click()
    // La démonstration n'a été ni lue ni modifiée par le hall.
    expect(await page.evaluate(() => sessionStorage.getItem('chronos-2046:demo:v1'))).toBe(demo)
    await page.reload()
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    await ctx.close()
  })

  test('progression incomplète (99 %) : ni bandeau ni clé', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES - 1)
    await page.goto('/musee')
    await expect(page.getByTestId('hall-count')).toContainText(`${TOTAL_ARCHIVES - 1}/${TOTAL_ARCHIVES}`)
    await expect(moment(page)).toHaveCount(0)
    await expect(page.getByTestId('hall-percent')).toHaveText(`${Math.round(((TOTAL_ARCHIVES - 1) / TOTAL_ARCHIVES) * 100)}%`)
    expect(await seen(page)).toBeNull()
    await ctx.close()
  })

  test('stockage indisponible : pas de séquence répétée, état final et lien de rejeu disponibles', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.addInitScript((k) => {
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function (key: string, value: string) {
        if (key === k) throw new DOMException('quota', 'QuotaExceededError')
        return set.call(this, key, value)
      }
    }, SEEN_KEY)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'done')
    await expect(page.getByRole('link', { name: /Ouvrir l.épilogue/ })).toBeVisible()
    await page.getByRole('button', { name: 'Revoir la restauration' }).click()
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')
    await ctx.close()
  })

  test('palier 100 % distinct du 75 % : texte, portail et lumière', async ({ browser }) => {
    const snap = async (count: number, state: string) => {
      const { ctx, page } = await fresh(browser, { reducedMotion: 'reduce' })
      await seed(page, count)
      await page.goto('/musee')
      await expect(page.locator('[data-living-state]').first()).toHaveAttribute('data-living-state', state) // après hydratation
      const out = {
        palier: await page.getByTestId('hall-palier').textContent(),
        portal: await page.locator('[data-portal-state]').first().getAttribute('data-portal-state'),
        particles: await page.getByTestId('hall-atmosphere').getAttribute('data-particles'),
        label: await page.getByText(/portail restauré/i).first().textContent(),
        band: await moment(page).count(),
      }
      await ctx.close()
      return out
    }
    const p75 = await snap(Math.ceil(TOTAL_ARCHIVES * 0.75), '3')
    const p100 = await snap(TOTAL_ARCHIVES, '4')
    expect(p75.palier).toBe('Presque restauré')
    expect(p100.palier).toBe('Musée illuminé')
    expect(p75.portal).toBe('3')
    expect(p100.portal).toBe('4')
    expect(p100.particles).not.toBe(p75.particles)
    expect(p75.band).toBe(0)
    expect(p100.band).toBe(1)
  })
})

test.describe('Séquence de restauration : performance (T15b)', () => {
  test('nombre de nœuds et d’animations infinies bornés pendant et après la séquence', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')
    const measure = () =>
      page.evaluate(() => ({
        nodes: document.querySelectorAll('*').length,
        infinite: document
          .getAnimations()
          .filter((a) => (a.effect?.getComputedTiming().iterations ?? 1) === Infinity).length,
      }))
    const during = await measure()
    await expect(moment(page)).toHaveAttribute('data-phase', 'done', { timeout: 8000 })
    const after = await measure()
    // Garde-fous larges : T15b mesurait 427 nœuds au palier 0 ; la séquence ajoute quelques dizaines de nœuds au plus.
    expect(during.nodes).toBeLessThan(560)
    expect(after.nodes).toBeLessThan(560)
    expect(during.nodes - after.nodes).toBeLessThanOrEqual(5)
    // Dérive des particules (≤ 40, ≤ 16 sur mobile) + rotations/pulsation du portail : pas d'animation infinie ajoutée par la séquence.
    expect(during.infinite).toBeLessThanOrEqual(after.infinite)
    expect(after.infinite).toBeLessThanOrEqual(48)
    await ctx.close()
  })
})

test.describe('Séquence de restauration : accessibilité', () => {
  test('« Passer la séquence » précède les portes dans l’ordre du focus ; un seul role=status ; axe pendant et après', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await expect(moment(page)).toHaveAttribute('data-phase', 'playing')

    const skipBeforeDoors = await page.evaluate(() => {
      const skip = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Passer la séquence'))
      const door = document.querySelector('[data-testid="door-gaia"]')
      return !!skip && !!door && !!(skip.compareDocumentPosition(door) & Node.DOCUMENT_POSITION_FOLLOWING)
    })
    expect(skipBeforeDoors).toBe(true)
    await expect(moment(page).getByRole('status')).toHaveCount(1)

    const blocking = async () => {
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      return violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`)
    }
    // Pendant la séquence (animations en cours : les contrastes de texte sur transitions peuvent varier ; on exclut seulement color-contrast).
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .disableRules(['color-contrast'])
      .analyze()
    expect(violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id)).toEqual([])

    await expect(moment(page)).toHaveAttribute('data-phase', 'done', { timeout: 8000 })
    await page.waitForTimeout(1500) // fin des transitions
    expect(await blocking()).toEqual([])
    await ctx.close()
  })

  test('cibles tactiles ≥ 44 px et pas de débordement horizontal à 320 px', async ({ browser }) => {
    const { ctx, page } = await fresh(browser, { viewport: { width: 320, height: 640 } })
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    const skip = page.getByRole('button', { name: 'Passer la séquence' })
    const box = await skip.boundingBox()
    expect(box!.height).toBeGreaterThanOrEqual(44)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    await skip.click()
    const cta = page.getByRole('link', { name: /Ouvrir l.épilogue/ })
    await expect(cta).toBeVisible()
    expect((await cta.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    await ctx.close()
  })
})

test.describe('Transition vers l’épilogue', () => {
  test('« Ouvrir l’épilogue » mène à l’épilogue complet, cohérent avec la séquence', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, TOTAL_ARCHIVES)
    await page.goto('/musee')
    await page.getByRole('button', { name: 'Passer la séquence' }).click()
    await page.getByRole('link', { name: /Ouvrir l.épilogue/ }).click()
    await expect(page).toHaveURL(/\/final$/)
    await expect(page.locator('[data-portal-state="4"]').first()).toBeVisible()
    const rooms = page.getByTestId('final-lit-rooms').getByRole('listitem')
    await expect(rooms).toHaveCount(ROOMS.length)
    for (const [i, r] of ROOMS.entries()) await expect(rooms.nth(i)).toContainText(r.name)
    await expect(page.getByText('Il commence avec vous.')).toBeAttached()
    await ctx.close()
  })

  test('épilogue court pour tous : pas de salles allumées sous 100 %', async ({ browser }) => {
    const { ctx, page } = await fresh(browser)
    await seed(page, 3)
    await page.goto('/final')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Le futur ne se prédit pas')
    await expect(page.getByTestId('final-lit-rooms')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Épilogue complet' })).toBeVisible()
    await ctx.close()
  })
})
