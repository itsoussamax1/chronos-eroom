import { initializeApp } from 'firebase-admin/app'
import { onRequest } from 'firebase-functions/v2/https'
import { defineSecret } from 'firebase-functions/params'
import { FUNCTION_OPTIONS } from './constants.js'
import { createCapsule, createCommitment, deletion, health, moderation, publicList, report, shareScenario, stats } from './handlers.js'

initializeApp()

const cursorSecret = defineSecret('CHRONOS_CURSOR_SECRET')
const standard = { ...FUNCTION_OPTIONS, cors: false }
const paginated = { ...standard, secrets: [cursorSecret] }

export const chronosHealthCheck = onRequest(standard, health)
export const chronosCreateCapsule = onRequest(standard, createCapsule)
export const chronosGetPublicCapsules = onRequest(paginated, publicList('capsule', () => cursorSecret.value()))
export const chronosCreateCommitment = onRequest(standard, createCommitment)
export const chronosGetCommitments = onRequest(paginated, publicList('commitment', () => cursorSecret.value()))
export const chronosShareScenario = onRequest(standard, shareScenario)
export const chronosGetPublicScenarios = onRequest(paginated, publicList('scenario', () => cursorSecret.value()))
export const chronosGetCommunityStats = onRequest(standard, stats)
export const chronosReportContribution = onRequest(standard, report)
export const chronosModerateContribution = onRequest(standard, moderation)
export const chronosDeleteContribution = onRequest(standard, deletion)
