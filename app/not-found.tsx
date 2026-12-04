import type { Metadata } from 'next'
import Link from '@/eroom/link'
import { ChronosMark, Eyebrow, Motif, Portal } from '@/components/chronos/primitives'
import { ROOMS } from '@/lib/museum-data'

export const metadata: Metadata = {
  title: 'Salle introuvable',
  description: 'Cette adresse ne correspond à aucune salle du musée CHRONOS 2046. Retournez au hall.',
}

/**
 * Contenu de la 404, sans cadre ni `<main>` : réutilisé par `app/(musee)/not-found.tsx`, qui l'affiche
 * dans l'enveloppe du musée (déjà dotée de son `<main id="contenu">` et de son lien d'évitement).
 */
export function ContenuIntrouvable() {
  return (
    <div className="relative isolate flex min-h-[calc(100dvh-8rem)] flex-col justify-center overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_70%_40%,black_20%,transparent_75%)]"
      >
        <Motif motif="circles" color="#54E6E7" className="absolute inset-0 h-full w-full opacity-60" />
      </div>
      <Portal
        intensity={0.1}
        state={0}
        className="pointer-events-none absolute -right-24 top-6 -z-10 w-72 opacity-60 sm:w-96 lg:right-8 lg:top-1/2 lg:w-[30rem] lg:-translate-y-1/2"
      />

      <div className="mx-auto w-full max-w-[1440px] px-4 py-14 md:px-8 md:py-20">
        <Eyebrow>Erreur 404 · Salle introuvable</Eyebrow>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.02] tracking-tight text-balance sm:text-5xl md:text-7xl">
          Cette salle n&apos;existe pas… <span className="text-gold">encore.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/90">
          Le flux temporel a dévié : cette adresse ne correspond à aucune salle, aucune exposition, aucune archive du
          musée. Elle n&apos;a peut-être jamais existé, ou elle a été déplacée.
        </p>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-mist">
          Revenez au hall pour reprendre la visite, ou entrez directement dans une salle. Votre progression reste
          enregistrée sur cet appareil.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/musee"
            className="flex min-h-11 items-center justify-center border border-cyan bg-cyan px-5 py-3 font-mono text-xs uppercase tracking-widest text-void hover:bg-transparent hover:text-cyan"
          >
            Retourner au hall du musée
          </Link>
          <Link
            href="/?intro=1"
            className="flex min-h-11 items-center justify-center border border-white/25 px-5 py-3 font-mono text-xs uppercase tracking-widest text-ink hover:border-cyan hover:text-cyan"
          >
            Revoir l&apos;introduction
          </Link>
        </div>

        <nav aria-label="Salles du musée" className="mt-14 max-w-4xl">
          <p className="mb-4 font-mono text-[11px] uppercase tracking-widest text-mist">Ou entrez dans une salle</p>
          <ul className="grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {ROOMS.map((r) => (
              <li key={r.slug} className="bg-void">
                <Link
                  href={`/salles/${r.slug}`}
                  className="flex min-h-11 flex-col gap-1 p-4 hover:bg-deep"
                  style={{ borderLeft: `2px solid ${r.accent}` }}
                >
                  <span className="font-display text-lg font-bold tracking-wider">{r.name}</span>
                  <span className="text-xs text-mist">{r.domain}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  )
}

/**
 * 404 en français (le statut HTTP 404 est posé par Next). Rendue hors cadre du musée (adresse inconnue) :
 * elle fournit son propre lien d'évitement, sa marque et son unique `<main id="contenu">`.
 */
export default function NotFound() {
  return (
    <div className="relative min-h-dvh bg-void text-ink">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-cyan focus:px-4 focus:py-2 focus:text-void"
      >
        Aller au contenu
      </a>
      <header className="border-b border-white/5">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center px-4 md:px-8">
          <Link href="/musee" className="flex min-h-11 items-center gap-3 text-gold">
            <ChronosMark className="h-8 w-8" />
            <span className="font-display text-sm font-bold tracking-[0.2em] text-ink">
              CHRONOS<span className="text-cyan"> 2046</span>
            </span>
          </Link>
        </div>
      </header>
      <main id="contenu">
        <ContenuIntrouvable />
      </main>
    </div>
  )
}
