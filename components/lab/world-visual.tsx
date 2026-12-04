'use client'

import type { CSSProperties } from 'react'
import type { SimulationResult } from '@/lib/future-engine'
import { useReducedMotion } from '@/lib/motion'
import { worldLayers } from '@/components/lab/lab-model'

/**
 * Diorama du monde simulé (fiction) : un SVG léger en couches. Les éléments visibles suivent les six leviers
 * (nombre de panneaux, d'arbres, de robinets, etc.) et les indicateurs donnent le ton du décor (ciel, végétation,
 * rivière). Chaque élément existe toujours dans le DOM et passe de 0 à 1 d'opacité : transitions sobres, coupées
 * par prefers-reduced-motion, auquel cas aucune animation continue n'est rendue (version statique équivalente).
 * L'équivalent textuel est fourni par `describeWorld` (lab-model.ts) et le résumé du moteur.
 */

type RGB = readonly [number, number, number]
const mix = (a: RGB, b: RGB, t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t)))).join(',')})`

// Tons « dégradés » (0) et « épanouis » (1) : la teinte est un renfort, le sens reste porté par les éléments.
const SKY: [RGB, RGB] = [[96, 80, 70], [22, 66, 104]]
const HILL: [RGB, RGB] = [[70, 62, 50], [28, 78, 66]]
const GROUND: [RGB, RGB] = [[104, 86, 62], [40, 112, 82]]
const CANOPY: [RGB, RGB] = [[132, 114, 66], [70, 178, 120]]
const RIVER: [RGB, RGB] = [[110, 96, 78], [70, 175, 220]]

const TREES: ReadonlyArray<readonly [number, number, number]> = [
  [12, 274, 1], [48, 266, 0.85], [104, 266, 0.8], [250, 262, 0.8], [360, 262, 0.9], [392, 262, 0.8],
  [458, 262, 0.85], [540, 262, 0.9], [300, 344, 1], [190, 352, 0.9], [600, 276, 0.95], [116, 352, 0.9],
]
const LAMPS = [148, 252, 338, 530, 614] as const
const PEOPLE_X = [170, 180, 190, 200, 210, 220, 230, 240] as const
const PYLONS = [150, 296, 442] as const
const ANTENNAS: ReadonlyArray<readonly [number, number]> = [[566, 82], [596, 100], [626, 64]]
const DRONES: ReadonlyArray<readonly [number, number]> = [[430, 96], [500, 70], [560, 120], [610, 50]]
const BOOKS = ['#E9C77B', '#54E6E7', '#F4A28C', '#94A3B8', '#50C99A'] as const

export function WorldVisual({ sim }: { sim: SimulationResult }) {
  const reduced = useReducedMotion()
  const L = worldLayers(sim)
  const { tone } = L
  const show = (on: boolean): CSSProperties => ({ opacity: on ? 1 : 0, transition: reduced ? 'none' : 'opacity 600ms ease' })
  const tint = (extra = ''): CSSProperties => ({ transition: reduced ? 'none' : `fill 700ms ease, stroke 700ms ease, stroke-width 700ms ease${extra}` })
  const riverWidth = 5 + tone.water * 24
  const flowing = tone.water >= 0.35

  return (
    <div className="aspect-video max-sm:aspect-auto max-sm:h-[170px]">
    <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMax slice" className="block h-full w-full" role="img" aria-label={sim.summary} data-reduced-motion={reduced ? 'true' : 'false'}>
      {!reduced && (
        <style>{`
          @keyframes lab-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
          @keyframes lab-flow{to{stroke-dashoffset:-24}}
          @keyframes lab-blink{0%,60%,100%{opacity:1}80%{opacity:.25}}
          .lab-bob{animation:lab-bob 3.6s ease-in-out infinite}
          .lab-flow{animation:lab-flow 2.4s linear infinite}
          .lab-blink{animation:lab-blink 2.8s ease-in-out infinite}
        `}</style>
      )}

      {/* Ciel : stabilité climatique */}
      <rect width="640" height="260" fill={mix(SKY[0], SKY[1], tone.climate)} style={tint()} />
      <circle cx="540" cy="62" r="26" fill="#E9C77B" style={{ opacity: 0.25 + tone.climate * 0.65, transition: reduced ? 'none' : 'opacity 700ms ease' }} />
      <g fill="#8B6F5A" style={{ opacity: Math.pow(1 - tone.climate, 1.5) * 0.7, transition: reduced ? 'none' : 'opacity 700ms ease' }}>
        <rect x="0" y="170" width="640" height="90" />
      </g>

      {/* Collines lointaines et sol : biodiversité */}
      <path d="M0 238 C 80 192, 160 218, 240 202 C 330 186, 400 228, 480 206 C 540 190, 600 212, 640 200 L640 270 L0 270Z" fill={mix(HILL[0], HILL[1], tone.bio)} style={tint()} />
      <path d="M0 252 C 120 242, 240 256, 360 249 C 480 242, 560 253, 640 247 L640 360 L0 360Z" fill={mix(GROUND[0], GROUND[1], tone.bio)} style={tint()} />

      {/* Maisons de fond (décor fixe) */}
      <g fill="#3A4658">
        <path d="M120 262 h26 v-16 l-13 -9 l-13 9Z" />
        <path d="M96 266 h-28 v-14 l14 -10 l14 10Z" />
        <path d="M420 262 h-24 v-12 l12 -9 l12 9Z" transform="translate(70 -6)" />
      </g>

      {/* Eau : rivière, puits, robinets */}
      <g>
        <path d="M486 250 C 470 280, 520 304, 496 360" fill="none" stroke={mix(RIVER[0], RIVER[1], tone.water)} strokeWidth={riverWidth} strokeLinecap="round" style={tint()} />
        <path
          d="M486 250 C 470 280, 520 304, 496 360"
          fill="none"
          stroke="#F4F5F7"
          strokeOpacity={flowing ? 0.5 : 0}
          strokeWidth="1.5"
          strokeDasharray="6 18"
          className={reduced ? undefined : 'lab-flow'}
        />
        <g style={show(L.wells > 0)}>
          <rect x="374" y="304" width="16" height="12" fill="#6F7B8C" />
          <rect x="376" y="306" width="12" height="3" fill="#0B1220" />
          <path d="M372 304 L382 294 L392 304Z" fill="#8B6F5A" />
          <path d="M382 294 v-4" stroke="#94A3B8" strokeWidth="1.5" />
        </g>
        <path d="M392 336 H458" stroke="#94A3B8" strokeWidth="2" style={show(L.taps > 0)} />
        {[398, 414, 430, 446].map((x, i) => (
          <g key={x} style={show(i < L.taps)}>
            <path d={`M${x} 336 v-12 h6`} fill="none" stroke="#C9D2DE" strokeWidth="2.5" />
            <circle cx={x + 7} cy="330" r="2" fill={mix(RIVER[0], RIVER[1], Math.max(tone.water, 0.5))} opacity={flowing ? 1 : 0.35} />
          </g>
        ))}
      </g>

      {/* Énergie : panneaux, réseau, lampadaires */}
      <g>
        {Array.from({ length: 8 }).map((_, i) => {
          const x = 22 + (i % 4) * 30
          const y = 296 + Math.floor(i / 4) * 20
          return (
            <g key={i} style={show(i < L.panels)}>
              <path d={`M${x + 2} ${y + 12} h22 l-3 -12 h-22Z`} fill="#2B5E9E" stroke="#9CC4F0" strokeWidth="1" />
              <path d={`M${x + 8} ${y} l-2 12 M${x + 15} ${y} l-1 12`} stroke="#9CC4F0" strokeWidth="0.6" />
              <path d={`M${x + 13} ${y + 12} v4`} stroke="#94A3B8" strokeWidth="1.5" />
            </g>
          )
        })}
        <g style={show(sim.alloc.energie > 0)}>
          {PYLONS.map((x) => (
            <path key={x} d={`M${x - 8} 262 L${x} 226 L${x + 8} 262 M${x - 11} 234 h22`} fill="none" stroke="#C9D2DE" strokeWidth="1.5" />
          ))}
          <path d={`M150 234 Q 223 252 296 234 T 442 234`} fill="none" stroke="#C9D2DE" strokeWidth="1" />
        </g>
        {LAMPS.map((x, i) => {
          const lit = i < L.lamps
          return (
            <g key={x}>
              <path d={`M${x} 346 V318 h7`} fill="none" stroke="#94A3B8" strokeWidth="2" />
              <circle cx={x + 9} cy="320" r="13" fill="#F2D27A" style={{ opacity: lit ? 0.28 : 0, transition: reduced ? 'none' : 'opacity 600ms ease' }} />
              <circle cx={x + 9} cy="320" r="3.2" fill={lit ? '#FFE9A8' : '#3A4658'} stroke={lit ? 'none' : '#94A3B8'} strokeWidth="0.8" style={tint()} />
            </g>
          )
        })}
      </g>

      {/* Santé : centre de soins et habitants */}
      <g>
        <g style={show(L.clinicWings >= 1)}>
          <rect x="168" y="266" width="44" height="36" fill="#D9DEE6" />
          <path d="M190 276 v14 M183 283 h14" stroke="#B4574F" strokeWidth="4" />
          <rect x="185" y="294" width="10" height="8" fill="#6F7B8C" />
        </g>
        <g style={show(L.clinicWings >= 2)}>
          <rect x="212" y="276" width="28" height="26" fill="#C3CAD6" />
          <rect x="218" y="282" width="6" height="6" fill="#6F7B8C" />
          <rect x="228" y="282" width="6" height="6" fill="#6F7B8C" />
        </g>
        {PEOPLE_X.map((x, i) => (
          <g key={x} style={show(i < L.people)} fill="#F4A28C">
            <circle cx={x} cy="316" r="3.2" />
            <path d={`M${x - 3.5} 328 v-7 a3.5 3.5 0 0 1 7 0 v7Z`} />
          </g>
        ))}
      </g>

      {/* Éducation : école, fenêtres, livres */}
      <g>
        <rect x="280" y="268" width="62" height="34" fill="#B79A5E" />
        <path d="M276 268 L311 250 L346 268Z" fill="#5E4B2C" />
        <path d="M311 250 v-14 h12 l-3 4 l3 4 h-12" fill="#E9C77B" stroke="#E9C77B" strokeWidth="1" />
        <rect x="305" y="286" width="12" height="16" fill="#3A2F1A" />
        {[0, 1, 2, 3].map((i) => {
          const lit = i < L.schoolWindows
          return (
            <rect
              key={i}
              x={i % 2 === 0 ? 287 : 323}
              y={i < 2 ? 274 : 288}
              width="10"
              height="9"
              fill={lit ? '#FFE9A8' : '#2A2F3A'}
              style={tint()}
            />
          )
        })}
        {BOOKS.map((c, i) => (
          <rect key={c} x={346 + (i % 2) * 2} y={300 - i * 5} width="20" height="4.5" fill={c} style={show(i < L.books)} />
        ))}
      </g>

      {/* Technologie : antennes, drones, capteurs */}
      <g>
        {ANTENNAS.map(([x, h], i) => (
          <g key={x} style={show(i < L.antennas)}>
            <path d={`M${x - 5} 258 L${x} ${258 - h} L${x + 5} 258 M${x - 3} ${258 - h * 0.35} h6 M${x - 2} ${258 - h * 0.65} h4`} fill="none" stroke="#C9D2DE" strokeWidth="1.4" />
            <circle cx={x} cy={258 - h} r="2.6" fill="#54E6E7" className={reduced ? undefined : 'lab-blink'} />
            <path d={`M${x - 8} ${252 - h} a10 10 0 0 1 16 0 M${x - 12} ${248 - h} a16 16 0 0 1 24 0`} fill="none" stroke="#54E6E7" strokeWidth="1" strokeOpacity="0.7" />
          </g>
        ))}
        {DRONES.map(([x, y], i) => (
          <g key={x} style={show(i < L.drones)}>
            <g className={reduced ? undefined : 'lab-bob'} style={reduced ? undefined : { animationDelay: `${i * 0.7}s` }}>
              <rect x={x - 7} y={y} width="14" height="4" fill="#E9EDF3" />
              <path d={`M${x - 11} ${y - 3} h8 M${x + 3} ${y - 3} h8 M${x - 7} ${y} v-3 M${x + 7} ${y} v-3`} stroke="#E9EDF3" strokeWidth="1.5" />
              <circle cx={x} cy={y + 6} r="1.8" fill="#54E6E7" />
            </g>
          </g>
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const x = 548 + (i % 3) * 22
          const y = i < 3 ? 326 : 346
          return (
            <g key={i} style={show(i < L.sensors)}>
              <path d={`M${x} ${y} v-12`} stroke="#94A3B8" strokeWidth="2" />
              <circle cx={x} cy={y - 14} r="3" fill="#54E6E7" />
            </g>
          )
        })}
      </g>

      {/* Environnement : végétation */}
      {TREES.map(([x, y, s], i) => (
        <g key={i} style={show(i < L.trees)} transform={`translate(${x} ${y}) scale(${s})`}>
          <rect x="-2" y="-8" width="4" height="12" fill="#5E4B2C" />
          <circle cx="0" cy="-16" r={8 + tone.bio * 5} fill={mix(CANOPY[0], CANOPY[1], tone.bio)} style={tint()} />
        </g>
      ))}
    </svg>
    </div>
  )
}
