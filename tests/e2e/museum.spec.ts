import { expect, test, type Page } from './fixtures'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES, roomTotal, type RoomSlug } from '../../lib/museum-data'
import { getPrimaryChallenge } from '../../lib/challenge-data'
import { solveChallenge } from './challenge-helpers'

const PROGRESS_KEY = 'chronos-2046:progress:v1'
const INTRO_KEY = 'chronos-2046:intro-seen'

const idsOf = (slug: RoomSlug) => ARCHIVES.filter((a) => a.room === slug).map((a) => a.id)

/** Pré-remplit la progression (une seule fois : un rechargement conserve l'état réel). */
async function seed(page: Page, ids: string[]) {
  await page.addInitScript(
    ([key, introKey, list]) => {
      localStorage.setItem(introKey, '1')
      if (localStorage.getItem(key) === null) {
        localStorage.setItem(
          key,
          JSON.stringify({
            v: 1,
            restored: list.map((id) => ({ id, at: '2026-01-01T00:00:00.000Z' })),
            visitedRooms: [],
            missions: [],
            capsule: null,
          }),
        )
      }
    },
    [PROGRESS_KEY, INTRO_KEY, ids] as const,
  )
}

/** Palier attendu pour `n` archives restaurées (docs/03 : 0–24 / 25–49 / 50–74 / 75–99 / 100 %). */
function expectedState(n: number, total: number) {
  const pct = Math.floor((n / total) * 100)
  return pct >= 100 ? 4 : pct >= 75 ? 3 : pct >= 50 ? 2 : pct >= 25 ? 1 : 0
}

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

test.describe('Parcours musée', () => {
  test('intro sautée, hall, salle, exposition, restauration, rechargement', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /Passer l.introduction/ }).click()
    await page.getByRole('link', { name: /Entrer dans le musée/ }).click()
    await expect(page).toHaveURL(/\/musee$/)

    const hall = page.locator('[data-living-state]').first()
    await expect(hall).toHaveAttribute('data-living-state', '0')
    await expect(page.getByTestId('hall-count')).toContainText(`0/${TOTAL_ARCHIVES}`)
    await expect(page.getByTestId('hall-flux')).toContainText(`${TOTAL_ARCHIVES} FRAGMENTS PERDUS`)

    await page.getByTestId('door-vita').click()
    await expect(page).toHaveURL(/\/salles\/vita$/)
    await expect(page.getByTestId('room-count')).toHaveText(`0/${roomTotal('vita')} archives`)

    const first = ARCHIVES.find((a) => a.room === 'vita')!
    await page.locator(`a[href="/exposition/${first.id}"]`).first().click()
    await expect(page).toHaveURL(new RegExp(`/exposition/${first.id}$`))
    // CHR-16 : la restauration passe par le défi principal de l'archive (plus de clic unique).
    await expect(page.getByText(`1/${TOTAL_ARCHIVES} fragments restaurés`)).toHaveCount(0)
    await solveChallenge(page, getPrimaryChallenge(first.id)!)
    await expect(page.getByText(`1/${TOTAL_ARCHIVES} fragments restaurés`)).toBeVisible({ timeout: 10_000 })
    await expect(page.getByTestId('exhibit-room-count')).toContainText(`1/${roomTotal('vita')} archives restaurées`)

    // Rechargement : la progression est conservée et la restauration n'est pas rejouable.
    await page.reload()
    await expect(page.getByText(`1/${TOTAL_ARCHIVES} fragments restaurés`)).toBeVisible()
    await expect(page.locator('[data-mode="primary"]')).toHaveCount(0)
    const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}'), PROGRESS_KEY)
    expect(stored.restored.map((r: { id: string }) => r.id)).toEqual([first.id])

    await page.goto('/musee')
    await expect(page.getByTestId('hall-count')).toContainText(`1/${TOTAL_ARCHIVES}`)
    await expect(page.getByTestId('door-vita')).toHaveAttribute('data-lit', '1')
  })

  test('compteurs justes pour VITA et NEXUS (4 archives chacune)', async ({ page }) => {
    expect(roomTotal('vita')).toBe(4)
    expect(roomTotal('nexus')).toBe(4)
    await seed(page, [...idsOf('vita'), ...idsOf('nexus').slice(0, 2)])
    await page.goto('/musee')

    const vita = page.getByTestId('door-vita')
    const nexus = page.getByTestId('door-nexus')
    await expect(vita).toHaveAttribute('data-lit', '4')
    await expect(vita).toHaveAttribute('data-total', '4')
    await expect(vita).toContainText('4/4')
    await expect(nexus).toHaveAttribute('data-lit', '2')
    await expect(nexus).toHaveAttribute('data-total', '4')
    await expect(nexus).toContainText('2/4')
    await expect(page.getByTestId('hall-count')).toContainText(`6/${TOTAL_ARCHIVES}`)
    await expect(page.getByTestId('hall-flux')).toContainText(`${TOTAL_ARCHIVES - 6} FRAGMENTS PERDUS`)

    await page.goto('/salles/vita')
    await expect(page.getByTestId('room-count')).toHaveText('4/4 archives')
    await page.goto('/salles/nexus')
    await expect(page.getByTestId('room-count')).toHaveText('2/4 archives')
  })
})

