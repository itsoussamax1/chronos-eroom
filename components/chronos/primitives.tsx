import { useId } from 'react'
import { cn } from '@/lib/utils'
import type { ArchiveStatus } from '@/lib/museum-data'

export function ChronosMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
    >
      <path
        d="M40 13.5A19 19 0 1 0 40 34.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="11" stroke="#54E6E7" strokeWidth="1.5" strokeDasharray="2 3" />
      <path d="M19 17h10l-5 7 5 7H19l5-7z" fill="#E9C77B" />
      <circle cx="40" cy="13.5" r="2" fill="#50C99A" />
    </svg>
  )
}

export function StatusBadge({ status, className }: { status: ArchiveStatus; className?: string }) {
  const historic = status === 'historique'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider',
        historic ? 'border-gold/50 text-gold' : 'border-hope/50 text-hope',
        className,
      )}
    >
      <span aria-hidden="true">{historic ? '◆' : '◇'}</span>
      {historic ? 'Fait historique' : 'Scénario fictif'}
    </span>
  )
}

/** Mention visible d'une image (docs/04 § Illustrations) : jamais réservée aux lecteurs d'écran. */
export function ImageNote({ note, className }: { note: string; className?: string }) {
  return (
    <p
      className={cn(
        'inline-block border border-white/15 bg-void/95 px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-mist',
        className,
      )}
    >
      {note}
    </p>
  )
}

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('font-mono text-xs uppercase tracking-[0.25em] text-cyan', className)}>
      {children}
    </p>
  )
}

/**
 * Teinte du portail par palier du musée vivant (docs/04 : fragments dorés, portail cyan, musée vert lumineux).
 * `dash` : trait de l'anneau extérieur, fragmenté au palier 0 et plein (« 1200 0 », interpolable) au palier 4.
 */
const PORTAL_TONES = [
  { glow: '233,199,123', glowA: 0.1, accent: '#E9C77B', dash: '5 44', core: '#E9C77B', coreA: 0.2 },
  { glow: '233,199,123', glowA: 0.22, accent: '#E9C77B', dash: '34 20', core: '#E9C77B', coreA: 0.3 },
  { glow: '84,230,231', glowA: 0.3, accent: '#54E6E7', dash: '90 14', core: '#54E6E7', coreA: 0.4 },
  { glow: '84,230,231', glowA: 0.4, accent: '#54E6E7', dash: '210 6', core: '#50C99A', coreA: 0.45 },
  { glow: '80,201,154', glowA: 0.55, accent: '#50C99A', dash: '1200 0', core: '#50C99A', coreA: 0.7 },
] as const

/** Graduations du cadran du portail (calculées une fois). */
const { TICKS_SHORT, TICKS_LONG } = (() => {
  const short: string[] = []
  const long: string[] = []
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2
    const isLong = k % 6 === 0
    const r1 = isLong ? 172 : 180
    const seg = `M${(200 + Math.cos(a) * r1).toFixed(2)} ${(200 + Math.sin(a) * r1).toFixed(2)}L${(200 + Math.cos(a) * 188).toFixed(2)} ${(200 + Math.sin(a) * 188).toFixed(2)}`
    ;(isLong ? long : short).push(seg)
  }
  return { TICKS_SHORT: short.join(''), TICKS_LONG: long.join('') }
})()

