'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Cog, Eye, FileText, Info, Lightbulb, Route, ScanLine, Scale, Sparkles, type LucideIcon } from 'lucide-react'
import {
  CHALLENGE_TYPE_LABELS,
  correctAnswer,
  emptyAnswer,
  evaluate,
  isAnswerComplete,
  presentationOrder,
  type Challenge,
  type ChallengeType,
  type ChallengeAnswer,
  type DecisionAnswer,
  type EvaluationResult,
  type FactOrFictionAnswer,
  type FragmentsAnswer,
  type InnovationAnswer,
  type TimelineAnswer,
  lead,
} from '@/lib/challenges'
import type { Room } from '@/lib/museum-data'
import { Motif } from '@/components/chronos/primitives'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/lib/motion'
import { DecisionUI } from './decision'
import { FactOrFictionUI } from './fact-or-fiction'
import { FragmentsUI } from './fragments'
import { InnovationUI } from './innovation'
import { TimelineUI } from './timeline'
import { MemorySparks, answeredCount, feedbackKey } from './parts'
import { playRestorationFlight } from './restoration'

/** Après ce nombre d'essais manqués, le chemin « voir la réponse » est mis en avant. */
export const MISSES_BEFORE_REVEAL_PROMPT = 3

export type ChallengeOutcome = { revealed: boolean }

type Props = {
  challenge: Challenge
  room: Room
  /** `primary` : sa réussite restaure l'archive. `bonus` : facultatif, sans effet sur la progression. */
  mode: 'primary' | 'bonus'
  /** Appelé une seule fois, à la réussite (ou quand la solution est affichée), jamais avant. */
  onSolved?: (outcome: ChallengeOutcome) => void
}

/** Mise en scène propre à chaque famille (présentation seulement : le moteur et les consignes restent ceux de `lib/challenges`). */
const FAMILY: Record<ChallengeType, { Icon: LucideIcon; setting: string }> = {
  'fact-or-fiction': { Icon: ScanLine, setting: 'Console de scan : chaque fragment temporel passe sous le scanner, un à la fois.' },
  fragments: { Icon: FileText, setting: 'Salle des archives : un document a perdu des morceaux. Retrouve-les pour le compléter.' },
  timeline: { Icon: Route, setting: 'Atelier du fil : des souvenirs sont déconnectés. Rallume le fil qui les relie.' },
  innovation: { Icon: Cog, setting: 'Atelier du mécanisme : les pièces sont démontées. Reconnecte chaque élément à sa fonction.' },
  decision: { Icon: Scale, setting: 'Salle du Conseil : une décision à prendre, avec ses gains et ses risques.' },
}

function initialAnswer(challenge: Challenge): ChallengeAnswer {
  // Fil du temps : on part de l'ordre de présentation (jamais l'ordre de la solution).
  if (challenge.type === 'timeline') return presentationOrder(challenge).events ?? []
  return emptyAnswer(challenge)
}

/**
 * Memory Challenge (CHR-16) : un défi éducatif qui remplace la restauration en un clic.
 * Essais illimités et sans pénalité ; indice à la demande ; la solution peut toujours être affichée
 * (chemin d'accessibilité : aucun visiteur n'est bloqué). Le résultat est annoncé dans UNE région aria-live.
 */
