export type ContributionKind = 'capsule' | 'commitment' | 'scenario'

export type CapsulePublic = { id: string; title: string; message: string; signature?: string; publishedAt: string }
export type CommitmentPublic = { id: string; commitment: string; horizon: '2030' | '2040' | '2046'; signature?: string; publishedAt: string }
export type ScenarioPublic = { id: string; title: string; summary: string; allocations: Record<string, number>; publishedAt: string }
export type CommunityStats = { capsules: number; commitments: number; scenarios: number }
export type Page<T> = { items: T[]; nextCursor: string | null }
export type PendingContribution = Record<string, unknown> & { id: string; kind: ContributionKind; createdAt: string | null }
export type OpenReport = { id: string; kind: ContributionKind; contributionId: string; reason: string; details: string | null; createdAt: string | null }

export type ApiEnvelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } }

export const ENDPOINTS = {
  health: 'chronosHealthCheck',
  createCapsule: 'chronosCreateCapsule',
  capsules: 'chronosGetPublicCapsules',
  createCommitment: 'chronosCreateCommitment',
  commitments: 'chronosGetCommitments',
  shareScenario: 'chronosShareScenario',
  scenarios: 'chronosGetPublicScenarios',
  stats: 'chronosGetCommunityStats',
  report: 'chronosReportContribution',
  moderate: 'chronosModerateContribution',
  delete: 'chronosDeleteContribution',
} as const
