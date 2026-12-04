import { describe, expect, it } from 'vitest'
import { ARCHIVES } from '@/lib/museum-data'

describe('smoke', () => {
  it('charge les archives', () => {
    expect(ARCHIVES.length).toBeGreaterThan(0)
  })
})
