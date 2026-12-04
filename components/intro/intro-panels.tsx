'use client'

import { EroomImage } from '@/eroom/eroom-image'
import Link from '@/eroom/link'
import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { EARTH_PAN, EARTH_RATIO, SUN } from './cinema'
import { ParticleField } from './particle-field'
import { ANOMALY_TEXT, FUTURE, MISSION, TITLES, TRANSMISSION, WARP_TEXT, formatCoordinates } from './narrative'
import { ChronosMark } from '@/components/chronos/primitives'
import { progressActions, useProgress } from '@/lib/progress'
import { ROOMS, TOTAL_ARCHIVES } from '@/lib/museum-data'
import type { Scene } from './timeline'
import { useReducedMotion } from '@/lib/motion'

/** Clé dédiée à l'introduction : jamais la progression du musée (`chronos-2046:progress:v1`). */
export const INTRO_SEEN_KEY = 'chronos-2046:intro-seen'

export function readEntry() {
  if (typeof window === 'undefined') return { seen: false, replay: false }
  let seen = false
  try {
    seen = window.localStorage.getItem(INTRO_SEEN_KEY) === '1'
  } catch {} // stockage indisponible : on traite le visiteur comme un nouveau venu
  const replay = new URLSearchParams(window.location.search).get('intro') === '1'
  return { seen, replay }
}

/** À appeler quand le visiteur a atteint la mission (ou lu l'alternative statique). */
export function markIntroDone() {
  try {
    window.localStorage.setItem(INTRO_SEEN_KEY, '1')
  } catch {} // non bloquant
  progressActions.completeMission('intro')
}

export const SKIP_CLASS =
  'border border-white/20 bg-void/60 px-3 py-2 font-mono text-xs uppercase tracking-widest text-ink hover:border-cyan hover:text-cyan'

export const CONTROL_CLASS =
  'border border-white/20 bg-void/60 px-3 py-2 font-mono text-[11px] uppercase tracking-widest text-mist hover:border-cyan hover:text-cyan sm:text-xs'

const H2 = { 'data-intro-heading': '', tabIndex: -1 } as const

export function NextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-6 border border-cyan px-5 py-3 font-mono text-xs uppercase tracking-widest text-cyan hover:bg-cyan hover:text-void"
    >
      {children}
    </button>
  )
}

/** Ticker de coordonnées, purement décoratif : n'est jamais annoncé. `t` en millisecondes. */
export function Coordinates({ t }: { t: number }) {
  const n = t / 120
  const lat = 18.0735 + Math.sin(n / 9) * 0.0004
  const lon = -15.9582 + Math.cos(n / 7) * 0.0004
  return (
    <span className="text-mist tabular-nums" aria-hidden="true">
      {formatCoordinates(lat, lon)} · T+{String(Math.floor(t / 100)).padStart(4, '0')}
    </span>
  )
}

export function TransmissionLines({ lines }: { lines: number }) {
  return (
    <>
      {TRANSMISSION.slice(0, lines).map((l, i) => (
        <p key={i} className={`animate-enter ${i === 2 || i === 3 ? 'text-ink' : 'text-mist'}`}>
          {l}
        </p>
      ))}
    </>
  )
}

export function AwakenScene({ reduced }: { reduced?: boolean }) {
  const letters = 'CHRONOS'.split('')
  return (
    <section className="absolute inset-x-0 bottom-[14%] z-10 flex flex-col items-center gap-5 px-6 text-center">
      <p className="font-mono text-[11px] uppercase tracking-[0.4em] text-mist animate-enter" aria-hidden="true">
        2026 · Aujourd&apos;hui
      </p>
      <h2 {...H2} className="font-display text-4xl font-bold md:text-6xl" aria-label={TITLES.awaken}>
        <span aria-hidden="true" className="flex pl-[0.35em] tracking-[0.35em]">
          {letters.map((l, i) => (
            <span
              key={i}
              className="inline-block"
              style={reduced ? undefined : { animation: `intro-letter 0.9s cubic-bezier(0.2,0.7,0.2,1) ${i * 0.09}s both` }}
            >
              {l}
            </span>
          ))}
        </span>
      </h2>
      <p
        className="font-mono text-xs uppercase tracking-[0.4em] text-gold"
        style={reduced ? undefined : { animation: 'chronos-enter 0.9s ease-out 1.1s both' }}
        aria-hidden="true"
      >
        Le Musée de Demain
      </p>
    </section>
  )
}

