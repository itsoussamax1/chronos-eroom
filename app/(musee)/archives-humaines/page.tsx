import type { Metadata } from 'next'
import { HumanArchives } from '@/components/humans/human-archives'

export const metadata: Metadata = { title: 'Archives humaines' }

export default function Page() {
  return <HumanArchives />
}
