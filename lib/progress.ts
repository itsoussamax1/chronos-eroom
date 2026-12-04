'use client'

import { useSyncExternalStore } from 'react'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES, roomTotal, type RoomSlug } from './museum-data'
import {
  EMPTY_PROGRESS,
  clearCapsule as coreClearCapsule,
  completeMission as coreCompleteMission,
  derive,
  parseStored,
  restoreArchive,
  sealCapsule as coreSealCapsule,
  visitRoom as coreVisitRoom,
  type Capsule,
  type MissionId,
  type ProgressState,
  type Universe,
} from './progress-core'

export type { Capsule, LivingState, MissionId, ProgressState } from './progress-core'

const KEY = 'chronos-2046:progress:v1'
const LEGACY_KEY = 'chronos-2046-progress' // schéma v0 : lu pour migration, jamais supprimé
const RESTORATION_SEEN_KEY = 'chronos-2046:restoration-seen' // séquence de restauration (components/hall/use-restoration.ts) : effacée avec la progression
const DEMO_KEY = 'chronos-2046:demo:v1' // sessionStorage uniquement, jamais fusionné avec la progression réelle

const universe: Universe = {
  archiveIds: new Set(ARCHIVES.map((a) => a.id)),
  roomSlugs: new Set(ROOMS.map((r) => r.slug)),
}
const TOTAL = TOTAL_ARCHIVES

function createStore(storage: () => Storage | null, keys: string[], persistKey: string) {
  let state: ProgressState = EMPTY_PROGRESS
  let loaded = false
  const listeners = new Set<() => void>()

  const load = () => {
    if (loaded || typeof window === 'undefined') return
    loaded = true
    try {
      const st = storage()
      if (!st) return
      for (const k of keys) {
        const parsed = parseStored(st.getItem(k), universe)
        if (parsed) {
          state = parsed
          break
        }
      }
    } catch {
      state = EMPTY_PROGRESS // stockage indisponible : la visite continue en mémoire
    }
  }
  const commit = (next: ProgressState) => {
    if (next === state) return false
    state = next
    try {
      storage()?.setItem(persistKey, JSON.stringify(next))
    } catch {} // quota ou mode privé : non bloquant
    listeners.forEach((l) => l())
    return true
  }
  return {
    get: () => (load(), state),
    server: () => EMPTY_PROGRESS,
    subscribe(l: () => void) {
      load()
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    update(fn: (s: ProgressState) => ProgressState) {
      load()
      return commit(fn(state))
    },
    reset: () => (load(), commit({ ...EMPTY_PROGRESS })),
  }
}

const safeLocal = () => (typeof window === 'undefined' ? null : window.localStorage)
const safeSession = () => (typeof window === 'undefined' ? null : window.sessionStorage)

const real = createStore(safeLocal, [KEY, LEGACY_KEY], KEY)
const demo = createStore(safeSession, [DEMO_KEY], DEMO_KEY)

export function roomLitCount(s: ProgressState, slug: RoomSlug) {
  const lit = ARCHIVES.filter((a) => a.room === slug && s.restored.some((r) => r.id === a.id)).length
  return { lit, total: roomTotal(slug) }
}

function view(s: ProgressState) {
  const d = derive(s, TOTAL)
  return {
    ...s,
    ...d,
    isRestored: (id: string) => s.restored.some((r) => r.id === id),
    roomProgress: (slug: RoomSlug) => roomLitCount(s, slug),
  }
}

export function useProgress() {
  return view(useSyncExternalStore(real.subscribe, real.get, real.server))
}

export const progressActions = {
  restore: (id: string) => real.update((s) => restoreArchive(s, id, universe)),
  visitRoom: (slug: string) => void real.update((s) => coreVisitRoom(s, slug, universe)),
  completeMission: (id: MissionId) => void real.update((s) => coreCompleteMission(s, id)),
  sealCapsule: (c: Capsule) => void real.update((s) => coreSealCapsule(s, c)),
  clearCapsule: () => void real.update(coreClearCapsule),
  reset: () => {
    real.reset()
    try {
      safeLocal()?.removeItem(LEGACY_KEY) // sinon l'ancien schéma serait re-migré au prochain chargement
      safeLocal()?.removeItem(RESTORATION_SEEN_KEY) // une nouvelle progression mérite sa propre séquence à 100 %
    } catch {}
  },
}

/** Mode démonstration (CHR-17) : état séparé, session uniquement, n'écrit jamais dans la progression réelle. */
export function useDemoMode() {
  return view(useSyncExternalStore(demo.subscribe, demo.get, demo.server))
}
export const demoActions = {
  restoreAll: () =>
    void demo.update((s) => ARCHIVES.reduce((acc, a) => restoreArchive(acc, a.id, universe), s)),
  reset: () => void demo.reset(),
}
