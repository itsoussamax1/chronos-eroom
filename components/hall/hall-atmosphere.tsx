'use client'

import { memo, type CSSProperties } from 'react'
import type { LivingState } from '@/lib/progress'
import { useReducedMotion } from '@/lib/motion'
import { ROOMS } from '@/lib/museum-data'
import { cn } from '@/lib/utils'
import { BEAM_MAX, LIVING_STATES, PARTICLE_MAX, RING_MAX, withAlpha } from './living-states'

/** Générateur pseudo-aléatoire déterministe : mêmes positions côté serveur et client (pas de décalage d'hydratation). */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(2046)
const PARTICLES = Array.from({ length: PARTICLE_MAX }, () => ({
  x: 3 + rand() * 94,
  y: 4 + rand() * 90,
  size: 4 + rand() * 8,
  rot: Math.round(rand() * 360),
  delay: rand() * 8,
  duration: 6 + rand() * 6,
  pick: rand(),
}))

const TRIANGLE = 'polygon(50% 0%, 100% 100%, 0% 100%)'

/** Gold pour les fragments, cyan pour le portail, vert pour le musée lumineux. */
function particleColor(pick: number, state: LivingState) {
  if (state <= 1) return pick < 0.8 ? '#E9C77B' : '#F4F5F7'
  if (state === 2) return pick < 0.45 ? '#54E6E7' : pick < 0.8 ? '#E9C77B' : '#F4F5F7'
  if (state === 3) return pick < 0.5 ? '#50C99A' : pick < 0.85 ? '#54E6E7' : '#F4F5F7'
  return pick < 0.7 ? '#50C99A' : pick < 0.9 ? '#54E6E7' : '#F4F5F7'
}

const SLOW = 'duration-[2500ms]'

/** Salles allumées par défaut : toutes (état final). Valeur inférieure uniquement pendant la séquence de restauration. */
const ALL_LIT = ROOMS.length
/** Colonne de chaque faisceau au xl : la même colonnade que les portes du hall (le portail occupe la colonne 4). */
const SHAFT_COLUMN = ['xl:col-start-1', 'xl:col-start-2', 'xl:col-start-3', 'xl:col-start-5', 'xl:col-start-6', 'xl:col-start-7']
/** Obscurité de départ de la séquence de restauration (retombe à 0 salle après salle). */
const DUSK_START = 0.62

/** Nombre de particules qui dérivent sur mobile (sur PARTICLE_MAX). */
const DRIFT_MOBILE_MAX = 16

/**
 * Atmosphère du hall (décor, `aria-hidden`) : lumière, anneaux de sol, faisceaux, particules et voile
 * changent à chaque palier. Les transitions sont des fondus CSS (jamais bloquants) ; en mouvement réduit,
 * la dérive des particules est supprimée mais les cinq états restent visuellement distincts.
 */
