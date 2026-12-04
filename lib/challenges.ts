/**
 * Memory Challenge : moteur pur des défis de restauration (CHR-16, docs/03 et docs/12).
 *
 * Propriétés garanties : module pur et déterministe (ni React, ni horloge, ni Math.random, ni stockage),
 * défi et réponse jamais modifiés, mêmes entrées => mêmes sorties, aucune exception quelle que soit la
 * réponse reçue, essais illimités et sans pénalité (aucun état interne : un échec ne change rien au suivant).
 *
 * Le contenu des défis vit dans `lib/challenge-data.ts`. Ce module ne dépend d'aucune donnée du musée.
 *
 * Cinq types de défis, volontairement différents :
 *  - `fact-or-fiction` : classer des affirmations comme fait sourcé ou fiction du musée ;
 *  - `fragments`       : replacer des fragments dans les trous du récit d'une archive ;
 *  - `timeline`        : ordonner des jalons du plus ancien au plus lointain ;
 *  - `innovation`      : relier chaque composant d'une innovation à son rôle ;
 *  - `decision`        : choisir et justifier une décision responsable (plusieurs réponses défendables).
 *
 * Pour l'interface : voir `evaluate`, `isAnswerComplete`, `emptyAnswer`, `presentationOrder`,
 * `correctAnswer` et `CHALLENGE_TYPE_LABELS`.
 */

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export const CHALLENGE_TYPES = ['fact-or-fiction', 'fragments', 'timeline', 'innovation', 'decision'] as const
export type ChallengeType = (typeof CHALLENGE_TYPES)[number]

/** Libellés français pour l'interface : nom du défi et consigne courte (lisible par un lecteur d'écran). */
export const CHALLENGE_TYPE_LABELS: Readonly<Record<ChallengeType, { label: string; instruction: string }>> = {
  'fact-or-fiction': {
    label: 'Scanner de réalité',
    instruction: 'Analyse chaque fragment temporel, puis classe-le comme fait sourcé ou fiction du musée.',
  },
  fragments: {
    label: 'Fragments de mémoire',
    instruction: 'Place un fragment dans chaque trou du récit.',
  },
  timeline: {
    label: 'Reconstruction temporelle',
    instruction: 'Reconnecte les mémoires dans l’ordre, du plus ancien au plus lointain.',
  },
  innovation: {
    label: 'Découverte d’innovation',
    instruction: 'Révèle le mécanisme en reliant chaque élément à son rôle.',
  },
  decision: {
    label: 'Conseil du futur',
    instruction: 'Examine le contexte, choisis une option et la valeur qui la justifie. Plusieurs choix peuvent se défendre.',
  },
}

/** Verdict d'une affirmation : fait sourcé ou fiction du musée. */
export type Verdict = 'fait' | 'fiction'

/** Élément présentable : identifiant stable (jamais l'index) et texte. */
export type Choice = { readonly id: string; readonly text: string }

type ChallengeBase = {
  /** Identifiant stable : `<archiveId>--<type>`. */
  readonly id: string
  /** Archive que le défi permet de restaurer. */
  readonly archiveId: string
  /** Archives dont les faits sont utilisés (contient toujours `archiveId`). Sert à vérifier l'absence de fait nouveau. */
  readonly sourceArchiveIds: readonly string[]
  /** Énoncé court, voix du musée. Pour une archive de fiction, il le dit explicitement. */
  readonly prompt: string
  /** Indice affiché sur demande ou après un essai manqué. */
  readonly hint: string
  /** Explication constructive affichée après une réussite : distingue fait et fiction. */
  readonly explanation: string
}

export type FactStatement = Choice & {
  readonly verdict: Verdict
  /** Explication propre à l'affirmation (fait sourcé ou fiction du musée). */
  readonly explanation: string
}

export type FactOrFictionChallenge = ChallengeBase & {
  readonly type: 'fact-or-fiction'
  readonly statements: readonly FactStatement[]
}

export type FragmentSegment =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'blank'; readonly id: string }

export type FragmentsChallenge = ChallengeBase & {
  readonly type: 'fragments'
  /** Récit à trous, dans l'ordre de lecture. */
  readonly segments: readonly FragmentSegment[]
  /** Fragments proposés, leurres compris. */
  readonly fragments: readonly Choice[]
  /** Identifiant du trou -> identifiant du fragment attendu. */
  readonly solution: Readonly<Record<string, string>>
}

export type TimelineEvent = Choice & {
  /** Année de l'archive. Solution : ne pas l'afficher avant la réussite. */
  readonly year: number
  readonly status: 'historique' | 'fiction'
  /** Archive correspondante. */
  readonly ref: string
}

