import Link from '@/eroom/link'
import { ArrowRight } from 'lucide-react'
import { getArchive, type Archive } from '@/lib/museum-data'
import { constatLabel, type EarthRegion, type EarthSource } from './earth-data'

/**
 * Constats de la lentille (faits sourcés et scénarios fictifs) : composants SERVEUR, sans JavaScript client.
 * Le HTML de chaque région est livré avec la page ; le globe (lourd) se charge ensuite, à part.
 */

const dateFr = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function SourceLink({ source }: { source: EarthSource }) {
  return (
    <li className="flex min-h-11 flex-col justify-center text-xs leading-snug">
      <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-cyan underline underline-offset-2 hover:text-ink">
        {source.label}
        <span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
      </a>
      <span className="font-mono text-[11px] text-mist">
        Consultée le {dateFr(source.consultedOn)}
        {source.verification === 'extrait' ? ' · vérifiée par extrait seulement' : ' · page lue'}
      </span>
    </li>
  )
}

function ArchiveLinks({ ids, fiction }: { ids?: string[]; fiction: boolean }) {
  const items = (ids ?? []).map((id) => getArchive(id)).filter((a): a is Archive => Boolean(a))
  if (items.length === 0) return null
  return (
    <ul className="mt-2 space-y-1">
      {items.map((a) => (
        <li key={a.id}>
          <Link
            href={`/exposition/${a.id}`}
            className="inline-flex min-h-11 items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-cyan underline underline-offset-2 hover:text-ink"
          >
            {fiction ? 'Exposition fictive' : 'Exposition'} : {a.title}
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** Faits (colonne de gauche) et scénarios fictifs (colonne de droite) d'une région. */
export function RegionConstats({ region }: { region: EarthRegion }) {
  return (
    <>
      {/* Visible seulement sans JavaScript (la feuille <noscript> de l'explorateur dévoile alors toutes les régions). */}
      <p className="noscript-region mt-6 hidden font-mono text-[11px] uppercase tracking-widest text-cyan">Région : {region.label}</p>
      <ConstatColumns region={region} />
    </>
  )
}

function ConstatColumns({ region }: { region: EarthRegion }) {
  return (
    <div className="mt-4 grid gap-6 md:grid-cols-2">
      <div>
        <h3 className="font-mono text-xs uppercase tracking-wider text-gold">◆ Aujourd’hui · faits sourcés</h3>
        <ul className="mt-3 space-y-3">
          {region.now.map((c) => (
            <li key={c.id} data-constat="fait" className="border border-gold/40 bg-deep p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-gold">◆ {constatLabel(c)}</p>
              <p className="mt-2 text-sm leading-relaxed">{c.text}</p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-mist">{c.sources.length > 1 ? 'Sources' : 'Source'}</p>
              <ul>
                {c.sources.map((s) => (
                  <SourceLink key={s.url} source={s} />
                ))}
              </ul>
              <ArchiveLinks ids={c.archiveIds} fiction={false} />
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="font-mono text-xs uppercase tracking-wider text-hope">◇ 2046 · scénarios fictifs</h3>
        <ul className="mt-3 space-y-3">
          {region.future.map((c) => (
            <li key={c.id} data-constat="scenario" className="border border-dashed border-hope/70 p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-hope">◇ {constatLabel(c)} · 2046</p>
              <p className="mt-2 text-sm leading-relaxed">{c.text}</p>
              <p className="mt-2 text-xs text-mist">Imaginé : ni prévision ni source factuelle.</p>
              <ArchiveLinks ids={c.archiveIds} fiction />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
