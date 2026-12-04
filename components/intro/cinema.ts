/**
 * Mise en scène du portail (fonctions pures, sans React ni DOM) : tout ce qui se calcule se teste.
 * Les valeurs de sécurité visuelle (lueur maximale, pente maximale) sont des contrats vérifiés par test.
 */

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export function smoothstep(a: number, b: number, v: number) {
  const x = clamp01((v - a) / (b - a))
  return x * x * (3 - 2 * x)
}

/** Fraction positive d'un nombre (pour les anneaux qui reviennent en boucle). */
export const frac = (v: number) => v - Math.floor(v)

/** Dimensions de l'image de la Terre (earth-2046) : sert à placer le soleil et l'impact à l'écran. */
export const EARTH_RATIO = 1376 / 768
/** Position du soleil dans l'image, en fraction de sa largeur et de sa hauteur (mesurée sur earth-2046.png). */
export const SUN = { x: 0.28, y: 0.31 } as const
/** Point d'impact de la fracture, en pourcentage de la scène de la Terre. */
export const IMPACT = { x: 52, y: 46 } as const

/** Décalage horizontal du cadrage quand l'image déborde (0,5 = centré). Garde l'Afrique de l'Ouest et le soleil sur mobile. */
export const EARTH_PAN = 0.4

/** Rectangle occupé par l'image de la Terre, recadrée « cover » dans un écran w × h (même formule que le CSS). */
export function earthRect(w: number, h: number) {
  const cw = Math.max(w, h * EARTH_RATIO)
  const ch = cw / EARTH_RATIO
  return { x: (w - cw) * EARTH_PAN, y: (h - ch) * 0.5, w: cw, h: ch }
}

// ---------------------------------------------------------------------------
// Transmission : le signal se verrouille.
// ---------------------------------------------------------------------------

/** Verrouillage du signal 0..1 pendant la transmission (progression de la scène). */
export const lockAt = (sp: number) => smoothstep(0, 1, sp)

