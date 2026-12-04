import type { Metadata } from 'next'
import { Catalogue } from '@/components/catalogue/catalogue'
import { Eyebrow } from '@/components/chronos/primitives'
import { PRESENT_YEAR } from '@/components/timeline/timeline-logic'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES } from '@/lib/museum-data'

export const metadata: Metadata = {
  title: 'Catalogue des expositions',
  description: `Le registre complet des ${TOTAL_ARCHIVES} expositions du musée CHRONOS 2046 : faits historiques et scénarios fictifs, à trier par année, salle ou statut.`,
}

export default function Page() {
  const historiques = ARCHIVES.filter((a) => a.status === 'historique').length
  const fictions = TOTAL_ARCHIVES - historiques
  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-12 md:px-8 md:pt-16">
      <header>
        <Eyebrow>Registre du musée</Eyebrow>
        <h1 className="mt-4 max-w-4xl font-display text-5xl font-bold leading-[0.95] tracking-tight text-balance md:text-8xl">
          Catalogue des <span className="text-gold">expositions</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-mist">
          {TOTAL_ARCHIVES} expositions réparties dans {ROOMS.length} salles : {historiques} faits historiques établis
          jusqu&apos;en {PRESENT_YEAR}, et {fictions} scénarios fictifs imaginés au-delà. Chaque notice indique son
          statut en toutes lettres : un futur imaginé n&apos;est pas une prédiction.
        </p>
      </header>
      <Catalogue />
    </div>
  )
}
