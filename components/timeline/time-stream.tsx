'use client'

import Link from '@/eroom/link'
import { memo, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES, getArchive, getRoom, type Archive, type RoomSlug } from '@/lib/museum-data'
import { useProgress } from '@/lib/progress'
import { useReducedMotion } from '@/lib/motion'
import { Dialog } from '@/components/chronos/dialog'
import { Eyebrow, StatusBadge } from '@/components/chronos/primitives'
import { MissionTracker } from '@/components/chronos/trackers'
import { cn } from '@/lib/utils'
import {
  FIRST_YEAR,
  FUTURE_YEARS,
  LAST_YEAR,
  PAST_YEARS,
  PRESENT_YEAR,
  YEARS,
  countLabel,
  expositionHref,
  filterArchives,
  groupByYear,
  phaseOf,
  progressOf,
  type Phase,
  type StatusFilter,
} from './timeline-logic'

const GOLD = '#E9C77B'
const HOPE = '#50C99A'
const DECADES = [2006, 2016, 2026, 2036, 2046]

const waveTile = (color: string, dashed: boolean) =>
  `url("data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='120' height='240'><path d='M60 0 C 100 60, 100 60, 60 120 S 20 180, 60 240' fill='none' stroke='${color}' stroke-width='2' ${dashed ? "stroke-dasharray='6 8'" : ''}/><path d='M60 0 C 90 60, 90 60, 60 120 S 30 180, 60 240' fill='none' stroke='${color}' stroke-opacity='0.35' stroke-width='8' ${dashed ? "stroke-dasharray='2 12'" : ''}/></svg>`,
  )}")`

/** Motifs de la rivière, calculés une seule fois (et non à chaque rendu). */
const WAVE = { gold: waveTile(GOLD, false), hope: waveTile(HOPE, true) }

const PHASE_LABEL: Record<Phase, string> = {
  passe: '◆ Passé vérifié',
  present: '● Présent',
  futur: '◇ Futur imaginé',
}
const phaseText = (p: Phase) => (p === 'futur' ? 'text-hope' : p === 'present' ? 'text-cyan' : 'text-gold')

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'tous', label: 'Tout' },
  { value: 'historique', label: '◆ Faits historiques' },
  { value: 'fiction', label: '◇ Fiction' },
]