/** Bruit déterministe 0..1 (pas de Math.random dans le rendu : mêmes images pour les mêmes instants). */
export function hash01(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

/** Forme d'onde du signal reçu : bruit au début, sinusoïde nette quand le signal est verrouillé. Valeur -1..1. */
export function signalSample(x: number, phaseMs: number, lock: number) {
  const clean = Math.sin(x * Math.PI * 2 * 3 - phaseMs / 700) * Math.sin(Math.PI * x)
  const noise = (hash01(Math.floor(x * 140) + Math.floor(phaseMs / 90) * 17) - 0.5) * 2
  return clean * lock + noise * (1 - lock) * 0.9 * Math.sin(Math.PI * x)
}

// ---------------------------------------------------------------------------
// Traversée : tunnel d'anneaux en perspective.
// ---------------------------------------------------------------------------

/**
 * Distance parcourue dans le tunnel, en « cycles d'anneaux », selon l'avancement 0..1 de la traversée.
 * La vitesse (dérivée × durée) monte de 0,5 à 2,4 cycles/s : sous la demi-période d'échantillonnage à 60 i/s
 * pour 10 anneaux, donc sans effet de roue de chariot.
 */
export const travelAt = (sp: number, durationMs: number) => (durationMs / 1000) * (0.5 * sp + (1.9 / 3) * sp ** 3)

/** Vitesse instantanée du tunnel, en cycles par seconde. */
export const tunnelSpeed = (sp: number) => 0.5 + 1.9 * sp * sp

/** Profondeur 0..1 d'un anneau (0 au loin, 1 près de la caméra). */
export const ringDepth = (index: number, count: number, travel: number) => frac(index / count + travel)

/** Rayon d'un anneau selon sa profondeur : perspective (loin = petit). */
export const ringRadius = (u: number, reach: number) => reach * u ** 2.2

/** Opacité d'un anneau : naît et meurt en douceur pour ne jamais « claquer » à l'écran. */
export const ringAlpha = (u: number) => Math.min(1, u * 6) * Math.min(1, (1 - u) * 4)

/** Luminosité maximale de l'ouverture du portail (alpha) : jamais de plein blanc. */
export const MAX_GLOW_ALPHA = 0.6

/** Ouverture du portail en fin de traversée : monte sur ~1,2 s. */
export function apertureAt(sp: number) {
  const ap = smoothstep(0.55, 1, sp)
  return { alpha: MAX_GLOW_ALPHA * ap, radius: 0.03 + 0.95 * ap ** 2.2 }
}

/** Reste de lueur au début de la révélation : décroît sur ~0,8 s, prolonge l'ouverture sans saut. */
export const afterglowAt = (sp: number) => MAX_GLOW_ALPHA * (1 - smoothstep(0, 0.28, sp))

// ---------------------------------------------------------------------------
// Anomalie : la Terre se fracture.
// ---------------------------------------------------------------------------

type Pt = readonly [number, number]

/** Sommets du cadre (sens horaire), en pourcentage de la scène. */
const BORDER: readonly Pt[] = [
  [0, 0],
  [45, 0],
  [100, 0],
  [100, 55],
  [100, 100],
  [55, 100],
  [0, 100],
  [0, 48],
]
/** Écart latéral du point de cassure de chaque fissure (déterministe). */
const KINK = [4.2, -3.6, 5, -4.4, 3.4, -5, 4.6, -3.2] as const

/** Points de cassure : milieu de chaque fissure rayonnante, décalé pour un tracé irrégulier. */
const KINKS: readonly Pt[] = BORDER.map(([x, y], i) => {
  const dx = x - IMPACT.x
  const dy = y - IMPACT.y
  const len = Math.hypot(dx, dy)
  return [IMPACT.x + dx * 0.5 + (-dy / len) * KINK[i], IMPACT.y + dy * 0.5 + (dx / len) * KINK[i]] as const
})

export type Shard = {
  /** Contour du fragment (point d'impact, cassure, coins), en pourcentage de la scène. */
  points: readonly Pt[]
  /** Déplacement vers l'extérieur en fin de dispersion (pourcentage de la scène) et rotation (degrés). */
  move: Pt
  rot: number
}

/** Fragments de la Terre : des coins autour du point d'impact, qui pavent exactement la scène. */
export const SHARDS: readonly Shard[] = BORDER.map((v, i) => {
  const j = (i + 1) % BORDER.length
  const points: Pt[] = [[IMPACT.x, IMPACT.y], KINKS[i], v, BORDER[j], KINKS[j]]
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length
  const len = Math.hypot(cx - IMPACT.x, cy - IMPACT.y) || 1
  const push = 5 + (i % 3) * 3.5
  return {
    points,
    move: [((cx - IMPACT.x) / len) * push, ((cy - IMPACT.y) / len) * push] as const,
    rot: (i % 2 ? -1 : 1) * (2 + (i % 4) * 1.6),
  }
})

/** Fissures : du point d'impact au bord, en passant par la cassure (premiers points de chaque fragment). */
export const CRACKS: readonly (readonly Pt[])[] = SHARDS.map((s) => s.points.slice(0, 3))

/** Calendrier d'un fragment sur l'horloge de l'anomalie (ms) : départ échelonné, puis dispersion accélérée. */
export const SHARD_DELAY_MS = (i: number) => 300 + (i % 4) * 50
export const SHARD_MS = 1500
/** Les fissures se tracent en 0,3 s puis s'estompent. */
export const CRACK_MS = 1400

/** Progression 0..1 d'un fragment à l'instant `ms` de l'anomalie (départ lent, fin rapide). */
export const shardProgress = (i: number, ms: number) => clamp01((ms - SHARD_DELAY_MS(i)) / SHARD_MS)

/** Opacité d'un fragment : presque pleine, puis il s'éteint sur le dernier tiers. */
export const shardAlpha = (p: number) => (p < 0.65 ? 1 - 0.1 * (p / 0.65) : 0.9 * (1 - (p - 0.65) / 0.35))

/** Aire d'un polygone (formule du lacet). */
export function polygonArea(points: readonly Pt[]) {
  let s = 0
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i]
    const [x2, y2] = points[(i + 1) % points.length]
    s += x1 * y2 - x2 * y1
  }
  return Math.abs(s) / 2
}
