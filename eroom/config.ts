/**
 * Défi EROOM (Nuit de l'Info 2026) : constantes partagées.
 * Règle : à chaque changement de page, poids(n) <= max(PLANCHER, 2/3 x poids(n-1)).
 * Voir README.md, section « Défi EROOM ».
 */
export type EroomConfig = {
  /** Plancher (seuil minimal) en octets : notre engagement. 1 Ko = 1 000 octets (SI, comme DevTools). */
  floor: number
  /** Dernier niveau de sobriété (0 = complet, 4 = essentiel). */
  maxLevel: number
  /** Clé sessionStorage de l'état de la session. */
  key: string
}

export const EROOM_CONFIG: EroomConfig = {
  floor: 50 * 1000,
  maxLevel: 4,
  key: 'eroom',
}

/** Poids compressé du module du globe de /terre (d3-geo + world-atlas), mesuré sur le build : sert à la réservation de budget. */
export const GLOBE_BYTES = 54_000