export function WarpScene({ year, progress, withText }: { year: number; progress: number; withText?: boolean }) {
  return (
    <section className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center">
      <h2 {...H2} className="font-mono text-xs uppercase tracking-[0.4em] text-cyan">
        {TITLES.warp}
      </h2>
      {/* L'année grossit et se dédouble légèrement (cyan / or) : la traversée se joue autour du chiffre. */}
      <p
        className="font-display text-[22vw] font-bold leading-none tabular-nums [text-shadow:-0.025em_0_rgba(84,230,231,0.4),0.025em_0_rgba(233,199,123,0.32)] md:text-[14rem]"
        style={{ animation: 'intro-year 2.8s cubic-bezier(0.5,0,0.9,0.6) both' }}
        aria-hidden="true"
      >
        {year}
      </p>
      <div className="mt-4 h-px w-64 bg-white/10" aria-hidden="true">
        <div className="h-full bg-cyan" style={{ width: `${progress * 100}%` }} />
      </div>
      {withText && <p className="mt-4 max-w-md text-mist">{WARP_TEXT}</p>}
    </section>
  )
}

export function FutureScene({ withImage = false }: { withImage?: boolean }) {
  return (
    <section className="absolute inset-0 z-10">
      {withImage && <EarthImage />}
      <div className="absolute inset-0 bg-gradient-to-t from-void via-void/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 mx-auto max-w-5xl px-6 pb-16 md:pb-24">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-hope animate-enter">{FUTURE.place}</p>
        <h2
          {...H2}
          className="mt-4 max-w-3xl font-display text-4xl font-bold leading-tight text-balance md:text-7xl animate-enter"
        >
          {FUTURE.headline[0]}
          <span className="text-hope">{FUTURE.headline[1]}</span>
          {FUTURE.headline[2]}
        </h2>
        <p className="mt-4 max-w-xl text-mist animate-enter">{FUTURE.body}</p>
      </div>
    </section>
  )
}

export function EarthImage({ className = '', eager = false }: { className?: string; eager?: boolean }) {
  return (
    <EroomImage
      role="decor"
      src="/images/earth-2046.png"
      alt={FUTURE.imageAlt}
      sizes="100vw"
      eager={eager}
      className={`object-cover ${className}`}
    />
  )
}

/** Cadre « cover » de l'image de la Terre : mêmes calculs que `earthRect` (cinema.ts), pour que le soleil et l'impact tombent juste. */
const STAGE_STYLE = {
  '--ew': `max(100vw, calc(100dvh * ${EARTH_RATIO}))`,
  width: 'var(--ew)',
  height: `calc(var(--ew) / ${EARTH_RATIO})`,
  left: `calc((100vw - var(--ew)) * ${EARTH_PAN})`,
  top: `calc((100dvh - var(--ew) / ${EARTH_RATIO}) * 0.5)`,
} as CSSProperties

/**
 * La Terre 2046 sur la même image : l'aube qui la gagne (future), puis sa fracture (anomaly : l'image intacte laisse
 * la place aux fragments du canevas). Décor seulement : l'alternative textuelle reste celle de l'image intacte.
 */
