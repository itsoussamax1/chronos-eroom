import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { createCapsule, moderation, publicList, report, stats } from '../src/handlers.js'
import { DATABASE_ID } from '../src/database.js'
import { COLLECTIONS } from '../src/constants.js'

const emulated = Boolean(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST)

type Reply = { status: number; body: { ok: boolean; data?: Record<string, unknown>; error?: { code: string } } }
function call(handler: (req: never, res: never) => Promise<void>, options: { method?: string; headers?: Record<string, string>; body?: unknown; query?: Record<string, string>; ip?: string; forwarded?: string } = {}) {
  const headers = Object.fromEntries(Object.entries(options.headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]))
  if (options.forwarded) headers['x-forwarded-for'] = options.forwarded
  const reply: Reply = { status: 0, body: { ok: false } }
  const req = { method: options.method ?? 'GET', body: options.body, query: options.query ?? {}, header: (name: string) => headers[name.toLowerCase()], socket: { remoteAddress: options.ip ?? '10.0.0.1' } }
  const res = { setHeader: () => res, status(code: number) { reply.status = code; return res }, json(body: Reply['body']) { reply.body = body; return res }, end() { return res } }
  return handler(req as never, res as never).then(() => reply)
}

const capsule = { title: 'Une capsule', message: 'Un message pour 2046', consent: true }
let counter = 0
const post = (forwarded: string, extra: Record<string, string> = {}, body: unknown = capsule) =>
  call(createCapsule as never, { method: 'POST', body, forwarded, headers: { 'idempotency-key': `integration-key-${++counter}-padding`, ...extra } })

async function idTokenFor(uid: string) {
  const custom = await getAuth().createCustomToken(uid)
  const response = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: custom, returnSecureToken: true }),
  })
  return (await response.json() as { idToken: string }).idToken
}