export type TimelineChallenge = ChallengeBase & {
  readonly type: 'timeline'
  readonly events: readonly TimelineEvent[]
}

export type InnovationChallenge = ChallengeBase & {
  readonly type: 'innovation'
  readonly components: readonly Choice[]
  /** Rôles proposés, leurres compris. */
  readonly roles: readonly Choice[]
  /** Identifiant du composant -> identifiant du rôle attendu. */
  readonly solution: Readonly<Record<string, string>>
}

export type DecisionOption = Choice & {
  /** Option défendable : peut être choisie si elle est justifiée par l'une de ses forces. */
  readonly defensible: boolean
  /** Critères (identifiants de `criteria`) que cette option sert réellement. Vide si non défendable. */
  readonly strengths: readonly string[]
  /** Ce que l'on gagne et ce que l'on risque (option défendable), ou pourquoi elle pose problème. */
  readonly tradeoff: string
}

export type DecisionChallenge = ChallengeBase & {
  readonly type: 'decision'
  readonly criteria: readonly Choice[]
  readonly options: readonly DecisionOption[]
}

export type Challenge =
  | FactOrFictionChallenge
  | FragmentsChallenge
  | TimelineChallenge
  | InnovationChallenge
  | DecisionChallenge

/** Fait ou fiction : identifiant d'affirmation -> verdict choisi. */
export type FactOrFictionAnswer = Record<string, Verdict>
/** Fragments : identifiant de trou -> identifiant de fragment. */
export type FragmentsAnswer = Record<string, string>
/** Fil du temps : identifiants des jalons, du plus ancien au plus lointain. */
export type TimelineAnswer = string[]
/** Innovation : identifiant de composant -> identifiant de rôle. */
export type InnovationAnswer = Record<string, string>
/** Décision : option choisie et critère qui la justifie. */
export type DecisionAnswer = { optionId: string; criterionId: string }

export type ChallengeAnswer =
  | FactOrFictionAnswer
  | FragmentsAnswer
  | TimelineAnswer
  | InnovationAnswer
  | DecisionAnswer

export type ItemFeedback = { readonly ok: boolean; readonly message?: string }

export type TradeoffNote = {
  readonly optionId: string
  readonly defensible: boolean
  readonly text: string
}

export type EvaluationResult = {
  /** Vrai seulement si la réponse est complète et juste : déclenche la restauration. */
  readonly correct: boolean
  /** Faux si la réponse est incomplète ou illisible (rien n'a été évalué). */
  readonly valid: boolean
  /** Texte constructif, toujours non vide, à annoncer via aria-live polite. */
  readonly explanation: string
  /** Présent quand `correct` est faux. */
  readonly hint?: string
  /** Éléments bien ou mal placés (identifiants du défi), jamais l'index. */
  readonly items?: Readonly<Record<string, ItemFeedback>>
  /** Nombre d'éléments justes sur le total (pour un message du type 2 sur 3). */
  readonly score: { readonly right: number; readonly total: number }
  /** Décision : compromis de chaque option, fournis après une réussite. */
  readonly tradeoffs?: readonly TradeoffNote[]
}

/* ------------------------------------------------------------------ */
/* Utilitaires internes                                                */
/* ------------------------------------------------------------------ */

function isRecord(v: unknown): v is Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false
  const proto = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}

const has = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k)

/** Accroche honnête selon le score : jamais « Presque » quand rien n'est juste. */
export function lead(right: number, total: number): string {
  if (right <= 0) return 'Pas encore'
  if (right >= total - 1) return 'Presque'
  return 'En bonne voie'
}

const plural = (n: number, word: string): string => (n > 1 ? `${word}s` : word)

type Mapping = { ok: true; map: Record<string, string> } | { ok: false; reason: 'shape' | 'missing' | 'duplicate' }

/** Lit une table identifiant -> identifiant : clés exactement attendues, valeurs autorisées, unicité facultative. */
function readMapping(
  answer: unknown,
  keys: readonly string[],
  allowed: ReadonlySet<string>,
  distinct: boolean,
): Mapping {
  if (!isRecord(answer)) return { ok: false, reason: 'shape' }
  const given = Object.keys(answer)
  if (given.some((k) => !keys.includes(k))) return { ok: false, reason: 'shape' }
  const map: Record<string, string> = {}
  for (const k of keys) {
    if (!has(answer, k)) return { ok: false, reason: 'missing' }
    const value = answer[k]
    if (typeof value !== 'string' || !allowed.has(value)) return { ok: false, reason: 'shape' }
    map[k] = value
  }
  if (distinct && new Set(Object.values(map)).size !== keys.length) return { ok: false, reason: 'duplicate' }
  return { ok: true, map }
}

