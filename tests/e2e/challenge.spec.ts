import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from './fixtures'
import { CHALLENGES, getChallenge, getPrimaryChallenge } from '../../lib/challenge-data'
import { correctAnswer, type Challenge, type ChallengeAnswer } from '../../lib/challenges'
import { getArchive, TOTAL_ARCHIVES } from '../../lib/museum-data'
import { fillChallenge, restoredIds, skipIntro, solveChallenge } from './challenge-helpers'

/** Un défi principal par type, plus des défis bonus : au moins six défis différents sont exercés. */
const PRIMARY_BY_TYPE = [
  'grande-muraille-verte--fragments',
  'cadre-kunming-montreal--fact-or-fiction',
  'accord-de-paris--timeline',
  'ignition-fusion--innovation',
  'canopee-sahelienne--decision',
] as const

const challenge = (id: string): Challenge => {
  const c = getChallenge(id)
  if (!c) throw new Error(`défi inconnu : ${id}`)
  return c
}
const root = (page: Page, c: Challenge) => page.locator(`[data-challenge-id="${c.id}"]`)
const open = async (page: Page, archiveId: string) => {
  await skipIntro(page)
  await page.goto(`/exposition/${archiveId}`)
}

/** Une réponse complète mais fausse, joignable avec les contrôles visibles puis corrigeable. */
function wrongAnswer(c: Challenge): ChallengeAnswer {
  const good = correctAnswer(c)
  switch (c.type) {
    case 'fact-or-fiction':
      return Object.fromEntries(Object.entries(good as Record<string, string>).map(([k, v]) => [k, v === 'fait' ? 'fiction' : 'fait']))
    case 'fragments': {
      const entries = Object.entries(good as Record<string, string>)
      const vals = entries.map(([, v]) => v)
      return Object.fromEntries(entries.map(([k], i) => [k, vals[(i + 1) % vals.length] as string]))
    }
    case 'timeline':
      return [...(good as string[])].reverse()
    case 'innovation': {
      const used = new Set(Object.values(good as Record<string, string>))
      const decoy = c.roles.find((r) => !used.has(r.id))!
      const [first] = Object.keys(good as Record<string, string>)
      return { ...(good as Record<string, string>), [first as string]: decoy.id }
    }
    case 'decision': {
      const bad = c.options.find((o) => !o.defensible) ?? c.options[0]!
      const crit = c.criteria.find((k) => !bad.strengths.includes(k.id)) ?? c.criteria[0]!
      return { optionId: bad.id, criterionId: crit.id }
    }
  }
}