export function MemoryChallenge({ challenge, room, mode, onSolved }: Props) {
  const accent = room.accent
  const primary = mode === 'primary'
  const titleId = useId()
  const infoId = useId()
  const [answer, setAnswer] = useState<ChallengeAnswer>(() => initialAnswer(challenge))
  const [result, setResult] = useState<EvaluationResult | null>(null)
  const [checked, setChecked] = useState<Record<string, string>>({})
  const [misses, setMisses] = useState(0)
  const [hint, setHint] = useState(false)
  const [outcome, setOutcome] = useState<null | 'solved' | 'revealed'>(null)
  const [announcement, setAnnouncement] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const section = useRef<HTMLElement>(null)
  const played = useRef(false)
  const [focusTick, setFocusTick] = useState(0)
  const reduced = useReducedMotion()

  const locked = outcome !== null
  const solved = outcome !== null
  const complete = isAnswerComplete(challenge, answer)
  const labels = CHALLENGE_TYPE_LABELS[challenge.type]

  // Focus géré après validation : le panneau de résultat reçoit le focus (hors premier rendu).
  useEffect(() => {
    if (focusTick > 0) panel.current?.focus()
  }, [focusTick])

  // Animation de restauration : un seul déclenchement, jamais en mouvement réduit (le sceau statique suffit), jamais bloquante.
  useEffect(() => {
    if (!primary || outcome === null || played.current) return
    played.current = true
    section.current?.setAttribute('data-restoration', reduced ? 'static' : 'played')
    if (reduced) return
    return playRestorationFlight(panel.current, accent)
  }, [outcome, primary, reduced, accent])

  const announce = useCallback((message: string) => {
    setAnnouncement((prev) => (prev === message ? `${message}​` : message))
  }, [])

  const finish = (how: 'solved' | 'revealed', res: EvaluationResult) => {
    setResult(res)
    setOutcome(how)
    setFocusTick((n) => n + 1)
    onSolved?.({ revealed: how === 'revealed' })
  }

  const validate = () => {
    if (locked) return
    const res = evaluate(challenge, answer)
    if (res.correct) {
      // Retours conservés à la réussite : liens du schéma allumés, explications par élément lisibles.
      const keys: Record<string, string> = {}
      for (const id of Object.keys(res.items ?? {})) keys[id] = feedbackKey(challenge, answer, id)
      setChecked(keys)
      finish('solved', res)
      return
    }
    setResult(res)
    if (res.valid) {
      const keys: Record<string, string> = {}
      for (const id of Object.keys(res.items ?? {})) keys[id] = feedbackKey(challenge, answer, id)
      setChecked(keys)
      setMisses((n) => n + 1)
      setHint(true)
    }
    setFocusTick((n) => n + 1)
  }

  const reveal = () => {
    if (locked) return
    const solution = correctAnswer(challenge)
    setAnswer(solution)
    const res = evaluate(challenge, solution)
    const keys: Record<string, string> = {}
    for (const id of Object.keys(res.items ?? {})) keys[id] = feedbackKey(challenge, solution, id)
    setChecked(keys)
    finish('revealed', res)
  }

  // Retours par élément encore valables : un élément modifié depuis la validation perd son retour.
  const feedback = Object.fromEntries(
    Object.entries(result?.items ?? {}).filter(([id]) => checked[id] !== undefined && checked[id] === feedbackKey(challenge, answer, id)),
  )
  const freshOk = Object.values(feedback).filter((f) => f.ok).length
  const { lit, total } = answeredCount(challenge, answer, freshOk)

  const common = { locked, solved, accent, announce, feedback }
  const set = <A extends ChallengeAnswer>(next: A) => setAnswer(next)
  const controls = (() => {
    switch (challenge.type) {
      case 'fact-or-fiction':
        return <FactOrFictionUI {...common} challenge={challenge} answer={answer as FactOrFictionAnswer} onChange={set} />
      case 'fragments':
        return <FragmentsUI {...common} challenge={challenge} answer={answer as FragmentsAnswer} onChange={set} />
      case 'timeline':
        return <TimelineUI {...common} challenge={challenge} answer={answer as TimelineAnswer} onChange={set} />
      case 'innovation':
        return <InnovationUI {...common} challenge={challenge} answer={answer as InnovationAnswer} onChange={set} />
      case 'decision':
        return <DecisionUI {...common} challenge={challenge} answer={answer as DecisionAnswer} onChange={set} />
    }
  })()

  const resultTitle = !result
    ? ''
    : outcome === 'revealed'
      ? 'Réponse affichée'
      : outcome === 'solved'
        ? primary
          ? 'Mémoire reconstituée'
          : 'Défi bonus relevé'
        : result.valid
          ? lead(result.score.right, result.score.total)
          : 'Il manque encore un élément'
  const emphasizeReveal = misses >= MISSES_BEFORE_REVEAL_PROMPT && !locked

  const { Icon, setting } = FAMILY[challenge.type]
  return (
    <section
      ref={section}
      aria-labelledby={titleId}
      data-testid="memory-challenge"
      data-challenge-id={challenge.id}
      data-challenge-type={challenge.type}
      data-mode={mode}
      data-outcome={outcome ?? 'open'}
      className="relative isolate overflow-hidden border bg-deep text-left transition-shadow duration-1000"
      style={{
        borderColor: solved ? accent : `${accent}66`,
        boxShadow: solved ? `0 0 60px -20px ${accent}` : 'none',
      }}
    >
      <Motif motif={room.motif} color={accent} className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.14]" />
      {/* La salle gagne en lumière : aplat de sa couleur qui se pose, puis un passage de lumière unique sur la plaque. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-[5] transition-opacity duration-[1800ms]"
        style={{ background: accent, opacity: solved ? 0.07 : 0 }}
      />
      {solved && primary && !reduced && (
        <div aria-hidden="true" data-testid="archive-restoration-signal" className="pointer-events-none absolute inset-0 -z-[4] overflow-hidden">
          <span
            className="absolute inset-y-0 left-0 w-1/3 [animation:chronos-sweep_1.6s_cubic-bezier(.4,0,.2,1)_0.1s_1_both]"
            style={{ background: `linear-gradient(90deg, transparent, ${accent}33, transparent)` }}
          />
        </div>
      )}
      {/* Plaque de salle : aplat opaque de la couleur de la salle (texte sombre, contraste ≥ 5,5:1). */}
      <div className="flex items-center justify-between gap-3 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.2em] text-void sm:px-5 md:px-9" style={{ background: accent }}>
        <span>
          {room.name} · {primary ? 'Défi de mémoire' : 'Défi bonus facultatif'}
        </span>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      </div>
      <div className="p-4 sm:p-5 md:p-9">
        <h3 id={titleId} className="font-display text-3xl font-bold leading-tight md:text-4xl">
          {labels.label}
        </h3>
        <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-mist">{setting}</p>
        {challenge.type !== 'decision' && <p className="mt-4 max-w-3xl text-lg leading-relaxed text-ink">{challenge.prompt}</p>}
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-mist">{labels.instruction}</p>
        <p className="mt-4 flex items-center gap-3 font-mono text-[11px] uppercase tracking-widest text-mist">
          <MemorySparks lit={lit} total={total} color={accent} done={solved} />
          <span data-testid="challenge-progress">
            {solved ? 'Mémoire éclairée' : challenge.type === 'timeline' ? `${lit}/${total} bien placés` : `${lit}/${total} renseignés`}
          </span>
        </p>

        <div className="mt-7">{controls}</div>

        {/* Unique région vivante : annonces d'action, indice et résultat. */}
        <div aria-live="polite" aria-atomic="false" role="status" className="mt-7 space-y-3" data-testid="challenge-live">
          <p className="sr-only">{announcement}</p>
          {hint && !locked && (
            <div className="flex gap-3 border-l-2 border-gold bg-void p-4 text-sm leading-relaxed text-ink" data-testid="challenge-hint">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <p>
                <span className="font-mono text-[11px] uppercase tracking-widest text-gold">Indice · </span>
                {challenge.hint}
              </p>
            </div>
          )}
          {result && (
            <div
              ref={panel}
              tabIndex={-1}
              data-testid="challenge-result"
              data-correct={result.correct ? 'true' : 'false'}
              className={cn('border bg-void p-5 outline-offset-4', solved ? 'animate-enter' : '')}
              style={{ borderColor: solved ? accent : 'rgba(233,199,123,0.6)' }}
            >
              <p className="flex items-center gap-2 font-display text-xl font-bold">
                {solved ? <Sparkles className="h-5 w-5" style={{ color: accent }} aria-hidden="true" /> : <Info className="h-5 w-5 text-gold" aria-hidden="true" />}
                {resultTitle}
                {result.valid && result.score.total > 1 && !result.correct && (
                  <span className="font-mono text-xs font-normal uppercase tracking-widest text-mist">
                    · {result.score.right} sur {result.score.total}
                  </span>
                )}
              </p>
              <p className="mt-3 leading-relaxed text-ink/90">
                {outcome === 'revealed' ? 'Voici la solution et ce qu’il faut en retenir. ' : ''}
                {result.explanation}
              </p>
              {result.tradeoffs && solved && (
                <p className="mt-5 font-mono text-[11px] uppercase tracking-widest text-mist">Ce que chaque position gagne, et ce qu’elle risque</p>
              )}
              {result.tradeoffs && solved && (
                <ul className="mt-2 space-y-2" aria-label="Compromis de chaque option">
                  {result.tradeoffs.map((t) => {
                    const option = challenge.type === 'decision' ? challenge.options.find((o) => o.id === t.optionId) : undefined
                    return (
                      <li key={t.optionId} className="border-l-2 bg-deep p-3 text-sm leading-relaxed" style={{ borderColor: t.defensible ? '#50C99A' : '#E9C77B' }}>
                        <p className="font-medium">{option?.text}</p>
                        <p className="mt-1">
                          <span className="font-mono text-[11px] uppercase tracking-wider" style={{ color: t.defensible ? '#50C99A' : '#E9C77B' }}>
                            {t.defensible ? '✓ Se défend · ' : '△ Tient mal face à ce contexte · '}
                          </span>
                          {t.text}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              )}
              {solved && primary && (
                <p className="mt-4 flex items-start gap-2 border-t border-white/10 pt-4 text-sm text-ink/90" data-testid="challenge-restored-note">
                  <span aria-hidden="true" className="mt-1 h-3 w-3 shrink-0 rotate-45" style={{ background: '#E9C77B', boxShadow: '0 0 10px #E9C77B' }} />
                  <span data-testid="archive-restoration-seal">
                    Archive rallumée : le fragment rejoint le compteur de mémoire et la salle {room.name} retrouve sa lumière. L’archive est rendue à la mémoire de l’humanité.
                  </span>
                </p>
              )}
            </div>
          )}
        </div>

        {!locked && (
          <div className="mt-6">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={validate}
                aria-disabled={!complete}
                aria-describedby={complete ? undefined : infoId}
                data-testid="challenge-validate"
                className="min-h-12 px-6 font-display text-sm font-bold uppercase tracking-[0.18em] text-void transition hover:brightness-110 aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
                style={{ background: accent }}
              >
                Valider
              </button>
              <button
                type="button"
                onClick={() => {
                  setHint(true)
                  announce('Indice affiché.')
                }}
                aria-disabled={hint}
                data-testid="challenge-hint-button"
                className="min-h-12 border border-white/30 px-5 text-sm hover:border-white/70 aria-disabled:cursor-default aria-disabled:opacity-60 aria-disabled:hover:border-white/30"
              >
                {hint ? 'Indice affiché' : 'Besoin d’un indice ?'}
              </button>
              <button
                type="button"
                onClick={reveal}
                data-testid="challenge-reveal"
                className={cn(
                  'inline-flex min-h-12 items-center gap-2 border px-5 text-sm transition-colors hover:bg-white/5',
                  emphasizeReveal && 'font-bold',
                )}
                style={{ borderColor: accent, color: accent, background: emphasizeReveal ? `${accent}1f` : undefined }}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                {primary ? 'Voir la réponse et restaurer' : 'Voir la réponse'}
              </button>
            </div>
            <p id={infoId} className="mt-4 max-w-3xl text-sm leading-relaxed text-mist" data-testid="challenge-info">
              {emphasizeReveal
                ? `Plusieurs essais déjà : c’est normal, certains fragments sont durs à remettre. Tu peux voir la réponse${primary ? ' et restaurer l’archive' : ''}, avec son explication, quand tu veux. `
                : 'Essais illimités, sans pénalité, sans limite de temps. '}
              {!complete && 'Valider s’active quand ta réponse est complète. '}
              {!emphasizeReveal && primary && 'Si tu préfères, tu peux à tout moment voir la réponse et restaurer l’archive : personne n’est bloqué.'}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
