'use client'

import { useReducedMotion } from '@/lib/motion'
import type { Alloc, IndicatorResult } from '@/lib/future-engine'
import { LEVEL_COLOR, LEVEL_MARK, LEVEL_TEXT, indicatorBreakdown } from '@/components/lab/lab-model'
import { cn } from '@/lib/utils'

const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan'
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

/**
 * Un indicateur et son compromis : valeur, niveau en texte ET en symboles, gains et pertes en lignes séparées
 * (jamais la couleur seule), explication détaillée du moteur dépliable. Les seuils 35 et 60 et le niveau de départ
 * sont repérés sur la barre. Aucun score global.
 */
export function IndicatorCard({ indicator: i, alloc }: { indicator: IndicatorResult; alloc: Alloc }) {
  const reduced = useReducedMotion()
  const b = indicatorBreakdown(i, alloc)
  const gains = i.factors.slice(0, 3)
  const color = LEVEL_COLOR[i.level]

  return (
    <li className="min-w-0 border-t border-white/15 pt-4" data-level={i.level}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-medium">{i.label}</h3>
        <p className="font-mono text-sm tabular-nums">
          {i.value}
          <span className="text-mist">/100 · </span>
          <span aria-hidden="true" className="tracking-[-0.1em]" style={{ color }}>
            {LEVEL_MARK[i.level]}
          </span>{' '}
          <span className="text-ink">{LEVEL_TEXT[i.level]}</span>
        </p>
      </div>

      <div className="relative mt-3 h-2 bg-white/10" aria-hidden="true">
        <div
          className={cn('h-full', reduced ? '' : 'transition-[width] duration-700')}
          style={{ width: `${i.value}%`, background: color }}
        />
        <span className="absolute -top-1 bottom-[-4px] w-px bg-ink/50" style={{ left: '35%' }} />
        <span className="absolute -top-1 bottom-[-4px] w-px bg-ink/50" style={{ left: '60%' }} />
        <span className="absolute -top-1.5 bottom-[-6px] w-0.5 bg-gold" style={{ left: `${b.base}%` }} />
      </div>
      <p className="mt-1 font-mono text-[11px] tabular-nums text-mist">
        Départ {b.base} · moyen dès 35 · solide dès 60
      </p>

      <dl className="mt-3 space-y-2 text-sm leading-relaxed">
        <div className="flex gap-2">
          <dt className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-hope">
            <span aria-hidden="true">▲ </span>Gagné
          </dt>
          <dd className="min-w-0 text-ink">
            {gains.length > 0 ? gains.map((g) => `${g.label} +${fmt(g.points)}`).join(' · ') : 'Rien : aucun levier utile financé.'}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-anomaly">
            <span aria-hidden="true">▼ </span>Perdu
          </dt>
          <dd className="min-w-0 text-ink">
            {b.losses.length > 0 ? (
              <ul className="list-none space-y-1 p-0">
                {b.losses.slice(0, 2).map((l) => (
                  <li key={l.text}>{l.text}.</li>
                ))}
              </ul>
            ) : (
              'Aucune perte marquée ici.'
            )}
          </dd>
        </div>
      </dl>

      <details className="group mt-2">
        <summary
          className={cn(
            'flex min-h-11 cursor-pointer items-center gap-2 py-2 font-mono text-xs uppercase tracking-wider text-mist hover:text-ink',
            focusRing,
          )}
        >
          <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none">
            ▸
          </span>
          Pourquoi ce niveau ?
        </summary>
        <p className="pb-2 text-sm leading-relaxed text-mist">{i.tradeoff}</p>
      </details>
    </li>
  )
}
