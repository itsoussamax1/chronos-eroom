import { isIP } from 'node:net'

/**
 * Adresse IP du client pour la limitation de débit.
 *
 * Cloud Functions/Cloud Run ajoutent des entrées à `X-Forwarded-For` sans supprimer celles du client : la
 * première entrée est falsifiable (« client, proxy1, proxy2 », doc Google : la première est « généralement » le client).
 * On lit donc depuis la FIN : `fromEnd = 1` = dernière entrée, ajoutée par l'infrastructure Google, non falsifiable.
 * Le nombre exact d'entrées ajoutées pour un appel direct n'étant pas documenté, `CHRONOS_CLIENT_IP_FROM_END`
 * (1 à 5) permet d'ajuster après le test S-13 de docs/RELEASE-READINESS.md. Sans en-tête exploitable, repli sur
 * l'adresse du socket (jamais sur la première entrée d'un en-tête invalide).
 */
export function clientIp(forwardedFor: string | undefined, socketAddress: string | undefined, fromEnd = configuredFromEnd()): string {
  const entries = (forwardedFor ?? '').split(',').map((value) => value.trim()).filter(Boolean)
  const candidate = entries.length >= fromEnd ? entries[entries.length - fromEnd] : undefined
  if (candidate && isIP(candidate)) return candidate
  return socketAddress && isIP(socketAddress.replace(/^::ffff:/, '')) ? socketAddress.replace(/^::ffff:/, '') : 'unknown'
}

export function configuredFromEnd(raw = process.env.CHRONOS_CLIENT_IP_FROM_END) {
  const value = Number(raw ?? 1)
  return Number.isInteger(value) && value >= 1 && value <= 5 ? value : 1
}
