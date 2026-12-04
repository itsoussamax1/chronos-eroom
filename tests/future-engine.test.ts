import { describe, expect, it } from 'vitest'
import {
  BUDGET, ENGINE_VERSION, INDICATOR_KEYS, LEVER_KEYS, PRESETS, ZERO_ALLOC, compare, simulate, validateAllocation,
  type Alloc,
} from '@/lib/future-engine'

const ok = (a: Alloc): Alloc => {
  const r = validateAllocation(a)
  if (!r.ok) throw new Error(r.errors.join(' | '))
  return r.value
}
const base: Alloc = { sante: 20, education: 20, energie: 20, eau: 20, tech: 10, env: 10 }

describe('validateAllocation : budget', () => {
  it('accepte une somme de 100', () => {
    const r = validateAllocation(base)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value).toEqual(base)
  })
  it('refuse 99 avec un message français', () => {
    const r = validateAllocation({ ...base, env: 9 })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/Budget incomplet.*99.*1 à répartir/)
  })
  it('refuse 101 avec un message français', () => {
    const r = validateAllocation({ ...base, env: 11 })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/Budget dépassé.*101.*1 en trop/)
  })
  it('accepte les allocations extrêmes (100 sur un seul levier)', () => {
    for (const k of LEVER_KEYS) {
      expect(validateAllocation({ ...ZERO_ALLOC, [k]: 100 }).ok).toBe(true)
    }
  })
  it('refuse l\'allocation nulle (somme 0)', () => {
    expect(validateAllocation({ ...ZERO_ALLOC }).ok).toBe(false)
  })
  it('les préréglages sont valides', () => {
    for (const p of PRESETS) expect(validateAllocation(p.alloc).ok, p.name).toBe(true)
  })
})

describe('validateAllocation : valeurs invalides', () => {
  const bad = (patch: Record<string, unknown>) => validateAllocation({ ...base, ...patch })
  it.each([
    ['NaN', { env: NaN }],
    ['Infinity', { env: Infinity }],
    ['-Infinity', { env: -Infinity }],
    ['négatif', { env: -10, sante: 40 }],
    ['flottant', { env: 9.5, sante: 20.5 }],
    ['supérieur à 100', { env: 101, sante: 0, education: 0, energie: 0, eau: 0, tech: -1 }],
    ['chaîne', { env: '10' }],
    ['null', { env: null }],
    ['undefined', { env: undefined }],
    ['booléen', { env: true }],
  ])('refuse %s', (_n, patch) => {
    const r = bad(patch)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.errors.length).toBeGreaterThan(0)
      expect(r.errors.every((e) => /[a-zé]/.test(e))).toBe(true)
    }
  })
  it('refuse une clé inconnue, même avec une somme de 100', () => {
    const r = validateAllocation({ ...base, bonus: 0 })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.join(' ')).toContain('Levier inconnu')
  })
  it('refuse une clé manquante', () => {
    const { env: _env, ...rest } = base
    void _env
    const r = validateAllocation(rest)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.join(' ')).toContain('Levier manquant')
  })
  it.each([null, undefined, 42, 'x', [], [1, 2, 3], true])('refuse la valeur non objet %p', (v) => {
    expect(validateAllocation(v).ok).toBe(false)
  })
  it('ne lit pas les clés héritées du prototype', () => {
    const proto = Object.create(base) as unknown
    expect(validateAllocation(proto).ok).toBe(false)
  })
  it('ne modifie pas l\'entrée et renvoie une copie figée', () => {
    const input = Object.freeze({ ...base })
    const r = validateAllocation(input)
    expect(input).toEqual(base)
    if (r.ok) {
      expect(r.value).not.toBe(input)
      expect(Object.isFrozen(r.value)).toBe(true)
    }
  })
})

