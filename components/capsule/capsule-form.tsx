'use client'

import { useSyncExternalStore } from 'react'
import type { FormEvent, RefObject } from 'react'
import { Lock } from 'lucide-react'
import { ANONYMOUS, MAX_ANSWER, MAX_SIGNATURE, QUESTIONS, fillProgress, formatDate, type AnswerKey, type Draft } from './capsule-text'
import { cn } from '@/lib/utils'

const fieldId = (key: string) => `capsule-${key}`

const noopSubscribe = () => () => {}
/** Date du jour côté navigateur seulement (la page est prérendue : pas de date figée au build). */
const useTodayLabel = () => useSyncExternalStore(noopSubscribe, () => formatDate(new Date().toISOString()), () => '')

// Lignes de papier réglé : une ligne par ligne de texte (leading-7 = 1,75 rem), qui suit le défilement du champ.
const PAPER_LINES = {
  backgroundImage:
    'repeating-linear-gradient(to bottom, transparent 0, transparent calc(1.75rem - 1px), rgb(148 163 184 / 0.16) calc(1.75rem - 1px), rgb(148 163 184 / 0.16) 1.75rem)',
  backgroundPosition: '0 0.75rem',
  backgroundAttachment: 'local',
} as const

type Props = {
  draft: Draft
  errors: AnswerKey[]
  /** Code de la capsule actuelle si l'on en écrit une nouvelle (elle sera remplacée). */
  replacing: string | null
  headingRef: RefObject<HTMLHeadingElement | null>
  onChange(key: keyof Draft, value: string): void
  onSubmit(): void
  onCancel?: () => void
}

