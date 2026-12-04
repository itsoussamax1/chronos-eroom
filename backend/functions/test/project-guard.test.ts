import { describe, expect, it } from 'vitest'
import { assertDemoProject } from '../src/project.js'

describe('emulator project guard', () => {
  it('accepts demo projects and refuses production', () => {
    expect(assertDemoProject('demo-chronos-2046')).toBe('demo-chronos-2046')
    expect(() => assertDemoProject('limam-prod')).toThrow('non-demo interdit')
  })
})