export function Portal({
  intensity = 0,
  state,
  forming = false,
  className,
  children,
}: {
  intensity?: number
  /** Palier du musée vivant (0 à 4). Absent : rendu historique piloté par `intensity` seule. */
  state?: 0 | 1 | 2 | 3 | 4
  /**
   * Palier 4 seulement : le portail est encore « en formation » (anneaux ouverts, cœur voilé, comme au palier 3).
   * Repasser à `false` le scelle par des transitions CSS : anneaux fermés, cœur lumineux, halo extérieur.
   * Absent : portail scellé (état final statique, aussi utilisé en mouvement réduit).
   */
  forming?: boolean
  className?: string
  children?: React.ReactNode
}) {
  const i = Math.max(0.08, Math.min(1, intensity))
  const coreId = useId()
  const sealed = state === 4 && !forming
  const tone = state === undefined ? null : PORTAL_TONES[state === 4 && forming ? 3 : state]
  const ring = tone ? tone.accent : '#E9C77B'
  const glow = tone
    ? `radial-gradient(circle, rgba(${tone.glow},${tone.glowA}) 0%, rgba(${tone.glow},${tone.glowA * 0.5}) 45%, transparent 70%)`
    : `radial-gradient(circle, rgba(84,230,231,${0.35 * i + 0.05}) 0%, rgba(80,201,154,${0.25 * i}) 45%, transparent 70%)`
  const ease = 'stroke 2s ease, stroke-opacity 2s ease, stroke-dasharray 2s ease'
  return (
    <div className={cn('relative aspect-square', className)} aria-hidden="true" data-portal-state={state}>
      <div
        className={cn('absolute inset-[12%] rounded-full transition-opacity md:blur-3xl duration-1000', sealed && 'animate-pulse-soft')}
        style={{ background: glow }}
      />
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full animate-spin-slow">
        <circle
          cx="200"
          cy="200"
          r="190"
          stroke={ring}
          strokeOpacity={0.15 + 0.5 * i}
          strokeWidth="1"
          fill="none"
          style={{ strokeDasharray: tone?.dash, transition: ease }}
        />
        {/* Halo extérieur du portail scellé : une onde qui se pose autour de l'anneau fermé (transform + opacité). */}
        {state === 4 && (
          <circle
            cx="200"
            cy="200"
            r="196"
            stroke="#50C99A"
            strokeWidth="1.5"
            fill="none"
            style={{
              transformOrigin: '200px 200px',
              transformBox: 'view-box',
              transform: sealed ? 'scale(1)' : 'scale(0.86)',
              opacity: sealed ? 0.55 : 0,
              transition: 'transform 2.2s ease-out, opacity 2.2s ease-out',
            }}
          />
        )}
        {/* 72 graduations en deux tracés (12 longues, 60 courtes) au lieu de 72 <line> : même rendu, 70 nœuds en moins. */}
        <path d={TICKS_SHORT} stroke="#94A3B8" strokeOpacity={0.35} strokeWidth={1} fill="none" style={{ transition: ease }} />
        <path d={TICKS_LONG} stroke={ring} strokeOpacity={0.4 + 0.6 * i} strokeWidth={2} fill="none" style={{ transition: ease }} />
      </svg>
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full animate-spin-slower">
        <circle
          cx="200"
          cy="200"
          r="150"
          stroke={tone ? tone.accent : '#54E6E7'}
          strokeOpacity={0.25 + 0.6 * i}
          strokeWidth="1.5"
          strokeDasharray={sealed ? '960 0' : `${40 + 200 * i} ${60 - 40 * i}`}
          fill="none"
          style={{ transition: ease }}
        />
        <circle
          cx="200"
          cy="200"
          r="122"
          stroke="#50C99A"
          strokeOpacity={sealed ? 0.8 : 0.15 + 0.6 * i}
          strokeWidth="1"
          strokeDasharray={sealed ? '770 0' : '4 8'}
          fill="none"
          style={{ transition: ease }}
        />
      </svg>
      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full">
        <circle cx="200" cy="200" r="96" fill="#080D16" stroke="#54E6E7" strokeOpacity={0.3 + 0.5 * i} />
        <circle cx="200" cy="200" r="96" fill={`url(#${coreId})`} opacity={0.3 + 0.7 * i} />
        {/* Cœur lumineux du portail scellé : un liseré de lumière au bord du cœur, le centre reste sombre pour le texte. */}
        {state === 4 && (
          <circle cx="200" cy="200" r="88" stroke="#50C99A" strokeWidth="14" fill="none" style={{ strokeOpacity: sealed ? 0.3 : 0, transition: 'stroke-opacity 2s ease' }} />
        )}
        <defs>
          <radialGradient id={coreId}>
            <stop offset="0%" stopColor="#F4F5F7" style={{ stopOpacity: tone ? (sealed ? 0.3 : 0) : 0.9, transition: 'stop-opacity 2s ease' }} />
            <stop offset="30%" stopColor={tone ? tone.core : '#54E6E7'} style={{ stopOpacity: tone ? tone.coreA : 0.5, transition: 'stop-opacity 2s ease' }} />
            <stop offset="75%" stopColor="#101B2B" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#080D16" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
      {children && <div className="absolute inset-0 flex items-center justify-center">{children}</div>}
    </div>
  )
}