export const HallAtmosphere = memo(function HallAtmosphere({
  state,
  lightStep = ALL_LIT,
}: {
  state: LivingState
  /** Salles allumées (0 à 6). Ne diffère de 6 que pendant la séquence de restauration à 100 %. */
  lightStep?: number
}) {
  const reduced = useReducedMotion()
  const cfg = LIVING_STATES[state]

  return (
    <div
      aria-hidden="true"
      className="eroom-deco pointer-events-none absolute inset-0 -z-10 overflow-hidden [contain:layout_paint_style]"
      data-testid="hall-atmosphere"
      data-state={state}
      data-particles={cfg.particles}
      data-rings={cfg.rings}
      data-beams={cfg.beams}
    >
      {/* Lumière générale : un halo par palier, fondu enchaîné. */}
      {LIVING_STATES.map((c, i) => (
        <div
          key={i}
          className={cn('absolute inset-0 transition-opacity', SLOW)}
          style={{
            opacity: state === i ? 1 : 0,
            background: `radial-gradient(ellipse 75% 60% at 50% 42%, ${c.tint}, transparent 72%)`,
          }}
        />
      ))}

      {/* Faisceaux zénithaux. */}
      <svg
        className="absolute inset-0 h-full w-full transition-colors duration-[2500ms]"
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        fill="currentColor"
        style={{ color: cfg.tone }}
      >
        {Array.from({ length: BEAM_MAX }, (_, i) => {
          const dir = i % 2 === 0 ? -1 : 1
          const k = Math.floor(i / 2) + 1
          const x0 = 500 + dir * (14 + k * 8)
          const x1 = 500 + dir * (110 + k * 105)
          return (
            <polygon
              key={i}
              points={`${x0 - 5},0 ${x0 + 5},0 ${x1 + 38},600 ${x1 - 38},600`}
              className={cn('transition-opacity', SLOW)}
              style={{ opacity: i < cfg.beams ? 0.05 + state * 0.012 : 0 }}
            />
          )
        })}
      </svg>

      {/* Anneaux de sol, pleins au palier 4. */}
      <svg
        className="absolute inset-x-0 bottom-0 h-3/5 w-full transition-colors duration-[2500ms]"
        viewBox="0 0 1000 360"
        preserveAspectRatio="xMidYMax slice"
        fill="none"
        style={{ color: cfg.tone }}
      >
        {Array.from({ length: RING_MAX }, (_, i) => (
          <ellipse
            key={i}
            cx="500"
            cy="330"
            rx={150 + i * 85}
            ry={22 + i * 30}
            stroke="currentColor"
            strokeWidth="1.2"
            className={cn('transition-[stroke-opacity]', SLOW)}
            style={{
              strokeOpacity: i < cfg.rings ? 0.18 + state * 0.07 : 0,
              strokeDasharray: state < 2 ? '2 10' : state < 4 ? '14 8' : undefined,
            }}
          />
        ))}
      </svg>

      {/* Particules : éclats triangulaires aux paliers 0 et 1, points lumineux ensuite. */}
      {PARTICLES.map((p, i) => {
        const shard = state <= 1
        const style: CSSProperties = {
          left: `${p.x}%`,
          top: `${p.y}%`,
          width: p.size,
          height: p.size,
          opacity: i < cfg.particles ? 0.35 + p.pick * 0.5 : 0,
          background: particleColor(p.pick, state),
          clipPath: shard ? TRIANGLE : undefined,
          borderRadius: shard ? 0 : '9999px',
          rotate: shard ? `${p.rot}deg` : undefined, // propriété indépendante : se combine avec la dérive
          boxShadow: !shard && state >= 3 ? `0 0 ${p.size * 2}px ${particleColor(p.pick, state)}` : undefined,
          transitionDelay: `${(i % 10) * 90}ms`,
          animationDelay: reduced ? undefined : `${p.delay}s`,
          animationDuration: reduced ? undefined : `${p.duration}s`,
        }
        // T15b : seules les particules visibles dérivent (les autres sont à opacité 0 : une animation infinie
        // y serait du travail perdu). Sur mobile, la dérive de ±10 px est limitée aux DRIFT_MOBILE_MAX premières :
        // les autres restent immobiles (points de 4 à 12 px, écart imperceptible) pour borner les couches animées.
        const drifting = !reduced && i < cfg.particles
        return (
          <span
            key={i}
            className={cn(
              'absolute transition-[opacity,background-color] duration-[2000ms]',
              drifting && 'animate-drift',
              drifting && i >= DRIFT_MOBILE_MAX && 'drift-static-mobile',
            )}
            style={style}
          />
        )
      })}

      {/* Voile d'obscurité : la pénombre se lève palier après palier. */}
      <div
        className={cn('absolute inset-0 bg-void transition-opacity', SLOW)}
        style={{ opacity: cfg.veil }}
      />
      {/* Pénombre de départ de la séquence de restauration : se lève salle après salle, absente hors séquence. */}
      <div
        className="absolute inset-0 bg-void transition-opacity duration-700"
        style={{ opacity: state === 4 ? DUSK_START * (1 - lightStep / ALL_LIT) : 0 }}
      />
      {/* À 100 %, les six salles se synchronisent avec le portail, chacune dans sa couleur : différence nette avec
          le palier 75–99 %. Au xl, les faisceaux tombent sur les portes (même grille que la colonnade du hall). */}
      <div className="absolute inset-x-0 top-[18%] mx-auto max-w-[1440px]">
        <div className="grid grid-cols-6 gap-[8vw] px-[8vw] xl:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,2.4fr)_repeat(3,minmax(0,1fr))] xl:gap-3 xl:px-8">
          {ROOMS.map((r, i) => (
            <span
              key={r.slug}
              className={cn('h-[46vh] origin-top transition-opacity duration-1000', SHAFT_COLUMN[i])}
              style={{
                opacity: state === 4 && i < lightStep ? 1 : 0,
                background: `linear-gradient(to bottom, ${withAlpha(r.accent, 0.3)}, ${withAlpha(r.accent, 0.08)} 55%, transparent)`,
                clipPath: 'polygon(42% 0, 58% 0, 100% 100%, 0 100%)',
              }}
            />
          ))}
        </div>
      </div>
      {/* Colonnes d'ombre sur les bords, constantes. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,#080D16_100%)]" />
    </div>
  )
})
