import { expect, type Page } from './fixtures'
import { correctAnswer, type Challenge, type DecisionAnswer } from '../../lib/challenges'

export const PROGRESS_KEY = 'chronos-2046:progress:v1'
export const INTRO_KEY = 'chronos-2046:intro-seen'

/** Introduction sautée, progression vide (ne remplace pas une progression déjà écrite par le test). */
export async function skipIntro(page: Page) {
  await page.addInitScript((k) => localStorage.setItem(k, '1'), INTRO_KEY)
}

/** Identifiants d'archives restaurées dans le stockage local (progression réelle). */
export async function restoredIds(page: Page): Promise<string[]> {
  const raw = await page.evaluate((k) => localStorage.getItem(k), PROGRESS_KEY)
  if (!raw) return []
  return (JSON.parse(raw).restored as { id: string }[]).map((r) => r.id)
}

const VERDICT_LABEL = { fait: 'Fait sourcé', fiction: 'Fiction du musée' } as const

/**
 * Attend que React ait hydraté le défi : une interaction faite sur le HTML serveur avant l'hydratation est perdue
 * (état contrôlé réinitialisé), ce qui rendait les tests instables sous charge (Valider restait `aria-disabled`).
 */
export async function waitForHydration(page: Page, challengeId: string) {
  await page.waitForFunction((id) => {
    const el = document.querySelector(`[data-challenge-id="${id}"]`)
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber') || k.startsWith('__reactProps'))
  }, challengeId)
}

/** Remplit l'interface du défi avec la solution, en passant uniquement par les contrôles visibles. */
export async function fillChallenge(page: Page, challenge: Challenge, answer = correctAnswer(challenge)) {
  await waitForHydration(page, challenge.id)
  const root = page.locator(`[data-challenge-id="${challenge.id}"]`)
  switch (challenge.type) {
    case 'fact-or-fiction': {
      const a = answer as Record<string, 'fait' | 'fiction'>
      for (const s of challenge.statements) {
        // Scanner de réalité : un fragment à la fois ; la frise de repères (boutons natifs) ouvre chaque fragment.
        await root.getByTestId(`fof-step-${s.id}`).click()
        await root.getByRole('radiogroup', { name: s.text, exact: true }).getByRole('radio', { name: VERDICT_LABEL[a[s.id] as 'fait' | 'fiction'] }).check()
      }
      break
    }
    case 'fragments': {
      const a = answer as Record<string, string>
      for (const [blank, fragment] of Object.entries(a)) {
        await root.getByTestId(`blank-${blank}`).click()
        await root.getByTestId(`fragment-${fragment}`).click()
      }
      break
    }
    case 'timeline': {
      const target = answer as string[]
      for (let i = 0; i < target.length; i++) {
        const id = target[i] as string
        const text = challenge.events.find((e) => e.id === id)!.text
        const order = async () => (await root.locator('[data-testid^="tl-item-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.replace('tl-item-', ''))))
        let pos = (await order()).indexOf(id)
        while (pos > i) {
          await root.getByRole('button', { name: `Monter : ${text}`, exact: true }).click()
          pos = (await order()).indexOf(id)
        }
      }
      break
    }
    case 'innovation': {
      const a = answer as Record<string, string>
      for (const c of challenge.components) {
        await root.getByLabel(c.text).selectOption(a[c.id] as string)
      }
      break
    }
    case 'decision': {
      const a = answer as DecisionAnswer
      const option = challenge.options.find((o) => o.id === a.optionId)!
      const criterion = challenge.criteria.find((k) => k.id === a.criterionId)!
      await root.getByRole('radiogroup', { name: /Ton choix/ }).getByRole('radio', { name: option.text, exact: true }).check()
      await root.getByRole('radiogroup', { name: /valeur/ }).getByRole('radio', { name: criterion.text, exact: true }).check()
      break
    }
  }
}

/** Remplit puis valide ; vérifie la réussite. */
export async function solveChallenge(page: Page, challenge: Challenge) {
  await fillChallenge(page, challenge)
  const root = page.locator(`[data-challenge-id="${challenge.id}"]`)
  await root.getByTestId('challenge-validate').click()
  await expect(root.getByTestId('challenge-result')).toHaveAttribute('data-correct', 'true')
}
