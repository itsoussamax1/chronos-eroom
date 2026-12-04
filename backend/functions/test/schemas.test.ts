import { describe, expect, it } from 'vitest'
import { capsuleSchema, commitmentSchema, scenarioSchema } from '../src/schemas.js'

describe('community validation', () => {
  it('requires explicit consent and strips no unknown fields', () => {
    expect(capsuleSchema.safeParse({ title: 'Mémoire', message: 'Pour 2046', consent: false }).success).toBe(false)
    expect(capsuleSchema.safeParse({ title: 'Mémoire', message: 'Pour 2046', consent: true, role: 'admin' }).success).toBe(false)
  })

  it('rejects markup and oversized content', () => {
    expect(commitmentSchema.safeParse({ commitment: '<img src=x>', horizon: '2046', consent: true }).success).toBe(false)
    expect(capsuleSchema.safeParse({ title: 'A'.repeat(81), message: 'ok', consent: true }).success).toBe(false)
  })

  it('accepts only a complete 100 point Future Lab allocation', () => {
    const base = { title: 'Ville sobre', summary: 'Un scénario partagé, pas une prédiction.', consent: true }
    const valid = { energy: 20, environment: 15, water: 20, health: 15, education: 15, technology: 15 }
    expect(scenarioSchema.safeParse({ ...base, allocations: valid }).success).toBe(true)
    expect(scenarioSchema.safeParse({ ...base, allocations: { ...valid, technology: 14 } }).success).toBe(false)
    expect(scenarioSchema.safeParse({ ...base, allocations: { ...valid, energy: 101 } }).success).toBe(false)
  })
})
