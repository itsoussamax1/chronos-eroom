'use client'

import type { ReactNode } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import type { Challenge, ChallengeAnswer, DecisionAnswer, ItemFeedback } from '@/lib/challenges'
import { cn } from '@/lib/utils'

/** Props communes aux cinq interfaces de défi. L'état de la réponse appartient à `MemoryChallenge`. */
export type TypeProps<C extends Challenge, A extends ChallengeAnswer> = {
  challenge: C
  answer: A
  onChange: (next: A) => void
  /** Retours par élément, déjà filtrés : seuls ceux encore valables pour la réponse affichée. */
  feedback: Readonly<Record<string, ItemFeedback>>
  /** Défi résolu ou solution affichée : contrôles en lecture seule. */
  locked: boolean
  /** Réussite ou solution affichée : on peut dévoiler les détails (années, messages). */
  solved: boolean
  /** Couleur de la salle (room.accent). */
  accent: string
  /** Annonce une action dans l'unique région aria-live du défi. */
  announce: (message: string) => void
}

/** Clé de valeur d'un élément : un retour n'est affiché que tant que l'élément n'a pas changé. */
export function feedbackKey(challenge: Challenge, answer: ChallengeAnswer, id: string): string {
  switch (challenge.type) {
    case 'timeline':
      return String((answer as string[]).indexOf(id))
    case 'decision': {
      const d = answer as DecisionAnswer
      return d.optionId === id ? `${d.optionId}|${d.criterionId}` : '-'
    }
    default:
      return (answer as Record<string, string>)[id] ?? '-'
  }
}

/** Nombre d'éléments renseignés, pour les fragments de mémoire qui s'allument. */
export function answeredCount(challenge: Challenge, answer: ChallengeAnswer, freshOk: number): { lit: number; total: number } {
  switch (challenge.type) {
    case 'fact-or-fiction':
      return { lit: Object.keys(answer).length, total: challenge.statements.length }
    case 'fragments':
    case 'innovation':
      return { lit: Object.keys(answer).length, total: Object.keys(challenge.solution).length }
    case 'timeline':
      return { lit: freshOk, total: challenge.events.length }
    case 'decision': {
      const d = answer as DecisionAnswer
      return { lit: (d.optionId ? 1 : 0) + (d.criterionId ? 1 : 0), total: 2 }
    }
  }
}

/** Retour d'un élément : icône ET texte, jamais la couleur seule. */
export function ItemStatus({ ok, okText, koText, className }: { ok: boolean; okText: string; koText: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider', ok ? 'text-hope' : 'text-gold', className)}>
      {ok ? <Check className="h-4 w-4" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
      {ok ? okText : koText}
    </span>
  )
}

/** Fragments de mémoire : un éclat par élément, allumé quand il est renseigné (décoratif, le texte porte l'information). */
export function MemorySparks({ lit, total, color, done }: { lit: number; total: number; color: string; done: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5" aria-hidden="true">
      {Array.from({ length: total }).map((_, i) => {
        const on = done || i < lit
        return (
          <svg
            key={i}
            viewBox="0 0 16 16"
            className="h-4 w-4 transition-[filter,opacity] duration-500"
            style={{ opacity: on ? 1 : 0.35, filter: on ? `drop-shadow(0 0 5px ${color})` : 'none' }}
          >
            <path d="M8 1 14 8 8 15 2 8Z" fill={on ? color : 'none'} stroke={color} strokeWidth="1.5" />
          </svg>
        )
      })}
    </span>
  )
}

/**
 * Choix exclusif natif (radio) présenté comme une carte ou un bouton : navigation aux flèches,
 * annonce « sélectionné » par le navigateur, état aussi exprimé par une pastille pleine.
 */
export function RadioChoice({
  name,
  value,
  checked,
  disabled,
  accent,
  onSelect,
  className,
  children,
}: {
  name: string
  value: string
  checked: boolean
  disabled: boolean
  accent: string
  onSelect: (value: string) => void
  className?: string
  children: ReactNode
}) {
  return (
    <label className={cn('relative block', disabled ? 'cursor-default' : 'cursor-pointer', className)}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onSelect(value)}
        className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
      />
      <span
        className="flex min-h-12 items-center gap-3 border bg-void px-4 py-3 text-left transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cyan"
        style={{ borderColor: checked ? accent : 'rgba(148,163,184,0.35)', background: checked ? `${accent}1f` : undefined }}
      >
        <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: checked ? accent : '#94A3B8' }}>
          {checked && <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />}
        </span>
        <span className="min-w-0 flex-1">{children}</span>
      </span>
    </label>
  )
}
