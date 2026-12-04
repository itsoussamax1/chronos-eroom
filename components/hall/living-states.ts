import type { LivingState } from '@/lib/progress'

/**
 * Musée vivant (CHR-07) : un jeu de paramètres visuels par palier (0–24 / 25–49 / 50–74 / 75–99 / 100 %).
 * Signature (docs/04) : fragments dorés, puis portail cyan, puis musée vert lumineux.
 * Le palier est toujours aussi exprimé en texte (`label`, `range`, `ambient`) : jamais par la couleur seule.
 */
export type LivingConfig = {
  label: string
  range: string
  /** Texte d'ambiance affiché dans le hall. */
  ambient: string
  /** Couleur dominante de la lumière (hex). */
  tone: string
  /** Teinte de l'ambiance, rgba (halo général du hall). */
  tint: string
  /** Opacité du voile d'obscurité (1 = noir complet). */
  veil: number
  /** Nombre de particules visibles (sur PARTICLE_MAX). */
  particles: number
  /** Nombre d'anneaux de sol visibles (sur RING_MAX). */
  rings: number
  /** Nombre de faisceaux de lumière zénithale visibles (sur BEAM_MAX). */
  beams: number
}

export const PARTICLE_MAX = 40
export const RING_MAX = 5
export const BEAM_MAX = 8

export const LIVING_STATES: readonly LivingConfig[] = [
  {
    label: 'Pénombre',
    range: '0–24 %',
    ambient:
      'Le musée est plongé dans la pénombre. Des fragments dorés dérivent dans le hall, sans lumière pour les rassembler.',
    tone: '#E9C77B',
    tint: 'rgba(233,199,123,0.07)',
    veil: 0.5,
    particles: 6,
    rings: 1,
    beams: 0,
  },
  {
    label: 'Premières lueurs',
    range: '25–49 %',
    ambient: 'Quelques salles s’allument. Les fragments se rassemblent peu à peu autour du portail.',
    tone: '#E9C77B',
    tint: 'rgba(233,199,123,0.16)',
    veil: 0.42,
    particles: 14,
    rings: 2,
    beams: 2,
  },
  {
    label: 'Le musée s’éveille',
    range: '50–74 %',
    ambient: 'Le portail s’ouvre sur la moitié des mémoires. Une lumière cyan court le long des galeries.',
    tone: '#54E6E7',
    tint: 'rgba(84,230,231,0.17)',
    veil: 0.26,
    particles: 22,
    rings: 3,
    beams: 4,
  },
  {
    label: 'Presque restauré',
    range: '75–99 %',
    ambient: 'Les galeries sont presque toutes éclairées. Il manque quelques mémoires pour stabiliser le flux.',
    tone: '#50C99A',
    tint: 'rgba(80,201,154,0.2)',
    veil: 0.1,
    particles: 30,
    rings: 4,
    beams: 6,
  },
  {
    label: 'Musée illuminé',
    range: '100 %',
    ambient: 'Toutes les mémoires sont restaurées. Les six salles se synchronisent avec le portail complet et l’épilogue vous attend.',
    tone: '#50C99A',
    tint: 'rgba(80,201,154,0.3)',
    veil: 0,
    particles: PARTICLE_MAX,
    rings: RING_MAX,
    beams: BEAM_MAX,
  },
]

export const livingConfig = (s: LivingState): LivingConfig => LIVING_STATES[s]

/** Couleur hexadécimale `#RRGGBB` avec opacité (0 à 1) : `#RRGGBBAA`. */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
  return `${hex}${a.toString(16).padStart(2, '0')}`
}
