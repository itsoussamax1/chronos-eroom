import { EroomImage } from '@/eroom/eroom-image'
import Link from '@/eroom/link'
import { HUMAN_STORIES, TEXT_STORIES, type Source } from '@/lib/museum-data'
import { Eyebrow, StatusBadge } from '@/components/chronos/primitives'
import { MissionTracker } from '@/components/chronos/trackers'
import { cn } from '@/lib/utils'

function SourceList({ sources }: { sources?: Source[] }) {
  if (!sources?.length) return null
  return (
    <div className="mt-6">
      <p className="font-mono text-[11px] uppercase tracking-widest text-mist">Sources</p>
      <ul className="mt-1">
        {sources.map((src) => (
          <li key={src.url}>
            <a
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block py-2 text-sm text-cyan underline underline-offset-4 hover:text-ink"
            >
              {src.label}
              <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
            </a>
            {src.consultedOn && <span className="ml-2 font-mono text-[11px] text-mist">consultée le {src.consultedOn}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function HumanArchives() {
  return (
    <div className="bg-[radial-gradient(ellipse_at_top,rgba(233,199,123,0.08),transparent_60%)]">
      <MissionTracker mission="humans" />
      <section className="mx-auto max-w-[1440px] px-4 pt-12 md:px-8 md:pt-16">
        <Eyebrow className="text-gold">Salle 08 · Archives humaines</Eyebrow>
        <h1 className="mt-6 font-display text-[15vw] font-bold leading-[0.82] tracking-tighter md:text-[10rem]">
          Derrière chaque
          <br />
          <span className="italic text-gold">progrès</span>, un visage.
        </h1>
        <p className="mt-8 max-w-2xl text-xl leading-relaxed text-ink/80">
          Les machines n&apos;ont jamais rien inventé seules. Cette salle honore celles et ceux qui ont enseigné, cherché,
          soigné, réparé — souvent sans que l&apos;histoire ne retienne leur nom.
        </p>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        {HUMAN_STORIES.map((s, i) => (
          <article
            key={s.id}
            className={cn(
              'grid gap-8 border-t border-white/10 py-16 md:items-center md:gap-16 md:py-24',
              i % 2 === 0 ? 'md:grid-cols-[1.1fr_1fr]' : 'md:grid-cols-[1fr_1.1fr]',
            )}
          >
            <figure className={cn('relative', i % 2 === 1 && 'md:order-2')}>
              <div className="relative aspect-[4/5] overflow-hidden">
                <EroomImage role="content" src={s.image} alt={s.imageAlt} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover sepia-[0.15]" />
              </div>
              <figcaption className="mt-3 font-mono text-[11px] uppercase tracking-widest text-mist">
                <span className="flex justify-between gap-4">
                  <span>
                    Archive humaine n° {String(i + 1).padStart(3, '0')} · {s.place}
                  </span>
                  <span>{s.year}</span>
                </span>
                <span className="mt-2 block border-l-2 border-gold/60 pl-3 text-xs normal-case tracking-normal text-ink/80">{s.imageNote}</span>
              </figcaption>
            </figure>
            <div>
              <StatusBadge status={s.status} />
              <h2 className="mt-5 font-display text-5xl font-bold leading-none md:text-7xl">{s.name}</h2>
              <p className="mt-2 font-mono text-sm uppercase tracking-widest text-gold">{s.role}</p>
              {s.quote && (
                <blockquote className="mt-10 border-l-2 border-gold pl-6 font-display text-3xl font-medium leading-snug text-balance md:text-4xl">
                  « {s.quote} »
                </blockquote>
              )}
              <p className="mt-8 max-w-xl text-lg leading-relaxed text-ink/80">{s.body}</p>
              {s.status === 'historique' && <SourceList sources={s.sources} />}
            </div>
          </article>
        ))}

        <section aria-labelledby="mur" className="border-t border-white/10 py-16 md:py-24">
          <h2 id="mur" className="font-mono text-xs uppercase tracking-[0.3em] text-mist">
            Le mur des contributions
          </h2>
          <div className="mt-10 grid gap-px bg-white/10 md:grid-cols-3">
            {TEXT_STORIES.map((t) => (
              <div key={t.name} className={cn('bg-void p-8', t.name === 'Vous' && 'bg-gold/5')}>
                <StatusBadge status={t.status} />
                <p className={cn('mt-5 font-display text-3xl font-bold', t.name === 'Vous' && 'text-gold')}>{t.name}</p>
                <p className="mt-1 text-sm text-mist">{t.role}</p>
                <p className="mt-6 leading-relaxed">{t.text}</p>
                {t.status === 'historique' && <SourceList sources={t.sources} />}
              </div>
            ))}
          </div>
          <div className="mt-16 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <p className="max-w-2xl font-display text-3xl font-bold leading-tight md:text-5xl">
              Et vous, quelle trace laisserez-vous pour 2046 ?
            </p>
            <Link href="/capsule" className="inline-flex min-h-11 items-center bg-gold px-7 py-4 font-mono text-xs font-medium uppercase tracking-widest text-void hover:bg-ink">
              Écrire à l&apos;humanité de 2046
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
