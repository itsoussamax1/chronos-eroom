/**
 * Future Engine : moteur de simulation du Future Lab (CHR-06, docs/08).
 *
 * AVERTISSEMENT : FICTION ET MODELE PEDAGOGIQUE. Les coefficients ci-dessous sont des hypotheses
 * volontairement simplifiees pour illustrer des arbitrages. Ils ne proviennent d'aucune donnee
 * scientifique et ne constituent en aucun cas une prediction du futur.
 *
 * Proprietes garanties : module pur et deterministe (aucun alea, aucune horloge, aucun acces
 * reseau ni React), entree jamais modifiee, memes entrees => memes sorties, chaque indicateur
 * borne a 0-100, AUCUN score global unique (le resultat se lit indicateur par indicateur).
 */

/** Version du modele. A incrementer a chaque changement de coefficient, de seuil ou de texte. */
export const ENGINE_VERSION = '1.0.0'

/** Budget global : la somme des allocations vaut exactement ce nombre pour etre valide. */
export const BUDGET = 100

export const LEVER_KEYS = ['sante', 'education', 'energie', 'eau', 'tech', 'env'] as const
export type LeverKey = (typeof LEVER_KEYS)[number]
export type Alloc = Record<LeverKey, number>

export const LEVER_LABELS: Record<LeverKey, string> = {
  sante: 'Santé',
  education: 'Éducation',
  energie: 'Énergie propre',
  eau: 'Eau & agriculture',
  tech: 'Technologie',
  env: 'Environnement',
}

export const INDICATOR_KEYS = ['health', 'water', 'climate', 'bio', 'social', 'innov'] as const
export type IndicatorKey = (typeof INDICATOR_KEYS)[number]

export type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] }

export const ZERO_ALLOC: Readonly<Alloc> = Object.freeze({ sante: 0, education: 0, energie: 0, eau: 0, tech: 0, env: 0 })

export const PRESETS: readonly { name: string; alloc: Readonly<Alloc> }[] = [
  { name: 'Équilibre', alloc: { sante: 15, education: 20, energie: 20, eau: 15, tech: 10, env: 20 } },
  { name: 'Tout technologique', alloc: { sante: 10, education: 10, energie: 15, eau: 5, tech: 55, env: 5 } },
  { name: 'Sobriété verte', alloc: { sante: 15, education: 15, energie: 20, eau: 20, tech: 0, env: 30 } },
]

/* ------------------------------------------------------------------ */
/* Hypotheses (FICTION) : coefficients et penalites                    */
/* ------------------------------------------------------------------ */

type Penalty = { lever: LeverKey; threshold: number; rate: number; reason: string }
type IndicatorSpec = {
  key: IndicatorKey
  label: string
  /** Niveau de depart (0 unite investie). */
  base: number
  /** Points gagnes par unite investie dans chaque levier. */
  weights: Partial<Record<LeverKey, number>>
  penalty?: Penalty
}

/** Hypotheses pedagogiques versionnees (voir ENGINE_VERSION). Ne pas lire comme des donnees scientifiques. */
export const INDICATOR_SPECS: readonly IndicatorSpec[] = [
  { key: 'health', label: 'Santé publique', base: 25, weights: { sante: 1.5, eau: 0.7, env: 0.3, tech: 0.3 } },
  { key: 'water', label: "Accès à l'eau", base: 20, weights: { eau: 2, energie: 0.5, tech: 0.3 } },
  {
    key: 'climate',
    label: 'Stabilité climatique',
    base: 15,
    weights: { energie: 1.6, env: 1.2, tech: 0.2 },
    penalty: {
      lever: 'tech',
      threshold: 30,
      rate: 0.6,
      reason: "Au-delà de 30 unités, la technologie consomme beaucoup d'énergie et de matériaux : pénalité de",
    },
  },
  {
    key: 'bio',
    label: 'Biodiversité',
    base: 15,
    weights: { env: 2, eau: 0.4 },
    penalty: {
      lever: 'tech',
      threshold: 20,
      rate: 0.4,
      reason: "Au-delà de 20 unités, l'extraction de métaux rares et l'artificialisation pèsent sur le vivant : pénalité de",
    },
  },
  { key: 'social', label: 'Cohésion & savoir', base: 20, weights: { education: 1.8, sante: 0.4, tech: 0.2 } },
  { key: 'innov', label: 'Innovation', base: 10, weights: { tech: 1.4, education: 0.8, energie: 0.3 } },
]

export const ASSUMPTIONS: readonly string[] = [
  'Modèle fictif et pédagogique : les coefficients sont des hypothèses simplifiées, pas des données scientifiques.',
  'Chaque indicateur part d’un niveau de base puis gagne des points par unité investie dans chaque levier.',
  'Deux indicateurs (stabilité climatique, biodiversité) subissent une pénalité si la technologie dépasse un seuil.',
  'Chaque indicateur est borné entre 0 et 100. Il n’existe volontairement aucun score global unique.',
  'Les effets à long terme, les interactions entre régions et les imprévus ne sont pas modélisés.',
]