test.describe('Memory Challenge : un défi par type, restauration seulement après réussite', () => {
  for (const id of PRIMARY_BY_TYPE) {
    const c = challenge(id)
    test(`${c.type} (${c.archiveId}) : lecture libre, mauvaise réponse, nouvel essai, réussite, restauration`, async ({ page }) => {
      const archive = getArchive(c.archiveId)!
      await open(page, c.archiveId)

      // Le contenu éducatif n'est jamais verrouillé : tout est lisible avant le défi.
      await expect(page.getByText(archive.problem, { exact: true }).first()).toBeVisible()
      await expect(page.getByText(archive.impact, { exact: true }).first()).toBeVisible()
      await expect(page.getByText(`${TOTAL_ARCHIVES} fragments restaurés`)).toHaveCount(0)
      expect(await restoredIds(page)).toEqual([])

      const box = root(page, c)
      await expect(box).toBeVisible()
      await expect(box).toHaveAttribute('data-mode', 'primary')
      await expect(box).toHaveAttribute('data-challenge-type', c.type)

      // Valider reste focusable mais inactif tant que la réponse est incomplète (le fil du temps part d'un ordre complet).
      const validate = box.getByTestId('challenge-validate')
      if (c.type !== 'timeline') {
        await expect(validate).toHaveAttribute('aria-disabled', 'true')
        await validate.click({ force: true }) // aria-disabled : Playwright le juge inactif, un visiteur peut pourtant cliquer
        await expect(box.getByTestId('challenge-result')).toHaveAttribute('data-correct', 'false')
        await expect(box.getByTestId('challenge-result')).toContainText(/avant de valider/)
        expect(await restoredIds(page)).toEqual([])
      }

      // Mauvaise réponse : explication constructive, indice, aucune restauration, nouvel essai possible.
      await fillChallenge(page, c, wrongAnswer(c))
      await expect(validate).not.toHaveAttribute('aria-disabled', 'true')
      await validate.click()
      const result = box.getByTestId('challenge-result')
      await expect(result).toHaveAttribute('data-correct', 'false')
      await expect(result).toBeFocused()
      await expect(result).toContainText('sans pénalité')
      await expect(box.getByTestId('challenge-hint')).toContainText(c.hint)
      await expect(box).toHaveAttribute('data-outcome', 'open')
      expect(await restoredIds(page)).toEqual([])

      // Nouvel essai (illimité) : la bonne réponse restaure.
      await fillChallenge(page, c)
      await validate.click()
      await expect(result).toHaveAttribute('data-correct', 'true')
      await expect(box).toHaveAttribute('data-outcome', 'solved')
      await expect(result).toBeFocused()
      await expect(page.getByText(`1/${TOTAL_ARCHIVES} fragments restaurés`)).toBeVisible({ timeout: 10_000 })
      await expect.poll(() => restoredIds(page)).toEqual([c.archiveId])

      // La restauration est unique et persistante ; le défi disparaît au rechargement, la lecture reste libre.
      await page.reload()
      await expect(page.getByText(`1/${TOTAL_ARCHIVES} fragments restaurés`)).toBeVisible()
      await expect(page.locator('[data-mode="primary"]')).toHaveCount(0)
      expect(await restoredIds(page)).toEqual([c.archiveId])
    })
  }

  test('résolution directe sans erreur (défi résolu une seule fois, restauration unique)', async ({ page }) => {
    const c = challenge('vaccins-arnm--fragments')
    await open(page, c.archiveId)
    await solveChallenge(page, c)
    await expect(page.getByTestId('challenge-restored-note')).toBeVisible()
    await expect.poll(() => restoredIds(page)).toEqual([c.archiveId])
    // Contrôles verrouillés après la réussite : aucun second envoi possible.
    await expect(page.getByTestId('challenge-validate')).toHaveCount(0)
  })

  test('décision : après la réussite, les compromis de toutes les options sont affichés', async ({ page }) => {
    const c = challenge('canopee-sahelienne--decision')
    if (c.type !== 'decision') throw new Error('type inattendu')
    await open(page, c.archiveId)
    await solveChallenge(page, c)
    const list = page.getByRole('list', { name: 'Compromis de chaque option' })
    await expect(list.getByRole('listitem')).toHaveCount(c.options.length)
    await expect(list).toContainText(/Se défend/)
  })

  test('chemin « Voir la réponse et restaurer » : solution, explication, restauration, jamais bloqué', async ({ page }) => {
    const c = challenge('m-pesa--timeline')
    if (c.type !== 'timeline') throw new Error('type inattendu')
    await open(page, c.archiveId)
    const box = root(page, c)
    // Le visiteur est informé que ce chemin existe, dès l'ouverture.
    await expect(box.getByTestId('challenge-info')).toContainText('voir la réponse et restaurer')
    expect(await restoredIds(page)).toEqual([])
    await box.getByRole('button', { name: 'Voir la réponse et restaurer' }).click()
    const result = box.getByTestId('challenge-result')
    await expect(box).toHaveAttribute('data-outcome', 'revealed')
    await expect(result).toContainText('Réponse affichée')
    await expect(result).toContainText(c.explanation)
    await expect(result).toBeFocused()
    // La solution est affichée dans les contrôles (années dévoilées).
    for (const e of c.events) await expect(box).toContainText(String(e.year))
    await expect(page.getByText(`1/${TOTAL_ARCHIVES} fragments restaurés`)).toBeVisible({ timeout: 10_000 })
    await expect.poll(() => restoredIds(page)).toEqual([c.archiveId])
  })

  test('après 3 essais manqués, le chemin de la solution est mis en avant ; aucune pénalité', async ({ page }) => {
    const c = challenge('hydrogene-nouakchott--decision')
    await open(page, c.archiveId)
    const box = root(page, c)
    await fillChallenge(page, c, wrongAnswer(c))
    for (let i = 0; i < 3; i++) await box.getByTestId('challenge-validate').click()
    await expect(box.getByTestId('challenge-info')).toContainText('Plusieurs essais déjà')
    await expect(box.getByTestId('challenge-info')).toContainText('voir la réponse et restaurer l’archive')
    expect(await restoredIds(page)).toEqual([])
    // Rien n'est verrouillé : un quatrième essai juste fonctionne.
    await fillChallenge(page, c)
    await box.getByTestId('challenge-validate').click()
    await expect(box).toHaveAttribute('data-outcome', 'solved')
    await expect.poll(() => restoredIds(page)).toEqual([c.archiveId])
  })

  test('défi bonus facultatif : jamais de restauration, solution possible', async ({ page }) => {
    const primary = getPrimaryChallenge('ignition-fusion')!
    const bonus = challenge('ignition-fusion--fact-or-fiction')
    expect(CHALLENGES.filter((x) => x.archiveId === 'ignition-fusion').length).toBeGreaterThanOrEqual(2)
    expect(primary.id).not.toBe(bonus.id)
    await open(page, 'ignition-fusion')
    await page.getByTestId('bonus-toggle-fact-or-fiction').click()
    const box = root(page, bonus)
    await expect(box).toHaveAttribute('data-mode', 'bonus')
    await solveChallenge(page, bonus)
    await expect(box.getByTestId('challenge-result')).toContainText('Défi bonus relevé')
    expect(await restoredIds(page)).toEqual([])
    await expect(page.getByText(`1/${TOTAL_ARCHIVES} fragments restaurés`)).toHaveCount(0)
    // Le défi principal reste à relever, la restauration est intacte.
    await expect(root(page, primary)).toHaveAttribute('data-outcome', 'open')
  })
})

