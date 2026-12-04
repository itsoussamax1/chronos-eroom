import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ARCHIVES, getArchive } from '@/lib/museum-data'
import { ExhibitionView } from '@/components/exhibition/exhibition-view'

export function generateStaticParams() {
  return ARCHIVES.map((a) => ({ id: a.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const a = getArchive((await params).id)
  return { title: a ? `${a.title} (${a.year})` : 'Exposition', description: a?.summary }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const archive = getArchive((await params).id)
  if (!archive) notFound()
  return <ExhibitionView archive={archive} />
}