/* ------------------------------------------------------------------ */
/* Validation a la frontiere du moteur                                 */
/* ------------------------------------------------------------------ */

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function describeValue(v: unknown): string {
  if (typeof v === 'number') return Number.isNaN(v) ? 'NaN' : !Number.isFinite(v) ? (v > 0 ? 'Infinity' : '-Infinity') : String(v)
  if (typeof v === 'string') return `« ${v.slice(0, 20)} »`
  return v === null ? 'null' : typeof v
}

/**
 * Valide une allocation : les six cles connues exactement, entiers de 0 a 100, somme egale a 100.
 * Renvoie une copie figee ; l'argument n'est jamais modifie. Messages d'erreur en francais.
 */
export function validateAllocation(a: unknown): Result<Alloc> {
  if (!isRecord(a)) return { ok: false, errors: ['L’allocation doit être un objet associant chaque levier à un nombre.'] }
  const errors: string[] = []
  const known = LEVER_KEYS as readonly string[]
  for (const k of Object.keys(a)) {
    if (!known.includes(k)) errors.push(`Levier inconnu : « ${k.slice(0, 30)} ».`)
  }
  const out = {} as Alloc
  let sum = 0
  let numeric = true
  for (const k of LEVER_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(a, k)) {
      errors.push(`Levier manquant : ${LEVER_LABELS[k]} (${k}).`)
      numeric = false
      continue
    }
    const v = a[k]
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      errors.push(`${LEVER_LABELS[k]} : la valeur doit être un nombre fini (reçu : ${describeValue(v)}).`)
      numeric = false
    } else if (!Number.isInteger(v)) {
      errors.push(`${LEVER_LABELS[k]} : la valeur doit être un nombre entier (reçu : ${v}).`)
      numeric = false
    } else if (v < 0 || v > BUDGET) {
      errors.push(`${LEVER_LABELS[k]} : la valeur doit être comprise entre 0 et ${BUDGET} (reçu : ${v}).`)
      numeric = false
    } else {
      out[k] = v
      sum += v
    }
  }
  if (numeric && sum !== BUDGET) {
    errors.push(
      sum < BUDGET
        ? `Budget incomplet : la somme doit valoir exactement ${BUDGET} (reçu : ${sum}, il reste ${BUDGET - sum} à répartir).`
        : `Budget dépassé : la somme doit valoir exactement ${BUDGET} (reçu : ${sum}, ${sum - BUDGET} en trop).`,
    )
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: Object.freeze(out) }
}

/* ------------------------------------------------------------------ */
/* Simulation                                                          */
/* ------------------------------------------------------------------ */

export type Level = 'fragile' | 'moyen' | 'solide'

export type Factor = { lever: LeverKey; label: string; points: number }

export type IndicatorResult = {
  key: IndicatorKey
  label: string
  /** Valeur bornee 0-100. */
  value: number
  level: Level
  /** Contributions positives des leviers finances, de la plus forte a la plus faible. */
  factors: Factor[]
  /** Points retires par une penalite (0 si aucune). */
  penalty: number
  /** Explication des facteurs et du compromis, generee par le moteur. */
  tradeoff: string
}

export type SimulationResult = {
  engineVersion: string
  alloc: Alloc
  total: number
  /** Vrai si la somme vaut exactement BUDGET. Sinon le resultat est un apercu intermediaire. */
  complete: boolean
  /** Exactement six indicateurs, dans l'ordre de INDICATOR_KEYS. Aucun score global. */
  indicators: IndicatorResult[]
  /** Arbitrages observes entre indicateurs. */
  notes: string[]
  /** Description textuelle du monde simule (lecture pedagogique, derivee des six indicateurs). */
  summary: string
}

const clamp100 = (n: number) => Math.max(0, Math.min(100, Math.round(n)))
const round1 = (n: number) => Math.round(n * 10) / 10
const fmt = (n: number) => String(round1(n)).replace('.', ',')

export function levelFor(value: number): Level {
  return value >= 60 ? 'solide' : value >= 35 ? 'moyen' : 'fragile'
}

/** Copie defensive : toute valeur non finie devient 0, tout le reste est borne a 0-100. */
function safeLever(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 0
}

