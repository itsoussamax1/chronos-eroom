'use client'

/**
 * Globe de « Terre 2046 » : module LOURD (d3-geo, topojson-client, world-atlas), chargé à part par
 * `earth-explorer.tsx` via `next/dynamic` : jamais dans le JavaScript initial de la route.
 *
 * Coûts maîtrisés :
 *  - les chemins des pays sont calculés UNE fois par rotation (une seule projection, une seule passe) et
 *    partagés entre les deux ères par `<use>` (354 `<path>` -> 178) ;
 *  - le curseur de lentille ne change que la largeur d'un `clipPath` : la géométrie est mémoïsée
 *    (`GlobeLand` est un composant `memo`) et n'est ni recalculée ni re-rendue ;
 *  - le pivot est groupé par image d'animation (un rendu par frame au plus pendant le glisser).
 */

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import world from 'world-atlas/countries-110m.json'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { getArchive, getRoom } from '@/lib/museum-data'
import { useReducedMotion } from '@/lib/motion'
import type { Marker } from './earth-logic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const topo = world as any
const countries = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>
const graticule = geoGraticule10()
const MR_INDEX = countries.features.findIndex((f) => f.properties?.name === 'Mauritania')

export const GLOBE_SIZE = 600
const SIZE = GLOBE_SIZE
const RADIUS = 285
const clampLat = (y: number) => Math.max(-70, Math.min(70, y))

type Rot = [number, number]

export type GlobeTarget = { rot: Rot; n: number }

type LandPaths = { graticule: string; land: string[]; mr: string }

/** Géométrie : une seule passe d3 par rotation, 1 décimale (suffisant à 600 unités, divise la taille du SVG). */
function buildPaths(rot: Rot): { projection: ReturnType<typeof geoOrthographic>; paths: LandPaths } {
  const projection = geoOrthographic().scale(RADIUS).translate([SIZE / 2, SIZE / 2]).rotate([rot[0], rot[1]]).clipAngle(90)
  const path = geoPath(projection).digits(1)
  return {
    projection,
    paths: {
      graticule: path(graticule) ?? '',
      land: countries.features.map((f, i) => (i === MR_INDEX ? '' : (path(f) ?? ''))),
      mr: MR_INDEX >= 0 ? (path(countries.features[MR_INDEX]) ?? '') : '',
    },
  }
}

/** Géométrie partagée (dans `<defs>`) : ne dépend que de la rotation, jamais du curseur de lentille. */
const GlobeLand = memo(function GlobeLand({ paths, id }: { paths: LandPaths; id: string }) {
  return (
    <>
      <path id={`${id}-grat`} d={paths.graticule} />
      <g id={`${id}-land`}>
        {paths.land.map((d, i) => (d ? <path key={i} d={d} /> : null))}
      </g>
      <path id={`${id}-mr`} d={paths.mr} />
    </>
  )
})

const ERAS = {
  '2026': { ocean: '#0D1622', land: '#2A3444', mr: '#8A7350', stroke: '#94A3B8', strokeOpacity: 0.25, grat: '#94A3B8', gratOpacity: 0.08 },
  '2046': { ocean: '#0E2A3A', land: '#2E6B58', mr: '#50C99A', stroke: '#50C99A', strokeOpacity: 0.5, grat: '#54E6E7', gratOpacity: 0.18 },
} as const

function Era({ era, id }: { era: keyof typeof ERAS; id: string }) {
  const c = ERAS[era]
  return (
    <>
      <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill={c.ocean} />
      <use href={`#${id}-grat`} fill="none" stroke={c.grat} strokeOpacity={c.gratOpacity} />
      <use href={`#${id}-land`} fill={c.land} stroke={c.stroke} strokeOpacity={c.strokeOpacity} strokeWidth={0.5} />
      <use href={`#${id}-mr`} fill={c.mr} stroke={c.stroke} strokeOpacity={c.strokeOpacity} strokeWidth={0.5} />
    </>
  )
}

const NUDGES = [
  { label: 'vers la gauche', dx: 10, dy: 0, Icon: ArrowLeft },
  { label: 'vers la droite', dx: -10, dy: 0, Icon: ArrowRight },
  { label: 'vers le haut', dx: 0, dy: -10, Icon: ArrowUp },
  { label: 'vers le bas', dx: 0, dy: 10, Icon: ArrowDown },
]

export type EarthGlobeProps = {
  /** Demande de pivot (n change à chaque demande) ; à l'insertion, le globe démarre directement sur `target.rot`. */
  target: GlobeTarget
  /** 0 à 100 : part du globe révélée en 2046. */
  lens: number
  markers: readonly Marker[]
  selectedId: string | null
  onSelect: (id: string) => void
  description: string
}

