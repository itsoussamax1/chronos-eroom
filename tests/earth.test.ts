import { describe, expect, it } from 'vitest'
import { ARCHIVES, TOTAL_ARCHIVES, getArchive } from '@/lib/museum-data'
import { REGION_NAV, getRegionNav } from '@/components/earth/earth-logic'
import {
  CONTINENT_ORDER,
  REGIONS,
  archivesInRegion,
  constatLabel,
  filterArchives,
  globeDescription,
  groupByContinent,
  lensValueText,
  markersFor,
} from '@/components/earth/earth-data'

describe('constats de la lentille : fait sourcé ou scénario fictif', () => {
  it('chaque région a au moins un fait et un scénario', () => {
    for (const r of REGIONS) {
      expect(r.now.length, r.id).toBeGreaterThan(0)
      expect(r.future.length, r.id).toBeGreaterThan(0)
    }
  })

  it('chaque fait a au moins une source https consultée à une date réelle', () => {
    for (const r of REGIONS) {
      for (const f of r.now) {
        expect(f.kind).toBe('fait')
        expect(f.sources.length, f.id).toBeGreaterThanOrEqual(1)
        for (const s of f.sources) {
          expect(s.url, f.id).toMatch(/^https:\/\//)
          expect(s.label.length).toBeGreaterThan(5)
          expect(s.consultedOn, f.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
          expect(['page-lue', 'extrait']).toContain(s.verification)
        }
      }
    }
  })

  it('chaque scénario est étiqueté fictif, sans source factuelle', () => {
    for (const r of REGIONS) {
      for (const s of r.future) {
        expect(s.kind).toBe('scenario')
        expect(constatLabel(s)).toBe('Scénario fictif')
        expect('sources' in s).toBe(false)
      }
    }
    expect(constatLabel(REGIONS[0].now[0])).toBe('Fait sourcé')
  })

  it('les scénarios ne contiennent aucun chiffre (aucune prévision chiffrée inventée)', () => {
    for (const r of REGIONS) for (const s of r.future) expect(s.text, s.id).not.toMatch(/\d/)
  })

  it('identifiants uniques et liens vers des archives existantes ; un fait ne renvoie qu’à une archive historique, un scénario qu’à une fiction', () => {
    const ids = REGIONS.flatMap((r) => [...r.now, ...r.future].map((c) => c.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const r of REGIONS) {
      for (const c of [...r.now, ...r.future]) {
        for (const id of c.archiveIds ?? []) {
          const a = getArchive(id)
          expect(a, `${c.id} -> ${id}`).toBeDefined()
          expect(a!.status, `${c.id} -> ${id}`).toBe(c.kind === 'fait' ? 'historique' : 'fiction')
        }
      }
    }
  })
})

describe('lentille temporelle : texte de valeur', () => {
  it('décrit les bornes et l’intermédiaire avec fait/fiction', () => {
    expect(lensValueText(0)).toContain('2026')
    expect(lensValueText(100)).toContain('fictif')
    expect(lensValueText(35)).toBe('35 % du globe en 2046, scénario fictif, et 65 % en 2026, monde réel')
    expect(lensValueText(-5)).toBe(lensValueText(0))
    expect(lensValueText(150)).toBe(lensValueText(100))
  })
})

describe('archives : marqueurs, groupes et filtres dérivés de ARCHIVES', () => {
  it('un marqueur par archive, avec les coordonnées de museum-data', () => {
    const m = markersFor(ARCHIVES)
    expect(m).toHaveLength(TOTAL_ARCHIVES)
    for (const marker of m) {
      const a = getArchive(marker.id)!
      expect([marker.lat, marker.lon, marker.status]).toEqual([a.lat, a.lon, a.status])
    }
  })

  it('la liste alternative couvre toutes les archives, une seule fois', () => {
    const groups = groupByContinent(ARCHIVES)
    expect(groups.map((g) => g.continent)).toEqual(CONTINENT_ORDER)
    const ids = groups.flatMap((g) => g.archives.map((a) => a.id))
    expect(ids).toHaveLength(TOTAL_ARCHIVES)
    expect(new Set(ids).size).toBe(TOTAL_ARCHIVES)
    for (const g of groups) {
      const years = g.archives.map((a) => a.year)
      expect(years).toEqual([...years].sort((a, b) => a - b))
    }
  })

  it('filtre par salle et par année', () => {
    expect(filterArchives(ARCHIVES, { room: 'all', maxYear: 2046 })).toHaveLength(TOTAL_ARCHIVES)
    expect(filterArchives(ARCHIVES, { room: 'all', maxYear: 2006 })).toHaveLength(0)
    const gaia = filterArchives(ARCHIVES, { room: 'gaia', maxYear: 2046 })
    expect(gaia.length).toBeGreaterThan(0)
    expect(gaia.every((a) => a.room === 'gaia')).toBe(true)
    expect(filterArchives(ARCHIVES, { room: 'all', maxYear: 2020 }).every((a) => a.year <= 2020)).toBe(true)
  })

  it('les archives de la Mauritanie sont un sous-ensemble de l’Afrique', () => {
    const mr = archivesInRegion('mauritanie').map((a) => a.id)
    const af = archivesInRegion('afrique').map((a) => a.id)
    expect(mr.length).toBeGreaterThan(0)
    for (const id of mr) expect(af).toContain(id)
  })

  it('la description du globe reprend le total filtré', () => {
    expect(globeDescription(ARCHIVES)).toContain(`${TOTAL_ARCHIVES} archives`)
    expect(globeDescription([])).toContain('0 archives')
  })
})

describe('navigation par région (module client sans les textes des constats)', () => {
  it('REGION_NAV reprend exactement les identifiants, libellés et rotations de REGIONS', () => {
    expect(REGION_NAV.map((n) => [n.id, n.label, n.rot])).toEqual(REGIONS.map((r) => [r.id, r.label, r.rot]))
  })

  it('chaque région ouvre un continent de la liste alternative qui contient ses archives', () => {
    for (const n of REGION_NAV) {
      const inRegion = archivesInRegion(n.id)
      for (const a of inRegion) expect(a.continent, n.id).toBe(n.continent)
      expect(CONTINENT_ORDER).toContain(n.continent)
    }
    expect(getRegionNav('mauritanie').continent).toBe('Afrique')
  })

  it('la géométrie du globe est un module séparé : earth-logic n’importe ni d3-geo ni world-atlas ni les constats', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync('components/earth/earth-logic.ts', 'utf8')
    expect(src).not.toMatch(/from '[^']*(d3-geo|world-atlas|topojson|earth-data)/)
    const explorer = readFileSync('components/earth/earth-explorer.tsx', 'utf8')
    expect(explorer).not.toMatch(/from '[^']*(d3-geo|world-atlas|topojson|earth-data)/)
    expect(explorer).toMatch(/import\('\.\/earth-globe'\)/)
  })
})
