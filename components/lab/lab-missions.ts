/**
 * Missions du laboratoire : quatre défis pédagogiques calculés à partir de `simulate()` (docs/08 : planète,
 * eau, santé, inclusion). Module pur (hors stockage local) : aucune logique du moteur n'est dupliquée, les
 * critères sont des seuils sur les indicateurs renvoyés par le moteur.
 *
 * Distinctes de la mission globale `lab` du musée, qui reste validée UNIQUEMENT par une simulation valide
 * enregistrée. La réussite de ces défis n'est JAMAIS écrite dans la progression du musée : clé dédiée ci-dessous.
 * Fiction pédagogique : les seuils sont des objectifs de jeu, pas des cibles scientifiques.
 */
import {
  BUDGET, INDICATOR_SPECS, LEVER_KEYS, LEVER_LABELS, simulate, validateAllocation,
  type Alloc, type IndicatorKey, type LeverKey, type SimulationResult,
} from '@/lib/future-engine'

export const LAB_MISSIONS_KEY = 'chronos-2046:lab-missions:v1'

export type Criterion = { indicator: IndicatorKey; min: number }

export type LabMission = {
  id: string
  title: string
  /** Énoncé du défi. */
  statement: string
  /** Critères vérifiables par le moteur : tous doivent être atteints (indicateur >= min). */
  criteria: readonly Criterion[]
  /** Indice : oriente sans donner de répartition toute faite. */
  hint: string
  /** Retour constructif après réussite : pourquoi cela fonctionne et ce que cela coûte. */
  success: string
}

export const LAB_MISSIONS: readonly LabMission[] = [
  {
    id: 'planete',
    title: 'Planète vivante',
    statement:
      'Obtenez un climat et une biodiversité très solides sans renoncer à l’innovation : la nature se protège aussi avec des outils.',
    criteria: [
      { indicator: 'climate', min: 75 },
      { indicator: 'bio', min: 75 },
      { indicator: 'innov', min: 35 },
    ],
    hint: 'Énergie propre et Environnement portent le climat ; la biodiversité réclame surtout de l’Environnement. Une petite part de Technologie suffit pour l’innovation, au-delà elle pèse sur le vivant.',
    success:
      'Réussi : vous avez protégé le vivant tout en gardant un minimum d’innovation. Le prix : des leviers comme l’Éducation ou la Santé ont reçu moins. Il existe plusieurs façons d’y arriver, avec plus ou moins d’énergie et de technologie.',
  },
  {
    id: 'eau',
    title: 'L’eau pour tous',
    statement:
      'Assurez un accès à l’eau très solide sans effondrer la santé ni la biodiversité : irriguer ne doit pas assécher le reste.',
    criteria: [
      { indicator: 'water', min: 75 },
      { indicator: 'health', min: 55 },
      { indicator: 'bio', min: 35 },
    ],
    hint: 'Eau & agriculture est le levier le plus efficace pour l’eau et aide aussi la santé. Un peu d’Énergie propre ou de Technologie complète l’accès ; trop de Technologie fait chuter la biodiversité.',
    success:
      'Réussi : l’eau est assurée sans sacrifier la santé ni le vivant. Remarquez que plusieurs répartitions mènent ici : l’eau seule ne suffit pas, c’est l’équilibre entre les leviers qui compte.',
  },
  {
    id: 'sante',
    title: 'Santé résiliente',
    statement:
      'Atteignez une santé publique très solide, sans laisser l’eau, la cohésion ou le climat s’effondrer : un système de soins ne tient pas seul.',
    criteria: [
      { indicator: 'health', min: 75 },
      { indicator: 'water', min: 45 },
      { indicator: 'social', min: 45 },
      { indicator: 'climate', min: 35 },
    ],
    hint: 'La santé dépend de Santé, mais aussi de l’eau potable. Un peu d’Éducation soutient la cohésion, un peu d’Énergie propre ou d’Environnement garde le climat hors de la zone fragile.',
    success:
      'Réussi : la santé est solide et les autres fondations tiennent. Vous pouvez y parvenir en finançant la Santé directement ou en passant par l’eau ; dans les deux cas, d’autres domaines ont reçu moins.',
  },
  {
    id: 'inclusion',
    title: 'Un savoir pour tous',
    statement:
      'Faites progresser la cohésion et l’innovation sans sacrifier l’environnement : le savoir et la technologie ne doivent pas se payer par le climat ou le vivant.',
    criteria: [
      { indicator: 'social', min: 65 },
      { indicator: 'innov', min: 55 },
      { indicator: 'bio', min: 50 },
      { indicator: 'climate', min: 50 },
    ],
    hint: 'L’Éducation nourrit à la fois la cohésion et l’innovation. La Technologie fait monter l’innovation mais pénalise climat et biodiversité au-delà de 20 à 30 unités : gardez de l’Environnement ou de l’Énergie propre pour compenser.',
    success:
      'Réussi : savoir, innovation et environnement progressent ensemble. C’est un équilibre étroit, et plusieurs combinaisons le permettent ; l’éducation y joue un rôle central.',
  },
]

/* ------------------------------------------------------------------ */
/* Évaluation                                                          */
/* ------------------------------------------------------------------ */

export type CriterionStatus = {
  indicator: IndicatorKey
  label: string
  min: number
  value: number
  met: boolean
  /** Points manquants (0 si atteint). */
  gap: number
}

export type MissionEvaluation = {
  /** Vrai si le budget de 100 est entièrement réparti : sinon aucune réussite n'est possible. */
  complete: boolean
  met: boolean
  criteria: CriterionStatus[]
  /** Retour constructif en français (réussite, ou piste pour progresser). */
  feedback: string
}

