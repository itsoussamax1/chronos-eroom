// Utilitaires purs de la capsule temporelle (sans React ni stockage) : limites, code, dates, export texte.
// Tout reste local : aucun appel réseau dans ce module.

import type { Capsule } from '@/lib/progress'

/** Longueur maximale d'une réponse (alignée sur la borne de sanitizeCapsule : 500 caractères). */
export const MAX_ANSWER = 500
export const MAX_SIGNATURE = 60
export const ANONYMOUS = 'Explorateur·rice anonyme'
export const OPENING_YEAR = 2046

export const QUESTIONS = [
  {
    key: 'problem',
    label: 'Quel problème voulez-vous résoudre ?',
    example: "l'accès à l'eau potable dans les villages du Sahel",
  },
  {
    key: 'innovation',
    label: 'Quelle innovation imaginez-vous ?',
    example: "des tours qui récoltent l'humidité de l'air la nuit",
  },
  {
    key: 'action',
    label: "Quelle action pouvez-vous mener dès aujourd'hui ?",
    example: 'créer un club scientifique dans mon lycée',
  },
] as const

export type AnswerKey = (typeof QUESTIONS)[number]['key']
export type Draft = Record<AnswerKey | 'signature', string>
export const EMPTY_DRAFT: Draft = { problem: '', innovation: '', action: '', signature: '' }

/** Réponses obligatoires vides (espaces seuls compris) : clés des champs en erreur, dans l'ordre de la page. */
export function missingAnswers(draft: Draft): AnswerKey[] {
  return QUESTIONS.filter((q) => draft[q.key].trim() === '').map((q) => q.key)
}

// Alphabet sans caractères ambigus (0/O, 1/I).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Code de capsule `CHR-XXXX-2046` (aléa du navigateur ; purement décoratif, jamais un secret). */
export function generateCapsuleCode(): string {
  const bytes = new Uint8Array(4)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  const id = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
  return `CHR-${id}-${OPENING_YEAR}`
}

export function buildCapsule(draft: Draft, nowIso = new Date().toISOString()): Capsule {
  return {
    code: generateCapsuleCode(),
    problem: draft.problem.trim().slice(0, MAX_ANSWER),
    innovation: draft.innovation.trim().slice(0, MAX_ANSWER),
    action: draft.action.trim().slice(0, MAX_ANSWER),
    signature: draft.signature.trim().slice(0, MAX_SIGNATURE) || ANONYMOUS,
    sealedAt: nowIso,
  }
}

const fmt = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Date lisible en français ; une valeur stockée altérée donne « date inconnue » au lieu de « Invalid Date ». */
export function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? 'date inconnue' : fmt.format(d)
}

/** Ouverture symbolique : même jour, en 2046. */
export function openingDate(sealedAt: string): string {
  const d = new Date(sealedAt)
  if (Number.isNaN(d.getTime())) return String(OPENING_YEAR)
  d.setUTCFullYear(OPENING_YEAR)
  return fmt.format(d)
}

export const SECTIONS = (c: Capsule) =>
  [
    ['Le problème à résoudre', c.problem],
    ["L'innovation imaginée", c.innovation],
    ["L'action d'aujourd'hui", c.action],
  ] as const

/** Texte brut de l'export (presse-papiers et fichier .txt). */
export function formatCapsuleText(c: Capsule): string {
  const lines = [
    'CAPSULE TEMPORELLE · CHRONOS 2046',
    `Code : ${c.code}`,
    `Scellée le ${formatDate(c.sealedAt)} · à rouvrir symboliquement le ${openingDate(c.sealedAt)}`,
    `Signée : ${c.signature}`,
    '',
  ]
  for (const [title, text] of SECTIONS(c)) lines.push(title.toUpperCase(), text, '')
  lines.push(
    'Cette capsule a été écrite et enregistrée uniquement sur votre appareil. Le musée ne l’a transmise à personne : ce fichier est votre exemplaire.',
    'Aucune copie n’existe ailleurs et aucune livraison n’est prévue : conservez ce fichier si vous voulez la rouvrir un jour.',
  )
  return lines.join('\n')
}

// ---------------------------------------------------------------------------
// Expérience en 5 temps : écriture, assemblage, scellement, transmission symbolique, confirmation.
// ---------------------------------------------------------------------------

