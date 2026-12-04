'use client'

import { EroomImage } from '@/eroom/eroom-image'
import Link from '@/eroom/link'
import { ArrowRight, Check } from 'lucide-react'
import { ROOMS, archivesByRoom, type Room } from '@/lib/museum-data'
import { useProgress } from '@/lib/progress'
import { ImageNote, Motif, StatusBadge } from '@/components/chronos/primitives'
import { RoomVisitTracker } from '@/components/chronos/trackers'

/** Le libellé « témoignage fictif » est affiché en étiquette : on le retire de la ligne de rôle pour ne pas le répéter. */
const stripFictionMention = (role: string) => role.replace(/\s*\(témoignage fictif\)\s*$/i, '')

export function RoomView({ room }: { room: Room }) {
  const { isRestored, roomProgress } = useProgress()
  const archives = archivesByRoom(room.slug)
  const historic = archives.filter((a) => a.status === 'historique')
  const future = archives.filter((a) => a.status === 'fiction')
  const { lit, total } = roomProgress(room.slug)
  const idx = ROOMS.findIndex((r) => r.slug === room.slug)
  const nextRoom = ROOMS[(idx + 1) % ROOMS.length]
  const prevRoom = ROOMS[(idx + ROOMS.length - 1) % ROOMS.length]
  const glow = 0.25 + (total > 0 ? lit / total : 0) * 0.75

  return (
    <article style={{ ['--room-accent' as string]: room.accent }}>
      <RoomVisitTracker slug={room.slug} />

      <header className="relative min-h-[88dvh] overflow-hidden">
        <EroomImage
          role="decor"
          src={room.image}
          alt={room.imageAlt}
          priority
          sizes="100vw"
          className="object-cover transition-[filter] duration-[2000ms]"
          style={{ filter: `saturate(${0.3 + glow * 0.8}) brightness(${0.45 + glow * 0.45})` }}
        />
        <Motif motif={room.motif} color={room.accent} className="absolute inset-0 h-full w-full mix-blend-screen opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-void via-void/50 to-void/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-void/80 via-transparent to-transparent" />

        <div className="relative mx-auto flex min-h-[88dvh] max-w-[1440px] flex-col justify-end px-4 pb-14 md:px-8 md:pb-20">
          <div className="mb-auto flex flex-wrap items-start justify-between gap-3 pt-8">
            <nav aria-label="Fil d'Ariane" className="bg-void/90 px-2 py-1 font-mono text-[11px] uppercase tracking-widest text-mist">
              <Link href="/musee" className="hover:text-ink">Hall</Link> / Salle {String(idx + 1).padStart(2, '0')}
            </nav>
            <ImageNote note={room.imageNote} />
          </div>
          {/* Plaque opaque : la couleur de la salle reste lisible (≥ 4,5:1) quelle que soit l'image. */}
          <p className="w-fit max-w-full bg-void px-3 py-1.5 font-mono text-xs uppercase tracking-[0.15em] md:tracking-[0.3em]" style={{ color: room.accent }}>
            {room.domain} · <span className="tabular-nums">{room.coords}</span>
          </p>
          <h1 className="mt-3 font-display text-[16vw] font-bold leading-[0.8] tracking-tighter md:text-[13rem]">
            {room.name}
          </h1>
          <div className="mt-6 grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-end">
            <p className="max-w-xl font-display text-2xl leading-snug text-balance md:text-3xl">{room.tagline}</p>
            <div className="bg-void/80 p-3 md:justify-self-end">
              <p className="font-mono text-[11px] uppercase tracking-widest text-mist">Restauration de la salle</p>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex gap-1" aria-hidden="true">
                  {archives.map((a) => (
                    <span key={a.id} className="h-2 w-8 transition-colors duration-700 md:w-10" style={{ background: isRestored(a.id) ? room.accent : 'rgba(255,255,255,0.15)' }} />
                  ))}
                </div>
                <span className="font-mono text-sm tabular-nums" data-testid="room-count">
                  {lit}/{total} archives
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        <section className="grid gap-10 border-t border-white/10 py-16 md:grid-cols-[1fr_2fr] md:py-24">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-mist">Note du conservateur</p>
          <p className="font-display text-2xl leading-relaxed text-ink/90 md:text-4xl md:leading-snug">{room.intro}</p>
        </section>

        <section aria-labelledby="hist" className="py-12">
          <div className="flex items-baseline justify-between border-b border-gold/30 pb-4">
            <h2 id="hist" className="font-display text-3xl font-bold text-gold md:text-5xl">Ce que nous avons accompli</h2>
            <span className="hidden font-mono text-xs text-mist md:block">◆ Faits historiques vérifiés</span>
          </div>
          <ol>
            {historic.map((a) => (
              <li key={a.id} className="border-b border-white/10">
                <Link href={`/exposition/${a.id}`} className="group grid gap-4 py-8 md:grid-cols-[180px_1fr_auto] md:items-center md:gap-10">
                  <span className="font-display text-6xl font-bold tabular-nums text-mist/60 transition-colors group-hover:text-gold md:text-7xl">
                    {a.year}
                  </span>
                  <span>
                    <span className="flex flex-wrap items-center gap-3">
                      <StatusBadge status={a.status} />
                      <span className="font-mono text-[11px] uppercase tracking-wider text-mist">{a.place}</span>
                    </span>
                    <span className="mt-3 block font-display text-2xl font-bold md:text-3xl">{a.title}</span>
                    <span className="mt-2 block max-w-2xl text-mist">{a.summary}</span>
                  </span>
                  <RestoreState restored={isRestored(a.id)} color={room.accent} />
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="fut" className="relative my-12 overflow-hidden border px-6 py-12 md:px-12 md:py-16" style={{ borderColor: `${room.accent}40` }}>
          <Motif motif={room.motif} color={room.accent} className="absolute inset-0 h-full w-full opacity-30" />
          <div className="relative">
            <h2 id="fut" className="font-mono text-xs uppercase tracking-[0.3em] text-hope">◇ Futur possible · Scénario fictif</h2>
            {future.map((a) => (
              <Link key={a.id} href={`/exposition/${a.id}`} className="group mt-6 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                  <p className="font-display text-7xl font-bold text-hope/80 md:text-9xl">{a.year}</p>
                  <p className="mt-2 font-display text-3xl font-bold group-hover:text-hope md:text-5xl">{a.title}</p>
                  <p className="mt-4 max-w-2xl leading-relaxed text-mist">{a.summary}</p>
                </div>
                <RestoreState restored={isRestored(a.id)} color="#50C99A" />
              </Link>
            ))}
          </div>
        </section>

        <section className="grid gap-12 py-16 md:grid-cols-2 md:py-24">
          <figure>
            <p className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.3em] text-mist">
              Histoire humaine
              {room.story.fictional && (
                <span
                  data-testid="story-fictional"
                  className="inline-flex items-center gap-1.5 border border-hope/50 px-2 py-0.5 text-[11px] tracking-wider text-hope"
                >
                  <span aria-hidden="true">◇</span> Témoignage fictif
                </span>
              )}
            </p>
            <blockquote className="mt-6 font-display text-3xl font-medium leading-snug text-balance md:text-4xl">
              <span style={{ color: room.accent }} aria-hidden="true">« </span>
              {room.story.quote}
              <span style={{ color: room.accent }} aria-hidden="true"> »</span>
            </blockquote>
            <figcaption className="mt-6">
              <span className="block font-semibold">{room.story.author}</span>
              <span className="text-sm text-mist">{stripFictionMention(room.story.role)}</span>
            </figcaption>
          </figure>
          <div className="border-l border-white/10 md:pl-12">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-hope">Agir dès aujourd&apos;hui</p>
            <ol className="mt-6 space-y-6">
              {room.actions.map((act, i) => (
                <li key={act} className="flex gap-5">
                  <span className="font-mono text-sm text-hope">0{i + 1}</span>
                  <span className="text-lg leading-relaxed">{act}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <nav aria-label="Salles voisines" className="grid grid-cols-2 border-t border-white/10">
          <Link href={`/salles/${prevRoom.slug}`} className="group py-10 pr-4">
            <span className="font-mono text-[11px] uppercase tracking-widest text-mist">← Salle précédente</span>
            <span className="mt-2 block font-display text-3xl font-bold group-hover:text-cyan md:text-5xl">{prevRoom.name}</span>
          </Link>
          <Link href={`/salles/${nextRoom.slug}`} className="group border-l border-white/10 py-10 pl-4 text-right">
            <span className="font-mono text-[11px] uppercase tracking-widest text-mist">Salle suivante →</span>
            <span className="mt-2 block font-display text-3xl font-bold group-hover:text-cyan md:text-5xl">{nextRoom.name}</span>
          </Link>
        </nav>
      </div>
    </article>
  )
}

function RestoreState({ restored, color }: { restored: boolean; color: string }) {
  return restored ? (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest" style={{ color }}>
      <Check className="h-4 w-4" aria-hidden="true" /> Archive restaurée
    </span>
  ) : (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-mist group-hover:text-ink">
      Restaurer l&apos;archive <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </span>
  )
}
