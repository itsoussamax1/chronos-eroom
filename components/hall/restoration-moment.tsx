import Link from '@/eroom/link'
import { ArrowRight } from 'lucide-react'
import { ROOMS } from '@/lib/museum-data'
import { cn } from '@/lib/utils'
import { DOOR_COUNT, type Restoration } from './use-restoration'

/**
 * Bandeau de conclusion du Musée vivant, présent à 100 % entre l'en-tête du hall et les portes.
 * - Pendant la séquence (≈ 5 s) : légende de la salle qui s'allume, pastilles des six salles, et un seul bouton
 *   « Passer la séquence » (Échap fonctionne aussi). Rien ne bloque : la page reste utilisable.
 * - Ensuite, et à chaque visite suivante : « Portail restauré » et l'invitation « Ouvrir l'épilogue ».
 *   Le même bouton devient « Revoir la restauration » : le focus clavier ne se perd donc jamais.
 * - Mouvement réduit : seulement l'état final, sans séquence ni lien de rejeu.
 */
export function RestorationMoment({
  restoration,
  total,
  canReplay,
}: {
  restoration: Restoration
  total: number
  /** Faux en mouvement réduit : il n'y a pas de séquence à revoir. */
  canReplay: boolean
}) {
  const { playing, step, skip, replay } = restoration
  const room = step > 0 && step <= DOOR_COUNT ? ROOMS[step - 1] : null

  return (
    <section
      aria-labelledby="restoration-titre"
      data-testid="restoration-moment"
      data-phase={playing ? 'playing' : 'done'}
      className="relative mt-8 border-y border-hope/40 bg-void/70 py-4 md:mt-8 md:py-4"
    >
      {/* Annonces modérées : début et fin seulement (aria-live polite), jamais une annonce par salle. */}
      <p role="status" className="sr-only">
        {playing
          ? 'Restauration du musée : les six salles se rallument une à une. Le bouton Passer la séquence ou la touche Échap l’arrêtent.'
          : 'Portail restauré. Les six salles sont en lumière.'}
      </p>

      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center md:gap-8">
        <div className="min-h-[7.25rem] md:min-h-[5.25rem]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {playing ? (
              <p aria-hidden="true" className="font-mono text-xs uppercase tracking-[0.2em] text-mist md:tracking-[0.3em]">
                {room ? (
                  <>
                    <span style={{ color: room.accent }}>◆ {room.name}</span> rallumée · {step}/{DOOR_COUNT}
                  </>
                ) : (
                  'Restauration en cours…'
                )}
              </p>
            ) : (
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-hope md:tracking-[0.3em]">
                Synchronisation accomplie · {DOOR_COUNT} salles en lumière
              </p>
            )}
            {/* Les six salles, dans leur couleur : visibles même quand les portes sont sous la ligne de flottaison (mobile). */}
            <span aria-hidden="true" className="flex gap-1.5" data-testid="restoration-pips">
              {ROOMS.map((r, i) => (
                <span
                  key={r.slug}
                  className="h-1.5 w-7 transition-colors duration-500"
                  style={{ background: i < step ? r.accent : 'rgba(255,255,255,0.14)' }}
                />
              ))}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">
            <h2 id="restoration-titre" className="font-display text-3xl font-bold leading-tight md:text-4xl">
              {playing ? 'Les salles se rallument.' : 'Portail restauré.'}
            </h2>
            <p
              className={cn(
                'max-w-xl text-sm leading-relaxed text-mist transition-opacity duration-700',
                playing ? 'opacity-0' : 'opacity-100',
              )}
            >
              Les {total} mémoires sont reconnectées : le flux vers 2046 est stable.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 md:justify-end">
          {playing ? (
            <button
              type="button"
              onClick={skip}
              className="inline-flex min-h-11 items-center font-mono text-xs uppercase tracking-widest text-ink underline decoration-white/40 underline-offset-4 hover:text-cyan hover:decoration-cyan"
            >
              Passer la séquence
            </button>
          ) : (
            canReplay && (
              <button
                type="button"
                onClick={replay}
                className="inline-flex min-h-11 items-center font-mono text-xs uppercase tracking-widest text-mist underline decoration-white/30 underline-offset-4 hover:text-cyan hover:decoration-cyan"
              >
                Revoir la restauration
              </button>
            )
          )}
          {/* L'invitation vers l'épilogue est mise en scène : elle se découvre à la fin de la séquence. */}
          <Link
            href="/final"
            tabIndex={playing ? -1 : undefined}
            aria-hidden={playing || undefined}
            className={cn(
              'group inline-flex min-h-12 items-center gap-3 bg-hope px-7 py-3.5 font-mono text-xs font-semibold uppercase tracking-widest text-void',
              'shadow-[0_0_0_1px_rgb(80_201_154),0_0_44px_-6px_rgb(80_201_154_/_0.65)]',
              'transition-[opacity,transform,visibility] duration-1000 hover:bg-ink',
              playing ? 'invisible translate-y-3 opacity-0' : 'visible translate-y-0 opacity-100',
            )}
          >
            Ouvrir l&apos;épilogue
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </div>

    </section>
  )
}