test.describe('Memory Challenge : présentation par famille', () => {
  test('scanner de réalité : un fragment à la fois, repères de progression, verdict natif conservé', async ({ page }) => {
    const c = challenge('cadre-kunming-montreal--fact-or-fiction')
    if (c.type !== 'fact-or-fiction') throw new Error('type inattendu')
    await open(page, c.archiveId)
    const box = root(page, c)
    await expect(box.getByRole('radiogroup')).toHaveCount(1)
    await expect(box.getByRole('radiogroup', { name: c.statements[0]!.text, exact: true })).toBeVisible()
    await expect(box.getByTestId('fof-prev')).toHaveAttribute('aria-disabled', 'true')
    await fillChallenge(page, c)
    // Chaque repère dit son état (texte accessible, pas seulement une icône).
    await expect(box.getByTestId(`fof-step-${c.statements[0]!.id}`)).toHaveAccessibleName(/Fragment 1 sur \d+, classé comme/)
    await expect(box.getByTestId('challenge-progress')).toContainText(`${c.statements.length}/${c.statements.length} renseignés`)
  })

  test('fil du temps : le fil se reconnecte seulement entre jalons validés', async ({ page }) => {
    const c = challenge('m-pesa--timeline')
    if (c.type !== 'timeline') throw new Error('type inattendu')
    await open(page, c.archiveId)
    const box = root(page, c)
    const links = c.events.length - 1
    await expect(box.getByTestId('tl-thread-status')).toContainText(`0/${links} liens reconnectés`)
    await expect(box.locator('[data-link="unknown"]')).toHaveCount(links)
    await box.getByTestId('challenge-validate').click() // ordre de départ : jamais la solution
    await expect(box.getByTestId('challenge-result')).toHaveAttribute('data-correct', 'false')
    await expect(box.locator('[data-link="unknown"]')).toHaveCount(0)
    await expect(box.locator('[data-link="broken"], [data-link="lit"]')).toHaveCount(links)
    await fillChallenge(page, c)
    await box.getByTestId('challenge-validate').click()
    await expect(box).toHaveAttribute('data-outcome', 'solved')
    await expect(box.locator('[data-link="lit"]')).toHaveCount(links)
    await expect(box.getByTestId('tl-thread-status')).toContainText(`${links}/${links} liens reconnectés`)
  })

  test('découverte d’innovation : le schéma trace un lien par association, le select natif reste le contrôle', async ({ page }) => {
    const c = challenge('ignition-fusion--innovation')
    if (c.type !== 'innovation') throw new Error('type inattendu')
    await open(page, c.archiveId)
    const box = root(page, c)
    await expect(box.locator('[data-link]')).toHaveCount(0)
    await fillChallenge(page, c)
    await expect(box.locator('[data-link]')).toHaveCount(c.components.length)
    await expect(box.getByTestId('innovation-links')).toContainText(`${c.components.length}/${c.components.length} liens`)
    await box.getByTestId('challenge-validate').click()
    await expect(box.locator('[data-link-state="ok"]')).toHaveCount(c.components.length)
  })

  test('conseil du futur : contexte du dossier, conséquence examinée, aucune réponse unique suggérée', async ({ page }) => {
    const c = challenge('canopee-sahelienne--decision')
    if (c.type !== 'decision') throw new Error('type inattendu')
    await open(page, c.archiveId)
    const box = root(page, c)
    await expect(box.getByTestId('decision-context')).toContainText(c.prompt)
    await expect(box).toContainText(/pas une réponse unique/)
    await expect(box).not.toContainText(/bonne réponse/i)
    await fillChallenge(page, c)
    await expect(box.getByTestId('decision-recap')).toContainText('Tu soutiens')
    await box.getByTestId('challenge-validate').click()
    await expect(box.locator('[data-testid^="decision-consequence-"]')).toHaveCount(1)
  })

  test('fragments de mémoire : archive lacunaire dont le compteur de lacunes progresse', async ({ page }) => {
    const c = challenge('vaccins-arnm--fragments')
    if (c.type !== 'fragments') throw new Error('type inattendu')
    const blanks = Object.keys(c.solution).length
    await open(page, c.archiveId)
    const box = root(page, c)
    await expect(box).toContainText(`0/${blanks} lacunes comblées`)
    await fillChallenge(page, c)
    await expect(box).toContainText(`${blanks}/${blanks} lacunes comblées`)
  })
})

