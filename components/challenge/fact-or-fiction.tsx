'use client'

import { useId, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Check, RotateCcw } from 'lucide-react'
import { presentationOrder, type FactOrFictionAnswer, type FactOrFictionChallenge, type Verdict } from '@/lib/challenges'
import { cn } from '@/lib/utils'
import { ItemStatus, RadioChoice, type TypeProps } from './parts'

const VERDICTS: { value: Verdict; label: string; glyph: string }[] = [
  { value: 'fait', label: 'Fait sourcé', glyph: '◆' },
  { value: 'fiction', label: 'Fiction du musée', glyph: '◇' },
]

const VERDICT_PHRASE: Record<Verdict, string> = { fait: 'classé comme fait sourcé', fiction: 'classé comme fiction du musée' }

/**
 * Scanner de réalité : un fragment temporel à la fois sous le scanner (divulgation progressive, surtout utile sur
 * mobile). Une frise de repères numérotés (boutons natifs) permet de revenir sur n'importe quel fragment et résume
 * l'état de chaque classement. Les deux verdicts restent de vrais boutons radio natifs, groupés et nommés par
 * l'affirmation.
 */
export function FactOrFictionUI({ challenge, answer, onChange, feedback, locked, solved, accent }: TypeProps<FactOrFictionChallenge, FactOrFictionAnswer>) {
  const base = useId()
  const order = presentationOrder(challenge).statements ?? []
  const total = order.length
  const [index, setIndex] = useState(0)
  const heading = useRef<HTMLParagraphElement>(null)

  const go = (target: number) => {
    const next = Math.min(Math.max(target, 0), total - 1)
    if (next === index) return
    setIndex(next)
    // Le repère de fragment persiste d'un fragment à l'autre : on y déplace le focus pour annoncer le changement.
    heading.current?.focus()
  }

  const id = order[index] ?? ''
  const s = challenge.statements.find((x) => x.id === id)
  if (!s) return null
  const fb = feedback[id]
  const chosen = answer[id]
  const labelId = `${base}-${id}`
  const classified = Object.keys(answer).length
  const frame = fb ? (fb.ok ? '#50C99A' : '#E9C77B') : chosen ? accent : `${accent}99`

  return (
    <div>
      <nav aria-label="Fragments à analyser">
        <ol className="flex flex-wrap gap-1.5">
          {order.map((sid, i) => {
            const f = feedback[sid]
            const v = answer[sid]
            const current = i === index
            const status = f ? (f.ok ? 'bien classé' : 'à revoir') : v ? VERDICT_PHRASE[v] : 'non classé'
            return (
              <li key={sid} className="min-w-11 flex-1">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={current ? 'step' : undefined}
                  data-testid={`fof-step-${sid}`}
                  className={cn(
                    'flex min-h-12 w-full flex-col items-center justify-center gap-0.5 border font-mono text-[11px] transition-colors hover:bg-white/5',
                    current ? 'border-b-4 text-ink' : 'text-mist',
                  )}
                  style={{
                    borderColor: current ? accent : v || f ? `${accent}99` : 'rgba(148,163,184,0.35)',
                    background: current ? `${accent}1f` : undefined,
                  }}
                >
                  <span className="sr-only">Fragment </span>
                  <span>{i + 1}</span>
                  <span className="sr-only">{` sur ${total}, ${status}`}</span>
                  <span aria-hidden="true" className="flex h-4 items-center">
                    {f ? (
                      f.ok ? <Check className="h-4 w-4 text-hope" /> : <RotateCcw className="h-4 w-4 text-gold" />
                    ) : v ? (
                      <span className={v === 'fait' ? 'text-gold' : 'text-hope'}>{v === 'fait' ? '◆' : '◇'}</span>
                    ) : (
                      <span className="text-mist/70">·</span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-widest text-mist">
        {classified}/{total} fragments classés · ◆ fait sourcé · ◇ fiction du musée
      </p>

      <div className="relative mt-4 border bg-void p-5 transition-colors md:p-8" style={{ borderColor: frame }} data-testid="fof-fragment">
        {/* Repères du scanner : quatre coins, purement décoratifs. */}
        {(['left-0 top-0 border-l-2 border-t-2', 'right-0 top-0 border-r-2 border-t-2', 'bottom-0 left-0 border-b-2 border-l-2', 'bottom-0 right-0 border-b-2 border-r-2'] as const).map((c) => (
          <span key={c} aria-hidden="true" className={cn('absolute h-4 w-4', c)} style={{ borderColor: accent }} />
        ))}
        <p ref={heading} tabIndex={-1} className="font-mono text-[11px] uppercase tracking-[0.24em] outline-offset-4" style={{ color: accent }}>
          Fragment temporel {index + 1} sur {total}
        </p>
        <p id={labelId} className="mt-4 max-w-3xl font-display text-xl leading-snug md:text-2xl">
          {s.text}
        </p>
        <div role="radiogroup" aria-labelledby={labelId} className="mt-6 grid gap-2 sm:grid-cols-2" key={id}>
          {VERDICTS.map((v) => (
            <RadioChoice
              key={v.value}
              name={`${base}-${id}`}
              value={v.value}
              checked={answer[id] === v.value}
              disabled={locked}
              accent={accent}
              onSelect={() => onChange({ ...answer, [id]: v.value })}
            >
              <span className="text-sm font-medium">
                <span aria-hidden="true" className={v.value === 'fait' ? 'text-gold' : 'text-hope'}>
                  {v.glyph}{' '}
                </span>
                {v.label}
              </span>
            </RadioChoice>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-mist">
          Fait sourcé : un événement réel et documenté. Fiction du musée : un scénario imaginé par le musée, signalé comme tel.
        </p>
        {fb && (
          <div className="mt-4 space-y-1 border-t border-white/10 pt-4" data-testid={`fof-feedback-${id}`}>
            <ItemStatus ok={fb.ok} okText="Bien classé" koText="À revoir" />
            {fb.message && (!fb.ok || solved) && <p className="text-sm leading-relaxed text-ink/85">{fb.message}</p>}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-disabled={index === 0}
          data-testid="fof-prev"
          className="inline-flex min-h-12 items-center gap-2 border border-white/25 px-4 text-sm hover:border-white/60 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Fragment précédent
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-disabled={index === total - 1}
          data-testid="fof-next"
          className={cn(
            'inline-flex min-h-12 items-center gap-2 border px-4 text-sm hover:bg-white/5 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
            chosen && index < total - 1 ? 'font-bold' : 'border-white/25',
          )}
          style={chosen && index < total - 1 ? { borderColor: accent, color: accent } : undefined}
        >
          Fragment suivant
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
