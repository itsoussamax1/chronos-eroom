import { describe, expect, it } from 'vitest'
import { BUDGET, INDICATOR_KEYS, LEVER_KEYS, PRESETS, ZERO_ALLOC, simulate, validateAllocation, type Alloc } from '@/lib/future-engine'
import {
  LAB_MISSIONS, LAB_MISSIONS_KEY, bestLeverFor, evaluateMission, parseDone, serializeDone,
} from '@/components/lab/lab-missions'
import { describeWorld, indicatorBreakdown, mainTradeoffs, quickSummary, worldLayers } from '@/components/lab/lab-model'

const a = (sante: number, education: number, energie: number, eau: number, tech: number, env: number): Alloc => ({ sante, education, energie, eau, tech, env })

/** Pour chaque mission : au moins deux répartitions gagnantes différentes (plusieurs solutions) et une perdante. */
const SOLUTIONS: Record<string, Alloc[]> = {
  planete: [a(30, 10, 15, 5, 10, 30), a(5, 5, 5, 5, 20, 60)],
  eau: [a(5, 5, 5, 20, 40, 25), a(50, 5, 10, 25, 5, 5)],
  sante: [a(65, 5, 10, 10, 5, 5), a(5, 10, 5, 45, 25, 10)],
  inclusion: [a(30, 20, 5, 5, 20, 20), a(5, 20, 5, 5, 35, 30)],
}
const LOSING: Record<string, Alloc> = {
  planete: PRESETS[1].alloc as Alloc, // tout technologique : biodiversité et climat chutent
  eau: a(0, 0, 0, 0, 0, 100),
  sante: a(0, 0, 0, 100, 0, 0),
  inclusion: PRESETS[1].alloc as Alloc,
}

describe('missions du laboratoire : définition', () => {
  it('quatre missions distinctes, chacune complète', () => {
    expect(LAB_MISSIONS).toHaveLength(4)
    expect(new Set(LAB_MISSIONS.map((m) => m.id)).size).toBe(4)
    expect(LAB_MISSIONS.map((m) => m.id)).not.toContain('lab') // la mission globale reste distincte
    for (const m of LAB_MISSIONS) {
      expect(m.title.length).toBeGreaterThan(0)
      expect(m.statement.length).toBeGreaterThan(20)
      expect(m.hint.length).toBeGreaterThan(20)
      expect(m.success.length).toBeGreaterThan(20)
      expect(m.criteria.length).toBeGreaterThanOrEqual(3)
      for (const c of m.criteria) {
        expect(INDICATOR_KEYS).toContain(c.indicator)
        expect(c.min).toBeGreaterThan(0)
        expect(c.min).toBeLessThanOrEqual(100)
      }
    }
  })
})

describe('missions du laboratoire : réalisables', () => {
  for (const m of LAB_MISSIONS) {
    it(`${m.id} : plusieurs allocations valides la réussissent`, () => {
      expect(SOLUTIONS[m.id].length).toBeGreaterThanOrEqual(2)
      for (const alloc of SOLUTIONS[m.id]) {
        expect(validateAllocation(alloc).ok).toBe(true) // somme exactement 100
        const ev = evaluateMission(m, alloc)
        expect(ev.complete).toBe(true)
        expect(ev.met).toBe(true)
        expect(ev.criteria.every((c) => c.met && c.gap === 0)).toBe(true)
        expect(ev.feedback).toBe(m.success)
      }
      expect(JSON.stringify(SOLUTIONS[m.id][0])).not.toBe(JSON.stringify(SOLUTIONS[m.id][1]))
    })

    it(`${m.id} : une allocation valide non gagnante échoue avec un retour constructif`, () => {
      const alloc = LOSING[m.id]
      expect(validateAllocation(alloc).ok).toBe(true)
      const ev = evaluateMission(m, alloc)
      expect(ev.complete).toBe(true)
      expect(ev.met).toBe(false)
      const failing = ev.criteria.filter((c) => !c.met)
      expect(failing.length).toBeGreaterThan(0)
      for (const c of failing) {
        expect(c.gap).toBe(c.min - c.value)
        expect(ev.feedback).toContain(c.label)
      }
      expect(ev.feedback).toMatch(/levier le plus efficace/)
      expect(ev.feedback).toMatch(/pas une seule bonne réponse/)
    })

    it(`${m.id} : les critères sont ceux de simulate()`, () => {
      const sim = simulate(SOLUTIONS[m.id][0])
      const ev = evaluateMission(m, SOLUTIONS[m.id][0])
      for (const c of ev.criteria) expect(c.value).toBe(sim.indicators.find((i) => i.key === c.indicator)?.value)
    })
  }

  it('aucun préréglage ne réussit une mission sans effort', () => {
    for (const p of PRESETS) for (const m of LAB_MISSIONS) expect(evaluateMission(m, p.alloc as Alloc).met).toBe(false)
  })
})