export function TimeStream() {
  const { restored } = useProgress()
  const reduced = useReducedMotion()
  const [themes, setThemes] = useState<RoomSlug[]>([])
  const [status, setStatus] = useState<StatusFilter>('tous')
  const [current, setCurrent] = useState(FIRST_YEAR)
  const [selected, setSelected] = useState<Archive | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const visible = useMemo(() => filterArchives(ARCHIVES, themes, status), [themes, status])
  const byYear = useMemo(() => groupByYear(visible), [visible])
  const sides = useMemo(() => {
    // Alternance gauche/droite sur la séquence d'événements affichés (bureau).
    const m = new Map<string, boolean>()
    let i = 0
    for (const list of byYear.values()) for (const a of list) m.set(a.id, i++ % 2 === 0)
    return m
  }, [byYear])
  const filtered = themes.length > 0 || status !== 'tous'
  // T15b : références stables pour que les lignes mémoïsées ne se re-rendent pas à chaque changement d'année courante.
  const restoredIds = useMemo(() => new Set(restored.map((r) => r.id)), [restored])

  useEffect(() => {
    const root = listRef.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setCurrent(Number((e.target as HTMLElement).dataset.year))
        })
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    root.querySelectorAll('[data-year]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [visible])

  const jump = (y: number) => {
    document.getElementById(`annee-${y}`)?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
  }
  const reset = () => {
    setThemes([])
    setStatus('tous')
  }

  const phase = phaseOf(current)
  const span = LAST_YEAR - FIRST_YEAR

  const renderYear = (y: number) => (
    <YearRow
      key={y}
      y={y}
      events={byYear.get(y)}
      sides={sides}
      restoredIds={restoredIds}
      active={current === y}
      onOpen={setSelected}
    />
  )

  return (
    <div className="relative">
      <MissionTracker mission="timeline" />

      <section className="mx-auto max-w-[1440px] px-4 pt-12 md:px-8 md:pt-16">
        <Eyebrow>Salle 04 · Flux temporel</Eyebrow>
        <h1 className="mt-4 max-w-4xl font-display text-5xl font-bold leading-[0.95] tracking-tight text-balance md:text-8xl">
          La rivière du <span className="text-cyan">temps</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-mist">
          {span} années, de {FIRST_YEAR} à {LAST_YEAR}, et {TOTAL_ARCHIVES} archives. Jusqu&apos;en {PRESENT_YEAR}, la rivière
          est dorée et son trait plein : ce sont des faits vérifiés. Après {PRESENT_YEAR}, elle devient verte et pointillée :
          ce sont des futurs imaginés, pas des prédictions.
        </p>
        <ul className="mt-6 flex flex-col gap-3 font-mono text-xs uppercase tracking-wider sm:flex-row sm:gap-8">
          <li className="flex items-center gap-3 text-gold">
            <svg width="48" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="48" y2="4" stroke="currentColor" strokeWidth="2" />
            </svg>
            ◆ Fait historique
          </li>
          <li className="flex items-center gap-3 text-hope">
            <svg width="48" height="8" aria-hidden="true">
              <line x1="0" y1="4" x2="48" y2="4" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" />
            </svg>
            ◇ Scénario fictif
          </li>
        </ul>
      </section>

      <section aria-labelledby="flux-filtres" className="mx-auto mt-10 max-w-[1440px] px-4 md:px-8">
        <h2 id="flux-filtres" className="sr-only">
          Filtres
        </h2>
        <div className="flex flex-col gap-4 border-y border-white/10 py-4 lg:flex-row lg:flex-wrap lg:items-start lg:gap-8">
          <fieldset className="min-w-0">
            <legend className="mb-2 font-mono text-[11px] uppercase tracking-widest text-mist">Salle</legend>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {ROOMS.map((r) => {
                const on = themes.includes(r.slug)
                return (
                  <button
                    key={r.slug}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setThemes((t) => (on ? t.filter((x) => x !== r.slug) : [...t, r.slug]))}
                    className={cn(
                      'flex min-h-11 min-w-0 items-center justify-center gap-2 border px-3 py-2 font-mono text-xs tracking-wider motion-safe:transition-colors',
                      on ? 'font-bold text-void' : 'border-white/20 text-ink hover:border-white/50',
                    )}
                    style={on ? { background: r.accent, borderColor: r.accent } : undefined}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: on ? '#080D16' : r.accent }}
                    />
                    {r.name}
                    {on && <span aria-hidden="true">✓</span>}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="mb-2 font-mono text-[11px] uppercase tracking-widest text-mist">Nature</legend>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={status === s.value}
                  onClick={() => setStatus(s.value)}
                  className={cn(
                    'min-h-11 border px-3 py-2 font-mono text-xs tracking-wider motion-safe:transition-colors',
                    status === s.value
                      ? 'border-cyan bg-cyan/10 font-bold text-cyan'
                      : 'border-white/20 text-ink hover:border-white/50',
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="flex min-w-0 flex-wrap items-center gap-3 lg:ml-auto lg:self-end">
            <p role="status" className="font-mono text-xs tracking-wider text-mist">
              {countLabel(visible.length, TOTAL_ARCHIVES)}
            </p>
            {filtered && (
              <button
                type="button"
                onClick={reset}
                className="min-h-11 border border-white/20 px-3 py-2 font-mono text-xs uppercase tracking-wider text-ink hover:border-cyan hover:text-cyan"
              >
                Réinitialiser
              </button>
            )}
          </div>
        </div>
      </section>

      <nav
        aria-label="Repères temporels"
        className="sticky top-[calc(4rem+1px)] z-30 mt-6 border-b border-white/10 bg-void/90 md:backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-8">
          <p className="min-w-0 lg:hidden">
            <span className={cn('block font-display text-2xl font-bold leading-none tabular-nums', phaseText(phase))}>
              {current}
            </span>
            <span className="mt-1 block truncate font-mono text-[11px] uppercase tracking-wider text-mist">
              {PHASE_LABEL[phase]}
            </span>
          </p>
          <p className="hidden font-mono text-[11px] uppercase tracking-wider text-mist lg:block">
            Défilez : le trait plein ◆ raconte les faits, le pointillé ◇ les scénarios fictifs
          </p>
          <div className="hidden items-center gap-1 md:flex" role="group" aria-label="Aller à une année repère">
            {DECADES.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => jump(y)}
                className={cn(
                  'min-h-11 min-w-11 border px-3 font-mono text-xs tabular-nums motion-safe:transition-colors',
                  y > PRESENT_YEAR ? 'border-dashed border-hope/50 text-hope' : 'border-gold/50 text-gold',
                  'hover:bg-white/5',
                )}
                aria-label={`Aller à ${y}`}
              >
                {y}
              </button>
            ))}
          </div>
          <label className="flex shrink-0 items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-mist md:hidden">
            <span className="sr-only min-[400px]:not-sr-only">Aller à</span>
            <select
              value={current}
              onChange={(e) => jump(Number(e.target.value))}
              className="min-h-11 border border-white/20 bg-deep px-2 text-sm text-ink"
              aria-label="Aller à l'année"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div
          aria-hidden="true"
          className={cn('absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-gold via-cyan to-hope')}
          style={{ clipPath: `inset(0 ${100 - progressOf(current) * 100}% 0 0)` }}
        />
      </nav>

      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 md:px-8 lg:grid-cols-[280px_1fr]">
        <aside
          className="pointer-events-none sticky top-[calc(8rem+1px)] z-20 hidden h-[calc(100dvh-8rem-1px)] flex-col justify-center lg:flex"
          aria-hidden="true"
        >
          <p className={cn('font-mono text-xs uppercase tracking-[0.3em]', phaseText(phase))}>{PHASE_LABEL[phase]}</p>
          <p
            className={cn(
              'font-display text-[7.5rem] font-bold leading-none tabular-nums motion-safe:transition-colors motion-safe:duration-500',
              phaseText(phase),
            )}
          >
            {current}
          </p>
          <div className="relative mt-6 h-1 w-full bg-white/10">
            <div
              className="h-full bg-gradient-to-r from-gold via-cyan to-hope motion-safe:transition-[width] motion-safe:duration-500"
              style={{ width: `${progressOf(current) * 100}%` }}
            />
            {[FIRST_YEAR, PRESENT_YEAR, LAST_YEAR].map((y) => (
              <span
                key={y}
                className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-white/40"
                style={{ left: `${progressOf(y) * 100}%` }}
              />
            ))}
          </div>
          <p className="mt-3 flex justify-between font-mono text-[11px] text-mist">
            <span>{FIRST_YEAR}</span>
            <span>{PRESENT_YEAR}</span>
            <span>{LAST_YEAR}</span>
          </p>
        </aside>

        <div ref={listRef} className="relative min-w-0 pb-16">
          {visible.length === 0 && (
            <div className="py-16 text-center">
              <p className="text-mist">Aucune archive ne correspond à ces filtres.</p>
              <button
                type="button"
                onClick={reset}
                className="mt-4 min-h-11 border border-cyan px-4 py-2 font-mono text-xs uppercase tracking-wider text-cyan hover:bg-cyan/10"
              >
                Réinitialiser les filtres
              </button>
            </div>
          )}

          <Era
            id="ere-passe"
            title={`${FIRST_YEAR} – ${PRESENT_YEAR} · Faits vérifiés`}
            mark="◆"
            future={false}
            years={PAST_YEARS}
            render={renderYear}
          />

          <div className="relative z-10 border-y border-dashed border-cyan/40 bg-void/90 px-4 py-6 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-cyan">Frontière du présent</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-mist">
              Au-delà de {PRESENT_YEAR}, la rivière change de nature : scénarios fictifs, jamais des prédictions.
            </p>
          </div>

          <Era
            id="ere-futur"
            title={`${PRESENT_YEAR + 1} – ${LAST_YEAR} · Scénarios fictifs`}
            mark="◇"
            future
            years={FUTURE_YEARS}
            render={renderYear}
          />
        </div>
      </div>

      <Dialog open={selected !== null} onClose={() => setSelected(null)} labelledBy="apercu-titre">
        {selected && <EventPreview archive={selected} onClose={() => setSelected(null)} onSelect={setSelected} />}
      </Dialog>
    </div>
  )
}

const NO_EVENTS: Archive[] = []

/** Une année de la rivière. Mémoïsée : seule la ligne qui devient (ou cesse d'être) active se re-rend au défilement. */
const YearRow = memo(function YearRow({
  y,
  events = NO_EVENTS,
  sides,
  restoredIds,
  active,
  onOpen,
}: {
  y: number
  events?: Archive[]
  sides: Map<string, boolean>
  restoredIds: Set<string>
  active: boolean
  onOpen: (a: Archive) => void
}) {
  const future = y > PRESENT_YEAR
  const present = y === PRESENT_YEAR
  if (events.length === 0 && !present) {
    const labelled = y % 10 === 0 || y === FIRST_YEAR || y === LAST_YEAR
    return (
      <li id={`annee-${y}`} data-year={y} aria-hidden="true" className="relative h-6 scroll-mt-36">
        <span
          className={cn(
            'absolute left-[30px] top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full md:left-1/2',
            future ? 'bg-hope/70' : 'bg-gold/70',
            active && 'bg-cyan',
          )}
        />
        {labelled && (
          <span className="absolute left-16 top-1/2 -translate-y-1/2 font-mono text-[11px] tabular-nums text-mist md:left-1/2 md:ml-8">
            {y}
          </span>
        )}
      </li>
    )
  }
  return (
    <li id={`annee-${y}`} data-year={y} className={cn('relative scroll-mt-36 py-5', present && 'min-h-24')}>
      <span
        aria-hidden="true"
        className={cn(
          'absolute left-[30px] top-5 z-10 flex h-8 min-w-[3.25rem] -translate-x-1/2 items-center justify-center border bg-void px-1.5 font-mono text-xs tabular-nums motion-safe:transition-colors md:left-1/2',
          present
            ? 'border-cyan text-cyan ring-4 ring-cyan/20'
            : future
              ? 'border-dashed border-hope text-hope'
              : 'border-gold text-gold',
          active && !present && 'bg-deep',
        )}
      >
        {y}
      </span>
      {present && (
        <p className="pb-4 pl-16 pt-1 font-mono text-xs uppercase tracking-widest text-cyan md:absolute md:left-1/2 md:top-5 md:ml-12 md:p-0 md:leading-8">
          ● Vous êtes ici
        </p>
      )}
      <div className={cn('space-y-4 pl-16 md:pl-0', present && events.length === 0 && 'hidden')}>
        {events.map((a) => (
          <EventCard key={a.id} archive={a} left={sides.get(a.id) ?? true} restored={restoredIds.has(a.id)} onOpen={onOpen} />
        ))}
      </div>
    </li>
  )
})

function Era({
  id,
  title,
  mark,
  future,
  years,
  render,
}: {
  id: string
  title: string
  mark: string
  future: boolean
  years: number[]
  render: (y: number) => React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[60px] md:left-1/2 md:w-[120px] md:-translate-x-1/2"
        style={{
          backgroundImage: future ? WAVE.hope : WAVE.gold,
          backgroundRepeat: 'repeat-y',
          backgroundSize: '100% 240px',
          maskImage: 'linear-gradient(to bottom, transparent, black 3%, black 97%, transparent)',
        }}
      />
      {future && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'repeating-linear-gradient(135deg, rgba(80,201,154,0.05) 0 1px, transparent 1px 16px)',
          }}
        />
      )}
      <h2
        id={id}
        className={cn(
          'relative z-10 mb-4 mt-10 ml-16 w-fit bg-void py-2 pr-4 font-display text-2xl font-bold md:mx-auto md:px-6 md:text-center md:text-3xl',
          future ? 'text-hope' : 'text-gold',
        )}
      >
        <span aria-hidden="true">{mark} </span>
        {title}
      </h2>
      <ol className="relative">{years.map(render)}</ol>
    </section>
  )
}

