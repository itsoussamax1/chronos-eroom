import { afterEach, describe, expect, it } from 'vitest'
import { endpoint } from '../src/http.js'

function exchange(method: string, origin?: string) {
  const headers: Record<string, string> = {}
  const result: { status: number; body?: unknown; headers: Record<string, string> } = { status: 0, headers }
  const req = { method, header: (name: string) => (name.toLowerCase() === 'origin' ? origin : undefined) }
  const res = {
    setHeader: (name: string, value: string) => { headers[name] = value },
    status(code: number) { result.status = code; return res },
    json(body: unknown) { result.body = body; return res },
    end() { return res },
  }
  return endpoint(req as never, res as never, async () => ({ ping: true })).then(() => result)
}

const original = process.env.CHRONOS_ALLOWED_ORIGINS
afterEach(() => { if (original === undefined) delete process.env.CHRONOS_ALLOWED_ORIGINS; else process.env.CHRONOS_ALLOWED_ORIGINS = original })

describe('CORS : liste blanche d’origines exactes', () => {
  it('fermé par défaut : toute origine navigateur est refusée sans configuration', async () => {
    delete process.env.CHRONOS_ALLOWED_ORIGINS
    expect((await exchange('GET', 'https://chronos.example')).status).toBe(403)
  })
  it('renvoie l’origine autorisée (jamais *) avec Vary', async () => {
    process.env.CHRONOS_ALLOWED_ORIGINS = 'https://chronos.example'
    const result = await exchange('GET', 'https://chronos.example')
    expect(result.status).toBe(200)
    expect(result.headers['Access-Control-Allow-Origin']).toBe('https://chronos.example')
    expect(result.headers['Vary']).toBe('Origin')
    expect(result.headers['Cache-Control']).toBe('no-store')
  })
  it('refuse les origines voisines : sous-domaine, schéma, port, barre finale', async () => {
    process.env.CHRONOS_ALLOWED_ORIGINS = 'https://chronos.example'
    for (const origin of ['https://evil.chronos.example', 'http://chronos.example', 'https://chronos.example:8443', 'https://chronos.example/', 'https://chronos.example.evil.test', 'null']) {
      expect((await exchange('GET', origin)).status).toBe(403)
    }
  })
  it('traite la préconnexion OPTIONS sans corps et refuse une origine inconnue', async () => {
    process.env.CHRONOS_ALLOWED_ORIGINS = 'https://chronos.example'
    expect((await exchange('OPTIONS', 'https://chronos.example')).status).toBe(204)
    expect((await exchange('OPTIONS', 'https://autre.example')).status).toBe(403)
  })
  it('un appel sans en-tête Origin (hors navigateur) n’est pas un contournement : l’authentification reste exigée par les endpoints', async () => {
    process.env.CHRONOS_ALLOWED_ORIGINS = 'https://chronos.example'
    const result = await exchange('GET')
    expect(result.status).toBe(200)
    expect(result.headers['Access-Control-Allow-Origin']).toBeUndefined()
  })
})
