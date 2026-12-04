'use client'

import Link from '@/eroom/link'
import { useMemo, useState, useSyncExternalStore } from 'react'
import { Check, CircleDashed, Search } from 'lucide-react'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES, type Archive, type Room, type RoomSlug } from '@/lib/museum-data'
import { phaseOf, type Phase } from '@/components/timeline/timeline-logic'
import { StatusBadge } from '@/components/chronos/primitives'
import { useProgress } from '@/lib/progress'
import { cn } from '@/lib/utils'
import { compteurLabel, filtrer, grouper, trier, type CleTri, type FiltreStatut } from './catalogue-logic'

const TRIS: { value: CleTri; label: string }[] = [
  { value: 'annee', label: 'Année' },
  { value: 'salle', label: 'Salle' },
  { value: 'statut', label: 'Statut' },
]
const STATUTS: { value: FiltreStatut; label: string }[] = [
  { value: 'tous', label: 'Tous' },
  { value: 'historique', label: '◆ Faits historiques' },
  { value: 'fiction', label: '◇ Scénarios fictifs' },
]

const ROOM_BY_SLUG = new Map<RoomSlug, Room>(ROOMS.map((r) => [r.slug, r]))
const noopSubscribe = () => () => {}

/** Vrai seulement après l'hydratation : les commandes rendues par le serveur sont inertes avant, pour ne perdre aucun clic. */
function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false)
}

const toggleBtn =
  'inline-flex min-h-11 items-center gap-2 border px-3 py-2 font-mono text-xs uppercase tracking-wider transition-colors motion-reduce:transition-none'
const toggleOn = 'border-cyan bg-cyan text-void'
const toggleOff = 'border-white/25 text-ink hover:border-cyan hover:text-cyan'
const rowGrid = 'grid gap-3 p-4 md:grid-cols-[11rem_1fr] md:items-center md:p-5'
const rowLabel = 'font-mono text-xs uppercase tracking-[0.2em] text-mist'

