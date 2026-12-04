import { afterEach, describe, expect, it, vi } from 'vitest'

async function csp(env: Record<string, string>) {
  vi.resetModules()
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value)
  const config = (await import('../next.config.mjs')).default
  const rules = await config.headers!()
  const value = rules[0]!.headers.find((header) => header.key === 'Content-Security-Policy')!.value
  return Object.fromEntries(value.split('; ').map((part) => { const [name, ...rest] = part.split(' '); return [name, rest] }))
}

afterEach(() => vi.unstubAllEnvs())

describe('CSP et Firebase (hôtes réellement utilisés par le SDK Firebase 13)', () => {
  it('sans Firebase : aucun hôte tiers', async () => {
    const policy = await csp({ NEXT_PUBLIC_FIREBASE_APP_ID: '', NEXT_PUBLIC_CHRONOS_API_BASE_URL: '' })
    expect(policy['script-src']).toEqual(["'self'", "'unsafe-inline'"])
    expect(policy['connect-src']).toEqual(["'self'"])
    expect(policy['frame-src']).toBeUndefined()
  })

  it('avec Firebase : reCAPTCHA (api.js / enterprise.js) et échange App Check autorisés, rien de plus large', async () => {
    const policy = await csp({ NEXT_PUBLIC_FIREBASE_APP_ID: '1:1:web:abc', NEXT_PUBLIC_CHRONOS_API_BASE_URL: 'https://europe-west1-limam-prod.cloudfunctions.net/' })
    expect(policy['script-src']).toEqual(expect.arrayContaining(['https://www.google.com/recaptcha/', 'https://www.gstatic.com/recaptcha/']))
    expect(policy['connect-src']).toEqual(expect.arrayContaining(['https://europe-west1-limam-prod.cloudfunctions.net', 'https://content-firebaseappcheck.googleapis.com', 'https://www.google.com/recaptcha/', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com']))
    expect(policy['frame-src']).toEqual(['https://www.google.com/recaptcha/', 'https://recaptcha.google.com/recaptcha/'])
    for (const directive of ['script-src', 'connect-src', 'frame-src']) expect(policy[directive]).not.toContain('*')
  })
})
