'use client'

import Link from '@/eroom/link'
import { useEffect, useState } from 'react'
import { Share2 } from 'lucide-react'
import { ARCHIVES, ROOMS, getRoom } from '@/lib/museum-data'
import { demoActions, useDemoMode, useProgress } from '@/lib/progress'
import { useReducedMotion } from '@/lib/motion'
import { MISSION_IDS } from '@/lib/progress-core'
import { Portal } from '@/components/chronos/primitives'
import { DemoBanner } from '@/components/passport/demo-banner'

const LINES = [
  'Vous avez exploré notre passé.',
  'Vous avez découvert nos futurs possibles.',
  "Mais le futur n'est pas encore écrit.",
  'Il commence avec vous.',
]

/**
 * Les six salles en lumière : écho de la séquence de restauration du hall (chaque salle dans sa couleur, allumée à
 * tour de rôle). Le nom reste écrit : la couleur ne porte jamais seule le sens. Sans mouvement, tout est allumé.
 */
function LitRooms({ reduced }: { reduced: boolean }) {
  const [lit, setLit] = useState(false)
  useEffect(() => {
    if (reduced) return
    const t = window.setTimeout(() => setLit(true), 60)
    return () => window.clearTimeout(t)
  }, [reduced])
  const on = reduced || lit
  return (
    <ul aria-label="Les six salles en lumière" className="mt-5 flex flex-wrap gap-x-6 gap-y-2" data-testid="final-lit-rooms">
      {ROOMS.map((r, i) => (
        <li
          key={r.slug}
          className={`font-mono text-xs uppercase tracking-widest ${reduced ? '' : 'transition-[opacity,transform] duration-700'}`}
          style={{
            color: r.accent,
            opacity: on ? 1 : 0.25,
            transform: on ? 'none' : 'translateY(6px)',
            transitionDelay: reduced ? undefined : `${i * 280}ms`,
          }}
        >
          <span aria-hidden="true">◆ </span>
          {r.name}
        </li>
      ))}
    </ul>
  )
}