export function CapsuleForm({ draft, errors, replacing, headingRef, onChange, onSubmit, onCancel }: Props) {
  const today = useTodayLabel()
  const progress = fillProgress(draft)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl" noValidate aria-labelledby="capsule-ecrire">
      <h2 id="capsule-ecrire" ref={headingRef} tabIndex={-1} className="font-mono text-xs uppercase tracking-[0.25em] text-gold outline-none">
        Écrire ma capsule
      </h2>
      <p className="mt-2 font-mono text-xs uppercase tracking-widest text-cyan">Temps 1 sur 5 · Écriture de la lettre</p>

      <div className="mt-4 flex gap-3 border border-hope/40 bg-hope/5 p-4 text-sm leading-relaxed">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-hope" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-ink">Rien ne quitte cet appareil.</strong>{' '}
          <span className="text-mist">
            Votre lettre sera enregistrée uniquement dans le stockage local de ce navigateur : aucun envoi, aucun compte, aucune livraison prévue.
            Elle est conservée tant que ce navigateur garde ses données ; une fois scellée, exportez-la pour la garder ailleurs.
          </span>
        </p>
      </div>

      {replacing && (
        <p className="mt-4 border-l-2 border-gold pl-4 text-sm text-ink">
          Sceller une nouvelle capsule remplacera la capsule actuelle ({replacing}). Exportez-la d&apos;abord si vous voulez la conserver.
        </p>
      )}

      {/* Jauge : la capsule se remplit à mesure que les réponses s'écrivent (décor ; le texte dit la même chose). */}
      <div className="mt-8 flex items-center gap-4">
        <div aria-hidden="true" className="flex h-8 w-40 shrink-0 gap-0.5 overflow-hidden rounded-full border border-gold/60 p-0.5">
          {progress.segments.map((part, i) => (
            <div key={i} className="relative flex-1 overflow-hidden bg-white/5 first:rounded-l-full last:rounded-r-full">
              <div
                className="absolute inset-y-0 left-0 bg-gold transition-[width] duration-500 ease-out"
                style={{ width: `${Math.round(part * 100)}%` }}
              />
            </div>
          ))}
        </div>
        <p className="font-mono text-xs text-mist">
          {progress.filled === 0
            ? 'Capsule vide : trois réponses à écrire.'
            : `${progress.filled} réponse${progress.filled > 1 ? 's' : ''} sur 3 écrite${progress.filled > 1 ? 's' : ''}.`}
        </p>
      </div>

      {/* La lettre */}
      <div className="mt-4 border border-gold/30 bg-deep/70 p-5 sm:p-8 md:p-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-gold/20 pb-4 font-mono text-xs uppercase tracking-widest">
          <span className="text-gold">Lettre à 2046</span>
          <span className="text-mist">{today ? `Écrite le ${today}` : ' '}</span>
        </div>
        <p className="mt-6 font-display text-2xl font-bold md:text-3xl">Moi, en 2046,</p>
        <p className="mt-2 text-mist">Voici où j&apos;en suis aujourd&apos;hui, et ce que j&apos;espère pour la suite.</p>

        <div className="mt-8 space-y-9">
          {QUESTIONS.map((q, i) => {
            const id = fieldId(q.key)
            const value = draft[q.key]
            const invalid = errors.includes(q.key)
            return (
              <div key={q.key}>
                <label htmlFor={id} className="flex items-baseline gap-4">
                  <span className="font-mono text-sm text-cyan" aria-hidden="true">
                    0{i + 1}
                  </span>
                  <span className="font-display text-xl font-bold md:text-2xl">{q.label}</span>
                </label>
                <textarea
                  id={id}
                  name={q.key}
                  rows={4}
                  maxLength={MAX_ANSWER}
                  required
                  aria-invalid={invalid || undefined}
                  aria-describedby={`${id}-aide${invalid ? ` ${id}-erreur` : ''}`}
                  autoComplete="off"
                  value={value}
                  onChange={(e) => onChange(q.key, e.target.value)}
                  style={PAPER_LINES}
                  className={cn(
                    'mt-3 min-h-28 w-full resize-y border bg-void/50 px-4 py-3 text-lg leading-7 focus:border-cyan',
                    invalid ? 'border-anomaly' : 'border-mist/60',
                  )}
                />
                <div className="mt-2 flex items-start justify-between gap-4 text-xs text-mist">
                  <p id={`${id}-aide`}>
                    Obligatoire, {MAX_ANSWER} caractères au maximum. Exemple : {q.example}.
                  </p>
                  <p aria-hidden="true" className="shrink-0 font-mono tabular-nums">
                    {value.length}/{MAX_ANSWER}
                  </p>
                </div>
                {invalid && (
                  <p id={`${id}-erreur`} className="mt-2 border-l-2 border-anomaly pl-3 text-sm text-anomaly">
                    Erreur : cette réponse est obligatoire pour sceller la capsule.
                  </p>
                )}
              </div>
            )
          })}

          <div className="border-t border-gold/20 pt-6">
            <label htmlFor={fieldId('signature')} className="font-mono text-xs uppercase tracking-widest text-mist">
              Signature (facultatif)
            </label>
            <input
              id={fieldId('signature')}
              name="signature"
              maxLength={MAX_SIGNATURE}
              autoComplete="off"
              aria-describedby={`${fieldId('signature')}-aide`}
              value={draft.signature}
              onChange={(e) => onChange('signature', e.target.value)}
              className="mt-2 min-h-11 w-full border border-mist/60 bg-void/50 px-4 py-3 focus:border-cyan"
            />
            <p id={`${fieldId('signature')}-aide`} className="mt-2 text-xs text-mist">
              {MAX_SIGNATURE} caractères au maximum, par exemple un prénom et une ville. Sans signature : « {ANONYMOUS} ». La signature figure dans
              l&apos;export : n&apos;y mettez rien de sensible.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-6 text-sm text-mist">
        Sceller enregistre la lettre sur cet appareil et lance une courte séquence symbolique (4 étapes, que vous pouvez passer). Elle n&apos;est
        envoyée nulle part.
      </p>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row">
        <button
          type="submit"
          className="min-h-12 flex-1 bg-cyan px-6 py-4 font-display text-sm font-bold uppercase tracking-[0.2em] text-void hover:bg-ink"
        >
          Sceller la capsule
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-12 border border-white/20 px-6 py-4 font-mono text-xs uppercase tracking-widest hover:border-cyan hover:text-cyan"
          >
            Annuler, garder ma capsule
          </button>
        )}
      </div>
    </form>
  )
}
