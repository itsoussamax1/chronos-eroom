import { createHash } from 'node:crypto'
import { getAppCheck } from 'firebase-admin/app-check'
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import type { Request } from 'express'
import { COLLECTIONS } from './constants.js'
import { clientIp } from './client-ip.js'
import { db } from './database.js'
import { ApiError } from './errors.js'

export type Identity = { uid?: string; appId?: string; key: string }

function bearer(req: Request) {
  const value = req.header('authorization')
  return value?.startsWith('Bearer ') ? value.slice(7) : undefined
}

export async function optionalUser(req: Request): Promise<DecodedIdToken | undefined> {
  const token = bearer(req)
  if (!token) return undefined
  try { return await getAuth().verifyIdToken(token, true) } catch { throw new ApiError(401, 'invalid_auth', 'Authentification invalide.') }
}

/**
 * `verifyToken` valide tout jeton App Check du projet, y compris ceux des autres applications Web de `limam-prod`.
 * CHRONOS n'accepte donc que les identifiants d'application listés dans `CHRONOS_APP_CHECK_APP_IDS` (fermé par défaut).
 */
export function assertAllowedAppId(appId: string, configured = process.env.CHRONOS_APP_CHECK_APP_IDS ?? '') {
  const allowed = configured.split(',').map((value) => value.trim()).filter(Boolean)
  if (!allowed.includes(appId)) throw new ApiError(401, 'invalid_app_check', 'Vérification de l’application invalide.')
}

export async function requireAppCheck(req: Request) {
  if ((process.env.GCLOUD_PROJECT ?? '').startsWith('demo-') || process.env.FUNCTIONS_EMULATOR === 'true') return { appId: 'demo' }
  const token = req.header('x-firebase-appcheck')
  if (!token) throw new ApiError(401, 'app_check_required', 'Vérification de l’application requise.')
  let verified: { appId: string }
  try { verified = await getAppCheck().verifyToken(token) } catch { throw new ApiError(401, 'invalid_app_check', 'Vérification de l’application invalide.') }
  assertAllowedAppId(verified.appId)
  return verified
}

export async function identity(req: Request, appCheckRequired: boolean): Promise<Identity> {
  const [user, app] = await Promise.all([optionalUser(req), appCheckRequired ? requireAppCheck(req) : Promise.resolve(undefined)])
  const remote = clientIp(req.header('x-forwarded-for'), req.socket.remoteAddress)
  // La clé de limitation exclut volontairement l'uid : l'authentification anonyme du projet permet d'en créer à volonté.
  const digest = createHash('sha256').update(`${app?.appId ?? 'none'}:${remote}`).digest('hex')
  return { uid: user?.uid, appId: app?.appId, key: digest }
}

export async function requireModerator(req: Request) {
  const user = await optionalUser(req)
  if (!user) throw new ApiError(401, 'auth_required', 'Authentification requise.')
  await requireAppCheck(req)
  const snapshot = await db().collection(COLLECTIONS.moderators).doc(user.uid).get()
  if (!snapshot.exists || snapshot.data()?.active !== true) throw new ApiError(403, 'forbidden', 'Autorisation CHRONOS requise.')
  return user
}

export async function rateLimit(key: string, action: string, limit: number, windowSeconds: number) {
  const store = db()
  const id = createHash('sha256').update(`${action}:${key}`).digest('hex')
  const ref = store.collection(COLLECTIONS.rateLimits).doc(id)
  await store.runTransaction(async (tx) => {
    const snapshot = await tx.get(ref)
    const now = Timestamp.now()
    const data = snapshot.data()
    const resetAt = data?.resetAt instanceof Timestamp ? data.resetAt : null
    const expired = !resetAt || resetAt.toMillis() <= now.toMillis()
    const count = expired ? 0 : Number(data?.count ?? 0)
    if (count >= limit) throw new ApiError(429, 'rate_limited', 'Trop de requêtes. Réessayez plus tard.')
    tx.set(ref, {
      count: count + 1,
      resetAt: expired ? Timestamp.fromMillis(now.toMillis() + windowSeconds * 1000) : resetAt,
      // Permet une politique TTL Firestore sur chronos_rate_limits.expiresAt (nettoyage des compteurs).
      expiresAt: Timestamp.fromMillis((expired ? now.toMillis() + windowSeconds * 1000 : resetAt.toMillis()) + 24 * 60 * 60 * 1000),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true })
  })
}

export function idempotencyKey(req: Request) {
  const value = req.header('idempotency-key')?.trim()
  if (!value || !/^[A-Za-z0-9_-]{16,128}$/.test(value)) throw new ApiError(400, 'idempotency_required', 'Une clé d’idempotence valide est requise.')
  return value
}