describe.skipIf(!emulated)('API CHRONOS sur la base dédiée (émulateurs Firestore + Auth, projet demo-*)', () => {
  const chronos = () => getFirestore(DATABASE_ID)
  const fallback = () => getFirestore()

  beforeAll(() => {
    if (!(process.env.GCLOUD_PROJECT ?? '').startsWith('demo-')) throw new Error('Projet non-demo interdit')
    if (!getApps().length) initializeApp({ projectId: process.env.GCLOUD_PROJECT })
  })
  beforeEach(async () => {
    for (const name of Object.values(COLLECTIONS)) {
      for (const database of [chronos(), fallback()]) await database.recursiveDelete(database.collection(name))
    }
  })
  afterAll(async () => { await chronos().terminate().catch(() => undefined) })

  it('écrit uniquement dans la base `chronos`, jamais dans la base par défaut', async () => {
    const reply = await post('203.0.113.10')
    expect(reply.status).toBe(200)
    expect(reply.body.data).toMatchObject({ status: 'pending', duplicate: false })
    expect((await chronos().collection(COLLECTIONS.capsule).get()).size).toBe(1)
    for (const name of Object.values(COLLECTIONS)) expect((await fallback().collection(name).get()).size, `base par défaut : ${name}`).toBe(0)
  })

  it('idempotence : même clé = même contribution ; consentement et corps invalides refusés', async () => {
    const key = { 'idempotency-key': 'idempotency-key-0000001' }
    const first = await call(createCapsule as never, { method: 'POST', body: capsule, forwarded: '203.0.113.11', headers: key })
    const again = await call(createCapsule as never, { method: 'POST', body: capsule, forwarded: '203.0.113.11', headers: key })
    expect(again.body.data).toMatchObject({ id: first.body.data?.id, duplicate: true })
    expect((await post('203.0.113.11', {}, { ...capsule, consent: false })).body.error?.code).toBe('invalid_input')
    expect((await post('203.0.113.11', {}, { ...capsule, title: '<script>' })).status).toBe(400)
    expect((await call(createCapsule as never, { method: 'POST', body: capsule, forwarded: '203.0.113.11' })).body.error?.code).toBe('idempotency_required')
  })

  it('mode démo : aucune écriture', async () => {
    const reply = await post('203.0.113.12', { 'x-chronos-demo': '1' })
    expect(reply.status).toBe(403)
    expect((await chronos().collection(COLLECTIONS.capsule).get()).size).toBe(0)
  })

  it('limitation de débit : 5 créations/heure/IP, la 6e est refusée ; une autre IP n’est pas touchée', async () => {
    for (let i = 0; i < 5; i += 1) expect((await post('203.0.113.20')).status).toBe(200)
    const blocked = await post('203.0.113.20')
    expect(blocked.status).toBe(429)
    expect(blocked.body.error?.code).toBe('rate_limited')
    expect((await post('203.0.113.21')).status).toBe(200)
  })

  it('limitation de débit : falsifier le début de X-Forwarded-For ne donne pas de nouveau compteur', async () => {
    const real = '203.0.113.30'
    for (let i = 0; i < 5; i += 1) expect((await post(`198.51.100.${i}, ${real}`)).status).toBe(200)
    expect((await post(`198.51.100.99, ${real}`)).status).toBe(429)
  })

  it('limitation de débit : un jeton Auth (comptes anonymes illimités) ne donne pas de nouveau compteur', async () => {
    for (let i = 0; i < 5; i += 1) {
      const token = await idTokenFor(`anonymous-like-${i}`)
      expect((await post('203.0.113.40', { authorization: `Bearer ${token}` })).status).toBe(200)
    }
    const token = await idTokenFor('anonymous-like-new')
    expect((await post('203.0.113.40', { authorization: `Bearer ${token}` })).status).toBe(429)
  })

  it('un jeton invalide est refusé', async () => {
    expect((await post('203.0.113.50', { authorization: 'Bearer pas-un-jeton' })).body.error?.code).toBe('invalid_auth')
  })

  it('modération : refusée sans jeton et à un utilisateur ordinaire (même avec un claim admin), acceptée pour un modérateur actif', async () => {
    expect((await call(moderation as never, { method: 'GET' })).body.error?.code).toBe('auth_required')
    const user = await idTokenFor('ordinary-user')
    expect((await call(moderation as never, { method: 'GET', headers: { authorization: `Bearer ${user}` } })).status).toBe(403)
    await getAuth().setCustomUserClaims('ordinary-user', { admin: true })
    const adminClaim = await idTokenFor('ordinary-user')
    expect((await call(moderation as never, { method: 'GET', headers: { authorization: `Bearer ${adminClaim}` } })).status).toBe(403)

    await chronos().collection(COLLECTIONS.moderators).doc('moderator-1').set({ active: true })
    const moderator = await idTokenFor('moderator-1')
    const created = await post('203.0.113.60')
    const id = created.body.data?.id as string
    const pending = await call(moderation as never, { method: 'GET', headers: { authorization: `Bearer ${moderator}` } })
    expect((pending.body.data?.items as Array<{ id: string }>).map((item) => item.id)).toContain(id)
    expect(JSON.stringify(pending.body)).not.toContain('ownerUid')

    const approved = await call(moderation as never, { method: 'POST', headers: { authorization: `Bearer ${moderator}` }, body: { kind: 'capsule', contributionId: id, decision: 'approved' } })
    expect(approved.status).toBe(200)
    const listed = await call(publicList('capsule', () => 'integration-secret') as never, { query: { limit: '12' }, forwarded: '203.0.113.61' })
    expect((listed.body.data?.items as Array<{ id: string }>).map((item) => item.id)).toEqual([id])
    expect(JSON.stringify(listed.body)).not.toMatch(/ownerUid|sourceAppId/)
    expect((await call(stats as never, {})).body.data).toMatchObject({ capsules: 1 })

    await chronos().collection(COLLECTIONS.moderators).doc('moderator-1').set({ active: false })
    expect((await call(moderation as never, { method: 'GET', headers: { authorization: `Bearer ${moderator}` } })).status).toBe(403)
  })

  it('signalement : seulement sur une contribution approuvée', async () => {
    const pending = await post('203.0.113.70')
    const body = { kind: 'capsule', contributionId: pending.body.data?.id, reason: 'spam' }
    expect((await call(report as never, { method: 'POST', body, forwarded: '203.0.113.71' })).status).toBe(404)
  })

  it('pagination : curseur signé, trois pages, sans doublon, `pending` exclu', async () => {
    const base = Date.parse('2046-01-01T00:00:00Z')
    const { Timestamp } = await import('firebase-admin/firestore')
    for (const [id, offset] of [['a1', 0], ['b2', 1000], ['c3', 1000], ['d4', 2000], ['e5', 3000]] as const) {
      await chronos().collection(COLLECTIONS.capsule).doc(id).set({ status: 'approved', publishedAt: Timestamp.fromMillis(base + offset), title: id })
    }
    await chronos().collection(COLLECTIONS.capsule).doc('p9').set({ status: 'pending', title: 'p9' })
    const list = publicList('capsule', () => 'integration-secret')
    const pages: string[][] = []
    let cursor: string | undefined
    for (let i = 0; i < 5; i += 1) {
      const reply = await call(list as never, { query: { limit: '2', ...(cursor ? { cursor } : {}) }, forwarded: '203.0.113.80' })
      pages.push((reply.body.data?.items as Array<{ id: string }>).map((item) => item.id))
      cursor = (reply.body.data?.nextCursor as string | null) ?? undefined
      if (!cursor) break
    }
    expect(pages).toEqual([['e5', 'd4'], ['c3', 'b2'], ['a1']])
    const tampered = await call(list as never, { query: { limit: '2', cursor: `${cursor ?? 'x'}x.y` }, forwarded: '203.0.113.80' })
    expect(tampered.body.error?.code).toBe('invalid_cursor')
  })
})
