import { z } from 'zod'

const clean = (max: number) => z.string().trim().min(1).max(max).refine((value) => !/[<>]/.test(value), 'Les chevrons HTML ne sont pas autorisés.')
const consent = z.literal(true, { error: 'Le consentement explicite est requis.' })

export const capsuleSchema = z.object({
  title: clean(80),
  message: clean(600),
  signature: clean(60).optional(),
  consent,
}).strict()

export const commitmentSchema = z.object({
  commitment: clean(280),
  horizon: z.enum(['2030', '2040', '2046']),
  signature: clean(60).optional(),
  consent,
}).strict()

export const scenarioSchema = z.object({
  title: clean(80),
  summary: clean(500),
  allocations: z.record(z.enum(['energy', 'environment', 'water', 'health', 'education', 'technology']), z.number().int().min(0).max(100))
    .refine((values) => Object.values(values).reduce((sum, value) => sum + value, 0) === 100, 'Le budget doit totaliser 100.'),
  consent,
}).strict()

export const pageSchema = z.object({
  limit: z.coerce.number().int().min(1).max(24).default(12),
  cursor: z.string().max(800).optional(),
}).strict()

export const reportSchema = z.object({
  kind: z.enum(['capsule', 'commitment', 'scenario']),
  contributionId: z.string().min(8).max(128).regex(/^[A-Za-z0-9_-]+$/),
  reason: z.enum(['hate', 'harassment', 'personal-data', 'misinformation', 'spam', 'other']),
  details: clean(300).optional(),
}).strict()

export const moderationSchema = z.object({
  kind: z.enum(['capsule', 'commitment', 'scenario']),
  contributionId: z.string().min(8).max(128).regex(/^[A-Za-z0-9_-]+$/),
  decision: z.enum(['approved', 'rejected']),
  note: clean(300).optional(),
}).strict()

export const deletionSchema = z.object({
  kind: z.enum(['capsule', 'commitment', 'scenario']),
  contributionId: z.string().min(8).max(128).regex(/^[A-Za-z0-9_-]+$/),
  reason: clean(300),
}).strict()

export type CapsuleInput = z.infer<typeof capsuleSchema>
export type CommitmentInput = z.infer<typeof commitmentSchema>
export type ScenarioInput = z.infer<typeof scenarioSchema>