const labelOf = (key: IndicatorKey) => INDICATOR_SPECS.find((s) => s.key === key)?.label ?? key

/** Levier le plus efficace pour un indicateur (poids le plus élevé dans les hypothèses du moteur). */
export function bestLeverFor(indicator: IndicatorKey): { lever: LeverKey; weight: number } {
  const spec = INDICATOR_SPECS.find((s) => s.key === indicator)
  let best: { lever: LeverKey; weight: number } = { lever: LEVER_KEYS[0], weight: 0 }
  for (const lever of LEVER_KEYS) {
    const weight = spec?.weights[lever] ?? 0
    if (weight > best.weight) best = { lever, weight }
  }
  return best
}

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

/** Compare les indicateurs d'une simulation aux critères d'une mission. */
export function criteriaStatus(mission: LabMission, sim: SimulationResult): CriterionStatus[] {
  return mission.criteria.map((c) => {
    const value = sim.indicators.find((i) => i.key === c.indicator)?.value ?? 0
    return { indicator: c.indicator, label: labelOf(c.indicator), min: c.min, value, met: value >= c.min, gap: Math.max(0, c.min - value) }
  })
}

/**
 * Évalue une mission avec le moteur. Une allocation dont la somme n'est pas exactement BUDGET ne peut pas
 * réussir (aperçu intermédiaire) ; les critères restent calculés pour guider le visiteur.
 */
export function evaluateMission(mission: LabMission, alloc: Alloc): MissionEvaluation {
  const sim = simulate(alloc)
  const complete = validateAllocation(alloc).ok
  const criteria = criteriaStatus(mission, sim)
  const met = complete && criteria.every((c) => c.met)

  let feedback: string
  if (!complete) {
    const left = BUDGET - sim.total
    feedback =
      left > 0
        ? `Répartissez encore ${left} ${left > 1 ? 'unités' : 'unité'} : une mission s’évalue sur un budget de ${BUDGET} entièrement réparti.`
        : `Le budget est dépassé de ${-left} : retirez des unités pour évaluer cette mission.`
  } else if (met) {
    feedback = mission.success
  } else {
    const failing = criteria.filter((c) => !c.met)
    const lines = failing.map((c) => {
      const best = bestLeverFor(c.indicator)
      return `${c.label} est à ${c.value} pour ${c.min} attendus (il manque ${c.gap}) : le levier le plus efficace est ${LEVER_LABELS[best.lever]} (+${fmt(best.weight)} point par unité).`
    })
    // Rappel de l'arbitrage : le budget est partagé, déplacer des unités coûte ailleurs.
    const first = failing[0]
    const best = bestLeverFor(first.indicator)
    const spec = INDICATOR_SPECS.find((s) => s.key === first.indicator)
    const donor = LEVER_KEYS.filter((k) => k !== best.lever && sim.alloc[k] > 0)
      .sort((a, b) => (spec?.weights[a] ?? 0) - (spec?.weights[b] ?? 0) || sim.alloc[b] - sim.alloc[a])[0]
    const hurt = donor
      ? criteria.filter((c) => c.met && (INDICATOR_SPECS.find((s) => s.key === c.indicator)?.weights[donor] ?? 0) >= 1).map((c) => c.label)
      : []
    const tradeoff = donor
      ? ` Les unités viendront d’un autre levier, par exemple ${LEVER_LABELS[donor]}${hurt.length > 0 ? ` : surveillez ${hurt.join(', ')}, qui en dépend` : ''}.`
      : ''
    feedback = `Pas encore. ${lines.join(' ')}${tradeoff} Essayez à nouveau : il n’y a pas une seule bonne réponse.`
  }
  return { complete, met, criteria, feedback }
}

/* ------------------------------------------------------------------ */
/* Réussite : stockage local dédié (jamais la progression du musée)     */
/* ------------------------------------------------------------------ */

const KNOWN_IDS: readonly string[] = LAB_MISSIONS.map((m) => m.id)

/** Lit une valeur brute de stockage et ne garde que des identifiants connus, sans doublon. Jamais d'exception. */
export function parseDone(raw: string | null): string[] {
  if (!raw) return []
  try {
    const data: unknown = JSON.parse(raw)
    const list = typeof data === 'object' && data !== null ? (data as { done?: unknown }).done : undefined
    if (!Array.isArray(list)) return []
    return KNOWN_IDS.filter((id) => list.includes(id))
  } catch {
    return []
  }
}

export const serializeDone = (done: readonly string[]) => JSON.stringify({ done: KNOWN_IDS.filter((id) => done.includes(id)) })

const listeners = new Set<() => void>()
let memory: string | null = null // repli si localStorage est indisponible (navigation privée, quota)

function readRaw(): string | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage.getItem(LAB_MISSIONS_KEY) ?? memory
  } catch {
    return memory
  }
}

/** Instantané brut (chaîne stable) pour useSyncExternalStore. */
export const labMissionsStore = {
  getSnapshot: readRaw,
  getServerSnapshot: (): string | null => null,
  subscribe(l: () => void) {
    listeners.add(l)
    const onStorage = (e: StorageEvent) => e.key === LAB_MISSIONS_KEY && l()
    if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(l)
      if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
    }
  },
  /** Enregistre la réussite d'une mission connue. Sans effet pour un identifiant inconnu. */
  markDone(id: string) {
    if (!KNOWN_IDS.includes(id)) return
    const next = serializeDone([...parseDone(readRaw()), id])
    try {
      window.localStorage.setItem(LAB_MISSIONS_KEY, next)
      memory = null
    } catch {
      memory = next // stockage indisponible : la réussite reste en mémoire pour la session
    }
    listeners.forEach((l) => l())
  },
}