function computeIndicator(spec: IndicatorSpec, a: Alloc): IndicatorResult {
  const factors: Factor[] = LEVER_KEYS.flatMap((lever) => {
    const w = spec.weights[lever] ?? 0
    return w > 0 && a[lever] > 0 ? [{ lever, label: LEVER_LABELS[lever], points: round1(w * a[lever]) }] : []
  }).sort((x, y) => y.points - x.points || LEVER_KEYS.indexOf(x.lever) - LEVER_KEYS.indexOf(y.lever))

  const gain = LEVER_KEYS.reduce((s, k) => s + (spec.weights[k] ?? 0) * a[k], 0)
  const pen = spec.penalty ? Math.max(0, a[spec.penalty.lever] - spec.penalty.threshold) * spec.penalty.rate : 0
  const raw = spec.base + gain - pen
  const value = clamp100(raw)

  const parts: string[] = []
  parts.push(
    factors.length > 0
      ? `Niveau de base ${spec.base}, soutenu surtout par ${factors[0].label} (+${fmt(factors[0].points)} points)${
          factors.length > 1 ? ` puis ${factors[1].label} (+${fmt(factors[1].points)})` : ''
        }.`
      : `Aucun levier utile n'est financé : l'indicateur reste à son niveau de base (${spec.base}).`,
  )
  if (spec.penalty && pen > 0) {
    parts.push(`${spec.penalty.reason} −${fmt(pen)} points.`)
  }
  // Cout d'opportunite : leviers fortement finances mais peu utiles ici, ou leviers efficaces non finances.
  const wasted = LEVER_KEYS.filter((k) => (spec.weights[k] ?? 0) <= 0.3 && a[k] >= 20)
    .sort((x, y) => a[y] - a[x])[0]
  if (wasted) {
    parts.push(`Compromis : les ${fmt(a[wasted])} unités placées en ${LEVER_LABELS[wasted]} apportent peu ici (+${fmt((spec.weights[wasted] ?? 0) * a[wasted])}).`)
  }
  const missed = LEVER_KEYS.filter((k) => (spec.weights[k] ?? 0) >= 1 && a[k] === 0)
  if (missed.length > 0) {
    parts.push(`Levier non financé : ${missed.map((k) => LEVER_LABELS[k]).join(', ')}. Chaque tranche de 10 unités y rapporterait ici jusqu'à +${fmt(10 * Math.max(...missed.map((k) => spec.weights[k] ?? 0)))} points.`)
  }
  if (raw > 100) parts.push('Valeur plafonnée à 100 : des unités supplémentaires seraient mieux utilisées ailleurs.')
  if (raw < 0) parts.push('Valeur plancher à 0 : la pénalité dépasse les gains.')

  return { key: spec.key, label: spec.label, value, level: levelFor(value), factors, penalty: round1(pen), tradeoff: parts.join(' ') }
}

function buildNotes(a: Alloc): string[] {
  const notes: string[] = []
  if (a.tech > 30 && a.env < 15) notes.push('La forte numérisation augmente la demande en énergie et en métaux rares : la biodiversité en souffre.')
  if (a.education < 10) notes.push('Sans investissement éducatif, les innovations peinent à être adoptées : peu de personnes savent les utiliser ou les réparer.')
  if (a.eau < 10) notes.push("L'eau est négligée : sécheresses et crises agricoles fragilisent la santé et les autres progrès.")
  if (a.sante < 10) notes.push('Les systèmes de santé restent fragiles : une pandémie pourrait effacer des années de progrès.')
  if (a.energie < 10) notes.push('Sans énergie propre, le réchauffement s’accélère et pèse sur tous les autres domaines.')
  if (a.env >= 25 && a.tech < 5) notes.push("La nature se régénère, mais l'absence d'outils technologiques ralentit le suivi et la diffusion des solutions.")
  if (notes.length === 0) notes.push('Votre répartition est équilibrée : les domaines se renforcent mutuellement. C’est souvent la stratégie la plus résiliente.')
  return notes
}

/**
 * Simule un monde fictif a partir d'une allocation. Fonction pure et deterministe.
 * Ne valide pas la somme : une allocation partielle donne un apercu (`complete: false`). Utiliser
 * `validateAllocation` avant d'enregistrer. Les valeurs non finies sont traitees comme 0 et chaque
 * levier est borne a 0-100 ; l'argument n'est jamais modifie.
 */
export function simulate(input: Alloc): SimulationResult {
  const a = {} as Alloc
  for (const k of LEVER_KEYS) a[k] = safeLever(input?.[k])
  const total = LEVER_KEYS.reduce((s, k) => s + a[k], 0)
  const indicators = INDICATOR_SPECS.map((spec) => computeIndicator(spec, a))
  const summary = `Monde simulé en 2046 (modèle fictif) : ${indicators.map((i) => `${i.label.toLowerCase()} ${i.level} (${i.value} sur 100)`).join(', ')}.`
  return { engineVersion: ENGINE_VERSION, alloc: a, total, complete: total === BUDGET, indicators, notes: buildNotes(a), summary }
}

/* ------------------------------------------------------------------ */
/* Comparaison de deux simulations                                     */
/* ------------------------------------------------------------------ */

export type ComparisonRow = { key: IndicatorKey; label: string; a: number; b: number; delta: number; text: string }

/** Compare deux simulations indicateur par indicateur. Aucun total ni classement global. */
export function compare(a: SimulationResult, b: SimulationResult): ComparisonRow[] {
  return a.indicators.map((ia, idx) => {
    const ib = b.indicators[idx]
    const delta = ib.value - ia.value
    const text =
      delta === 0
        ? `${ia.label} : identique (${ia.value}).`
        : `${ia.label} : ${ia.value} puis ${ib.value} (${delta > 0 ? '+' : '−'}${Math.abs(delta)}).`
    return { key: ia.key, label: ia.label, a: ia.value, b: ib.value, delta, text }
  })
}