test.describe('Memory Challenge : animation de restauration', () => {
  test('un seul déclenchement, courte, non bloquante, retirée à la fin', async ({ page }) => {
    const c = challenge('vaccins-arnm--fragments')
    await open(page, c.archiveId)
    const box = root(page, c)
    await solveChallenge(page, c)
    const flight = page.getByTestId('restoration-flight')
    await expect(flight).toHaveCount(1)
    await expect(box).toHaveAttribute('data-restoration', 'played')
    // Non bloquant : le sceau statique est déjà là et la suite de la visite est proposée pendant l'animation.
    await expect(box.getByTestId('archive-restoration-seal')).toBeVisible()
    await expect(page.getByRole('link', { name: /Voir mon passeport/ })).toBeVisible()
    await expect(flight).toHaveCount(0, { timeout: 6_000 })
    expect(await restoredIds(page)).toEqual([c.archiveId])
  })

  test.describe('mouvement réduit', () => {
    test.use({ reducedMotion: 'reduce' })
    test('équivalent statique immédiat, aucun élément animé', async ({ page }) => {
      const c = challenge('vaccins-arnm--fragments')
      await open(page, c.archiveId)
      const box = root(page, c)
      await solveChallenge(page, c)
      await expect(box.getByTestId('archive-restoration-seal')).toBeVisible()
      await expect(box).toHaveAttribute('data-restoration', 'static')
      await expect(page.getByTestId('restoration-flight')).toHaveCount(0)
      await expect(box.getByTestId('archive-restoration-signal')).toHaveCount(0)
    })
  })
})