function EventCard({
  archive: a,
  left,
  restored,
  onOpen,
}: {
  archive: Archive
  left: boolean
  restored: boolean
  onOpen: (a: Archive) => void
}) {
  const room = getRoom(a.room)!
  const fiction = a.status === 'fiction'
  return (
    <button
      type="button"
      onClick={() => onOpen(a)}
      aria-haspopup="dialog"
      className={cn(
        'group relative block min-h-11 w-full border p-5 text-left motion-safe:transition motion-safe:hover:-translate-y-0.5 md:w-[calc(50%-4.5rem)]',
        left ? 'md:mr-auto' : 'md:ml-auto',
        fiction
          ? 'border-dashed border-hope/50 bg-deep/80 hover:border-hope'
          : 'border-gold/30 bg-void/90 hover:border-gold',
      )}
    >
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] tracking-widest" style={{ color: room.accent }}>
          {room.name} · {a.year}
        </span>
        <StatusBadge status={a.status} />
      </span>
      <span className="mt-3 block font-display text-xl font-bold leading-tight md:text-2xl">{a.title}</span>
      <span className="mt-2 line-clamp-3 block text-sm text-mist">{a.summary}</span>
      <span className="mt-3 flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-mist">
        <span>{restored ? '✓ Restaurée' : 'Fragment non restauré'}</span>
        <span className="flex items-center gap-1 text-ink group-hover:text-cyan">
          Aperçu <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </span>
      </span>
    </button>
  )
}