test.describe('Musée vivant : cinq états', () => {
  const steps = [0, 0.25, 0.5, 0.75, 1].map((p) => Math.ceil(TOTAL_ARCHIVES * p))
  const labels = ['Pénombre', 'Premières lueurs', 'Le musée s’éveille', 'Presque restauré', 'Musée illuminé']

  test('chaque palier est visible, exprimé en texte et distinct', async ({ browser }) => {
    const seen: Record<string, Set<string>> = { particles: new Set(), rings: new Set(), beams: new Set(), portal: new Set() }
    for (const [i, n] of steps.entries()) {
      const ctx = await browser.newContext() // contexte neuf : le stockage local n'est pas partagé entre paliers
      const p = await ctx.newPage()
      await seed(p, ARCHIVES.slice(0, n).map((a) => a.id))
      await p.goto('/musee')
      await expect(p.locator('[data-living-state]').first()).toHaveAttribute('data-living-state', String(expectedState(n, TOTAL_ARCHIVES)))
      expect(expectedState(n, TOTAL_ARCHIVES)).toBe(i)
      await expect(p.getByTestId('hall-palier')).toHaveText(labels[i])
      await expect(p.getByText(`Palier ${i + 1}/5`)).toBeVisible()
      const atmo = p.getByTestId('hall-atmosphere')
      seen.particles.add((await atmo.getAttribute('data-particles'))!)
      seen.rings.add((await atmo.getAttribute('data-rings'))!)
      seen.beams.add((await atmo.getAttribute('data-beams'))!)
      seen.portal.add((await p.locator('[data-portal-state]').first().getAttribute('data-portal-state'))!)
      await ctx.close()
    }
    for (const [k, s] of Object.entries(seen)) expect(s.size, `${k} doit varier selon les 5 paliers`).toBe(5)
  })

  test('limites de palier : 24 % et 25 %, 99 % et 100 %', async ({ browser }) => {
    // Avec TOTAL archives : trouver le plus grand n sous 25 % et le plus petit à 25 %.
    const below25 = Math.ceil(TOTAL_ARCHIVES * 0.25) - 1
    const at25 = below25 + 1
    for (const [n, state] of [
      [below25, expectedState(below25, TOTAL_ARCHIVES)],
      [at25, expectedState(at25, TOTAL_ARCHIVES)],
      [TOTAL_ARCHIVES - 1, expectedState(TOTAL_ARCHIVES - 1, TOTAL_ARCHIVES)],
    ] as const) {
      const ctx = await browser.newContext()
      const p = await ctx.newPage()
      await seed(p, ARCHIVES.slice(0, n).map((a) => a.id))
      await p.goto('/musee')
      await expect(p.locator('[data-living-state]').first()).toHaveAttribute('data-living-state', String(state))
      await ctx.close()
    }
    expect(expectedState(below25, TOTAL_ARCHIVES)).toBe(0)
    expect(expectedState(at25, TOTAL_ARCHIVES)).toBe(1)
    expect(expectedState(TOTAL_ARCHIVES - 1, TOTAL_ARCHIVES)).toBe(3)
  })

  test('mouvement réduit : pas de dérive, mêmes paliers', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await seed(page, ARCHIVES.map((a) => a.id))
    await page.goto('/musee')
    await expect(page.locator('[data-living-state]').first()).toHaveAttribute('data-living-state', '4')
    await expect(page.getByTestId('hall-palier')).toHaveText('Musée illuminé')
    const names = await page.getByTestId('hall-atmosphere').locator('span').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
    expect(names.length).toBeGreaterThan(0)
    expect(names.every((n) => n === 'none')).toBe(true)
    await ctx.close()

    // Mouvement normal : la dérive est active.
    const ctx2 = await browser.newContext({ reducedMotion: 'no-preference' })
    const p2 = await ctx2.newPage()
    await seed(p2, ARCHIVES.map((a) => a.id))
    await p2.goto('/musee')
    await expect(p2.locator('[data-living-state]').first()).toHaveAttribute('data-living-state', '4')
    const normal = await p2.getByTestId('hall-atmosphere').locator('span').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
    expect(normal.some((n) => n !== 'none')).toBe(true)
    await ctx2.close()
  })

  test('100 % : conclusion « Portail restauré » et invitation vers l’épilogue, jamais bloquantes', async ({ page }) => {
    await seed(page, ARCHIVES.map((a) => a.id))
    await page.goto('/musee')
    const moment = page.getByTestId('restoration-moment')
    await expect(moment).toBeVisible()
    // Première visite : séquence sautable (détail dans living-restoration.spec.ts).
    await moment.getByRole('button', { name: 'Passer la séquence' }).click()
    await expect(moment).toHaveAttribute('data-phase', 'done')
    await expect(moment.getByRole('heading', { name: 'Portail restauré.' })).toBeVisible()
    await expect(moment.getByRole('link', { name: /Ouvrir l.épilogue/ })).toBeVisible()
    // La conclusion reste en place aux visites suivantes, sans séquence.
    await page.reload()
    await expect(page.getByTestId('restoration-moment')).toHaveAttribute('data-phase', 'done')
    await expect(page.getByTestId('hall-count')).toContainText(`${TOTAL_ARCHIVES}/${TOTAL_ARCHIVES}`)
  })

  test('sous 100 % : aucune conclusion de restauration', async ({ page }) => {
    await seed(page, ARCHIVES.slice(0, TOTAL_ARCHIVES - 1).map((a) => a.id))
    await page.goto('/musee')
    await expect(page.getByTestId('hall-count')).toContainText(`${TOTAL_ARCHIVES - 1}/${TOTAL_ARCHIVES}`)
    await expect(page.getByTestId('restoration-moment')).toHaveCount(0)
  })
})

