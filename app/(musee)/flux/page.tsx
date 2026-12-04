import type { Metadata } from 'next'
import { TimeStream } from '@/components/timeline/time-stream'

export const metadata: Metadata = { title: 'Flux temporel' }

export default function Page() {
  return <TimeStream />
}
