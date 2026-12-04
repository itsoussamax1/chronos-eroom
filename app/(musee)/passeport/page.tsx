import type { Metadata } from 'next'
import { MuseumPassport } from '@/components/passport/museum-passport'

export const metadata: Metadata = { title: 'Passeport temporel' }

export default function Page() {
  return <MuseumPassport />
}
