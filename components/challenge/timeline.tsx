'use client'

import { useEffect, useRef } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import type { TimelineAnswer, TimelineChallenge } from '@/lib/challenges'
import { cn } from '@/lib/utils'
import { ItemStatus, type TypeProps } from './parts'

type Link = 'lit' | 'broken' | 'unknown'

/**
 * Reconstruction de la frise : chaque jalon est un souvenir déconnecté, relié au suivant par un fil lumineux.
 * Le fil n'est « allumé » qu'entre deux jalons dont la place a été validée ; un jalon déplacé depuis perd son retour
 * et le fil redevient « à vérifier ». Les jalons s'ordonnent avec Monter / Descendre (aucun glisser-déposer) ; le focus
 * suit le jalon déplacé. Les années et le statut ne sont dévoilés qu'après la réussite.
 */
export function TimelineUI({ challenge, answer, onChange, feedback, locked, solved, accent, announce }: TypeProps<TimelineChallenge, TimelineAnswer>) {
  const root = useRef<HTMLOListElement>(null)
  const pending = useRef<{ id: string; dir: 'up' | 'down' } | null>(null)
  const total = answer.length

  useEffect(() => {
    const p = pending.current
    if (!p || !root.current) return
    pending.current = null
    const pick = (dir: string) => root.current?.querySelector<HTMLButtonElement>(`[data-move="${p.id}:${dir}"]`)
    const first = pick(p.dir)
    const target = first && first.getAttribute('aria-disabled') !== 'true' ? first : pick(p.dir === 'up' ? 'down' : 'up')
    target?.focus()
  }, [answer])

  const move = (id: string, dir: 'up' | 'down') => {
    if (locked) return
    const i = answer.indexOf(id)
    const j = dir === 'up' ? i - 1 : i + 1
    if (i < 0 || j < 0 || j >= answer.length) return
    const next = answer.slice()
    next[i] = answer[j] as string
    next[j] = id
    pending.current = { id, dir }
    onChange(next)
    const ev = challenge.events.find((e) => e.id === id)
    announce(`${ev?.text ?? 'Jalon'} : position ${j + 1} sur ${total}.`)
  }

  const linkAfter = (i: number): Link => {
    if (solved) return 'lit'
    const a = feedback[answer[i] as string]
    const b = feedback[answer[i + 1] as string]
    if (!a || !b) return 'unknown'
    return a.ok && b.ok ? 'lit' : 'broken'
  }
  const links = Array.from({ length: Math.max(total - 1, 0) }, (_, i) => linkAfter(i))
  const connected = links.filter((l) => l === 'lit').length

  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-widest" style={{ color: accent }}>
        ↑ Mémoire source · le plus ancien
      </p>
      <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-mist" data-testid="tl-thread-status">
        Fil de la frise · {connected}/{links.length} liens reconnectés
      </p>
      <ol ref={root} className="mt-4">
        {answer.map((id, i) => {
          const ev = challenge.events.find((e) => e.id === id)
          if (!ev) return null
          const fb = feedback[id]
          const atTop = i === 0
          const atBottom = i === total - 1
          const link = i < total - 1 ? (links[i] as Link) : null
          const lit = fb?.ok === true || solved
          return (
            <li key={id} className={cn('relative pl-9 md:pl-12', i < total - 1 && 'pb-5')} data-testid={`tl-item-${id}`}>
              {/* Fil vers le jalon suivant : tireté gris (non vérifié), pointillé doré (rompu), plein et lumineux (reconnecté). */}
              {link && (
                <span
                  aria-hidden="true"
                  data-link={link}
                  className="absolute left-[11px] top-[2.375rem] -bottom-[2.375rem] w-0 border-l-2 md:left-[15px]"
                  style={{
                    borderLeftStyle: link === 'broken' ? 'dotted' : 'dashed',
                    borderColor: link === 'broken' ? '#E9C77B' : 'rgba(148,163,184,0.5)',
                  }}
                >
                  <span
                    className="absolute -left-[2px] top-0 h-full w-[2px] origin-top transition-transform duration-700 ease-out"
                    style={{
                      background: accent,
                      boxShadow: `0 0 10px ${accent}`,
                      transform: `scaleY(${link === 'lit' ? 1 : 0})`,
                      transitionDelay: link === 'lit' ? `${i * 160}ms` : '0ms',
                    }}
                  />
                </span>
              )}
              {/* Souvenir : creux tant qu'il n'est pas reconnu, plein et lumineux une fois à sa place. */}
              <span
                aria-hidden="true"
                className="absolute left-0 top-[1.625rem] h-6 w-6 border-2 transition-all duration-500 md:left-1"
                style={{
                  borderColor: fb && !fb.ok ? '#E9C77B' : accent,
                  background: lit ? accent : '#080D16',
                  boxShadow: lit ? `0 0 14px ${accent}` : 'none',
                  transform: 'rotate(45deg) scale(0.62)',
                }}
              />
              <div className="border bg-void p-4 md:p-5" style={{ borderColor: fb ? (fb.ok ? `${accent}99` : 'rgba(233,199,123,0.6)') : 'rgba(148,163,184,0.25)' }}>
                <p className="font-mono text-[11px] uppercase tracking-widest text-mist">
                  Souvenir {i + 1} sur {total}
                  {solved && (
                    <span>
                      {' '}
                      · <span style={{ color: accent }}>{ev.year}</span> · {ev.status === 'fiction' ? '◇ Scénario fictif' : '◆ Fait historique'}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-lg leading-snug">{ev.text}</p>
                {fb && <ItemStatus className="mt-3" ok={fb.ok} okText="Bien placé" koText="À déplacer" />}
                {link && fb && feedback[answer[i + 1] as string] && !solved && (
                  <p className="mt-2 text-xs leading-relaxed text-mist">
                    {link === 'lit' ? 'Lien avec le souvenir suivant : reconnecté.' : 'Lien avec le souvenir suivant : encore rompu.'}
                  </p>
                )}
                {!locked && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      data-move={`${id}:up`}
                      aria-disabled={atTop}
                      aria-label={`Monter : ${ev.text}`}
                      onClick={() => move(id, 'up')}
                      className="inline-flex min-h-11 min-w-11 items-center gap-2 border border-white/25 px-4 text-sm hover:border-white/60 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      Monter
                    </button>
                    <button
                      type="button"
                      data-move={`${id}:down`}
                      aria-disabled={atBottom}
                      aria-label={`Descendre : ${ev.text}`}
                      onClick={() => move(id, 'down')}
                      className="inline-flex min-h-11 min-w-11 items-center gap-2 border border-white/25 px-4 text-sm hover:border-white/60 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      Descendre
                    </button>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-widest" style={{ color: accent }}>
        ↓ Mémoire cible · le plus lointain
      </p>
    </div>
  )
}
