import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { assertAllowedAppId } from '../src/security.js'

const chronos = '1:341624285020:web:43aec6e8d2d7888544c399'
const unrelated = '1:341624285020:web:d561a178ada6532e44c399'

describe('App Check : applications autorisées', () => {
  it('accepte uniquement l’application CHRONOS configurée', () => {
    expect(() => assertAllowedAppId(chronos, chronos)).not.toThrow()
    expect(() => assertAllowedAppId(chronos, ` ${unrelated} , ${chronos} `)).not.toThrow()
  })
  it('refuse un jeton d’une autre application du même projet', () => {
    expect(() => assertAllowedAppId(unrelated, chronos)).toThrow('invalide')
  })
  it('est fermé par défaut quand rien n’est configuré', () => {
    expect(() => assertAllowedAppId(chronos, '')).toThrow('invalide')
    expect(() => assertAllowedAppId(chronos, ' , ')).toThrow('invalide')
  })
})

// Chemin complet de `requireAppCheck` en « production » (variables d'émulateur retirées), SDK Admin simulé.
const verifyToken = vi.fn()
vi.mock('firebase-admin/app-check', () => ({ getAppCheck: () => ({ verifyToken }) }))

describe('requireAppCheck en production', () => {
  const request = (token?: string) => ({ header: (name: string) => (name.toLowerCase() === 'x-firebase-appcheck' ? token : undefined) }) as never
  beforeEach(() => {
    vi.stubEnv('GCLOUD_PROJECT', 'limam-prod')
    vi.stubEnv('FUNCTIONS_EMULATOR', '')
    vi.stubEnv('CHRONOS_APP_CHECK_APP_IDS', chronos)
    verifyToken.mockReset()
  })
  afterEach(() => vi.unstubAllEnvs())

  it('refuse l’absence de jeton', async () => {
    const { requireAppCheck } = await import('../src/security.js')
    await expect(requireAppCheck(request())).rejects.toMatchObject({ status: 401, code: 'app_check_required' })
  })
  it('refuse un jeton invalide (signature, expiration)', async () => {
    verifyToken.mockRejectedValue(new Error('invalid'))
    const { requireAppCheck } = await import('../src/security.js')
    await expect(requireAppCheck(request('jeton'))).rejects.toMatchObject({ status: 401, code: 'invalid_app_check' })
  })
  it('refuse un jeton valide émis pour une autre application du projet', async () => {
    verifyToken.mockResolvedValue({ appId: unrelated })
    const { requireAppCheck } = await import('../src/security.js')
    await expect(requireAppCheck(request('jeton'))).rejects.toMatchObject({ status: 401, code: 'invalid_app_check' })
  })
  it('accepte le jeton de l’application CHRONOS', async () => {
    verifyToken.mockResolvedValue({ appId: chronos })
    const { requireAppCheck } = await import('../src/security.js')
    await expect(requireAppCheck(request('jeton'))).resolves.toMatchObject({ appId: chronos })
  })
  it('fermé par défaut si la liste d’applications n’est pas configurée', async () => {
    vi.stubEnv('CHRONOS_APP_CHECK_APP_IDS', '')
    verifyToken.mockResolvedValue({ appId: chronos })
    const { requireAppCheck } = await import('../src/security.js')
    await expect(requireAppCheck(request('jeton'))).rejects.toMatchObject({ status: 401 })
  })
})