export function Catalogue() {
  const { isRestored } = useProgress()
  const hydrated = useHydrated()
  const [tri, setTri] = useState<CleTri>('annee')
  const [statut, setStatut] = useState<FiltreStatut>('tous')
  const [salles, setSalles] = useState<RoomSlug[]>([])
  const [recherche, setRecherche] = useState('')

  const affichees = useMemo(
    () => trier(filtrer(ARCHIVES, { statut, salles, recherche }), tri),
    [statut, salles, recherche, tri],
  )
  const groupes = useMemo(() => grouper(affichees, tri), [affichees, tri])
  const filtreActif = statut !== 'tous' || salles.length > 0 || recherche.trim() !== ''

  const reinitialiser = () => {
    setStatut('tous')
    setSalles([])
    setRecherche('')
  }
  const basculerSalle = (slug: RoomSlug) =>
    setSalles((cur) => (cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]))

  return (
    <div data-ready={hydrated}>
      <noscript>
        <p className="mt-8 border border-white/15 p-4 text-sm text-mist">
          Le tri, les filtres et la recherche demandent JavaScript. La liste complète des {TOTAL_ARCHIVES} expositions,
          classées par année, reste lisible ci-dessous.
        </p>
      </noscript>

      <div
        role="search"
        aria-label="Trier, filtrer et rechercher dans le catalogue"
        inert={!hydrated}
        className={cn('mt-10 border border-white/10 bg-deep/60', !hydrated && 'opacity-60')}
      >
        <div className={cn(rowGrid, 'border-b border-white/10')}>
          <label htmlFor="catalogue-recherche" className={rowLabel}>
            Rechercher
          </label>
          <div className="relative max-w-xl">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist"
              aria-hidden="true"
            />
            <input
              id="catalogue-recherche"
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder="Titre, lieu ou résumé"
              aria-describedby="catalogue-compteur"
              className="min-h-11 w-full border border-white/25 bg-void py-2 pl-10 pr-3 text-base text-ink placeholder:text-mist"
            />
          </div>
        </div>

        <div className={cn(rowGrid, 'border-b border-white/10')}>
          <p id="catalogue-tri" className={rowLabel}>
            Trier par
          </p>
          <div role="group" aria-labelledby="catalogue-tri" className="flex flex-wrap gap-2">
            {TRIS.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={tri === o.value}
                onClick={() => setTri(o.value)}
                className={cn(toggleBtn, tri === o.value ? toggleOn : toggleOff)}
              >
                {tri === o.value && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div className={cn(rowGrid, 'border-b border-white/10')}>
          <p id="catalogue-statut" className={rowLabel}>
            Statut
          </p>
          <div role="group" aria-labelledby="catalogue-statut" className="flex flex-wrap gap-2">
            {STATUTS.map((o) => (
              <button
                key={o.value}
                type="button"
                aria-pressed={statut === o.value}
                onClick={() => setStatut(o.value)}
                className={cn(toggleBtn, statut === o.value ? toggleOn : toggleOff)}
              >
                {statut === o.value && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                {o.label}
              </button>
            ))}
          </div>
        </div>

        <div className={rowGrid}>
          <p id="catalogue-salles" className={rowLabel}>
            Salles
          </p>
          <div role="group" aria-labelledby="catalogue-salles" className="flex flex-wrap gap-2">
            {ROOMS.map((r) => {
              const on = salles.includes(r.slug)
              return (
                <button
                  key={r.slug}
                  type="button"
                  aria-pressed={on}
                  onClick={() => basculerSalle(r.slug)}
                  className={cn(toggleBtn, on ? 'text-void' : 'bg-void text-ink hover:text-white')}
                  style={on ? { background: r.accent, borderColor: r.accent } : { borderColor: r.accent }}
                >
                  {on && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  {r.name}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p
          id="catalogue-compteur"
          role="status"
          data-testid="catalogue-compteur"
          className="font-mono text-sm tabular-nums text-ink"
        >
          {compteurLabel(affichees.length, TOTAL_ARCHIVES)}
        </p>
        {filtreActif && (
          <button
            type="button"
            onClick={reinitialiser}
            className="inline-flex min-h-11 items-center border border-white/25 px-3 py-2 font-mono text-xs uppercase tracking-wider text-ink hover:border-cyan hover:text-cyan"
          >
            Réinitialiser les filtres
          </button>
        )}
      </div>

      {affichees.length === 0 ? (
        <div className="mt-8 border border-dashed border-white/25 p-8" data-testid="catalogue-vide">
          <p className="font-display text-2xl font-bold">Aucune exposition ne correspond.</p>
          <p className="mt-2 max-w-xl text-mist">
            Essayez un autre mot, ou retirez un filtre pour retrouver les {TOTAL_ARCHIVES} expositions du registre.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-12" data-testid="catalogue-liste">
          {groupes.map((g) => (
            <section key={g.cle} aria-labelledby={`groupe-${g.cle}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b-2 border-white/20 pb-3">
                <h2
                  id={`groupe-${g.cle}`}
                  className={cn(
                    'font-display text-2xl font-bold md:text-3xl',
                    g.ton === 'futur' ? 'text-hope' : g.ton === 'passe' ? 'text-gold' : g.ton === 'present' ? 'text-cyan' : 'text-ink',
                  )}
                >
                  {g.titre}
                </h2>
                <p className="font-mono text-xs uppercase tracking-wider text-mist">{g.legende}</p>
              </div>
              <ol>
                {g.items.map((a) => (
                  <Entree key={a.id} archive={a} restauree={hydrated ? isRestored(a.id) : null} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

const BORD: Record<Phase, string> = {
  passe: 'border-l-2 border-gold/70',
  present: 'border-l-2 border-cyan/70',
  futur: 'border-l-2 border-dashed border-hope/70',
}
const ANNEE: Record<Phase, string> = { passe: 'text-gold', present: 'text-cyan', futur: 'text-hope' }

/** Notice d'une exposition : `restauree` vaut `null` avant l'hydratation (l'état dépend du stockage local). */
function Entree({ archive: a, restauree }: { archive: Archive; restauree: boolean | null }) {
  const room = ROOM_BY_SLUG.get(a.room)!
  const phase = phaseOf(a.year)
  return (
    <li
      data-archive-id={a.id}
      data-year={a.year}
      className={cn(
        'relative border-b border-white/10 py-5 pl-4 transition-colors hover:bg-deep/60 has-[a:focus-visible]:bg-deep/60 motion-reduce:transition-none md:pl-6',
        BORD[phase],
      )}
    >
      <div className="grid gap-x-8 gap-y-3 md:grid-cols-[7.5rem_minmax(0,1fr)_9.5rem] md:items-start">
        <p className={cn('font-display text-4xl font-bold tabular-nums leading-none md:text-5xl', ANNEE[phase])}>
          <span className="sr-only">Année </span>
          {a.year}
        </p>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-void"
              style={{ background: room.accent }}
            >
              <span className="sr-only">Salle </span>
              {room.name}
            </span>
            <StatusBadge status={a.status} />
            <span className="font-mono text-[11px] uppercase tracking-wider text-mist">
              <span className="sr-only">Lieu : </span>
              {a.place}
            </span>
          </p>
          <h3 className="mt-3 font-display text-2xl font-bold leading-tight md:text-3xl">
            <Link
              href={`/exposition/${a.id}`}
              className="inline-flex min-h-11 items-center hover:text-cyan focus-visible:outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-cyan"
            >
              {a.title}
            </Link>
          </h3>
          <p className="mt-1 max-w-2xl leading-relaxed text-mist">{a.summary}</p>
        </div>
        <p
          data-testid="catalogue-etat"
          data-restored={restauree === null ? undefined : String(restauree)}
          className={cn(
            'inline-flex min-h-6 items-center gap-2 font-mono text-xs uppercase tracking-wider md:justify-end',
            restauree ? 'text-gold' : 'text-mist',
          )}
        >
          {restauree === null ? null : restauree ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> Restaurée
            </>
          ) : (
            <>
              <CircleDashed className="h-4 w-4 shrink-0" aria-hidden="true" /> À restaurer
            </>
          )}
        </p>
      </div>
    </li>
  )
}
