'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Séquence de restauration du Musée vivant (CHR-07) : ≈ 5 s, jouée une seule fois, sautable, jamais bloquante.
 *
 * Isolation : ce hook reçoit uniquement `complete`, dérivé de `useProgress` (progression réelle). Il n'a aucun
 * lien avec `useDemoMode` : la démonstration ne déclenche ni ne consomme jamais la séquence.
 *
 * Mémorisation : clé `localStorage` dédiée, posée au démarrage de la séquence (un rechargement en cours de route
 * ne la rejoue pas) et relue pour vérifier qu'elle est bien persistée. Si le stockage est indisponible, la séquence
 * n'est pas jouée du tout (mieux vaut l'état final statique qu'un rejeu à chaque visite) ; le lien « Revoir la
 * restauration » reste utilisable.
 */
export const RESTORATION_SEEN_KEY = 'chronos-2046:restoration-seen'

/** Nombre de salles qui s'allument à tour de rôle. */
export const DOOR_COUNT = 6
/** Premier allumage, puis écart entre deux salles (ms). */
export const DOOR_START = 500
export const DOOR_GAP = 480
/** Scellement du portail : après la dernière salle (500 + 5 × 480 = 2900 ms). */
export const SEAL_AT = 3300
/** Fin de la séquence : l'invitation vers l'épilogue est alors complète. */
export const DONE_AT = 5200

export type Restoration = {
  /** Séquence en cours. */
  playing: boolean
  /** Salles déjà allumées (0 à DOOR_COUNT). Vaut DOOR_COUNT hors séquence (état final). */
  step: number
  /** Portail scellé. Vrai hors séquence (état final). */
  sealed: boolean
  skip(): void
  replay(): void
}

/** Lit puis pose la clé ; faux si déjà vue ou si le stockage est indisponible. */
function consumeFirstPlay(): boolean {
  try {
    if (window.localStorage.getItem(RESTORATION_SEEN_KEY)) return false
    window.localStorage.setItem(RESTORATION_SEEN_KEY, '1')
    return window.localStorage.getItem(RESTORATION_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function useRestoration(complete: boolean, reduced: boolean): Restoration {
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(DOOR_COUNT)
  const [sealed, setSealed] = useState(true)
  const [runId, setRunId] = useState(0)
  const decided = useRef(false)

  const begin = useCallback(() => {
    setStep(0)
    setSealed(false)
    setPlaying(true)
    setRunId((n) => n + 1)
  }, [])

  const finish = useCallback(() => {
    setStep(DOOR_COUNT)
    setSealed(true)
    setPlaying(false)
  }, [])

  // Décision unique par montage. En mouvement réduit, ni lecture ni consommation de la clé : l'état final statique
  // suffit. Le démarrage passe par une minuterie (pas de setState synchrone dans l'effet) ; sans nettoyage exprès :
  // en mode strict de développement, l'effet est rejoué et la décision déjà prise ne doit pas être annulée.
  useEffect(() => {
    if (!complete || reduced || decided.current) return
    decided.current = true
    if (consumeFirstPlay()) window.setTimeout(begin, 0)
  }, [complete, reduced, begin])

  // Minuteries de la séquence ; nettoyées si le visiteur la saute ou quitte la page.
  useEffect(() => {
    if (!playing) return
    const ids: number[] = []
    for (let i = 0; i < DOOR_COUNT; i++) ids.push(window.setTimeout(() => setStep(i + 1), DOOR_START + i * DOOR_GAP))
    ids.push(window.setTimeout(() => setSealed(true), SEAL_AT))
    ids.push(window.setTimeout(finish, DONE_AT))
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [playing, runId, finish])

  // Échap saute la séquence (jamais bloquante).
  useEffect(() => {
    if (!playing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, finish])

  // Mouvement réduit ou progression incomplète : jamais de séquence, état final immédiat.
  const active = playing && complete && !reduced
  return {
    playing: active,
    step: active ? step : DOOR_COUNT,
    sealed: active ? sealed : true,
    skip: finish,
    replay: () => {
      if (complete && !reduced) begin()
    },
  }
}