export function EarthStage({ scene }: { scene: Scene }) {
  const future = scene === 'future'
  const anomaly = scene === 'anomaly'
  const dark = scene === 'warp' || future
  return (
    <div className="absolute" style={STAGE_STYLE} data-earth="">
      <div className="absolute inset-0" style={future ? { animation: 'intro-zoom 3.4s cubic-bezier(0.2,0.6,0.2,1) both' } : undefined}>
        <div className="absolute inset-0" style={anomaly ? { animation: 'intro-hide 0.01s linear 0.2s both' } : undefined}>
          <EarthImage eager />
        </div>
        {dark && (
          // Aube en deux voiles qui se lèvent : l'ombre cède d'abord partout, puis recule vers la droite, depuis le soleil
          // levant. Opacité seule (couches fixes) : aucune grande surface n'est repeinte pendant l'animation.
          <>
            <div
              className="absolute inset-0"
              style={{ background: 'rgba(8,13,22,0.9)', animation: future ? 'intro-veil 1.5s ease-in-out both' : undefined }}
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(90deg, rgba(8,13,22,0) 8%, rgba(8,13,22,0.9) 100%)',
                animation: future ? 'intro-veil 2.7s ease-in-out both' : undefined,
              }}
            />
          </>
        )}
        {future && (
          <>
            <div className="absolute inset-0" style={{ background: 'rgba(233,170,90,0.12)', animation: 'intro-warm 3s ease-in-out both' }} />
            <div
              className="absolute aspect-square w-[70%]"
              style={{
                left: `${SUN.x * 100}%`,
                top: `${SUN.y * 100}%`,
                marginLeft: '-35%',
                marginTop: `-${35 * EARTH_RATIO}%`,
                background: 'radial-gradient(circle, rgba(255,230,180,0.55) 0%, rgba(240,175,90,0.22) 26%, rgba(240,175,90,0) 60%)',
                animation: 'intro-sun 3s ease-out both',
              }}
            />
            <div
              className="absolute h-px w-[130%]"
              style={{
                left: `${SUN.x * 100 - 65}%`,
                top: `${SUN.y * 100}%`,
                background: 'linear-gradient(90deg, rgba(255,230,180,0), rgba(255,230,180,0.75), rgba(255,230,180,0))',
                animation: 'intro-streak 2.4s ease-out 0.2s both',
              }}
            />
          </>
        )}
        {/* Fracture : les fragments sont dessinés sur le canevas (portal-canvas.tsx), qui reprend l'image intacte. */}
        {anomaly && <div className="absolute inset-0 bg-anomaly" style={{ animation: 'intro-tint 2s ease-out both' }} />}
      </div>
    </div>
  )
}

export function AnomalyScene({ year, withText = true }: { year: number; withText?: boolean }) {
  return (
    <section
      className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center"
      // Voile de lisibilité : plus dense derrière le texte que sur les bords, pour que la Terre reste visible.
      style={{ background: 'radial-gradient(ellipse 60% 55% at 50% 50%, rgba(8,13,22,0.82), rgba(8,13,22,0.5) 70%, rgba(8,13,22,0.3))' }}
    >
      <h2 {...H2} className="font-mono text-sm uppercase tracking-[0.4em] text-anomaly">
        <span aria-hidden="true">⚠ </span>
        {TITLES.anomaly}
      </h2>
      {/* Quelques secousses espacées (2,5 par seconde au plus), jamais de clignotement continu. */}
      <p
        className="font-display text-[22vw] font-bold leading-none tabular-nums text-anomaly [text-shadow:-0.03em_0_rgba(84,230,231,0.5),0.03em_0_rgba(233,199,123,0.35)] md:text-[14rem]"
        style={{ animation: 'intro-jitter 2s steps(1, end) both' }}
        aria-hidden="true"
      >
        {year}
      </p>
      {withText && <p className="max-w-md px-6 text-mist">{ANOMALY_TEXT}</p>}
    </section>
  )
}