function invalid(challenge: Challenge | null, explanation: string): EvaluationResult {
  return {
    correct: false,
    valid: false,
    explanation,
    ...(challenge ? { hint: challenge.hint } : {}),
    score: { right: 0, total: 0 },
  }
}

function retryNote(): string {
  return 'Les essais sont illimités et sans pénalité : réessaie quand tu veux.'
}

function result(
  challenge: Challenge,
  right: number,
  total: number,
  items: Record<string, ItemFeedback>,
  missText: string,
  extra: { tradeoffs?: readonly TradeoffNote[]; successText?: string } = {},
): EvaluationResult {
  const correct = right === total
  return {
    correct,
    valid: true,
    explanation: correct ? (extra.successText ?? challenge.explanation) : `${missText} ${retryNote()}`,
    ...(correct ? {} : { hint: challenge.hint }),
    items,
    score: { right, total },
    ...(correct && extra.tradeoffs ? { tradeoffs: extra.tradeoffs } : {}),
  }
}

/* ------------------------------------------------------------------ */
/* Évaluation par type                                                 */
/* ------------------------------------------------------------------ */

function evalFactOrFiction(c: FactOrFictionChallenge, answer: unknown): EvaluationResult {
  const ids = c.statements.map((s) => s.id)
  const read = readMapping(answer, ids, new Set<string>(['fait', 'fiction']), false)
  if (!read.ok) return invalid(c, 'Classe chaque affirmation, fait ou fiction, avant de valider.')
  const items: Record<string, ItemFeedback> = {}
  let right = 0
  for (const s of c.statements) {
    const ok = read.map[s.id] === s.verdict
    if (ok) right += 1
    items[s.id] = { ok, message: s.explanation }
  }
  const total = c.statements.length
  return result(
    c,
    right,
    total,
    items,
    `${lead(right, total)} : ${right} ${plural(right, 'affirmation')} sur ${total} ${right > 1 ? 'sont bien classées' : 'est bien classée'}. Relis les explications des affirmations à revoir.`,
  )
}

function evalFragments(c: FragmentsChallenge, answer: unknown): EvaluationResult {
  const blanks = Object.keys(c.solution)
  const read = readMapping(answer, blanks, new Set(c.fragments.map((f) => f.id)), true)
  if (!read.ok) {
    return invalid(
      c,
      read.reason === 'duplicate'
        ? 'Chaque fragment ne peut être utilisé qu’une seule fois. Change l’un des deux avant de valider.'
        : 'Remplis chaque trou du récit avec un fragment avant de valider.',
    )
  }
  const items: Record<string, ItemFeedback> = {}
  let right = 0
  for (const b of blanks) {
    const ok = read.map[b] === c.solution[b]
    if (ok) right += 1
    items[b] = { ok }
  }
  const total = blanks.length
  return result(
    c,
    right,
    total,
    items,
    `${lead(right, total)} : ${right} ${plural(right, 'trou')} sur ${total} ${right > 1 ? 'sont bien remplis' : 'est bien rempli'}. Relis le récit à voix haute : chaque fragment doit raconter la même histoire.`,
  )
}

function evalTimeline(c: TimelineChallenge, answer: unknown): EvaluationResult {
  const ids = c.events.map((e) => e.id)
  if (
    !Array.isArray(answer) ||
    answer.length !== ids.length ||
    answer.some((x) => typeof x !== 'string' || !ids.includes(x)) ||
    new Set(answer as string[]).size !== ids.length
  ) {
    return invalid(c, 'Place tous les jalons, chacun une seule fois, avant de valider.')
  }
  const yearOf = (id: string): number => c.events.find((e) => e.id === id)?.year ?? Number.NaN
  const expected = c.events.map((e) => e.year).sort((a, b) => a - b)
  const given = answer as string[]
  const items: Record<string, ItemFeedback> = {}
  let right = 0
  given.forEach((id, i) => {
    const ok = yearOf(id) === expected[i]
    if (ok) right += 1
    items[id] = { ok }
  })
  const total = ids.length
  return result(
    c,
    right,
    total,
    items,
    `${lead(right, total)} : ${right} ${plural(right, 'jalon')} sur ${total} ${right > 1 ? 'sont à la bonne place' : 'est à la bonne place'}. Cherche d’abord le jalon le plus ancien, puis celui qui vient juste après.`,
  )
}

