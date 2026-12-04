import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { EarthExplorer } from '@/components/earth/earth-explorer'
import { RegionConstats } from '@/components/earth/earth-panels'
import { REGIONS, type RegionId } from '@/components/earth/earth-data'

export const metadata: Metadata = { title: 'Terre 2046' }

export default function Page() {
  // Constats (faits sourcés + scénarios fictifs) de toutes les régions : composants serveur, sans JS client.
  const regionPanels = Object.fromEntries(REGIONS.map((r) => [r.id, <RegionConstats key={r.id} region={r} />])) as Record<RegionId, ReactNode>
  return <EarthExplorer regionPanels={regionPanels} />
}
