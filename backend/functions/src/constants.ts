export const REGION = 'europe-west1'
export const COLLECTIONS = {
  capsule: 'chronos_capsules',
  commitment: 'chronos_commitments',
  scenario: 'chronos_future_scenarios',
  statistics: 'chronos_statistics',
  reports: 'chronos_reports',
  moderators: 'chronos_moderators',
  moderationLogs: 'chronos_moderation_logs',
  rateLimits: 'chronos_rate_limits',
} as const

export type ContributionKind = 'capsule' | 'commitment' | 'scenario'
export type ModerationStatus = 'pending' | 'approved' | 'rejected'

export const FUNCTION_OPTIONS = {
  region: REGION,
  minInstances: 0,
  maxInstances: 3,
  memory: '256MiB' as const,
  timeoutSeconds: 30,
  concurrency: 40,
  cpu: 1,
  // Compte de service dédié (approuvé) : jamais le compte Compute par défaut (rôle Editor sur tout le projet partagé).
  // Adresse complète requise pour les permissions Secret Manager.
  serviceAccount: 'chronos-runtime@limam-prod.iam.gserviceaccount.com',
}

export const MAX_BODY_BYTES = 8 * 1024
export const PAGE_MAX = 24