function evalInnovation(c: InnovationChallenge, answer: unknown): EvaluationResult {
  const comps = c.components.map((x) => x.id)
  const read = readMapping(answer, comps, new Set(c.roles.map((r) => r.id)), true)
  if (!read.ok) {
    return invalid(
      c,
      read.reason === 'duplicate'
        ? 'Chaque rôle ne peut être relié qu’à un seul élément. Change l’une des associations avant de valider.'
        : 'Relie chaque élément à un rôle avant de valider.',
    )
  }
  const items: Record<string, ItemFeedback> = {}
  let right = 0
  for (const id of comps) {
    const ok = read.map[id] === c.solution[id]
    if (ok) right += 1
    items[id] = { ok }
  }
  const total = comps.length
  return result(
    c,
    right,
    total,
    items,
    `${lead(right, total)} : ${right} ${plural(right, 'association')} sur ${total} ${right > 1 ? 'sont justes' : 'est juste'}. Relis la fiche de l’exposition : le mécanisme y est décrit étape par étape.`,
  )
}

function evalDecision(c: DecisionChallenge, answer: unknown): EvaluationResult {
  if (!isRecord(answer)) return invalid(c, 'Choisis une option et la valeur qui la justifie avant de valider.')
  const keys = Object.keys(answer)
  if (keys.length !== 2 || !has(answer, 'optionId') || !has(answer, 'criterionId')) {
    return invalid(c, 'Choisis une option et la valeur qui la justifie avant de valider.')
  }
  const { optionId, criterionId } = answer
  const option = typeof optionId === 'string' ? c.options.find((o) => o.id === optionId) : undefined
  const criterion = typeof criterionId === 'string' ? c.criteria.find((k) => k.id === criterionId) : undefined
  if (!option || !criterion) {
    return invalid(c, 'Choisis une option et la valeur qui la justifie avant de valider.')
  }
  const tradeoffs: TradeoffNote[] = c.options.map((o) => ({ optionId: o.id, defensible: o.defensible, text: o.tradeoff }))
  const items: Record<string, ItemFeedback> = {}
  if (!option.defensible) {
    items[option.id] = { ok: false, message: option.tradeoff }
    return result(
      c,
      0,
      1,
      items,
      `Ce choix pose un problème : ${option.tradeoff} D’autres options se défendent, chacune avec ses compromis.`,
    )
  }
  if (!option.strengths.includes(criterion.id)) {
    items[option.id] = { ok: false, message: option.tradeoff }
    return result(
      c,
      0,
      1,
      items,
      `Ton choix se défend, mais la valeur retenue (${criterion.text}) n’est pas ce qu’il sert le mieux. Voici son compromis : ${option.tradeoff} Cherche la valeur qui explique vraiment ton choix.`,
    )
  }
  items[option.id] = { ok: true, message: option.tradeoff }
  const others = c.options.filter((o) => o.defensible && o.id !== option.id).length
  const successText =
    `${c.explanation} Ton choix, avec ses compromis : ${option.tradeoff}` +
    (others > 0 ? ` ${others > 1 ? 'D’autres options se défendent aussi' : 'Une autre option se défend aussi'} : le détail des compromis est donné ci-dessous.` : '')
  return result(c, 1, 1, items, '', { tradeoffs, successText })
}

/* ------------------------------------------------------------------ */
/* API publique : évaluation                                           */
/* ------------------------------------------------------------------ */

/**
 * Évalue une réponse. Pure, déterministe, sans exception : une réponse illisible ou incomplète donne
 * `{ correct: false, valid: false }` avec une consigne. Aucune limite d'essais, aucune pénalité.
 */
export function evaluate(challenge: Challenge, answer: unknown): EvaluationResult {
  try {
    switch (challenge?.type) {
      case 'fact-or-fiction':
        return evalFactOrFiction(challenge, answer)
      case 'fragments':
        return evalFragments(challenge, answer)
      case 'timeline':
        return evalTimeline(challenge, answer)
      case 'innovation':
        return evalInnovation(challenge, answer)
      case 'decision':
        return evalDecision(challenge, answer)
      default:
        return invalid(null, 'Ce défi est introuvable. Retourne à l’exposition pour en choisir un autre.')
    }
  } catch {
    return invalid(
      challenge && typeof challenge === 'object' ? challenge : null,
      'Cette réponse n’a pas pu être lue. Reprends ta sélection et réessaie.',
    )
  }
}

/** Vrai si la réponse est complète et juste : condition de restauration de l'archive. */
export function isChallengeSolved(challenge: Challenge, answer: unknown): boolean {
  return evaluate(challenge, answer).correct
}

