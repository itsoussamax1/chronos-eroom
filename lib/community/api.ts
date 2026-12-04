'use client'

import { ENDPOINTS, type ApiEnvelope, type CapsulePublic, type CommitmentPublic, type CommunityStats, type OpenReport, type Page, type PendingContribution, type ScenarioPublic } from './contracts'
import { securityTokens } from './firebase'

export class CommunityApiError extends Error {
  constructor(public code: string, message: string) { super(message) }
}

function base() { return process.env.NEXT_PUBLIC_CHRONOS_API_BASE_URL?.replace(/\/$/, '') ?? '' }
export function communityConfigured() { return Boolean(base()) }
export function demoActive() {
  if (typeof window === 'undefined') return false
  try { return Boolean(sessionStorage.getItem('chronos-2046:demo:v1')) } catch { return false }
}

function idempotencyKey() {
  const bytes = new Uint8Array(18)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (value) => value.toString(36).padStart(2, '0')).join('')
}

async function call<T>(endpoint: string, options: { method?: 'GET' | 'POST' | 'DELETE'; body?: unknown; auth?: boolean; write?: boolean; query?: URLSearchParams } = {}) {
  if (options.write && demoActive()) throw new CommunityApiError('demo_isolated', 'Le mode démonstration ne publie aucune contribution.')
  if (!base()) throw new CommunityApiError('offline', 'La communauté n’est pas encore reliée au service en ligne.')
  const tokens = options.auth || options.write ? await securityTokens() : {}
  const response = await fetch(`${base()}/${endpoint}${options.query ? `?${options.query}` : ''}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.write ? { 'Idempotency-Key': idempotencyKey() } : {}),
      ...(tokens.authorization ? { Authorization: tokens.authorization } : {}),
      ...(tokens.appCheck ? { 'X-Firebase-AppCheck': tokens.appCheck } : {}),
      ...(demoActive() ? { 'X-Chronos-Demo': '1' } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(10_000),
  })
  const payload = await response.json().catch(() => null) as ApiEnvelope<T> | null
  if (!response.ok || !payload?.ok) {
    const failure = payload && !payload.ok ? payload.error : null
    throw new CommunityApiError(failure?.code ?? 'network', failure?.message ?? 'Le service communautaire ne répond pas.')
  }
  return payload.data
}

export const communityApi = {
  stats: () => call<CommunityStats>(ENDPOINTS.stats),
  capsules: () => call<Page<CapsulePublic>>(ENDPOINTS.capsules),
  commitments: () => call<Page<CommitmentPublic>>(ENDPOINTS.commitments),
  scenarios: () => call<Page<ScenarioPublic>>(ENDPOINTS.scenarios),
  createCapsule: (body: unknown) => call<{ id: string; status: 'pending' }>(ENDPOINTS.createCapsule, { method: 'POST', body, write: true }),
  createCommitment: (body: unknown) => call<{ id: string; status: 'pending' }>(ENDPOINTS.createCommitment, { method: 'POST', body, write: true }),
  shareScenario: (body: unknown) => call<{ id: string; status: 'pending' }>(ENDPOINTS.shareScenario, { method: 'POST', body, write: true }),
  report: (body: unknown) => call<{ id: string; status: 'open' }>(ENDPOINTS.report, { method: 'POST', body, write: true }),
  moderation: () => call<{ items: PendingContribution[]; reports: OpenReport[] }>(ENDPOINTS.moderate, { auth: true }),
  moderate: (body: unknown) => call(ENDPOINTS.moderate, { method: 'POST', body, auth: true, write: true }),
  delete: (body: unknown) => call(ENDPOINTS.delete, { method: 'DELETE', body, auth: true, write: true }),
}