export default function EarthGlobe({ target, lens, markers, selectedId, onSelect, description }: EarthGlobeProps) {
  const reduced = useReducedMotion()
  const uid = useId()
  const [rot, setRot] = useState<Rot>(target.rot)
  const rotRef = useRef<Rot>(target.rot)
  const drag = useRef<{ x: number; y: number; r: Rot; moved: boolean } | null>(null)
  const justDragged = useRef(false)
  const raf = useRef<number | null>(null)
  const pending = useRef<Rot | null>(null)
  const frame = useRef<number | null>(null)
  const lastN = useRef(target.n)

  const applyRot = useCallback((r: Rot) => {
    rotRef.current = r
    setRot(r)
  }, [])

  const stopTween = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current)
    raf.current = null
  }, [])
  useEffect(
    () => () => {
      stopTween()
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    [stopTween],
  )

  /** Pivote vers une rotation : instantané en mouvement réduit, interpolé sinon. Jamais de rotation automatique. */
  useEffect(() => {
    if (lastN.current === target.n) return
    lastN.current = target.n
    stopTween()
    if (reduced) {
      // Instantané : un seul rendu à la prochaine image, sans interpolation.
      raf.current = requestAnimationFrame(() => {
        raf.current = null
        applyRot(target.rot)
      })
      return
    }
    const from = rotRef.current
    const dLon = ((((target.rot[0] - from[0]) % 360) + 540) % 360) - 180
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 600)
      const e = 1 - Math.pow(1 - t, 3)
      applyRot([from[0] + dLon * e, from[1] + (target.rot[1] - from[1]) * e])
      raf.current = t < 1 ? requestAnimationFrame(step) : null
    }
    raf.current = requestAnimationFrame(step)
  }, [target, reduced, stopTween, applyRot])

  const nudge = (dx: number, dy: number) => {
    stopTween()
    const [x, y] = rotRef.current
    applyRot([x + dx, clampLat(y + dy)])
  }

  const onPointerDown = (e: React.PointerEvent) => {
    stopTween()
    drag.current = { x: e.clientX, y: e.clientY, r: rotRef.current, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    if (!d.moved) {
      d.moved = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    pending.current = [d.r[0] + dx * 0.3, clampLat(d.r[1] - dy * 0.3)]
    if (frame.current === null) {
      frame.current = requestAnimationFrame(() => {
        frame.current = null
        if (pending.current) applyRot(pending.current)
        pending.current = null
      })
    }
  }
  const endDrag = () => {
    justDragged.current = Boolean(drag.current?.moved)
    drag.current = null
    if (justDragged.current) setTimeout(() => (justDragged.current = false), 0)
  }

  const { projection, paths } = useMemo(() => buildPaths(rot), [rot])

  const markerNodes = useMemo(
    () =>
      markers.map((m) => {
        if (geoDistance([m.lon, m.lat], [-rot[0], -rot[1]]) > Math.PI / 2 - 0.05) return null
        const p = projection([m.lon, m.lat])
        if (!p) return null
        const archive = getArchive(m.id)
        if (!archive) return null
        const room = getRoom(archive.room)!
        const active = selectedId === m.id
        return (
          // Décoratif : la liste des archives est l'équivalent clavier/lecteur d'écran (aria-hidden, hors tabulation).
          <g
            key={m.id}
            aria-hidden="true"
            transform={`translate(${p[0]} ${p[1]})`}
            onClick={() => !justDragged.current && onSelect(m.id)}
            className="cursor-pointer"
          >
            <circle
              r={active ? 16 : 11}
              fill={room.accent}
              fillOpacity="0.15"
              stroke={room.accent}
              strokeOpacity="0.6"
              className={reduced ? undefined : 'animate-pulse-soft'}
            />
            {m.status === 'historique' ? (
              <rect x="-4" y="-4" width="8" height="8" transform="rotate(45)" fill={room.accent} />
            ) : (
              <rect x="-4" y="-4" width="8" height="8" transform="rotate(45)" fill="#080D16" stroke={room.accent} strokeWidth="1.5" strokeDasharray="2 1.5" />
            )}
          </g>
        )
      }),
    [markers, rot, projection, selectedId, reduced, onSelect],
  )

  const lensX = (SIZE * lens) / 100

  return (
    <>
      <div className="relative mx-auto mt-6 aspect-square w-full max-w-[640px]" style={{ contain: 'layout paint style' }}>
        <svg
          data-globe="ready"
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="h-full w-full cursor-grab select-none active:cursor-grabbing"
          style={{ touchAction: 'pan-y' }}
          role="img"
          aria-label={description}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <defs>
            <radialGradient id={`${uid}-atmo`}>
              <stop offset="88%" stopColor="#54E6E7" stopOpacity="0" />
              <stop offset="94%" stopColor="#54E6E7" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#54E6E7" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`${uid}-clip`}>
              <rect x="0" y="0" width={lensX} height={SIZE} />
            </clipPath>
            <radialGradient id={`${uid}-shade`} cx="40%" cy="35%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#000" stopOpacity="0.45" />
            </radialGradient>
            <GlobeLand paths={paths} id={uid} />
          </defs>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={300} fill={`url(#${uid}-atmo)`} />
          <g>
            <Era era="2026" id={uid} />
          </g>
          <g clipPath={`url(#${uid}-clip)`}>
            <Era era="2046" id={uid} />
          </g>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill={`url(#${uid}-shade)`} pointerEvents="none" />
          {lens > 0 && lens < 100 && <line x1={lensX} x2={lensX} y1="0" y2={SIZE} stroke="#54E6E7" strokeWidth="1.5" strokeDasharray="4 4" />}
          {markerNodes}
        </svg>
        <span className="pointer-events-none absolute left-2 top-2 bg-void/90 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-hope">
          ◇ 2046 · imaginé
        </span>
        <span className="pointer-events-none absolute right-2 top-2 bg-void/90 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-gold">
          ◆ 2026 · réel
        </span>
      </div>

      <div className="mx-auto mt-3 flex min-h-11 max-w-[640px] flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Pivoter le globe">
        {NUDGES.map(({ label, dx, dy, Icon }) => (
          <button
            key={label}
            type="button"
            aria-label={`Pivoter le globe ${label}`}
            onClick={() => nudge(dx, dy)}
            className="flex h-11 w-11 items-center justify-center border border-white/15 text-mist hover:text-ink"
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </button>
        ))}
      </div>
    </>
  )
}