/** Vrai si la réponse est complète et lisible (active le bouton Valider) ; ne dit rien de sa justesse. */
export function isAnswerComplete(challenge: Challenge, answer: unknown): boolean {
  return evaluate(challenge, answer).valid
}

/** Réponse de départ vide, du bon type, pour initialiser l'état de l'interface. */
export function emptyAnswer(challenge: Challenge): ChallengeAnswer {
  switch (challenge.type) {
    case 'timeline':
      return []
    case 'decision':
      return { optionId: '', criterionId: '' }
    default:
      return {}
  }
}

/** Une réponse juste (déterministe). Sert aux tests et à l'affichage de la solution après réussite. */
export function correctAnswer(challenge: Challenge): ChallengeAnswer {
  switch (challenge.type) {
    case 'fact-or-fiction':
      return Object.fromEntries(challenge.statements.map((s) => [s.id, s.verdict])) as FactOrFictionAnswer
    case 'fragments':
    case 'innovation':
      return { ...challenge.solution }
    case 'timeline':
      return challenge.events
        .map((e, i) => ({ e, i }))
        .sort((a, b) => a.e.year - b.e.year || a.i - b.i)
        .map(({ e }) => e.id)
    case 'decision': {
      const option = challenge.options.find((o) => o.defensible && o.strengths.length > 0) ?? challenge.options[0]
      return { optionId: option?.id ?? '', criterionId: option?.strengths[0] ?? '' }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Ordre de présentation stable                                        */
/* ------------------------------------------------------------------ */

/** Mélange déterministe (Fisher-Yates, graine fournie par l'appelant). Ne modifie pas le tableau reçu. */
export function seededShuffle<T>(items: readonly T[], seed: string | number): T[] {
  let h = 2166136261
  for (const ch of String(seed)) {
    h ^= ch.codePointAt(0) ?? 0
    h = Math.imul(h, 16777619)
  }
  let state = h >>> 0
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out = items.slice()
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1))
    const tmp = out[i] as T
    out[i] = out[j] as T
    out[j] = tmp
  }
  return out
}

/**
 * Ordre d'affichage des éléments, par groupe. Sans graine : ordre déclaré dans les données (stable,
 * jamais l'ordre de la solution). Avec graine : mélange déterministe fourni par l'appelant.
 * Groupes : `statements` | `fragments` | `events` | `components` et `roles` | `options` et `criteria`.
 */
export function presentationOrder(challenge: Challenge, seed?: string | number): Record<string, string[]> {
  const order = (items: readonly Choice[], group: string): string[] => {
    const ids = items.map((x) => x.id)
    return seed === undefined ? ids : seededShuffle(ids, `${challenge.id}:${group}:${seed}`)
  }
  switch (challenge.type) {
    case 'fact-or-fiction':
      return { statements: order(challenge.statements, 'statements') }
    case 'fragments':
      return { fragments: order(challenge.fragments, 'fragments') }
    case 'timeline':
      return { events: order(challenge.events, 'events') }
    case 'innovation':
      return { components: order(challenge.components, 'components'), roles: order(challenge.roles, 'roles') }
    case 'decision':
      return { options: order(challenge.options, 'options'), criteria: order(challenge.criteria, 'criteria') }
  }
}

/* ------------------------------------------------------------------ */
/* Aides sur une liste de défis                                        */
/* ------------------------------------------------------------------ */

/** Défis d'une archive, dans l'ordre de la liste. */
export function challengesForArchive(challenges: readonly Challenge[], archiveId: string): Challenge[] {
  return challenges.filter((c) => c.archiveId === archiveId)
}

/** Défi principal d'une archive : le premier de la liste, ou `undefined`. */
export function primaryChallenge(challenges: readonly Challenge[], archiveId: string): Challenge | undefined {
  return challenges.find((c) => c.archiveId === archiveId)
}

/** Identifiants d'archives sans aucun défi. Vide = couverture complète (CHR-16). */
export function archivesWithoutChallenge(challenges: readonly Challenge[], archiveIds: readonly string[]): string[] {
  const covered = new Set(challenges.map((c) => c.archiveId))
  return archiveIds.filter((id) => !covered.has(id))
}

/** Nombre de défis par type. */
export function countByType(challenges: readonly Challenge[]): Record<ChallengeType, number> {
  const counts: Record<ChallengeType, number> = {
    'fact-or-fiction': 0,
    fragments: 0,
    timeline: 0,
    innovation: 0,
    decision: 0,
  }
  for (const c of challenges) counts[c.type] += 1
  return counts
}