export function MissionPanel({
  onReplay,
  onEnter,
  still = false,
}: {
  onReplay?: () => void
  onEnter?: (e: MouseEvent<HTMLAnchorElement>) => void
  /** Sans aucune animation (version texte, mouvement réduit). */
  still?: boolean
}) {
  return (
    <div className="mx-auto grid min-h-full max-w-6xl items-center gap-12 px-6 py-24 md:grid-cols-[1fr_1.1fr]">
      <div className="relative mx-auto w-full max-w-sm animate-enter" aria-hidden="true">
        <Fragments still={still} />
      </div>
      <div className="animate-enter">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-gold">{MISSION.kicker}</p>
        <h2 {...H2} className="mt-4 font-display text-4xl font-bold leading-[1.05] text-balance md:text-6xl">
          {MISSION.headline[0]}
          <span className="text-gold">{MISSION.headline[1]}</span>
          {MISSION.headline[2]}
        </h2>
        <p className="mt-6 max-w-lg leading-relaxed text-mist">{MISSION.body}</p>
        <div className="mt-8 border-l-2 border-hope pl-5">
          <p className="font-mono text-[11px] uppercase tracking-widest text-hope">{MISSION.label}</p>
          <p className="mt-2 font-display text-xl text-ink md:text-2xl">{MISSION.statement}</p>
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            href="/musee"
            onClick={onEnter}
            className="bg-gold px-7 py-4 font-display text-sm font-bold uppercase tracking-[0.2em] text-void hover:bg-ink"
          >
            Entrer dans le musée
          </Link>
          {onReplay && (
            <button
              type="button"
              onClick={onReplay}
              className="font-mono text-xs uppercase tracking-widest text-mist underline-offset-4 hover:text-cyan hover:underline"
            >
              Revoir l&apos;introduction
            </button>
          )}
        </div>
        <p className="mt-10 font-mono text-[11px] italic text-mist">{MISSION.quote}</p>
      </div>
    </div>
  )
}

/** Alternative statique complète : même contenu narratif, aucune animation, aucune minuterie. */
export function StaticIntro({ onReplay }: { onReplay?: () => void }) {
  useEffect(() => {
    markIntroDone()
  }, [])
  return (
    <main className="relative min-h-dvh w-full bg-void text-ink">
      <div className="eroom-deco pointer-events-none fixed inset-0 opacity-40" aria-hidden="true">
        <ParticleField mode="form" reduced />
      </div>
      <div className="relative z-10 mx-auto max-w-3xl space-y-16 px-6 py-16">
        <header className="space-y-4">
          <h1 className="font-display text-4xl font-bold tracking-[0.2em] md:text-6xl">CHRONOS 2046</h1>
          <p className="font-mono text-xs uppercase tracking-[0.4em] text-gold">Le Musée de Demain · Introduction (version texte)</p>
          <Link href="/musee" className={`inline-block ${SKIP_CLASS}`}>
            Passer l&apos;introduction
          </Link>
        </header>

        <section aria-labelledby="st-transmission" className="space-y-3 font-mono text-sm leading-relaxed md:text-base">
          <h2 id="st-transmission" className="font-mono text-xs uppercase tracking-[0.3em] text-cyan">
            {TITLES.transmission}
          </h2>
          {TRANSMISSION.map((l, i) => (
            <p key={i} className={i === 2 || i === 3 ? 'text-ink' : 'text-mist'}>
              {l}
            </p>
          ))}
        </section>

        <section aria-labelledby="st-warp" className="space-y-3">
          <h2 id="st-warp" className="font-mono text-xs uppercase tracking-[0.3em] text-cyan">
            {TITLES.warp}
          </h2>
          <p className="text-mist">{WARP_TEXT}</p>
        </section>

        <section aria-labelledby="st-future" className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-hope">{FUTURE.place}</p>
          <h2 id="st-future" className="font-display text-3xl font-bold text-balance md:text-5xl">
            {FUTURE.headline[0]}
            <span className="text-hope">{FUTURE.headline[1]}</span>
            {FUTURE.headline[2]}
          </h2>
          <div className="relative aspect-[16/9] w-full overflow-hidden border border-white/10">
            <EarthImage />
          </div>
          <p className="text-mist">{FUTURE.body}</p>
        </section>

        <section aria-labelledby="st-anomaly" className="space-y-3 border-l-2 border-anomaly pl-5">
          <h2 id="st-anomaly" className="font-mono text-sm uppercase tracking-[0.3em] text-anomaly">
            {TITLES.anomaly}
          </h2>
          <p className="text-mist">{ANOMALY_TEXT}</p>
        </section>

        <section aria-label={TITLES.mission} className="-mx-6">
          <MissionPanel onReplay={onReplay} still />
        </section>
      </div>
    </main>
  )
}