test.describe('Hall : accessibilité', () => {
  test('six salles au clavier', async ({ page }) => {
    await seed(page, [])
    await page.goto('/musee')
    const doors = page.locator('[data-testid^="door-"]')
    await expect(doors).toHaveCount(ROOMS.length)
    expect(ROOMS.length).toBe(6)
    await page.getByTestId(`door-${ROOMS[0].slug}`).focus()
    for (let i = 1; i < ROOMS.length; i++) {
      await page.keyboard.press('Tab')
      await expect(page.getByTestId(`door-${ROOMS[i].slug}`)).toBeFocused()
    }
    await page.getByTestId('door-nexus').focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/salles\/nexus$/)
  })

  test('visite guidée : Dialog, piège de focus, Échap, focus restitué', async ({ page }) => {
    await seed(page, [])
    await page.goto('/musee')
    const trigger = page.getByRole('button', { name: /Lancer la visite guidée/ })
    await trigger.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Le portail central' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(dialog.getByRole('button', { name: 'Suivant →' })).toBeFocused()
    const inside = () => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      expect(await inside()).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    // Navigation d'étape en étape jusqu'à la sortie vers la première salle.
    await trigger.click()
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Suivant →' }).click()
    await expect(page.getByText('Étape 5/5')).toBeVisible()
    const start = page.getByRole('link', { name: /Commencer par/ })
    await expect(start).toBeFocused()
    await start.click()
    await expect(page).toHaveURL(new RegExp(`/salles/${ROOMS[0].slug}$`))
  })
})

