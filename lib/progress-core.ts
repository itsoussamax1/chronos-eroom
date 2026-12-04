// Cœur pur de la progression (sans React ni stockage) : testable en environnement node.
// Contrat : docs/EXECUTION-PLAN.md §5 et docs/07-DATA-MODEL.md.

export const PROGRESS_SCHEMA_VERSION = 1
export const MISSION_IDS = ['intro', 'timeline', 'lab', 'earth', 'capsule', 'humans'] as const
export type MissionId = (typeof MISSION_IDS)[number]

/** 0–24 / 25–49 / 50–74 / 75–99 / 100 % */
export type LivingState = 0 | 1 | 2 | 3 | 4

export type Capsule = {
  code: string
  problem: string
  innovation: string
  action: string
  signature: string
  sealedAt: string
}

export type ProgressState = {
  v: typeof PROGRESS_SCHEMA_VERSION
  restored: { id: string; at: string }[]
  visitedRooms: string[]
  missions: MissionId[]
  capsule: Capsule | null
}

export type Universe = {
  archiveIds: ReadonlySet<string>
  roomSlugs: ReadonlySet<string>
}

export const EMPTY_PROGRESS: ProgressState = {
  v: PROGRESS_SCHEMA_VERSION,
  restored: [],
  visitedRooms: [],
  missions: [],
  capsule: null,
}

const MAX_TEXT = 500
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
const isStr = (x: unknown): x is string => typeof x === 'string'
const isoOrNow = (x: unknown, fallback: string) =>
  isStr(x) && !Number.isNaN(Date.parse(x)) ? new Date(x).toISOString() : fallback

function sanitizeCapsule(x: unknown): Capsule | null {
  if (!isObj(x)) return null
  const keys = ['code', 'problem', 'innovation', 'action', 'signature', 'sealedAt'] as const
  if (!keys.every((k) => isStr(x[k]))) return null
  const c = Object.fromEntries(keys.map((k) => [k, (x[k] as string).slice(0, MAX_TEXT)])) as Capsule
  return c
}

/** Accepte le schéma v0 (sans `v`) ou v1 ; retire inconnus, doublons, types invalides. Ne lève jamais. */
export function sanitizeProgress(raw: unknown, universe: Universe, nowIso = new Date().toISOString()): ProgressState {
  if (!isObj(raw)) return EMPTY_PROGRESS
  const seen = new Set<string>()
  const restored: ProgressState['restored'] = []
  if (Array.isArray(raw.restored)) {
    for (const r of raw.restored) {
      const id = isObj(r) ? r.id : isStr(r) ? r : undefined
      if (!isStr(id) || !universe.archiveIds.has(id) || seen.has(id)) continue
      seen.add(id)
      restored.push({ id, at: isoOrNow(isObj(r) ? r.at : undefined, nowIso) })
    }
  }
  const visitedRooms = Array.isArray(raw.visitedRooms)
    ? [...new Set(raw.visitedRooms.filter((s): s is string => isStr(s) && universe.roomSlugs.has(s)))]
    : []
  const missions = Array.isArray(raw.missions)
    ? [...new Set(raw.missions.filter((m): m is MissionId => (MISSION_IDS as readonly unknown[]).includes(m)))]
    : []
  return { v: PROGRESS_SCHEMA_VERSION, restored, visitedRooms, missions, capsule: sanitizeCapsule(raw.capsule) }
}

export function parseStored(text: string | null, universe: Universe, nowIso?: string): ProgressState | null {
  if (text == null) return null
  try {
    return sanitizeProgress(JSON.parse(text), universe, nowIso)
  } catch {
    return EMPTY_PROGRESS
  }
}

export function livingStateFor(restored: number, total: number): LivingState {
  if (total <= 0) return 0
  const pct = Math.min(100, Math.max(0, Math.floor((restored / total) * 100)))
  if (pct >= 100) return 4
  if (pct >= 75) return 3
  if (pct >= 50) return 2
  if (pct >= 25) return 1
  return 0
}

export function restoreArchive(s: ProgressState, id: string, u: Universe, nowIso = new Date().toISOString()) {
  if (!u.archiveIds.has(id) || s.restored.some((r) => r.id === id)) return s
  return { ...s, restored: [...s.restored, { id, at: nowIso }] }
}

export function visitRoom(s: ProgressState, slug: string, u: Universe) {
  if (!u.roomSlugs.has(slug) || s.visitedRooms.includes(slug)) return s
  return { ...s, visitedRooms: [...s.visitedRooms, slug] }
}

export function completeMission(s: ProgressState, id: MissionId) {
  if (!(MISSION_IDS as readonly string[]).includes(id) || s.missions.includes(id)) return s
  return { ...s, missions: [...s.missions, id] }
}

export function sealCapsule(s: ProgressState, c: Capsule) {
  const capsule = sanitizeCapsule(c)
  if (!capsule) return s
  return { ...completeMission(s, 'capsule'), capsule }
}

/** Retire la capsule et la mission `capsule` ; archives, salles et autres missions sont conservées. */
export function clearCapsule(s: ProgressState): ProgressState {
  if (!s.capsule && !s.missions.includes('capsule')) return s
  return { ...s, capsule: null, missions: s.missions.filter((m) => m !== 'capsule') }
}

export type Derived = {
  restoredCount: number
  total: number
  remaining: number
  percent: number
  ratio: number
  livingState: LivingState
}

export function derive(s: ProgressState, total: number): Derived {
  const restoredCount = Math.min(s.restored.length, total)
  const ratio = total > 0 ? restoredCount / total : 0
  return {
    restoredCount,
    total,
    remaining: Math.max(0, total - restoredCount),
    percent: Math.round(ratio * 100),
    ratio,
    livingState: livingStateFor(restoredCount, total),
  }
}
