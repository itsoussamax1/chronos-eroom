import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from './fixtures'
import { AUTO_TOTAL_MS, GATE_MS, MAX_AUTO_MS } from '../../components/intro/timeline'

const PROGRESS_KEY = 'chronos-2046:progress:v1'
const SEEN_KEY = 'chronos-2046:intro-seen'

const skipButton = (page: Page) => page.getByRole('button', { name: "Passer l'introduction" })
const activate = (page: Page) => page.getByRole('button', { name: 'Activer le portail' })
const enterMuseum = (page: Page) => page.getByRole('link', { name: 'Entrer dans le musée' })
const status = (page: Page) => page.getByRole('status')
// DOM du document uniquement : l'annonceur de route de Next.js vit dans un shadow DOM et ne nous appartient pas.
const liveRegions = (page: Page) =>
  page.evaluate(() => ({
    live: document.querySelectorAll('[aria-live]').length,
    alert: document.querySelectorAll('[role="alert"]').length,
    status: document.querySelectorAll('[role="status"]').length,
  }))

test.describe('Portail temporel (CHR-01)', () => {
  test('la séquence automatique dure moins de 15 s en temps réel', async ({ page }) => {
    await page.goto('/')
    await expect(skipButton(page)).toBeVisible() // séquence hydratée = début de l'horloge
    const t0 = Date.now()
    await expect(activate(page)).toBeEnabled({ timeout: 10_000 })
    await activate(page).click() // le visiteur active lui-même le portail, dès qu'il le peut
    await expect(enterMuseum(page)).toBeVisible({ timeout: 12_000 })
    const elapsed = Date.now() - t0
    console.log(`[intro] durée mesurée jusqu'à la mission : ${elapsed} ms (plafond ${MAX_AUTO_MS} ms, constantes ${AUTO_TOTAL_MS} ms)`)
    expect(elapsed).toBeLessThan(MAX_AUTO_MS)
    expect(elapsed).toBeGreaterThan(AUTO_TOTAL_MS - GATE_MS) // ne saute pas des scènes
  })

  test('enchaînement des scènes, attente du visiteur, pause et reprise (horloge pilotée)', async ({ page }) => {
    await page.clock.install()
    await page.goto('/')
    await expect(skipButton(page)).toBeVisible()
    await expect(status(page)).toHaveText(/Étape 1 sur 6/)

    await page.clock.runFor(3000)
    await expect(status(page)).toHaveText(/Étape 2 sur 6/)
    await expect(page.getByRole('heading', { name: /Transmission/ })).toBeVisible()

    // Le portail attend le visiteur, même très longtemps : aucune avance automatique.
    await page.clock.runFor(20_000) // le canevas redessine à chaque image simulée : 20 s suffisent à prouver l'attente
    await expect(status(page)).toHaveText(/Étape 2 sur 6/)
    await expect(activate(page)).toBeEnabled()

    // Pause : l'horloge de la séquence est gelée ; Reprendre la relance.
    await activate(page).click()
    await expect(status(page)).toHaveText(/Étape 3 sur 6/)
    await page.getByRole('button', { name: 'Pause' }).click()
    await page.clock.runFor(30_000)
    await expect(status(page)).toHaveText(/Étape 3 sur 6/)
    await page.getByRole('button', { name: 'Reprendre' }).click()

    await page.clock.runFor(2900)
    await expect(status(page)).toHaveText(/Étape 4 sur 6/)
    await page.clock.runFor(3100)
    await expect(status(page)).toHaveText(/Étape 5 sur 6/)
    await page.clock.runFor(1900)
    await expect(status(page)).toHaveText(/Étape 6 sur 6/)
    await expect(enterMuseum(page)).toBeVisible()
    await expect(skipButton(page)).toHaveCount(0)
  })

  test('aria-live limité aux changements d’étape', async ({ page }) => {
    await page.clock.install()
    await page.goto('/')
    await expect(skipButton(page)).toBeVisible()
    expect(await liveRegions(page)).toEqual({ live: 0, alert: 0, status: 1 })
    await page.evaluate(() => {
      const el = document.querySelector('[role="status"]')!
      const w = window as unknown as { __mutations: number }
      w.__mutations = 0
      new MutationObserver((m) => (w.__mutations += m.length)).observe(el, { childList: true, characterData: true, subtree: true })
    })
    await page.clock.runFor(3000)
    await activate(page).waitFor({ state: 'visible' })
    await page.clock.runFor(4000)
    await activate(page).click()
    // 250 pas de 60 ms : compteur d'années, ticker de coordonnées et lignes évoluent, pas l'annonce.
    for (let i = 0; i < 20; i++) await page.clock.runFor(500)
    await expect(enterMuseum(page)).toBeVisible()
    const mutations = await page.evaluate(() => (window as unknown as { __mutations: number }).__mutations)
    expect(mutations).toBeLessThanOrEqual(6) // une annonce par étape (5 changements), jamais par seconde
  })

  test('Passer est atteignable dès le premier Tab, saute immédiatement et ne touche que la mission intro', async ({ page }) => {
    await page.goto('/')
    await expect(skipButton(page)).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(skipButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(enterMuseum(page)).toBeVisible()
    await expect(page.locator('h2[data-intro-heading]')).toBeFocused()

    const stored = await page.evaluate(([pk, sk]) => ({ progress: localStorage.getItem(pk), seen: localStorage.getItem(sk) }), [PROGRESS_KEY, SEEN_KEY])
    expect(stored.seen).toBe('1')
    const progress = JSON.parse(stored.progress ?? '{}')
    expect(progress.missions).toEqual(['intro'])
    expect(progress.restored).toEqual([])
    expect(progress.visitedRooms).toEqual([])
    expect(progress.capsule).toBeNull()
  })

  test('aucun débordement horizontal à 320 px, scène par scène, et le canevas reste décoratif', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.clock.install()
    await page.goto('/')
    await expect(skipButton(page)).toBeVisible()
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    const canvas = page.locator('main canvas')
    await expect(canvas).toHaveCount(1)
    await expect(canvas).toHaveAttribute('aria-hidden', 'true')
    await page.clock.runFor(1000)
    expect(await overflow()).toBeLessThanOrEqual(0)
    await page.clock.runFor(4500)
    await expect(activate(page)).toBeEnabled()
    expect(await overflow()).toBeLessThanOrEqual(0)
    await activate(page).click()
    // Durées de scène : traversée 2,8 s, révélation 3 s, anomalie 2 s (marge de 100 ms, comme le test d'enchaînement).
    for (const [step, ms] of [
      [3, 2900],
      [4, 3100],
      [5, 2000],
    ] as const) {
      await expect(status(page)).toHaveText(new RegExp(`Étape ${step} sur 6`))
      expect(await overflow()).toBeLessThanOrEqual(0)
      await page.clock.runFor(ms)
    }
    await expect(enterMuseum(page)).toBeVisible()
    expect(await overflow()).toBeLessThanOrEqual(0)
    expect(await liveRegions(page)).toEqual({ live: 0, alert: 0, status: 1 })
  })

  test('« Entrer dans le musée » : transition douce puis arrivée dans le hall', async ({ page }) => {
    await page.goto('/')
    await skipButton(page).click()
    await enterMuseum(page).click()
    await expect(page).toHaveURL(/\/musee$/)
  })

  test('Pause gèle aussi le canevas, Reprendre le relance', async ({ page }) => {
    await page.goto('/')
    await expect(activate(page)).toBeEnabled({ timeout: 10_000 })
    await activate(page).click()
    await page.getByRole('button', { name: 'Pause' }).click()
    const snap = () => page.evaluate(() => document.querySelector<HTMLCanvasElement>('main canvas')!.toDataURL())
    const frozen = await snap()
    await page.waitForTimeout(500)
    expect(await snap()).toBe(frozen)
    await page.getByRole('button', { name: 'Reprendre' }).click()
    await page.waitForTimeout(300)
    expect(await snap()).not.toBe(frozen)
  })

  test('Échap passe l’introduction', async ({ page }) => {
    await page.goto('/')
    await expect(skipButton(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(enterMuseum(page)).toBeVisible()
  })

  test('visiteur de retour : accès direct au hall ; ?intro=1 rejoue', async ({ page }) => {
    await page.goto('/')
    await skipButton(page).click()
    await expect(enterMuseum(page)).toBeVisible()

    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Bon retour dans le musée.' })).toBeVisible()
    await expect(skipButton(page)).toHaveCount(0)
    const back = page.getByRole('link', { name: 'Retourner au musée' })
    await expect(back).toHaveAttribute('href', '/musee')

    await page.goto('/?intro=1')
    await expect(skipButton(page)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Bon retour dans le musée.' })).toHaveCount(0)

    await page.goto('/')
    await page.getByRole('button', { name: "Revoir l'introduction" }).click()
    await expect(skipButton(page)).toBeVisible()

    await page.goto('/')
    await page.getByRole('link', { name: 'Retourner au musée' }).click()
    await expect(page).toHaveURL(/\/musee$/)
  })

  test('mouvement réduit : alternative statique complète, sans minuterie', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'CHRONOS 2046' })).toBeVisible()
    for (const text of [
      'Signal entrant détecté',
      'Portail temporel prêt',
      'Vingt ans défilent',
      'Une planète qui a appris à',
      'Rupture du flux détectée',
      'Les mémoires du futur se sont',
    ]) {
      await expect(page.getByText(text).first()).toBeAttached()
    }
    await expect(page.getByRole('button', { name: 'Pause' })).toHaveCount(0)
    expect(await liveRegions(page)).toEqual({ live: 0, alert: 0, status: 0 })
    await expect(page.getByRole('link', { name: "Passer l'introduction" })).toHaveAttribute('href', '/musee')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: "Passer l'introduction" })).toBeFocused()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const axe = await new AxeBuilder({ page }).analyze()
    expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
  })

  test('« Version texte » bascule vers l’alternative statique et la mission est accessible', async ({ page }) => {
    await page.goto('/')
    await expect(skipButton(page)).toBeVisible()
    await page.getByRole('button', { name: 'Version texte' }).click()
    await expect(page.getByText('Signal entrant détecté')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Entrer dans le musée' })).toBeVisible()
  })

  test('écran de mission : axe sans violation critique et sans débordement horizontal', async ({ page }) => {
    await page.goto('/')
    await skipButton(page).click()
    await expect(enterMuseum(page)).toBeVisible()
    await page.waitForTimeout(1200) // fin de l'animation d'entrée
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    const axe = await new AxeBuilder({ page }).analyze()
    expect(axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
  })
})