test.describe('Images, témoignage, couleurs', () => {
  test('mention visible, texte alternatif, un seul priority, témoignage fictif', async ({ page }) => {
    await seed(page, [])
    const room = ROOMS.find((r) => r.slug === 'vita')!
    await page.goto('/salles/vita')
    await expect(page.getByText(room.imageNote, { exact: true })).toBeVisible()
    await expect(page.getByRole('img', { name: room.imageAlt })).toHaveCount(1)
    await expect(page.locator('link[rel="preload"][as="image"]')).toHaveCount(1)
    await expect(page.getByTestId('story-fictional')).toBeVisible()
    await expect(page.getByTestId('story-fictional')).toContainText('Témoignage fictif')

    const archive = ARCHIVES.find((a) => a.room === 'vita')!
    await page.goto(`/exposition/${archive.id}`)
    await expect(page.getByText(room.imageNote, { exact: true })).toBeVisible()
    await expect(page.getByRole('img', { name: room.imageAlt })).toHaveCount(1)
    await expect(page.locator('link[rel="preload"][as="image"]')).toHaveCount(1)
  })

  test('couleurs des salles : distinctes et contraste ≥ 4,5:1 sur fond sombre', async () => {
    expect(new Set(ROOMS.map((r) => r.accent)).size).toBe(ROOMS.length)
    for (const r of ROOMS) {
      expect(contrast(r.accent, '#080D16'), `${r.name} sur #080D16`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(r.accent, '#101B2B'), `${r.name} sur #101B2B`).toBeGreaterThanOrEqual(4.5)
    }
  })

  test('la couleur de la salle appliquée vient de room.accent', async ({ page }) => {
    await seed(page, [ARCHIVES.find((a) => a.room === 'humania')!.id])
    await page.goto('/musee')
    const humania = ROOMS.find((r) => r.slug === 'humania')!
    const name = page.getByTestId('door-humania').locator('span.font-display')
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(humania.accent.slice(i, i + 2), 16))
    // La couleur s'applique après hydratation, avec une transition CSS : assertion avec réessai (pas de lecture ponctuelle).
    await expect(name).toHaveCSS('color', `rgb(${r}, ${g}, ${b})`)
  })
})

test.describe('Mobile 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test('hall, salle et exposition sans débordement ; cibles ≥ 44 px', async ({ page }) => {
    await seed(page, [])
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    await page.goto('/musee')
    expect(await overflow()).toBeLessThanOrEqual(0)
    for (const r of ROOMS) {
      const box = await page.getByTestId(`door-${r.slug}`).boundingBox()
      expect(box!.height, `${r.name} hauteur`).toBeGreaterThanOrEqual(44)
      expect(box!.width, `${r.name} largeur`).toBeGreaterThanOrEqual(44)
    }
    for (const r of ROOMS) {
      await page.goto(`/salles/${r.slug}`)
      expect(await overflow(), `salle ${r.name}`).toBeLessThanOrEqual(0)
    }
    await page.goto(`/exposition/${ARCHIVES[0].id}`)
    expect(await overflow()).toBeLessThanOrEqual(0)
  })
})
