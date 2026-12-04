import { TOTAL_ARCHIVES } from '@/lib/museum-data'

/** Contenu narratif unique : utilisé par la séquence animée ET par l'alternative statique. */

export const TRANSMISSION = [
  '> Signal entrant détecté…',
  '> Origine : 12.02.2046 — 04:17:09 UTC',
  "> Je suis CHRONOS, l'intelligence gardienne du Musée de Demain.",
  "> En 2046, l'humanité a trouvé des réponses. Je souhaite vous les montrer.",
  '> Portail temporel prêt. Autorisation requise.',
] as const

export const TITLES = {
  awaken: 'CHRONOS, le Musée de Demain',
  transmission: 'Transmission depuis 2046',
  warp: 'Traversée temporelle de 2026 à 2046',
  future: 'Arrivée en 2046',
  anomaly: 'Anomalie temporelle',
  mission: 'Votre mission',
} as const

export const WARP_TEXT = 'Le portail s’ouvre. Vingt ans défilent en quelques secondes : de 2026 à 2046.'

export const FUTURE = {
  place: '12.02.2046 · Orbite terrestre basse',
  headline: ['Une planète qui a appris à ', 'réparer', '.'],
  body: 'Forêts restaurées, énergie partagée, eau accessible. Ce futur n’est pas une prédiction — c’est une possibilité.',
  imageAlt:
    "La Terre en 2046 vue de l'orbite : un Sahara reverdi, des champs solaires et un anneau d'infrastructures lumineuses",
} as const

export const ANOMALY_TEXT = 'Rupture du flux détectée. Retour forcé vers 2026. Intégrité des mémoires : 0 %.'

export const MISSION = {
  kicker: '2026 · Message de CHRONOS',
  headline: ['Les mémoires du futur se sont ', 'fragmentées', '.'],
  body: `L’anomalie a dispersé ${TOTAL_ARCHIVES} archives dans les salles du musée. Certaines racontent des réussites réelles de l’humanité entre 2006 et 2026. D’autres décrivent des futurs possibles, encore à construire.`,
  label: 'Votre mission',
  statement: 'Explorer. Restaurer. Comprendre. Puis choisir le futur que vous voulez construire.',
  quote: '« Le futur ne se prédit pas. Il se construit. »',
} as const

/** Coordonnées au format du design system (doc 04) : DD.DD°N|S · DD.DD°E|O, valeur absolue + hémisphère. */
export function formatCoordinates(lat: number, lon: number) {
  const part = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}°${v >= 0 ? pos : neg}`
  return `${part(lat, 'N', 'S')} · ${part(lon, 'E', 'O')}`
}