describe('missions du laboratoire : budget incomplet', () => {
  it('une allocation partielle ne peut pas réussir, même si les indicateurs suffiraient', () => {
    for (const m of LAB_MISSIONS) {
      const partial = { ...SOLUTIONS[m.id][0], env: SOLUTIONS[m.id][0].env - 5 }
      const ev = evaluateMission(m, partial)
      expect(ev.complete).toBe(false)
      expect(ev.met).toBe(false)
      expect(ev.feedback).toMatch(/Répartissez encore 5 unités/)
    }
  })
  it('budget vide et budget dépassé sont expliqués', () => {
    expect(evaluateMission(LAB_MISSIONS[0], { ...ZERO_ALLOC }).feedback).toMatch(/Répartissez encore 100 unités/)
    expect(evaluateMission(LAB_MISSIONS[0], a(100, 100, 0, 0, 0, 0)).feedback).toMatch(/dépassé/)
  })
  it('ne modifie jamais son entrée', () => {
    const alloc = Object.freeze({ ...SOLUTIONS.eau[0] })
    expect(() => evaluateMission(LAB_MISSIONS[1], alloc)).not.toThrow()
  })
})

describe('bestLeverFor', () => {
  it('renvoie le levier au poids le plus élevé des hypothèses', () => {
    expect(bestLeverFor('water').lever).toBe('eau')
    expect(bestLeverFor('bio').lever).toBe('env')
    expect(bestLeverFor('innov').lever).toBe('tech')
    expect(bestLeverFor('social').lever).toBe('education')
  })
})

describe('stockage de réussite', () => {
  it('clé dédiée, distincte de la progression du musée', () => {
    expect(LAB_MISSIONS_KEY).toBe('chronos-2046:lab-missions:v1')
    expect(LAB_MISSIONS_KEY).not.toContain('progress')
  })
  it('lecture tolérante : jamais d’exception, identifiants connus uniquement, sans doublon', () => {
    expect(parseDone(null)).toEqual([])
    expect(parseDone('')).toEqual([])
    expect(parseDone('pas du json')).toEqual([])
    expect(parseDone('{"done":"eau"}')).toEqual([])
    expect(parseDone('[1,2]')).toEqual([])
    expect(parseDone('{"done":["eau","eau","inconnue","lab",42]}')).toEqual(['eau'])
  })
  it('aller-retour de sérialisation', () => {
    expect(parseDone(serializeDone(['sante', 'planete', 'x']))).toEqual(['planete', 'sante'])
  })
})

describe('lecture pédagogique (modèle)', () => {
  const eq = simulate(PRESETS[0].alloc as Alloc)
  const tech = simulate(PRESETS[1].alloc as Alloc)
  const zero = simulate({ ...ZERO_ALLOC })

  it('couches du diorama : bornées et cohérentes avec les leviers', () => {
    const none = worldLayers(zero)
    expect([none.panels, none.lamps, none.trees, none.wells, none.taps, none.clinicWings, none.schoolWindows, none.books, none.antennas, none.drones, none.sensors]).toEqual(new Array(11).fill(0))
    const l = worldLayers(tech)
    expect(l.antennas).toBe(3)
    expect(l.drones).toBe(4)
    expect(l.sensors).toBe(6)
    expect(l.trees).toBeLessThan(worldLayers(simulate(PRESETS[2].alloc as Alloc)).trees)
    for (const k of Object.values(worldLayers(eq).tone)) {
      expect(k).toBeGreaterThanOrEqual(0)
      expect(k).toBeLessThanOrEqual(1)
    }
  })
  it('description textuelle : une ligne par levier, sans exception à vide', () => {
    expect(describeWorld(eq).map((x) => x.id)).toEqual(['energie', 'env', 'eau', 'sante', 'education', 'tech'])
    expect(describeWorld(zero).every((x) => x.text.length > 0)).toBe(true)
  })
  it('résumé : 3 à 4 phrases pour un budget engagé, invitation sinon', () => {
    expect(quickSummary(zero)).toHaveLength(1)
    for (const s of [eq, tech]) {
      const q = quickSummary(s)
      expect(q.length).toBeGreaterThanOrEqual(3)
      expect(q.length).toBeLessThanOrEqual(4)
    }
    expect(quickSummary(tech).join(' ')).toMatch(/Prix principal : la technologie retire/)
    expect(quickSummary(simulate(a(15, 20, 20, 15, 10, 5))).join(' ')).not.toMatch(/prédi/i)
  })
  it('gains et pertes : toujours renseignés, pénalités reflétées', () => {
    for (const s of [eq, tech, zero]) {
      const t = mainTradeoffs(s)
      if (s.total > 0) {
        expect(t.gains.length).toBeGreaterThan(0)
        expect(t.losses.length).toBeGreaterThan(0)
      }
    }
    expect(mainTradeoffs(tech).losses.join(' ')).toMatch(/Biodiversité : −/)
    const bio = tech.indicators.find((i) => i.key === 'bio')!
    expect(indicatorBreakdown(bio, tech.alloc).losses[0].text).toContain('−')
  })
  it('somme des leviers connue', () => {
    expect(LEVER_KEYS.reduce((s, k) => s + (PRESETS[0].alloc as Alloc)[k], 0)).toBe(BUDGET)
  })
})
