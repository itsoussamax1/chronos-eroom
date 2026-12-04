import type { Request, Response } from 'express'
import type { ZodType } from 'zod'
import { MAX_BODY_BYTES } from './constants.js'
import { ApiError, safeError } from './errors.js'

const localOrigins = new Set(['http://localhost:3000', 'http://127.0.0.1:3000'])

function allowedOrigins() {
  const configured = (process.env.CHRONOS_ALLOWED_ORIGINS ?? '').split(',').map((value) => value.trim()).filter(Boolean)
  return new Set([...(process.env.FUNCTIONS_EMULATOR === 'true' ? localOrigins : []), ...configured])
}

export function cors(req: Request, res: Response) {
  const origin = req.header('origin')
  if (origin) {
    if (!allowedOrigins().has(origin)) throw new ApiError(403, 'origin_forbidden', 'Origine non autorisée.')
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Authorization,Content-Type,Idempotency-Key,X-Firebase-AppCheck,X-Chronos-Demo')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
}

export function parseBody<T>(req: Request, schema: ZodType<T>): T {
  const declared = Number(req.header('content-length') ?? 0)
  const bytes = Buffer.byteLength(JSON.stringify(req.body ?? {}))
  if (declared > MAX_BODY_BYTES || bytes > MAX_BODY_BYTES) throw new ApiError(413, 'body_too_large', 'Requête trop volumineuse.')
  const result = schema.safeParse(req.body)
  if (!result.success) throw new ApiError(400, 'invalid_input', result.error.issues[0]?.message ?? 'Données invalides.')
  return result.data
}

export function requireMethod(req: Request, ...methods: string[]) {
  if (!methods.includes(req.method)) throw new ApiError(405, 'method_not_allowed', 'Méthode non autorisée.')
}

export function rejectDemoWrite(req: Request) {
  if (req.header('x-chronos-demo') === '1') throw new ApiError(403, 'demo_isolated', 'Le mode démonstration ne publie aucune contribution.')
}

export async function endpoint(req: Request, res: Response, handler: () => Promise<unknown>) {
  try {
    cors(req, res)
    if (req.method === 'OPTIONS') { res.status(204).end(); return }
    const data = await handler()
    res.status(200).json({ ok: true, data })
  } catch (cause) {
    const error = safeError(cause)
    res.status(error.status).json({ ok: false, error: { code: error.code, message: error.message } })
  }
}