/** Épilogue complet : accomplissement supplémentaire à 100 %. Monté uniquement quand le portail est restauré. */
function FullEpilogue({ reduced }: { reduced: boolean }) {
  const [revealed, setRevealed] = useState(0)
  // État dérivé : avec mouvement réduit, tout est visible immédiatement, sans effet ni minuterie.
  const step = reduced ? LINES.length : revealed

  useEffect(() => {
    if (reduced) return
    const iv = setInterval(() => setRevealed((s) => Math.min(LINES.length, s + 1)), 1700)
    return () => clearInterval(iv)
  }, [reduced])

  const fade = (on: boolean) => ({ opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(16px)' })
  return (
    <section aria-labelledby="epilogue-complet" className="mt-16 w-full border-t border-hope/30 pt-12">
      <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-hope">Accomplissement · portail restauré</p>
      <h2 id="epilogue-complet" className="sr-only">
        Épilogue complet
      </h2>
      <LitRooms reduced={reduced} />
      <div className="mt-8 space-y-3">
        {LINES.map((l, i) => (
          <p
            key={l}
            className={`font-display text-3xl font-bold leading-tight text-balance md:text-6xl ${reduced ? '' : 'transition-all duration-1000'} ${
              i === LINES.length - 1 ? 'text-hope' : 'text-ink'
            }`}
            style={fade(step > i)}
          >
            {l}
          </p>
        ))}
      </div>
    </section>
  )
}

export function FinalExperience() {
  const real = useProgress()
  const demo = useDemoMode()
  const reduced = useReducedMotion()
  const [copied, setCopied] = useState(false)

  // Mode démonstration (CHR-17) : l'état affiché est celui de la session de démonstration ;
  // la progression réelle n'est ni lue pour l'affichage ni modifiée.
  const demoActive = demo.restoredCount > 0
  const { restoredCount, total, remaining, isRestored, missions } = demoActive ? demo : real
  const ratio = demoActive ? demo.ratio : real.ratio
  const complete = total > 0 && remaining === 0

  const share = async () => {
    const text = `J'ai restauré ${restoredCount} mémoire${restoredCount > 1 ? 's' : ''} de l'humanité sur ${total} au musée CHRONOS 2046. Le futur ne se prédit pas. Il se construit.`
    try {
      if (navigator.share) await navigator.share({ title: 'CHRONOS 2046', text, url: window.location.origin })
      else {
        await navigator.clipboard.writeText(`${text} ${window.location.origin}`)
        setCopied(true)
      }
    } catch {}
  }

  const btn = 'inline-flex min-h-11 items-center justify-center px-6 py-3.5 font-mono text-xs uppercase tracking-widest'

  return (
    <div
      className={`relative min-h-[calc(100dvh-4rem)] overflow-hidden ${reduced ? '' : 'transition-colors duration-[3000ms]'}`}
      style={{ background: complete ? 'radial-gradient(ellipse at 50% 40%, #1d4a48 0%, #102434 45%, #080D16 100%)' : undefined }}
    >
      <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {ARCHIVES.map((a, i) => {
          const ang = (i / ARCHIVES.length) * Math.PI * 2
          const x = Math.round(500 + Math.cos(ang) * 420)
          const y = Math.round(450 + Math.sin(ang) * 380)
          const on = isRestored(a.id)
          const color = getRoom(a.room)!.accent
          return (
            <g key={a.id}>
              <line
                x1={x}
                y1={y}
                x2="500"
                y2="450"
                stroke={color}
                strokeOpacity={on ? 0.3 : 0.06}
                strokeDasharray="600"
                strokeDashoffset={on ? 0 : 600}
                style={{ transition: reduced ? 'none' : `stroke-dashoffset 2s ease-out ${i * 90}ms` }}
              />
              <circle cx={x} cy={y} r={on ? 6 : 3} fill={on ? color : '#94A3B8'} opacity={on ? 1 : 0.3} />
            </g>
          )
        })}
      </svg>

      <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 py-12 text-center sm:px-6 md:py-24">
        {demoActive && <DemoBanner className="mb-10 w-full text-left" />}

        <div className="w-60 md:w-80">
          <Portal intensity={ratio} state={complete ? 4 : undefined}>
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink">
              {complete ? 'Portail restauré' : `${restoredCount}/${total}`}
            </span>
          </Portal>
        </div>

        {/* Conclusion courte (CHR-12) : accessible à tout visiteur, quelle que soit sa progression. */}
        <h1 className="mt-12 font-display text-4xl font-bold leading-tight text-balance md:text-6xl">
          Le futur ne se prédit pas.
          <br />
          <span className="text-hope">Il se construit.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/80">
          Ce musée a mêlé des faits historiques sourcés et des scénarios imaginés, toujours distingués. Aucun n&apos;est une prédiction :
          ce sont des pistes pour agir dès aujourd&apos;hui.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link href="/labo" className={`${btn} bg-hope text-void hover:bg-ink`}>
            Construire mon futur
          </Link>
          <Link href="/musee" className={`${btn} border border-white/30 hover:border-cyan hover:text-cyan`}>
            {complete ? "Continuer l'exploration" : 'Retourner au hall'}
          </Link>
          {restoredCount > 0 && !demoActive && (
            <button type="button" onClick={share} className={`${btn} gap-2 border border-white/30 hover:border-hope hover:text-hope`}>
              <Share2 className="h-4 w-4" aria-hidden="true" /> Partager mon voyage
            </button>
          )}
        </div>
        <p className="mt-4 text-sm text-hope" role="status">
          {copied ? 'Message copié dans le presse-papiers.' : ''}
        </p>

        {complete ? (
          <FullEpilogue reduced={reduced} />
        ) : (
          <section aria-labelledby="epilogue-verrou" className="mt-14 max-w-lg border border-dashed border-white/20 p-5 text-left sm:p-6">
            <h2 id="epilogue-verrou" className="font-mono text-xs uppercase tracking-[0.25em] text-mist">
              Épilogue complet
            </h2>
            <p className="mt-3 text-mist">
              {restoredCount} mémoire{restoredCount > 1 ? 's' : ''} restaurée{restoredCount > 1 ? 's' : ''} sur {total}. Restaurer les {remaining}{' '}
              {remaining > 1 ? 'dernières' : 'dernière'} débloque l&apos;épilogue complet, un accomplissement supplémentaire : la conclusion
              ci-dessus vous est déjà acquise.
            </p>
            <Link href="/musee" className="mt-4 inline-flex min-h-11 items-center text-cyan underline underline-offset-4">
              Retourner au hall
            </Link>
            {!demoActive && (
              <p className="mt-4 border-t border-white/10 pt-4 text-sm text-mist">
                Pour une présentation, le{' '}
                <button type="button" onClick={() => demoActions.restoreAll()} className="min-h-11 px-1 text-gold underline underline-offset-4">
                  mode démonstration
                </button>{' '}
                affiche un musée restauré sans toucher à votre progression.
              </p>
            )}
          </section>
        )}

        <p className="mt-10 font-mono text-[11px] text-mist">
          {restoredCount} archive{restoredCount > 1 ? 's' : ''} · {demoActive ? 'démonstration' : `${missions.length}/${MISSION_IDS.length} missions`} · CHRONOS 2046 — Nuit de l&apos;Info 2026
        </p>
      </div>
    </div>
  )
}
