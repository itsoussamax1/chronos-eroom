import { createHash, randomUUID } from 'node:crypto'
import { FieldPath, FieldValue, Timestamp } from 'firebase-admin/firestore'
import { COLLECTIONS, type ContributionKind } from './constants.js'
import { db } from './database.js'
import { ApiError } from './errors.js'
import { signCursor, verifyCursor } from './cursor.js'

const collections = { capsule: COLLECTIONS.capsule, commitment: COLLECTIONS.commitment, scenario: COLLECTIONS.scenario }
const statsId = 'public'

export type PublicContribution = Record<string, unknown> & { id: string; publishedAt: string }

export async function createContribution(kind: ContributionKind, payload: Record<string, unknown>, actor: { uid?: string; appId?: string }, idempotency: string) {
  const store = db()
  const hash = createHash('sha256').update(`${kind}:${actor.uid ?? actor.appId ?? 'guest'}:${idempotency}`).digest('hex')
  const idemRef = store.collection(COLLECTIONS.rateLimits).doc(`idem_${hash}`)
  const contributionRef = store.collection(collections[kind]).doc(randomUUID())
  return store.runTransaction(async (tx) => {
    const previous = await tx.get(idemRef)
    if (previous.exists) return { id: previous.data()?.contributionId as string, status: 'pending', duplicate: true }
    tx.create(contributionRef, {
      ...payload,
      status: 'pending',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      ownerUid: actor.uid ?? null,
      sourceAppId: actor.appId ?? null,
    })
    tx.create(idemRef, { contributionId: contributionRef.id, expiresAt: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000) })
    return { id: contributionRef.id, status: 'pending', duplicate: false }
  })
}

export async function listPublic(kind: ContributionKind, limit: number, cursor: string | undefined, secret: string) {
  const store = db()
  let query = store.collection(collections[kind]).where('status', '==', 'approved').orderBy('publishedAt', 'desc').orderBy(FieldPath.documentId(), 'desc').limit(limit + 1)
  if (cursor) {
    const decoded = verifyCursor(cursor, secret, kind)
    query = query.startAfter(Timestamp.fromDate(new Date(decoded.at)), decoded.id)
  }
  const snapshot = await query.get()
  const visible = snapshot.docs.slice(0, limit)
  const items: PublicContribution[] = visible.map((doc) => {
    const { ownerUid: _ownerUid, sourceAppId: _sourceAppId, ...data } = doc.data()
    void _ownerUid; void _sourceAppId
    const published = data.publishedAt instanceof Timestamp ? data.publishedAt.toDate().toISOString() : new Date(0).toISOString()
    return { ...data, id: doc.id, publishedAt: published }
  })
  const last = visible.at(-1)
  const nextCursor = snapshot.size > limit && last
    ? signCursor({ kind, id: last.id, at: (last.data().publishedAt as Timestamp).toDate().toISOString() }, secret)
    : null
  return { items, nextCursor }
}

export async function reportContribution(input: { kind: ContributionKind; contributionId: string; reason: string; details?: string }, reporterKey: string) {
  const store = db()
  const target = await store.collection(collections[input.kind]).doc(input.contributionId).get()
  if (!target.exists || target.data()?.status !== 'approved') throw new ApiError(404, 'not_found', 'Contribution introuvable.')
  const report = await store.collection(COLLECTIONS.reports).add({ ...input, reporterKey, status: 'open', createdAt: FieldValue.serverTimestamp() })
  return { id: report.id, status: 'open' }
}

export async function moderate(input: { kind: ContributionKind; contributionId: string; decision: 'approved' | 'rejected'; note?: string }, moderatorUid: string) {
  const store = db()
  const ref = store.collection(collections[input.kind]).doc(input.contributionId)
  const log = store.collection(COLLECTIONS.moderationLogs).doc()
  const stats = store.collection(COLLECTIONS.statistics).doc(statsId)
  await store.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref)
    if (!snapshot.exists) throw new ApiError(404, 'not_found', 'Contribution introuvable.')
    if (snapshot.data()?.status !== 'pending') throw new ApiError(409, 'already_moderated', 'Cette contribution a déjà été modérée.')
    const now = FieldValue.serverTimestamp()
    tx.update(ref, { status: input.decision, moderatedAt: now, publishedAt: input.decision === 'approved' ? now : null, updatedAt: now })
    tx.create(log, { action: input.decision, kind: input.kind, contributionId: input.contributionId, moderatorUid, note: input.note ?? null, createdAt: now })
    if (input.decision === 'approved') tx.set(stats, { approved: { [input.kind]: FieldValue.increment(1) }, updatedAt: now }, { merge: true })
  })
  return { id: input.contributionId, status: input.decision }
}

export async function deleteContribution(input: { kind: ContributionKind; contributionId: string; reason: string }, moderatorUid: string) {
  const store = db()
  const ref = store.collection(collections[input.kind]).doc(input.contributionId)
  const log = store.collection(COLLECTIONS.moderationLogs).doc()
  await store.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref)
    if (!snapshot.exists) throw new ApiError(404, 'not_found', 'Contribution introuvable.')
    tx.delete(ref)
    tx.create(log, { action: 'deleted', kind: input.kind, contributionId: input.contributionId, moderatorUid, reason: input.reason, previousStatus: snapshot.data()?.status ?? null, createdAt: FieldValue.serverTimestamp() })
    if (snapshot.data()?.status === 'approved') tx.set(store.collection(COLLECTIONS.statistics).doc(statsId), { approved: { [input.kind]: FieldValue.increment(-1) }, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
  })
  return { id: input.contributionId, deleted: true }
}

export async function communityStats() {
  const snapshot = await db().collection(COLLECTIONS.statistics).doc(statsId).get()
  const approved = snapshot.data()?.approved ?? {}
  return { capsules: Math.max(0, Number(approved.capsule ?? 0)), commitments: Math.max(0, Number(approved.commitment ?? 0)), scenarios: Math.max(0, Number(approved.scenario ?? 0)) }
}

export async function listPending(limit = 24) {
  const output: Array<Record<string, unknown>> = []
  for (const kind of ['capsule', 'commitment', 'scenario'] as const) {
    const snapshot = await db().collection(collections[kind]).where('status', '==', 'pending').orderBy('createdAt', 'asc').limit(limit).get()
    for (const doc of snapshot.docs) {
      const { ownerUid: _ownerUid, sourceAppId: _sourceAppId, ...data } = doc.data()
      void _ownerUid; void _sourceAppId
      output.push({ ...data, id: doc.id, kind, createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : null })
    }
  }
  const reports = await db().collection(COLLECTIONS.reports).where('status', '==', 'open').orderBy('createdAt', 'asc').limit(limit).get()
  return {
    items: output.slice(0, limit),
    reports: reports.docs.map((doc) => {
      const data = doc.data()
      return { id: doc.id, kind: data.kind, contributionId: data.contributionId, reason: data.reason, details: data.details ?? null, createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : null }
    }),
  }
}
