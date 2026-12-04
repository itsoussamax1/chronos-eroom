import { createHmac, timingSafeEqual } from 'node:crypto'
import { ApiError } from './errors.js'

export type CursorPayload = { at: string; id: string; kind: string }

export function signCursor(payload: CursorPayload, secret: string) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = createHmac('sha256', secret).update(data).digest('base64url')
  return `${data}.${signature}`
}

export function verifyCursor(cursor: string, secret: string, expectedKind: string): CursorPayload {
  const [data, signature, extra] = cursor.split('.')
  if (!data || !signature || extra) throw new ApiError(400, 'invalid_cursor', 'Curseur invalide.')
  const expected = createHmac('sha256', secret).update(data).digest()
  let actual: Buffer
  try { actual = Buffer.from(signature, 'base64url') } catch { throw new ApiError(400, 'invalid_cursor', 'Curseur invalide.') }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new ApiError(400, 'invalid_cursor', 'Curseur invalide.')
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString()) as CursorPayload
    if (payload.kind !== expectedKind || !payload.id || !payload.at) throw new Error('shape')
    return payload
  } catch {
    throw new ApiError(400, 'invalid_cursor', 'Curseur invalide.')
  }
}
