import { describe, expect, it } from 'vitest'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES, getArchive } from '@/lib/museum-data'
import {
  FIRST_YEAR,
  LAST_YEAR,
  PRESENT_YEAR,
  YEARS,
  brokenLinks,
  countLabel,
  expositionHref,
  filterArchives,
  groupByYear,
  phaseOf,
  progressOf,
} from '@/components/timeline/timeline-logic'

describe('timeline : données et liens', () => {
  it('chaque archive tient dans la plage 2006–2046 et possède une ligne d’année', () => {
    for (const a of ARCHIVES) {
      expect(a.year, a.id).toBeGreaterThanOrEqual(FIRST_YEAR)
      expect(a.year, a.id).toBeLessThanOrEqual(LAST_YEAR)
      expect(YEARS, a.id).toContain(a.year)
    }
  })

  it('tous les liens d’exposition et connexions pointent vers un identifiant existant', () => {
    expect(brokenLinks()).toEqual([])
    for (const a of ARCHIVES) {
      expect(expositionHref(a)).toBe(`/exposition/${a.id}`)
      expect(getArchive(a.id)).toBe(a)
    }
  })

  it('brokenLinks détecte une connexion cassée', () => {
    const bad = [{ ...ARCHIVES[0], related: ['inexistante'] }]
    expect(brokenLinks(bad)).toEqual([`${ARCHIVES[0].id} -> inexistante`])
  })

  it('le statut est cohérent avec la phase : faits jusqu’au présent, fiction après', () => {
    for (const a of ARCHIVES) {
      if (a.status === 'fiction') expect(a.year, a.id).toBeGreaterThan(PRESENT_YEAR)
      if (a.status === 'historique') expect(a.year, a.id).toBeLessThanOrEqual(PRESENT_YEAR)
      if (phaseOf(a.year) === 'futur') expect(a.status, a.id).toBe('fiction')
    }
  })
})

describe('timeline : filtres', () => {
  it('sans filtre, toutes les archives sont conservées (TOTAL_ARCHIVES)', () => {
    expect(filterArchives(ARCHIVES, [], 'tous')).toHaveLength(TOTAL_ARCHIVES)
  })

  it('le filtre de statut sépare faits et fiction sans perte', () => {
    const h = filterArchives(ARCHIVES, [], 'historique')
    const f = filterArchives(ARCHIVES, [], 'fiction')
    expect(h.every((a) => a.status === 'historique')).toBe(true)
    expect(f.every((a) => a.status === 'fiction')).toBe(true)
    expect(h.length + f.length).toBe(TOTAL_ARCHIVES)
  })

  it('le filtre de salle est une union, combinable avec le statut', () => {
    const [a, b] = ROOMS
    const both = filterArchives(ARCHIVES, [a.slug, b.slug], 'tous')
    expect(both.every((x) => x.room === a.slug || x.room === b.slug)).toBe(true)
    const onlyA = filterArchives(ARCHIVES, [a.slug], 'tous')
    const onlyB = filterArchives(ARCHIVES, [b.slug], 'tous')
    expect(both).toHaveLength(onlyA.length + onlyB.length)
    const hist = filterArchives(ARCHIVES, [a.slug], 'historique')
    expect(hist.every((x) => x.room === a.slug && x.status === 'historique')).toBe(true)
  })

  it('groupByYear est chronologique et ne perd rien', () => {
    const g = groupByYear(ARCHIVES)
    const years = [...g.keys()]
    expect(years).toEqual([...years].sort((x, y) => x - y))
    expect([...g.values()].flat()).toHaveLength(TOTAL_ARCHIVES)
  })

  it('countLabel est dérivé des totaux fournis', () => {
    expect(countLabel(TOTAL_ARCHIVES, TOTAL_ARCHIVES)).toBe(`${TOTAL_ARCHIVES} archives affichées sur ${TOTAL_ARCHIVES}.`)
    expect(countLabel(1, 20)).toBe('1 archive affichée sur 20.')
    expect(countLabel(0, 20)).toContain('Aucune archive')
  })
})

describe('timeline : repères temporels', () => {
  it('phaseOf distingue passé, présent et futur', () => {
    expect(phaseOf(FIRST_YEAR)).toBe('passe')
    expect(phaseOf(PRESENT_YEAR)).toBe('present')
    expect(phaseOf(PRESENT_YEAR + 1)).toBe('futur')
    expect(phaseOf(LAST_YEAR)).toBe('futur')
  })

  it('progressOf est borné entre 0 et 1', () => {
    expect(progressOf(FIRST_YEAR)).toBe(0)
    expect(progressOf(LAST_YEAR)).toBe(1)
    expect(progressOf(1900)).toBe(0)
    expect(progressOf(3000)).toBe(1)
  })
})