/** Visiteur de retour : accès direct au hall, rejouer en option. */
export function ReturningScreen({ onReplay }: { onReplay: () => void }) {
  const p = useProgress()
  const reduced = useReducedMotion()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <main className="relative flex h-dvh w-full items-center justify-center overflow-hidden bg-void px-6 text-ink">
      <div className="eroom-deco absolute inset-0 opacity-70" aria-hidden="true">
        <ParticleField mode="stars" reduced={reduced} />
      </div>
      <div className="relative z-10 max-w-xl text-center">
        <ChronosMark className="mx-auto h-14 w-14 text-ink/70" />
        <h1 ref={heading} tabIndex={-1} className="mt-6 font-display text-4xl font-bold text-balance outline-none md:text-5xl">
          Bon retour dans le musée.
        </h1>
        <p className="mt-4 text-mist">
          {p.restoredCount > 0
            ? `${p.restoredCount} archive${p.restoredCount > 1 ? 's' : ''} restaurée${p.restoredCount > 1 ? 's' : ''} sur ${TOTAL_ARCHIVES}. Les salles vous attendent.`
            : `${TOTAL_ARCHIVES} archives dispersées attendent d’être restaurées.`}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/musee"
            className="bg-gold px-7 py-4 font-display text-sm font-bold uppercase tracking-[0.2em] text-void hover:bg-ink"
          >
            Retourner au musée
          </Link>
          <button
            type="button"
            onClick={onReplay}
            className="font-mono text-xs uppercase tracking-widest text-mist underline-offset-4 hover:text-cyan hover:underline"
          >
            Revoir l&apos;introduction
          </button>
        </div>
      </div>
    </main>
  )
}

/**
 * Les six fragments de la Terre fracturée, chacun à la couleur d'une salle : ils se dispersent vers les salles du musée.
 * Décor (aria-hidden) : les salles sont nommées dans le hall et dans les salles elles-mêmes.
 */
function Fragments({ still }: { still: boolean }) {
  const shards = [
    'M200 40 L260 120 L200 150 Z',
    'M260 120 L340 160 L300 230 L200 150 Z',
    'M300 230 L320 320 L220 300 L200 150 Z',
    'M220 300 L140 340 L100 260 L200 150 Z',
    'M100 260 L60 170 L130 110 L200 150 Z',
    'M130 110 L200 40 L200 150 Z',
  ]
  return (
    <svg viewBox="0 0 400 380" className="w-full">
      {shards.map((d, i) => {
        const color = ROOMS[i % ROOMS.length].accent
        return (
          <g
            key={i}
            style={{
              transform: `translate(${Math.cos(i) * 40}px, ${Math.sin(i * 1.7) * 40}px) rotate(${(i - 3) * 4}deg)`,
              transformOrigin: '200px 190px',
              ...(still ? {} : { animationDelay: `${-i * 1.3}s` }),
            }}
            className={still ? undefined : 'animate-drift'}
          >
            <path d={d} fill={color} fillOpacity="0.1" stroke={color} strokeOpacity="0.8" />
          </g>
        )
      })}
      <foreignObject x="170" y="160" width="60" height="60">
        <ChronosMark className="h-full w-full text-ink/60" />
      </foreignObject>
    </svg>
  )
}
