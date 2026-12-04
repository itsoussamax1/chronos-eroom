/**
 * Lecture pédagogique d'une simulation du Future Lab : fonctions pures qui transforment le résultat de
 * `simulate()` en éléments d'affichage (couches du diorama, résumé, gains et pertes). Aucun coefficient n'est
 * modifié ni recalculé : tout est dérivé de `sim`, de `INDICATOR_SPECS` et des facteurs renvoyés par le moteur.
 * Fiction pédagogique : rien ici ne constitue une prédiction.
 */
import {
  INDICATOR_SPECS, LEVER_KEYS, LEVER_LABELS, type Alloc, type IndicatorKey, type IndicatorResult, type LeverKey,
  type Level, type SimulationResult,
} from '@/lib/future-engine'

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`
const value = (sim: SimulationResult, key: IndicatorKey) => sim.indicators.find((i) => i.key === key)?.value ?? 0

export const LEVEL_COLOR: Record<Level, string> = { solide: '#50C99A', moyen: '#54E6E7', fragile: '#F87171' }
export const LEVEL_TEXT: Record<Level, string> = { solide: 'Solide', moyen: 'Moyen', fragile: 'Fragile' }
/** Symbole de niveau : la couleur n'est jamais seule porteuse de sens. */
export const LEVEL_MARK: Record<Level, string> = { solide: '●●●', moyen: '●●○', fragile: '●○○' }

/* ------------------------------------------------------------------ */
/* Couches du diorama                                                  */
/* ------------------------------------------------------------------ */

export type WorldLayers = {
  /** Tons du décor : 0 à 1, dérivés des indicateurs. */
  tone: { climate: number; bio: number; water: number; health: number; social: number; innov: number }
  panels: number
  lamps: number
  trees: number
  wells: number
  taps: number
  people: number
  clinicWings: number
  schoolWindows: number
  books: number
  antennas: number
  drones: number
  sensors: number
}

const upTo = (max: number, amount: number, perUnit: number) => (amount <= 0 ? 0 : Math.min(max, Math.ceil(amount / perUnit)))

/** Nombre d'éléments visibles par couche (leviers) et tons du décor (indicateurs). */
export function worldLayers(sim: SimulationResult): WorldLayers {
  const a = sim.alloc
  const t = (k: IndicatorKey) => value(sim, k) / 100
  return {
    tone: { climate: t('climate'), bio: t('bio'), water: t('water'), health: t('health'), social: t('social'), innov: t('innov') },
    panels: upTo(8, a.energie, 4),
    lamps: upTo(5, a.energie, 6),
    trees: upTo(12, a.env, 3),
    wells: a.eau >= 5 ? 1 : 0,
    taps: upTo(4, a.eau, 5),
    people: Math.round(t('health') * 8),
    clinicWings: a.sante <= 0 ? 0 : a.sante < 20 ? 1 : 2,
    schoolWindows: upTo(4, a.education, 5),
    books: upTo(5, a.education, 6),
    antennas: upTo(3, a.tech, 12),
    drones: upTo(4, a.tech, 12),
    sensors: upTo(6, a.tech, 8),
  }
}

export type LayerText = { id: string; label: string; text: string }

const skyWord = (c: number) => (c >= 0.6 ? 'ciel dégagé' : c >= 0.35 ? 'ciel voilé' : 'ciel chargé de brume')

/** Description textuelle équivalente du diorama, une ligne par couche. */
export function describeWorld(sim: SimulationResult): LayerText[] {
  const l = worldLayers(sim)
  const a = sim.alloc
  const none = (n: number, text: string, empty: string) => (n > 0 ? text : empty)
  return [
    {
      id: 'energie',
      label: 'Énergie',
      text: none(
        a.energie,
        `${plural(l.panels, 'panneau solaire', 'panneaux solaires')}, ${plural(l.lamps, 'lampadaire allumé', 'lampadaires allumés')}, réseau électrique relié.`,
        'aucun panneau, aucune ligne : les lampadaires restent éteints.',
      ),
    },
    {
      id: 'env',
      label: 'Environnement',
      text: `${none(a.env, plural(l.trees, 'arbre', 'arbres'), 'aucune plantation')}, ${skyWord(l.tone.climate)}, végétation ${l.tone.bio >= 0.6 ? 'dense' : l.tone.bio >= 0.35 ? 'clairsemée' : 'rare'}.`,
    },
    {
      id: 'eau',
      label: 'Accès à l’eau',
      text: `${none(l.wells, 'un puits', 'pas de puits')}, ${none(l.taps, plural(l.taps, 'robinet', 'robinets'), 'aucun robinet')}, rivière ${l.tone.water >= 0.6 ? 'large et claire' : l.tone.water >= 0.35 ? 'étroite' : 'presque à sec'}.`,
    },
    {
      id: 'sante',
      label: 'Santé',
      text: `${plural(l.people, 'habitant visible', 'habitants visibles')}, ${none(l.clinicWings, l.clinicWings > 1 ? 'centre de soins agrandi' : 'petit centre de soins', 'pas de centre de soins')}.`,
    },
    {
      id: 'education',
      label: 'Éducation',
      text: none(
        a.education,
        `école avec ${plural(l.schoolWindows, 'fenêtre éclairée', 'fenêtres éclairées')}, ${plural(l.books, 'livre', 'livres')} empilés.`,
        'école fermée, fenêtres sombres, aucun livre.',
      ),
    },
    {
      id: 'tech',
      label: 'Technologie',
      text: none(
        a.tech,
        `${plural(l.antennas, 'antenne', 'antennes')}, ${plural(l.drones, 'drone', 'drones')}, ${plural(l.sensors, 'capteur', 'capteurs')}.`,
        'ni antenne, ni drone, ni capteur.',
      ),
    },
  ]
}

/* ------------------------------------------------------------------ */
/* Gains et pertes par indicateur                                      */
/* ------------------------------------------------------------------ */

export type Breakdown = {
  key: IndicatorKey
  /** Niveau de départ de l'indicateur (aucun investissement). */
  base: number
  gains: { label: string; text: string }[]
  losses: { label: string; text: string }[]
}

/** Gains (leviers financés) et pertes (pénalité, leviers non financés, unités peu utiles) d'un indicateur. */
export function indicatorBreakdown(ind: IndicatorResult, alloc: Alloc): Breakdown {
  const spec = INDICATOR_SPECS.find((s) => s.key === ind.key)
  const gains = ind.factors.slice(0, 3).map((f) => ({ label: f.label, text: `+${fmt(f.points)} points grâce à ${f.label} (${alloc[f.lever]})` }))
  const losses: Breakdown['losses'] = []
  if (spec?.penalty && ind.penalty > 0) {
    losses.push({
      label: LEVER_LABELS[spec.penalty.lever],
      text: `−${fmt(ind.penalty)} points : ${LEVER_LABELS[spec.penalty.lever]} dépasse ${spec.penalty.threshold} unités (${alloc[spec.penalty.lever]})`,
    })
  }
  for (const k of LEVER_KEYS) {
    const w = spec?.weights[k] ?? 0
    if (w >= 1 && alloc[k] === 0) {
      losses.push({ label: LEVER_LABELS[k], text: `${LEVER_LABELS[k]} non financé : jusqu’à +${fmt(10 * w)} points pour 10 unités manquées` })
    }
  }
  const wasted = LEVER_KEYS.filter((k) => (spec?.weights[k] ?? 0) <= 0.3 && alloc[k] >= 20).sort((x, y) => alloc[y] - alloc[x])[0]
  if (wasted) {
    losses.push({
      label: LEVER_LABELS[wasted],
      text: `${alloc[wasted]} unités en ${LEVER_LABELS[wasted]} ne rapportent ici que +${fmt((spec?.weights[wasted] ?? 0) * alloc[wasted])}`,
    })
  }
  return { key: ind.key, base: spec?.base ?? 0, gains, losses }
}

/* ------------------------------------------------------------------ */
/* Résumé concis et arbitrages principaux                              */
/* ------------------------------------------------------------------ */

const byValue = (sim: SimulationResult) =>
  [...sim.indicators].sort((x, y) => y.value - x.value || INDICATOR_SPECS.findIndex((s) => s.key === x.key) - INDICATOR_SPECS.findIndex((s) => s.key === y.key))

/**
 * Trois à quatre phrases dérivées du moteur : points forts, point fragile, prix principal. Lecture pédagogique
 * d'un modèle fictif, jamais une prédiction.
 */
export function quickSummary(sim: SimulationResult): string[] {
  if (sim.total <= 0) return ['Répartissez vos ressources : le résumé de ce futur fictif apparaît ici dès la première unité placée.']
  const sorted = byValue(sim)
  const [first, second] = sorted
  const last = sorted[sorted.length - 1]
  const count = (lv: Level) => sim.indicators.filter((i) => i.level === lv).length
  const sentences: string[] = []
  sentences.push(`Points forts de ce futur fictif : ${first.label} (${first.value}) et ${second.label} (${second.value}).`)
  sentences.push(
    `${plural(count('solide'), 'indicateur solide', 'indicateurs solides')}, ${plural(count('moyen'), 'moyen', 'moyens')} et ${plural(count('fragile'), 'fragile', 'fragiles')} sur six ; le plus bas est ${last.label} (${last.value}, ${LEVEL_TEXT[last.level].toLowerCase()}).`,
  )
  const penalized = sim.indicators.filter((i) => i.penalty > 0).sort((x, y) => y.penalty - x.penalty)
  if (penalized.length > 0) {
    sentences.push(
      `Prix principal : la technologie retire ${fmt(penalized[0].penalty)} points à ${penalized[0].label}${penalized.length > 1 ? ` et pèse aussi sur ${penalized[1].label}` : ''}.`,
    )
  } else {
    const spec = INDICATOR_SPECS.find((s) => s.key === last.key)
    const best = LEVER_KEYS.reduce<LeverKey>((b, k) => ((spec?.weights[k] ?? 0) > (spec?.weights[b] ?? 0) ? k : b), LEVER_KEYS[0])
    sentences.push(
      `Pour relever ${last.label}, le levier le plus efficace est ${LEVER_LABELS[best]} ; mais le budget est partagé : chaque unité ajoutée est retirée à un autre domaine.`,
    )
  }
  if (!sim.complete) sentences.push(`Aperçu intermédiaire : ${plural(100 - sim.total, 'unité reste', 'unités restent')} à répartir.`)
  return sentences
}

export type MainTradeoffs = { gains: string[]; losses: string[] }

/** Ce que cette répartition gagne et sacrifie, en une poignée de lignes lisibles sans couleur. */
export function mainTradeoffs(sim: SimulationResult): MainTradeoffs {
  const gains: string[] = []
  const losses: string[] = []
  if (sim.total <= 0) return { gains, losses }
  const funded = LEVER_KEYS.filter((k) => sim.alloc[k] >= 10).sort((x, y) => sim.alloc[y] - sim.alloc[x]).slice(0, 3)
  for (const k of funded) {
    const gained = sim.indicators
      .map((i) => ({ label: i.label, pts: i.factors.find((f) => f.lever === k)?.points ?? 0 }))
      .filter((g) => g.pts > 0)
      .sort((x, y) => y.pts - x.pts)
      .slice(0, 2)
    if (gained.length > 0) gains.push(`${LEVER_LABELS[k]} (${sim.alloc[k]}) : surtout ${gained.map((g) => `${g.label} (+${fmt(g.pts)})`).join(' et ')}.`)
  }
  for (const i of sim.indicators.filter((x) => x.penalty > 0)) {
    losses.push(`${i.label} : −${fmt(i.penalty)} points à cause d’un excès de technologie.`)
  }
  const fragile = sim.indicators.filter((i) => i.level === 'fragile')
  if (fragile.length > 0) losses.push(`Niveau fragile : ${fragile.map((i) => i.label).join(', ')}.`)
  for (const k of LEVER_KEYS.filter((x) => sim.alloc[x] < 10)) {
    const hit = INDICATOR_SPECS.filter((s) => (s.weights[k] ?? 0) >= 1).map((s) => s.label)
    if (hit.length > 0) losses.push(`${LEVER_LABELS[k]} peu financé (${sim.alloc[k]}) : ${hit.join(', ')} reste${hit.length > 1 ? 'nt' : ''} sous son potentiel.`)
  }
  if (losses.length === 0) losses.push('Aucun sacrifice marqué dans ce modèle. Un équilibre limite tout de même le maximum atteignable sur chaque domaine.')
  if (gains.length === 0) gains.push('Aucun levier n’atteint 10 unités : les gains restent modestes.')
  return { gains: gains.slice(0, 3), losses: losses.slice(0, 4) }
}