test.describe('Memory Challenge : mouvement réduit', () => {
  test.use({ reducedMotion: 'reduce' })

  test('réussite : restauration immédiate, aucune animation bloquante', async ({ page }) => {
    const c = challenge('crispr--innovation')
    await open(page, c.archiveId)
    await solveChallenge(page, c)
    await expect.poll(() => restoredIds(page)).toEqual([c.archiveId])
    const anim = await root(page, c).getByTestId('challenge-result').evaluate((e) => getComputedStyle(e).animationDuration)
    expect(parseFloat(anim)).toBeLessThan(0.01)
  })
})

test.describe('Memory Challenge : clavier et sémantique ARIA (sans lecteur d’écran réel)', () => {
  test('fait ou fiction au clavier seul, focus sur le résultat, une seule région aria-live', async ({ page, browserName }, info) => {
    test.skip(info.project.name === 'mobile', 'parcours clavier : projet desktop')
    expect(browserName).toBeTruthy()
    const c = challenge('cadre-kunming-montreal--fact-or-fiction')
    if (c.type !== 'fact-or-fiction') throw new Error('type inattendu')
    await open(page, c.archiveId)
    const box = root(page, c)
    await expect(box.locator('[aria-live]')).toHaveCount(1)
    await expect(box.locator('[aria-live]')).toHaveAttribute('aria-live', 'polite')

    // Chaque affirmation est un groupe nommé de boutons radio natifs ; la flèche et Espace suffisent.
    // Un seul fragment est affiché à la fois ; les repères numérotés (boutons) et « Fragment suivant » naviguent.
    await expect(box.getByRole('radiogroup')).toHaveCount(1)
    for (const [i, s] of c.statements.entries()) {
      if (i > 0) {
        await box.getByTestId('fof-next').focus()
        await page.keyboard.press('Enter')
        await expect(box.getByText(`Fragment temporel ${i + 1} sur ${c.statements.length}`)).toBeFocused()
      }
      const group = box.getByRole('radiogroup', { name: s.text, exact: true })
      await expect(group).toBeVisible()
      const want = s.verdict === 'fait' ? 'Fait sourcé' : 'Fiction du musée'
      await group.getByRole('radio', { name: want }).focus()
      await page.keyboard.press('Space')
      await expect(group.getByRole('radio', { name: want })).toBeChecked()
    }
    const validate = box.getByTestId('challenge-validate')
    await validate.focus()
    await page.keyboard.press('Enter')
    await expect(box.getByTestId('challenge-result')).toBeFocused()
    await expect(box).toHaveAttribute('data-outcome', 'solved')
    await expect.poll(() => restoredIds(page)).toEqual([c.archiveId])
  })

  test('fil du temps : Monter / Descendre au clavier, le focus suit le jalon, aucune dépendance au glisser', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'parcours clavier : projet desktop')
    const c = challenge('accord-de-paris--timeline')
    if (c.type !== 'timeline') throw new Error('type inattendu')
    await open(page, c.archiveId)
    const box = root(page, c)
    const items = box.locator('[data-testid^="tl-item-"]')
    const order = () => items.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.replace('tl-item-', '')))
    const before = await order()
    const first = c.events.find((e) => e.id === before[1])!
    const down = box.getByRole('button', { name: `Descendre : ${first.text}`, exact: true })
    await down.focus()
    await page.keyboard.press('Enter')
    const after = await order()
    expect(after[2]).toBe(first.id)
    // Le jalon est maintenant en dernière position : Descendre est inactif, le focus bascule sur Monter.
    await expect(down).toHaveAttribute('aria-disabled', 'true')
    await expect(box.getByRole('button', { name: `Monter : ${first.text}`, exact: true })).toBeFocused()
    // Aux extrémités, les boutons restent focusables mais inactifs.
    const lastUp = box.getByRole('button', { name: `Monter : ${challengeTextAt(c, after[0] as string)}`, exact: true })
    await expect(lastUp).toHaveAttribute('aria-disabled', 'true')
    await expect(box.locator('[draggable="true"]')).toHaveCount(0)
  })

  test('toutes les actions sont des contrôles natifs nommés ; cibles ≥ 44 px', async ({ page }) => {
    for (const id of PRIMARY_BY_TYPE) {
      const c = challenge(id)
      await open(page, c.archiveId)
      const box = root(page, c)
      await expect(box).toBeVisible()
      const small = await box
        .locator('button, input[type="radio"], select, label:has(input)')
        .evaluateAll((els) =>
          els
            .map((e) => ({ r: e.getBoundingClientRect(), tag: e.tagName, text: (e.textContent ?? '').slice(0, 40), type: (e as HTMLInputElement).type }))
            .filter((x) => x.r.width > 0 && x.type !== 'radio' && (x.r.height < 43.5 || x.r.width < 43.5))
            .map((x) => `${x.tag} ${x.text} ${Math.round(x.r.width)}x${Math.round(x.r.height)}`),
        )
      expect(small, `${id}`).toEqual([])
      const nameless = await box.locator('button').evaluateAll((els) => els.filter((e) => !(e.getAttribute('aria-label') || (e.textContent ?? '').trim())).length)
      expect(nameless, `${id} boutons sans nom`).toBe(0)
    }
  })
})

