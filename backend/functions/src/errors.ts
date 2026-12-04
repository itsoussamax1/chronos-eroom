export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message)
  }
}

export function safeError(error: unknown) {
  if (error instanceof ApiError) return error
  console.error('chronos_request_failed', { type: error instanceof Error ? error.name : 'unknown' })
  return new ApiError(500, 'internal', 'Le service communautaire est momentanément indisponible.')
}
