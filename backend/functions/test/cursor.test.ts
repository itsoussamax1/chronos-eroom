import { describe, expect, it } from 'vitest'
import { signCursor, verifyCursor } from '../src/cursor.js'

describe('signed pagination cursors', () => {
  const secret = 'test-secret-with-enough-entropy'
  const payload = { kind: 'capsule', id: 'abc_12345678', at: '2026-12-03T00:00:00.000Z' }

  it('round-trips a valid cursor', () => expect(verifyCursor(signCursor(payload, secret), secret, 'capsule')).toEqual(payload))
  it('rejects tampering and cross-collection replay', () => {
    const cursor = signCursor(payload, secret)
    expect(() => verifyCursor(`${cursor}x`, secret, 'capsule')).toThrow('Curseur invalide')
    expect(() => verifyCursor(cursor, secret, 'scenario')).toThrow('Curseur invalide')
  })
})
