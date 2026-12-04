import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ROOMS, getRoom } from '@/lib/museum-data'
import { RoomView } from '@/components/rooms/room-view'

export function generateStaticParams() {
  return ROOMS.map((r) => ({ slug: r.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const room = getRoom((await params).slug)
  return { title: room ? `Salle ${room.name}` : 'Salle' }
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const room = getRoom((await params).slug)
  if (!room) notFound()
  return <RoomView room={room} />
}
