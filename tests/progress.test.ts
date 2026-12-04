import { describe, expect, it } from 'vitest'
import {
  EMPTY_PROGRESS, clearCapsule, derive, livingStateFor, parseStored, restoreArchive, sanitizeProgress, sealCapsule, visitRoom, completeMission,
  type Universe,
} from '@/lib/progress-core'

const u: Universe = { archiveIds: new Set(['a', 'b', 'c', 'd']), roomSlugs: new Set(['gaia', 'vita']) }
const NOW = '2026-12-02T10:00:00.000Z'

describe('sanitizeProgress', () => {
  it('migre le schéma v0 sans version', () => {
    const s = sanitizeProgress({ restored: [{ id: 'a', at: '2026-01-01T00:00:00Z' }], visitedRooms: ['gaia'], missions: ['intro'], capsule: null }, u, NOW)
    expect(s.v).toBe(1)
    expect(s.restored).toEqual([{ id: 'a', at: '2026-01-01T00:00:00.000Z' }])
  })
  it('filtre doublons, identifiants inconnus et types invalides', () => {
    const s = sanitizeProgress({ restored: [{ id: 'a' }, { id: 'a' }, { id: 'zzz' }, 42, null, 'b'], visitedRooms: ['gaia', 'gaia', 'mars', 7], missions: ['lab', 'lab', 'hack'] }, u, NOW)
    expect(s.restored.map((r) => r.id)).toEqual(['a', 'b'])
    expect(s.visitedRooms).toEqual(['gaia'])
    expect(s.missions).toEqual(['lab'])
  })
  it.each([null, undefined, 3, 'x', [], true])('rejette la valeur non objet %p', (v) => {
    expect(sanitizeProgress(v, u)).toEqual(EMPTY_PROGRESS)
  })
  it('capsule invalide ignorée, textes bornés', () => {
    expect(sanitizeProgress({ capsule: { code: 1 } }, u).capsule).toBeNull()
    const c = { code: 'x', problem: 'p'.repeat(5000), innovation: 'i', action: 'a', signature: 's', sealedAt: NOW }
    expect(sanitizeProgress({ capsule: c }, u).capsule?.problem.length).toBe(500)
  })
})

describe('parseStored', () => {
  it('absent → null (permet de tenter la clé héritée)', () => expect(parseStored(null, u)).toBeNull())
  it('JSON corrompu → état vide, sans exception', () => expect(parseStored('{oops', u)).toEqual(EMPTY_PROGRESS))
})

describe('actions pures', () => {
  it('restaurer est idempotent et refuse les inconnus', () => {
    const s1 = restoreArchive(EMPTY_PROGRESS, 'a', u, NOW)
    expect(restoreArchive(s1, 'a', u, NOW)).toBe(s1)
    expect(restoreArchive(s1, 'nope', u, NOW)).toBe(s1)
    expect(s1.restored).toHaveLength(1)
  })
  it('visite de salle valide uniquement', () => {
    expect(visitRoom(EMPTY_PROGRESS, 'mars', u)).toBe(EMPTY_PROGRESS)
    expect(visitRoom(EMPTY_PROGRESS, 'vita', u).visitedRooms).toEqual(['vita'])
  })
  it('sceller la capsule complète la mission capsule', () => {
    const c = { code: 'c', problem: 'p', innovation: 'i', action: 'a', signature: 's', sealedAt: NOW }
    const s = sealCapsule(EMPTY_PROGRESS, c)
    expect(s.missions).toContain('capsule')
    expect(s.capsule).toEqual(c)
    expect(completeMission(s, 'capsule')).toBe(s)
  })
})

describe('clearCapsule', () => {
  it('retire seulement la capsule et sa mission', () => {
    const c = { code: 'c', problem: 'p', innovation: 'i', action: 'a', signature: 's', sealedAt: NOW }
    let s = restoreArchive(EMPTY_PROGRESS, 'a', u, NOW)
    s = visitRoom(s, 'gaia', u)
    s = completeMission(sealCapsule(s, c), 'lab')
    const t = clearCapsule(s)
    expect(t.capsule).toBeNull()
    expect(t.missions).toEqual(['lab'])
    expect(t.restored).toHaveLength(1)
    expect(t.visitedRooms).toEqual(['gaia'])
    expect(clearCapsule(t)).toBe(t)
  })
})

describe('livingState & derive', () => {
  it.each([[0, 0], [24, 0], [25, 1], [49, 1], [50, 2], [74, 2], [75, 3], [99, 3], [100, 4]])('%i %% → état %i', (pct, st) => {
    expect(livingStateFor(pct, 100)).toBe(st)
  })
  it('bornes : total nul, dépassement', () => {
    expect(livingStateFor(5, 0)).toBe(0)
    const s = { ...EMPTY_PROGRESS, restored: ['a', 'b', 'c', 'd'].map((id) => ({ id, at: NOW })) }
    const d = derive(s, 2)
    expect(d.restoredCount).toBe(2)
    expect(d.percent).toBe(100)
    expect(d.remaining).toBe(0)
  })
  it('20 archives : 5/20 = 25 % → état 1', () => expect(livingStateFor(5, 20)).toBe(1))
})
