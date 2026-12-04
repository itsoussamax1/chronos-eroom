'use client'

import { useState } from 'react'
import { Check, FileText, RotateCcw } from 'lucide-react'
import { presentationOrder, type FragmentsAnswer, type FragmentsChallenge } from '@/lib/challenges'
import { getArchive } from '@/lib/museum-data'
import { cn } from '@/lib/utils'
import type { TypeProps } from './parts'

/**
 * Fragments de mémoire : une archive incomplète dont des morceaux ont disparu. Chaque lacune est un trou du récit ;
 * choisir un fragment retrouvé la comble. Une lacune est « active » ; un fragment ne sert qu'une fois (le replacer
 * ailleurs le déplace). Tout se fait avec des boutons natifs.
 */
export function FragmentsUI({ challenge, answer, onChange, feedback, locked, solved, accent, announce }: TypeProps<FragmentsChallenge, FragmentsAnswer>) {
  const blanks = challenge.segments.flatMap((s) => (s.kind === 'blank' ? [s.id] : []))
  const [active, setActive] = useState<string>(blanks[0] ?? '')
  const order = presentationOrder(challenge).fragments ?? []
  const archive = getArchive(challenge.archiveId)
  const textOf = (id: string) => challenge.fragments.find((f) => f.id === id)?.text ?? ''
  const slotOf = (fragmentId: string) => blanks.find((b) => answer[b] === fragmentId)
  const filled = blanks.filter((b) => answer[b]).length

  const place = (fragmentId: string) => {
    if (locked) return
    const here = slotOf(fragmentId)
    if (here === active) {
      const next = { ...answer }
      delete next[active]
      onChange(next)
      announce(`Fragment retiré du trou ${blanks.indexOf(active) + 1}.`)
      return
    }
    const next: FragmentsAnswer = { ...answer }
    if (here) delete next[here]
    next[active] = fragmentId
    onChange(next)
    const following = blanks.find((b) => !next[b])
    if (following && following !== active) {
      setActive(following)
      announce(`Fragment placé dans le trou ${blanks.indexOf(active) + 1}. Trou ${blanks.indexOf(following) + 1} sélectionné.`)
    } else {
      announce(`Fragment placé dans le trou ${blanks.indexOf(active) + 1}.`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="border bg-void" style={{ borderColor: `${accent}66` }}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-white/20 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-mist md:px-6">
          <span className="flex items-center gap-2">
            <FileText className="h-4 w-4" style={{ color: accent }} aria-hidden="true" />
            Archive incomplète{archive ? ` · ${archive.year}` : ''}
          </span>
          <span>
            {solved ? 'Document restauré' : `${filled}/${blanks.length} lacunes comblées`}
          </span>
        </div>
        <p
          className="px-4 py-5 text-lg leading-[2.4] md:px-8 md:py-8 md:text-xl md:leading-[2.6]"
          style={{ borderLeft: `4px solid ${solved ? accent : 'rgba(148,163,184,0.3)'}`, transition: 'border-color 1s' }}
          data-testid="fragments-narrative"
        >
          {challenge.segments.map((seg, i) => {
            if (seg.kind === 'text') return <span key={i}>{seg.text}</span>
            const n = blanks.indexOf(seg.id) + 1
            const value = answer[seg.id]
            const fb = feedback[seg.id]
            const isActive = active === seg.id && !locked
            return (
              <button
                key={i}
                type="button"
                disabled={locked}
                aria-pressed={isActive}
                onClick={() => setActive(seg.id)}
                data-testid={`blank-${seg.id}`}
                className={cn(
                  'mx-1 inline-flex min-h-11 max-w-full items-center gap-2 border px-3 py-1 align-middle text-left text-base leading-snug transition-all duration-500',
                  value ? 'text-ink' : 'text-mist',
                  isActive && 'outline outline-2 outline-offset-2',
                )}
                style={{
                  borderColor: value ? accent : 'rgba(148,163,184,0.55)',
                  borderStyle: value ? 'solid' : 'dashed',
                  borderBottomWidth: value ? 3 : 1,
                  // Lacune : hachures « document déchiré » ; comblée : aplat de la couleur de la salle.
                  background: value
                    ? `${accent}26`
                    : 'repeating-linear-gradient(135deg, #080D16 0 6px, #101B2B 6px 12px)',
                  outlineColor: accent,
                }}
              >
                <span className="sr-only">{`Trou ${n} sur ${blanks.length} : `}</span>
                <span aria-hidden="true" className="font-mono text-[11px]" style={{ color: accent }}>
                  {n}
                </span>
                <span>{value ? textOf(value) : <span aria-hidden="true">…………</span>}</span>
                {!value && <span className="sr-only">vide</span>}
                {fb && <span className="sr-only">{fb.ok ? ', bien placé' : ', à revoir'}</span>}
                {fb &&
                  (fb.ok ? (
                    <Check className="h-4 w-4 shrink-0 text-hope" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                  ))}
              </button>
            )
          })}
        </p>
      </div>

      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-mist" id={`${challenge.id}-tray`}>
          Fragments retrouvés · chacun ne sert qu’une fois
        </p>
        <div role="group" aria-labelledby={`${challenge.id}-tray`} className="mt-3 grid gap-2 sm:grid-cols-2">
          {order.map((id) => {
            const slot = slotOf(id)
            const inActive = slot === active
            return (
              <button
                key={id}
                type="button"
                disabled={locked}
                aria-pressed={!!slot && inActive}
                onClick={() => place(id)}
                data-testid={`fragment-${id}`}
                className="flex min-h-12 items-center justify-between gap-3 border border-l-4 bg-void px-4 py-3 text-left text-sm transition-colors hover:bg-white/5"
                style={{
                  borderColor: slot ? accent : 'rgba(148,163,184,0.35)',
                  borderLeftColor: accent,
                  background: slot ? `${accent}14` : undefined,
                  borderStyle: slot ? 'solid' : 'dashed solid dashed solid',
                }}
              >
                <span>{textOf(id)}</span>
                {slot ? (
                  <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider" style={{ color: accent }}>
                    Trou {blanks.indexOf(slot) + 1}
                  </span>
                ) : null}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