/** Libellés d'honnêteté communs à toutes les étapes (formulaire, cérémonie, confirmation). */
export const LOCAL_STRIP = 'Stockée sur cet appareil uniquement · non envoyée · aucune requête réseau'
export const RETENTION_NOTE =
  'Elle reste dans le stockage local de ce navigateur, tant que celui-ci conserve ses données : vider les données du site, la navigation privée ou un autre appareil la feront disparaître. Exportez-la pour la garder.'
export const SYMBOLIC_NOTE =
  "Le voyage vers 2046 est symbolique : le musée ne l'envoie nulle part, ne la lit pas et ne promet aucune livraison ni aucun rappel."

export const CEREMONY_STEPS = [
  { id: 'ecriture', label: 'Écriture', text: 'Votre lettre est écrite.' },
  { id: 'assemblage', label: 'Assemblage', text: 'Vos trois réponses prennent place dans la capsule.' },
  { id: 'scellement', label: 'Scellement', text: 'Le sceau est posé et le code attribué.' },
  { id: 'transmission', label: 'Transmission symbolique', text: 'Trajectoire symbolique vers 2046 : rien ne quitte cet appareil.' },
  { id: 'confirmation', label: 'Confirmation', text: 'Votre capsule est scellée.' },
] as const

/** Début (ms) de chaque phase animée : assemblage, scellement, transmission. Durée totale ≈ 4,4 s, toujours sautable. */
export const CEREMONY_STARTS = [0, 1500, 2600] as const
export const CEREMONY_MS = 4400

/** Phase animée (0 assemblage, 1 scellement, 2 transmission) à l'instant donné ; au-delà de la durée, la dernière. */
export function ceremonyPhase(elapsedMs: number): 0 | 1 | 2 {
  if (elapsedMs >= CEREMONY_STARTS[2]) return 2
  if (elapsedMs >= CEREMONY_STARTS[1]) return 1
  return 0
}

/** Numéro d'étape (1 à 5) affiché pendant une phase animée : l'écriture (1) est déjà faite. */
export const stepOfPhase = (phase: 0 | 1 | 2) => phase + 2

/** Annonce vocale unique au scellement : décrit toute la séquence pour ne pas multiplier les annonces. */
export function sealAnnouncement(code: string, animated: boolean, storageOk: boolean): string {
  const base = `Capsule scellée. Code ${code}. Elle est enregistrée sur cet appareil et n'a été envoyée à personne.`
  const steps = animated
    ? ' Courte séquence symbolique en quatre étapes : assemblage, scellement, transmission symbolique vers 2046, confirmation. Vous pouvez la passer.'
    : ''
  const warn = storageOk ? '' : ' Attention : le stockage local est indisponible, elle sera perdue à la fermeture de la page.'
  return base + steps + warn
}

/** Avancement du remplissage : une part (0 à 1) par réponse, selon sa longueur utile (≈ 100 caractères = pleine). */
export const FILL_TARGET = 100
export function fillProgress(draft: Draft): { segments: [number, number, number]; filled: number; ratio: number } {
  const segments = QUESTIONS.map((q) => Math.min(1, draft[q.key].trim().length / FILL_TARGET)) as [number, number, number]
  const filled = QUESTIONS.filter((q) => draft[q.key].trim() !== '').length
  const ratio = segments.reduce((a, b) => a + b, 0) / segments.length
  return { segments, filled, ratio }
}

/** Extrait lisible : espaces normalisés, coupé à la limite d'un mot, « … » ajouté si tronqué. Jamais de HTML. */
export function excerpt(text: string, max = 90): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  const cut = flat.slice(0, max)
  const lastSpace = cut.lastIndexOf(' ')
  const base = lastSpace >= max * 0.6 ? cut.slice(0, lastSpace) : cut
  return base.replace(/[\s,;:.!?-]+$/u, '') + '…'
}

/** Phrase de confirmation qui reprend les mots du visiteur (sans exagération) : signature (null si anonyme) et citation de son action. */
export function personalLine(c: Pick<Capsule, 'signature' | 'action' | 'problem'>): { who: string | null; quote: string } {
  const named = c.signature.trim() !== '' && c.signature !== ANONYMOUS
  return { who: named ? c.signature.trim() : null, quote: excerpt(c.action || c.problem, 90) }
}

/** Nom de fichier sûr, même si le code stocké a été altéré. */
export function exportFileName(c: Capsule): string {
  const safe = c.code.replace(/[^A-Za-z0-9-]/g, '').slice(0, 24) || 'capsule'
  return `capsule-${safe}.txt`
}
