'use client'

import { EroomImage } from '@/eroom/eroom-image'
import Link from '@/eroom/link'
import { useState } from 'react'
import { ArrowUpRight, ExternalLink } from 'lucide-react'
import { ARCHIVES, getArchive, getRoom, type Archive } from '@/lib/museum-data'
import { progressActions, useProgress } from '@/lib/progress'
import { useReducedMotion } from '@/lib/motion'
import { ImageNote, Motif, StatusBadge } from '@/components/chronos/primitives'
import { getChallengesForArchive } from '@/lib/challenge-data'
import { MemoryChallenge } from '@/components/challenge/memory-challenge'
import { BonusChallenges } from '@/components/challenge/bonus-challenges'
import { cn } from '@/lib/utils'

export function ExhibitionView({ archive }: { archive: Archive }) {
  const room = getRoom(archive.room)!
  const { isRestored, restoredCount, total, roomProgress } = useProgress()
  const reduced = useReducedMotion()
  const roomCount = roomProgress(room.slug)
  const done = isRestored(archive.id)
  const [animating, setAnimating] = useState(false)
  const fiction = archive.status === 'fiction'
  const tone = fiction ? '#50C99A' : '#E9C77B'
  const idx = ARCHIVES.findIndex((a) => a.id === archive.id)
  const next = ARCHIVES[(idx + 1) % ARCHIVES.length]

  const [primary, ...bonus] = getChallengesForArchive(archive.id)
  // Le visiteur a relevé le défi ici : le panneau de réussite reste affiché malgré la restauration.
  const [solvedHere, setSolvedHere] = useState(false)

  /** Restauration : appelée uniquement à la réussite du défi principal (ou à l'affichage de sa solution). */
  const restore = () => {
    if (done) return
    progressActions.restore(archive.id)
    setAnimating(true)
    setTimeout(() => setAnimating(false), reduced ? 0 : 2400)
  }

  return (
    <article>
      <header className="relative min-h-[92dvh] overflow-hidden">
        <EroomImage
          role="decor"
          src={room.image}
          alt={room.imageAlt}
          priority
          sizes="100vw"
          className="object-cover transition-[filter] duration-[2000ms]"
          style={{ filter: done ? 'saturate(1) brightness(0.7)' : 'saturate(0.15) brightness(0.4) contrast(1.1)' }}
        />
        <Motif motif={room.motif} color={room.accent} className="absolute inset-0 h-full w-full opacity-40 mix-blend-screen" />
        <div className="absolute inset-0 bg-gradient-to-t from-void via-void/40 to-void/30" />
        <div className="relative mx-auto flex min-h-[92dvh] max-w-[1440px] flex-col justify-end px-4 pb-16 md:px-8 md:pb-24">
          <div className="mb-auto flex flex-wrap items-start justify-between gap-3 pt-8">
            <nav aria-label="Fil d'Ariane" className="bg-void/90 px-2 py-1 font-mono text-[11px] uppercase tracking-widest text-mist">
              <Link href="/musee" className="hover:text-ink">Hall</Link> /{' '}
              <Link href={`/salles/${room.slug}`} className="hover:text-ink" style={{ color: room.accent }}>{room.name}</Link> / Archive{' '}
              {String(idx + 1).padStart(2, '0')}
            </nav>
            <ImageNote note={room.imageNote} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={archive.status} className="bg-void/90" />
            <span className="bg-void/90 px-2 py-0.5 font-mono text-[11px] uppercase tracking-widest text-mist">
              ID CHR-{archive.year}-{String(idx + 1).padStart(3, '0')} · {archive.place}
            </span>
          </div>
          <p className="mt-6 font-display text-[28vw] font-bold leading-[0.75] tracking-tighter md:text-[16rem]" style={{ color: tone }}>
            {archive.year}
          </p>
          <h1 className="mt-6 max-w-5xl font-display text-4xl font-bold leading-[1] tracking-tight text-balance md:text-7xl">
            {archive.title}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink/80">{archive.summary}</p>
          {fiction && (
            <p className="mt-6 max-w-2xl border-l-2 border-hope pl-4 text-sm text-hope">
              Ce récit est un scénario prospectif imaginé par le musée. Il ne décrit pas un événement réel et ne constitue
              pas une prédiction.
            </p>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        <section className="grid gap-px bg-white/10 md:grid-cols-2">
          <div className="bg-void p-8 md:p-14">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-anomaly">01 · Le problème</p>
            <p className="mt-6 font-display text-2xl leading-snug md:text-3xl">{archive.problem}</p>
          </div>
          <div className="bg-void p-8 md:p-14">
            <p className="font-mono text-xs uppercase tracking-[0.3em]" style={{ color: tone }}>
              02 · {fiction ? "L'innovation imaginée" : 'La découverte'}
            </p>
            <p className="mt-6 font-display text-2xl leading-snug md:text-3xl">{archive.discovery}</p>
          </div>
        </section>

        <section className="py-20 md:py-28">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-cyan">03 · Le mécanisme</p>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {archive.mechanism.map((m, i) => (
              <li key={m} className="relative border-t border-cyan/30 pt-6">
                <span className="font-display text-6xl font-bold text-cyan/60" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <p className="mt-3 text-lg leading-relaxed">{m}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-12 border-y border-white/10 py-20 md:grid-cols-[1fr_1.4fr] md:py-28">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">04 · Les contributeurs</p>
            <p className="mt-6 text-xl leading-relaxed">{archive.contributors}</p>
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-hope">05 · Impact sur l&apos;humanité</p>
            <p className="mt-6 font-display text-3xl font-medium leading-snug text-balance md:text-5xl">{archive.impact}</p>
          </div>
        </section>

        <section aria-labelledby="restore-title" className="relative my-20 overflow-hidden border border-white/10 px-2 py-14 text-center sm:px-4 md:px-6 md:py-20">
          <RestoreBurst active={animating} color={tone} done={done} />
          <div className="relative">
            <h2 id="restore-title" className="font-mono text-xs uppercase tracking-[0.3em] text-mist">
              {done ? 'Archive restaurée' : 'Restaurer la mémoire'}
            </h2>
            <p
              key={done ? `restored-${restoredCount}` : 'pending'}
              className={cn('mx-auto mt-4 max-w-xl font-display text-3xl font-bold md:text-4xl', animating && '[animation:chronos-pulse_0.8s_ease-in-out_1.7s_2]')}
            >
              {done
                ? `Mémoire reconnectée. ${restoredCount}/${total} fragments restaurés.`
                : 'Ce fragment est endommagé. Relève le défi pour le rendre à la mémoire de l’humanité.'}
            </p>
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-mist" data-testid="exhibit-room-count">
              Salle {room.name} · {roomCount.lit}/{roomCount.total} archives restaurées
            </p>
            {!done && (
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-mist">
                Toute l’exposition reste lisible librement : le défi n’est jamais un verrou sur le savoir, seulement la clé de la restauration.
              </p>
            )}

            {primary && (!done || solvedHere) && (
              <div className="mx-auto mt-10 max-w-4xl">
                <MemoryChallenge challenge={primary} room={room} mode="primary" onSolved={() => { setSolvedHere(true); restore() }} />
              </div>
            )}
            {!primary && !done && (
              <div className="mt-8">
                <p className="mx-auto max-w-xl text-sm text-mist">Aucun défi n’est disponible pour cette archive : tu peux la restaurer directement.</p>
                <button
                  type="button"
                  onClick={restore}
                  className="mt-4 min-h-12 px-8 py-3 font-display text-sm font-bold uppercase tracking-[0.2em] text-void transition hover:brightness-110"
                  style={{ background: tone }}
                >
                  Restaurer l&apos;archive
                </button>
              </div>
            )}

            {done && (
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link href={`/exposition/${next.id}`} className="bg-ink px-6 py-3 font-mono text-xs uppercase tracking-widest text-void hover:bg-cyan">
                  Archive suivante : {next.title}
                </Link>
                <Link href="/passeport" className="border border-white/20 px-6 py-3 font-mono text-xs uppercase tracking-widest hover:border-gold hover:text-gold">
                  Voir mon passeport
                </Link>
              </div>
            )}

            <BonusChallenges challenges={bonus} room={room} />
          </div>
        </section>

        <section className="grid gap-12 pb-20 md:grid-cols-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">06 · Archives liées</p>
            <ul className="mt-6 space-y-3">
              {archive.related.map((id) => {
                const r = getArchive(id)
                if (!r) return null
                return (
                  <li key={id}>
                    <Link href={`/exposition/${r.id}`} className="group flex items-baseline gap-3 border-b border-white/10 pb-3">
                      <span className={cn('font-mono text-sm', r.status === 'fiction' ? 'text-hope' : 'text-gold')}>{r.year}</span>
                      <span className="flex-1 group-hover:text-cyan">{r.title}</span>
                      <ArrowUpRight className="h-4 w-4 text-mist" aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-hope">07 · Agir aujourd&apos;hui</p>
            <ul className="mt-6 space-y-4">
              {[...archive.actions, ...room.actions.slice(0, 1)].map((a) => (
                <li key={a} className="flex gap-3 text-lg leading-relaxed">
                  <span className="text-hope" aria-hidden="true">→</span>
                  {a}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-mist">08 · Sources</p>
            {archive.sources?.length ? (
              <ul className="mt-6 space-y-3">
                {archive.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-ink underline decoration-white/30 underline-offset-4 hover:text-cyan">
                      {s.label}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="sr-only">(nouvel onglet)</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 text-sm leading-relaxed text-mist">
                Scénario fictif : aucune source n&apos;est citée car cet événement n&apos;a pas eu lieu. Il s&apos;inspire de
                tendances et recherches réelles.
              </p>
            )}
          </div>
        </section>
      </div>
    </article>
  )
}

/**
 * Lumière de la salle : après restauration, la section de restauration s'éclaire de la couleur de l'archive
 * (état persistant, aussi statique en mouvement réduit). Pendant la séquence (≈ 2,3 s), un anneau se trace une seule fois.
 * Aucun flash : seulement des opacités et un tracé.
 */
function RestoreBurst({ active, color, done }: { active: boolean; color: string; done: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div
        className="absolute inset-0 transition-opacity duration-[2000ms]"
        style={{ opacity: done ? 1 : 0, background: `radial-gradient(circle at 50% 30%, ${color}26, transparent 60%)` }}
      />
      <svg viewBox="-200 -120 400 240" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet">
        <circle
          r="70"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeDasharray="440"
          strokeDashoffset={active || done ? 0 : 440}
          style={{ transition: 'stroke-dashoffset 1.6s ease-out 0.3s', transform: 'scaleY(0.7)', opacity: done && !active ? 0.35 : 1 }}
        />
      </svg>
    </div>
  )
}