describe('simulate', () => {
  it('est déterministe sur 100 appels', () => {
    const a = ok(base)
    const first = JSON.stringify(simulate(a))
    for (let i = 0; i < 100; i++) expect(JSON.stringify(simulate(a))).toBe(first)
  })
  it('donne le même résultat pour des objets distincts de même contenu', () => {
    expect(simulate({ ...base })).toEqual(simulate({ ...base }))
  })
  it('produit exactement six indicateurs dans l\'ordre, bornés à 0-100 pour toutes les allocations extrêmes', () => {
    const cases: Alloc[] = [
      ZERO_ALLOC,
      ...LEVER_KEYS.map((k) => ({ ...ZERO_ALLOC, [k]: 100 })),
      ...PRESETS.map((p) => p.alloc),
    ]
    for (const c of cases) {
      const r = simulate(c)
      expect(r.indicators.map((i) => i.key)).toEqual([...INDICATOR_KEYS])
      for (const i of r.indicators) {
        expect(Number.isInteger(i.value)).toBe(true)
        expect(i.value).toBeGreaterThanOrEqual(0)
        expect(i.value).toBeLessThanOrEqual(100)
      }
    }
  })
  it('borne même les entrées hors contrat (NaN, négatif, énorme)', () => {
    const r = simulate({ sante: NaN, education: -50, energie: 1e9, eau: Infinity, tech: 100, env: 0 })
    for (const i of r.indicators) {
      expect(i.value).toBeGreaterThanOrEqual(0)
      expect(i.value).toBeLessThanOrEqual(100)
    }
    for (const k of LEVER_KEYS) expect(r.alloc[k]).toBeGreaterThanOrEqual(0)
    for (const k of LEVER_KEYS) expect(r.alloc[k]).toBeLessThanOrEqual(100)
  })
  it('chaque indicateur porte un texte de compromis non vide', () => {
    for (const p of [ZERO_ALLOC, base, ...PRESETS.map((x) => x.alloc)]) {
      for (const i of simulate(p).indicators) {
        expect(i.tradeoff.length).toBeGreaterThan(20)
        expect(['fragile', 'moyen', 'solide']).toContain(i.level)
      }
    }
  })
  it('explique la pénalité technologique et le coût d\'un levier non financé', () => {
    const r = simulate({ sante: 0, education: 0, energie: 0, eau: 0, tech: 100, env: 0 })
    const climate = r.indicators.find((i) => i.key === 'climate')!
    const bio = r.indicators.find((i) => i.key === 'bio')!
    expect(climate.penalty).toBe(42)
    expect(bio.penalty).toBe(32)
    expect(climate.tradeoff).toMatch(/pénalité/)
    expect(bio.tradeoff).toMatch(/non financé/)
  })
  it('reflète les compromis : plus de technologie dégrade la biodiversité à partir du seuil', () => {
    const low = simulate({ sante: 20, education: 20, energie: 20, eau: 20, tech: 0, env: 20 })
    const high = simulate({ sante: 10, education: 10, energie: 10, eau: 10, tech: 40, env: 20 })
    const bio = (r: ReturnType<typeof simulate>) => r.indicators.find((i) => i.key === 'bio')!.value
    const innov = (r: ReturnType<typeof simulate>) => r.indicators.find((i) => i.key === 'innov')!.value
    expect(bio(high)).toBeLessThan(bio(low))
    expect(innov(high)).toBeGreaterThan(innov(low))
  })
  it('signale un aperçu intermédiaire quand la somme n\'est pas 100', () => {
    expect(simulate({ ...ZERO_ALLOC, env: 40 })).toMatchObject({ complete: false, total: 40 })
    expect(simulate(base)).toMatchObject({ complete: true, total: BUDGET, engineVersion: ENGINE_VERSION })
  })
  it('n\'expose aucun score global unique', () => {
    const r = simulate(base) as unknown as Record<string, unknown>
    const forbidden = /^(hope|score|index|indice|global|overall|total_?score|average|moyenne|esperance)$/i
    expect(Object.keys(r).filter((k) => forbidden.test(k))).toEqual([])
    expect(Object.keys(r).sort()).toEqual(
      ['alloc', 'complete', 'engineVersion', 'indicators', 'notes', 'summary', 'total'],
    )
    const json = JSON.stringify(r)
    expect(json).not.toMatch(/espérance|hope/i)
    expect(r.indicators).toHaveLength(6)
  })
  it('ne modifie pas l\'entrée (même gelée) et ne renvoie pas la même référence', () => {
    const input = Object.freeze({ ...base })
    const snapshot = JSON.stringify(input)
    const r = simulate(input)
    expect(JSON.stringify(input)).toBe(snapshot)
    expect(r.alloc).not.toBe(input)
    r.alloc.env = 99
    r.indicators[0].value = -5
    expect(simulate(input).indicators[0].value).not.toBe(-5)
    expect(input.env).toBe(10)
  })
  it('expose la version du moteur', () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+$/)
  })
})

describe('compare', () => {
  it('compare indicateur par indicateur sans total', () => {
    const rows = compare(simulate(PRESETS[0].alloc), simulate(PRESETS[1].alloc))
    expect(rows).toHaveLength(6)
    for (const r of rows) {
      expect(r.delta).toBe(r.b - r.a)
      expect(r.text).toContain(r.label)
    }
    expect(compare(simulate(base), simulate(base)).every((r) => r.delta === 0 && /identique/.test(r.text))).toBe(true)
  })
})