test.describe('Memory Challenge : 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } })

  for (const id of PRIMARY_BY_TYPE) {
    test(`sans débordement horizontal : ${id}`, async ({ page }) => {
      const c = challenge(id)
      await open(page, c.archiveId)
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      await expect(root(page, c)).toBeVisible()
      expect(await overflow()).toBeLessThanOrEqual(0)
      // Après une réponse fausse (résultat, indice et retours affichés), toujours sans débordement.
      await fillChallenge(page, c, wrongAnswer(c))
      await root(page, c).getByTestId('challenge-validate').click()
      await expect(root(page, c).getByTestId('challenge-result')).toBeVisible()
      expect(await overflow()).toBeLessThanOrEqual(0)
      // Et après la réussite.
      await fillChallenge(page, c)
      await root(page, c).getByTestId('challenge-validate').click()
      await expect(root(page, c)).toHaveAttribute('data-outcome', 'solved')
      expect(await overflow()).toBeLessThanOrEqual(0)
    })
  }
})

test.describe('Memory Challenge : axe', () => {
  for (const id of PRIMARY_BY_TYPE) {
    test(`aucune violation critique ou sérieuse : ${id} (ouvert, après erreur, après réussite)`, async ({ page }) => {
      const c = challenge(id)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await open(page, c.archiveId)
      await expect(root(page, c)).toBeVisible()
      const scan = async (label: string) => {
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
        const blocking = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
        expect(
          blocking.map((v) => `${label} ${v.id} (${v.impact}) : ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`),
        ).toEqual([])
      }
      await scan('ouvert')
      await fillChallenge(page, c, wrongAnswer(c))
      await root(page, c).getByTestId('challenge-validate').click()
      await expect(root(page, c).getByTestId('challenge-result')).toBeVisible()
      await scan('erreur')
      await fillChallenge(page, c)
      await root(page, c).getByTestId('challenge-validate').click()
      await expect(root(page, c)).toHaveAttribute('data-outcome', 'solved')
      await scan('réussite')
    })
  }
})

function challengeTextAt(c: Challenge, id: string): string {
  if (c.type !== 'timeline') throw new Error('type inattendu')
  return c.events.find((e) => e.id === id)!.text
}
