import type { Metadata } from 'next'
import { FutureLab } from '@/components/lab/future-lab'

export const metadata: Metadata = { title: 'Future Lab' }

export default function Page() {
  return <FutureLab />
}