function EventPreview({
  archive,
  onClose,
  onSelect,
}: {
  archive: Archive
  onClose: () => void
  onSelect: (a: Archive) => void
}) {
  const room = getRoom(archive.room)!
  const { isRestored } = useProgress()
  const titleId = 'apercu-titre'
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  const relatedLabel = useId()
  const fiction = archive.status === 'fiction'

  // Le Dialog place le focus à l'ouverture ; lors d'un changement d'archive (connexion), le bouton cliqué
  // disparaît : on ramène le focus sur le titre, qui est aussi le nom du dialogue.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    headingRef.current?.focus()
  }, [archive.id])

  return (
    <div className="pointer-events-none flex min-h-dvh items-end justify-center sm:items-center sm:p-6">
      <div
        className={cn(
          'pointer-events-auto w-full max-w-lg border bg-deep p-5 sm:p-8',
          fiction ? 'border-dashed border-hope/60' : 'border-gold/40',
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <p className="pt-3 font-mono text-[11px] tracking-widest" style={{ color: room.accent }}>
            {room.name} · {archive.place}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 border border-white/20 px-3 font-mono text-xs uppercase tracking-widest text-ink hover:border-cyan hover:text-cyan"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Fermer
          </button>
        </div>
        <p className={cn('mt-2 font-display text-6xl font-bold tabular-nums', fiction ? 'text-hope' : 'text-gold')}>
          {archive.year}
        </p>
        <h2 id={titleId} ref={headingRef} tabIndex={-1} className="mt-2 font-display text-2xl font-bold outline-none">
          {archive.title}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusBadge status={archive.status} />
          <span className="font-mono text-[11px] uppercase tracking-widest text-mist">
            {isRestored(archive.id) ? '✓ Restaurée' : 'Fragment non restauré'}
          </span>
        </div>
        {fiction && (
          <p className="mt-4 border-l-2 border-hope pl-3 text-sm text-hope">
            Scénario imaginé : ce n&apos;est pas une prédiction.
          </p>
        )}
        <p className="mt-4 leading-relaxed text-mist">{archive.summary}</p>

        {archive.related.length > 0 && (
          <div className="mt-6">
            <p id={relatedLabel} className="font-mono text-[11px] uppercase tracking-widest text-gold">
              Connexions temporelles
            </p>
            <ul aria-labelledby={relatedLabel} className="mt-3 space-y-2">
              {archive.related.map((id) => {
                const r = getArchive(id)
                if (!r) return null
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onSelect(r)}
                      className="flex min-h-11 w-full items-center gap-3 border border-white/15 px-3 py-2 text-left text-sm hover:border-gold"
                    >
                      <span className={cn('font-mono text-xs tabular-nums', r.status === 'fiction' ? 'text-hope' : 'text-gold')}>
                        {r.year}
                      </span>
                      <span className="flex-1">
                        {r.title}
                        <span className="sr-only">
                          {r.status === 'fiction' ? ' (scénario fictif)' : ' (fait historique)'}
                          {r.year > archive.year ? ', plus tard' : ', plus tôt'}
                        </span>
                      </span>
                      <span aria-hidden="true">{r.year > archive.year ? '→' : '←'}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        <Link
          href={expositionHref(archive)}
          className="mt-6 flex min-h-11 items-center justify-center gap-2 bg-cyan px-5 py-3 font-mono text-xs uppercase tracking-widest text-void hover:bg-ink"
        >
          Ouvrir l&apos;exposition <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
