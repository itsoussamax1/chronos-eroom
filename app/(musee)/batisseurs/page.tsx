import type { Metadata } from 'next'
import { CommunityMuseum } from '@/components/community/community-museum'

export const metadata: Metadata = {
  title: 'Les bâtisseurs de demain · CHRONOS 2046',
  description: 'Capsules collectives, engagements et futurs partagés, publiés après modération.',
}

export default function BuildersPage() { return <CommunityMuseum /> }
