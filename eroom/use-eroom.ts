'use client'

import { usePathname } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import type { EroomApi } from './boot'

export function eroom(): EroomApi | undefined {
  return typeof window === 'undefined' ? undefined : (window as unknown as { EROOM?: EroomApi }).EROOM
}

const subscribe = (fn: () => void) => eroom()?.on(fn) ?? (() => {})

/**
 * Niveau de sobriété EROOM pour la route rendue (0 = complet ... 4 = essentiel).
 * `null` pendant le rendu serveur et l'hydratation : le serveur ne connaît pas l'étape de la session, les composants
 * n'émettent donc aucune ressource optionnelle avant de connaître leur niveau.
 */
export function useEroomLevel(): number | null {
  const pathname = usePathname()
  return useSyncExternalStore(
    subscribe,
    () => eroom()?.levelFor(pathname) ?? 0,
    () => null,
  )
}

/** Formatage partagé des poids (Ko = 1 000 octets, comme l’indicateur et DevTools). */
export const kb = (b: number) => `${(b / 1000).toFixed(b < 10000 ? 1 : 0)} Ko`
