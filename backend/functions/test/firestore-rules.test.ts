import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'

const hasEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST)
describe.skipIf(!hasEmulator)('Firestore backend-only rules', () => {
  let env: RulesTestEnvironment
  beforeAll(async () => {
    if (process.env.GCLOUD_PROJECT && !process.env.GCLOUD_PROJECT.startsWith('demo-')) throw new Error('Production project forbidden')
    env = await initializeTestEnvironment({
      projectId: 'demo-chronos-2046',
      firestore: { rules: readFileSync('../firestore/chronos.rules', 'utf8') },
    })
  })
  afterAll(async () => env?.cleanup())

  it('denies unauthenticated and authenticated client access to every CHRONOS collection', async () => {
    for (const collection of ['chronos_capsules', 'chronos_commitments', 'chronos_future_scenarios', 'chronos_statistics', 'chronos_reports', 'chronos_moderators', 'chronos_moderation_logs', 'chronos_rate_limits']) {
      const guest = env.unauthenticatedContext().firestore()
      const user = env.authenticatedContext('existing-user', { role: 'admin' }).firestore()
      await expect(getDoc(doc(guest, collection, 'probe'))).rejects.toThrow()
      await expect(setDoc(doc(user, collection, 'probe'), { unsafe: true })).rejects.toThrow()
    }
  })
})