/**
 * Géométrie des motifs de salle, calculée une seule fois. T15b : chaque famille d'éléments identiques est un seul
 * `<path>` (au lieu de dizaines de `<line>` / `<circle>`), soit environ 85 % de nœuds SVG en moins dans le hall,
 * pour le même dessin (les rayons, qui se superposent au centre, restent des lignes distinctes).
 */
const arc = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
const MOTIFS = {
  contours: Array.from({ length: 12 }, (_, i) => {
    const y = i * 40
    return `M0 ${80 + y}C150 ${40 + y} 250 ${140 + i * 38} 400 ${90 + y}S560 ${60 + i * 42} 600 ${100 + y}`
  }).join(''),
  rays: Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2
    return { x2: (300 + Math.cos(a) * 600).toFixed(2), y2: (300 + Math.sin(a) * 600).toFixed(2) }
  }),
  helix: (() => {
    const right: string[] = []
    const left: string[] = []
    const rungs: string[] = []
    for (let i = 0; i < 30; i++) {
      const y = i * 20 + 10
      const x = Math.sin(i / 3) * 120
      right.push(arc(+(300 + x).toFixed(2), y, 4))
      left.push(arc(+(300 - x).toFixed(2), y, 4))
      rungs.push(`M${(300 + x).toFixed(2)} ${y}L${(300 - x).toFixed(2)} ${y}`)
    }
    return { right: right.join(''), left: left.join(''), rungs: rungs.join('') }
  })(),
  mesh: (() => {
    const nodes: string[] = []
    const lines: string[] = []
    for (let r = 0; r < 7; r++)
      for (let c = 0; c < 7; c++) {
        nodes.push(arc(c * 100, r * 100, 3))
        lines.push(`M${c * 100} ${r * 100}L${(c + 1) * 100} ${(r + ((r + c) % 2)) * 100}`)
      }
    return { nodes: nodes.join(''), lines: lines.join('') }
  })(),
  circles: Array.from({ length: 10 }, (_, i) => arc(300, 300, 30 + i * 32)).join(''),
  waves: Array.from({ length: 16 }, (_, i) => {
    const y = 40 + i * 36
    return `M0 ${y}Q75 ${20 + i * 36} 150 ${y}T300 ${y}T450 ${y}T600 ${y}`
  }).join(''),
}

export function Motif({ motif, color, className }: { motif: string; color: string; className?: string }) {
  const common = { stroke: color, fill: 'none', strokeOpacity: 0.35 }
  return (
    <svg viewBox="0 0 600 600" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {motif === 'contours' && <path {...common} d={MOTIFS.contours} />}
      {motif === 'rays' &&
        MOTIFS.rays.map((r, i) => <line key={i} {...common} x1="300" y1="300" x2={r.x2} y2={r.y2} />)}
      {motif === 'helix' && (
        <g>
          <path d={MOTIFS.helix.right} fill={color} fillOpacity="0.5" />
          <path d={MOTIFS.helix.left} fill={color} fillOpacity="0.3" />
          <path {...common} d={MOTIFS.helix.rungs} />
        </g>
      )}
      {motif === 'mesh' && (
        <g>
          <path d={MOTIFS.mesh.nodes} fill={color} fillOpacity="0.6" />
          <path {...common} d={MOTIFS.mesh.lines} />
        </g>
      )}
      {motif === 'circles' && <path {...common} d={MOTIFS.circles} />}
      {motif === 'waves' && <path {...common} d={MOTIFS.waves} />}
    </svg>
  )
}
