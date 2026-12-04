/**
 * Chronologie du portail temporel (CHR-01) : fonctions pures, sans React ni DOM.
 * Toutes les durées de la séquence automatique viennent d'ici, pour être mesurables par test.
 */

export type Scene = 'awaken' | 'transmission' | 'warp' | 'future' | 'anomaly' | 'mission'
export type AutoScene = Exclude<Scene, 'mission'>

/** Scènes automatiques, dans l'ordre. `mission` est l'écran d'arrivée (pas de durée). */
export const AUTO_SCENES: readonly AutoScene[] = ['awaken', 'transmission', 'warp', 'future', 'anomaly']
export const ORDER: readonly Scene[] = [...AUTO_SCENES, 'mission']

/** Durée de chaque scène automatique, en millisecondes. */
export const SCENE_MS: Record<AutoScene, number> = {
  awaken: 2200,
  transmission: 3200,
  warp: 2800,
  future: 3000,
  anomaly: 2000,
}

/** Plafond fixé par CHR-01 pour la séquence automatique (attente volontaire exclue). */
export const MAX_AUTO_MS = 15_000

/** Instant de début de chaque scène sur l'horloge de la séquence. */
export const START_MS: Record<Scene, number> = (() => {
  const out = {} as Record<Scene, number>
  let acc = 0
  for (const s of AUTO_SCENES) {
    out[s] = acc
    acc += SCENE_MS[s]
  }
  out.mission = acc
  return out
})()

/** Durée totale de la séquence automatique (hors attente volontaire du visiteur à l'activation du portail). */
export const AUTO_TOTAL_MS = START_MS.mission

/** Instant où le portail attend l'activation volontaire du visiteur (fin de la transmission). */
export const GATE_MS = START_MS.warp

/** Instant d'apparition de chaque ligne de la transmission, relatif au début de la scène. */
export const LINE_AT_MS = [250, 800, 1400, 2000, 2650] as const

export const STEP_COUNT = ORDER.length

export function stepNumber(scene: Scene) {
  return ORDER.indexOf(scene) + 1
}

/**
 * Scène courante à l'instant `t`. Tant que le portail n'est pas activé, la séquence reste
 * bloquée sur la transmission, quel que soit `t`.
 */
export function sceneAt(t: number, activated: boolean): Scene {
  const tt = activated ? t : Math.min(t, GATE_MS - 1)
  if (tt >= AUTO_TOTAL_MS) return 'mission'
  for (let i = AUTO_SCENES.length - 1; i >= 0; i--) {
    if (tt >= START_MS[AUTO_SCENES[i]]) return AUTO_SCENES[i]
  }
  return 'awaken'
}

/** Avancement 0..1 dans une scène automatique. */
export function sceneProgress(t: number, scene: AutoScene) {
  return Math.min(1, Math.max(0, (t - START_MS[scene]) / SCENE_MS[scene]))
}

export const YEAR_FROM = 2026
export const YEAR_TO = 2046

const ease = (p: number) => p * p * (3 - 2 * p)

/** Année affichée : montée accélérée pendant la traversée, chute brutale pendant l'anomalie. */
export function yearAt(t: number, scene: Scene) {
  if (scene === 'warp') return YEAR_FROM + Math.round((YEAR_TO - YEAR_FROM) * ease(sceneProgress(t, 'warp')))
  if (scene === 'anomaly') return YEAR_TO - Math.round((YEAR_TO - YEAR_FROM) * sceneProgress(t, 'anomaly'))
  return scene === 'awaken' || scene === 'transmission' ? YEAR_FROM : YEAR_TO
}

/** Nombre de lignes de transmission visibles à l'instant `t`. */
export function linesAt(t: number) {
  const rel = t - START_MS.transmission
  return LINE_AT_MS.filter((at) => rel >= at).length
}

/** Pas de l'horloge de la séquence (ms). */
export const TICK_MS = 60
