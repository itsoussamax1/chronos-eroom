import type { Metadata } from 'next'
import { MuseumHall } from '@/components/hall/museum-hall'

export const metadata: Metadata = { title: 'Hall du musée' }

export default function Page() {
  return <MuseumHall />
}
