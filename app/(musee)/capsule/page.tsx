import type { Metadata } from 'next'
import { TimeCapsule } from '@/components/capsule/time-capsule'

export const metadata: Metadata = { title: 'Capsule temporelle' }

export default function Page() {
  return <TimeCapsule />
}
