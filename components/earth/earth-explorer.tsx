'use client'

import Link from '@/eroom/link'
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { ARCHIVES, ROOMS, TOTAL_ARCHIVES, formatCoords, getRoom, getArchive, type Archive, type Continent, type RoomSlug } from '@/lib/museum-data'
import { Eyebrow, StatusBadge } from '@/components/chronos/primitives'
import { MissionTracker } from '@/components/chronos/trackers'
import { cn } from '@/lib/utils'
import { GLOBE_BYTES } from '@/eroom/config'
import { eroom, kb, useEroomLevel } from '@/eroom/use-eroom'
import {
  CONTINENT_ORDER,
  DEFAULT_REGION,
  REGION_NAV,
  filterArchives,
  getRegionNav,
  globeDescription,
  groupByContinent,
  lensValueText,
  markersFor,
  type ArchiveGroup,
  type RegionId,
  type RegionNav,
} from './earth-logic'
import type { EarthGlobeProps, GlobeTarget } from './earth-globe'

/**
 * Terre 2046 : coque interactive. Le texte utile (introduction, constats de TOUTES les régions rendus côté serveur,
 * liste des archives par continent, filtres) est servi dans le HTML et fonctionne sans le globe. Le globe
 * (d3-geo + world-atlas) est un module séparé chargé par `import()` quand son emplacement approche de l'écran
 * ou dès que le visiteur touche une commande du globe. L'emplacement a une taille réservée (aucun décalage).
 */

const continentSlug = (c: Continent) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const defaultNav = getRegionNav(DEFAULT_REGION)

/** Emplacement réservé du globe : même cadre que le globe, description textuelle déjà disponible. */
function GlobePlaceholder({ description, failed, onAsk }: { description: string; failed: boolean; onAsk?: () => void }) {
  return (
    <>
      <div
        role="img"
        aria-label={description}
        data-globe="pending"
        className="relative mx-auto mt-6 aspect-square w-full max-w-[640px]"
        style={{ contain: 'layout paint style' }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-[2.5%] rounded-full border border-cyan/20"
          style={{ background: 'radial-gradient(circle at 40% 35%, #163446 0%, #0D1622 70%)', boxShadow: '0 0 40px rgba(84,230,231,0.12)' }}
        />
        <p className="absolute inset-0 flex items-center justify-center px-8 text-center font-mono text-[11px] uppercase tracking-widest text-mist">
          {failed
            ? 'Globe indisponible : utilisez la liste des archives'
            : onAsk
              ? 'Globe non chargé (sobriété EROOM) : la liste des archives reste complète'
              : 'Globe en chargement…'}
        </p>
      </div>
      {onAsk && !failed ? (
        <div className="mx-auto mt-3 flex min-h-11 max-w-[640px] justify-center">
          <button
            type="button"
            onClick={onAsk}
            className="min-h-11 border border-hope/60 px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-hope hover:bg-hope hover:text-void"
          >
            Afficher le globe (≈ {kb(GLOBE_BYTES)})
          </button>
        </div>
      ) : (
        <div className="mx-auto mt-3 min-h-11 max-w-[640px]" aria-hidden="true" />
      )}
    </>
  )
}

const ArchiveGroups = memo(function ArchiveGroups({
  groups,
  open,
  onToggle,
}: {
  groups: ArchiveGroup[]
  open: Continent | null
  onToggle: (c: Continent) => void
}) {
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2 md:gap-8 xl:grid-cols-3">
      {groups.map((g) => {
        const slug = continentSlug(g.continent)
        const isOpen = open === g.continent
        const panelId = `liste-${slug}`
        const title = `${g.continent} · ${g.archives.length}`
        return (
          <div key={g.continent}>
            {/* Mobile : un continent à la fois (bouton, aria-expanded). Bureau : tout est déplié, sans bouton. */}
            <h3 id={`continent-${slug}`} className="scroll-mt-24 font-mono text-xs uppercase tracking-widest text-cyan">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => onToggle(g.continent)}
                className="flex min-h-11 w-full items-center justify-between gap-3 border border-white/15 px-3 text-left uppercase tracking-widest md:hidden"
              >
                <span>{title}</span>
                <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform', isOpen && 'rotate-180')} aria-hidden="true" />
              </button>
              <span className="hidden md:inline">{title}</span>
            </h3>
            <div id={panelId} className={cn(!isOpen && 'max-md:hidden')}>
              {g.archives.length === 0 ? (
                <p className="mt-3 text-sm text-mist">Aucune archive dans cette région avec ces filtres.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {g.archives.map((a) => (
                    <li key={a.id}>
                      <Link
                        href={`/exposition/${a.id}`}
                        className={cn(
                          'flex min-h-11 flex-col gap-1 border p-3 hover:bg-deep',
                          a.status === 'historique' ? 'border-gold/40' : 'border-dashed border-hope/70',
                        )}
                      >
                        <span className={cn('font-mono text-[11px] uppercase tracking-wider tabular-nums', a.status === 'historique' ? 'text-gold' : 'text-hope')}>
                          {a.year} · {a.status === 'historique' ? '◆ Fait historique' : '◇ Scénario fictif'}
                        </span>
                        <span className="font-display text-base font-bold leading-snug">{a.title}</span>
                        <span className="text-xs text-mist">
                          {getRoom(a.room)!.name} · {a.place}, {a.country}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-mist">{formatCoords(a.lat, a.lon)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
})

const SelectedArchive = memo(function SelectedArchive({ archive }: { archive: Archive }) {
  const room = getRoom(archive.room)!
  return (
    <div className="border border-white/10 bg-deep p-5" aria-live="polite">
      <p className="font-mono text-[11px] tracking-widest" style={{ color: room.accent }}>
        {room.name} · {archive.place}, {archive.country}
      </p>
      <p className="mt-1 font-mono text-[11px] tabular-nums text-mist">{formatCoords(archive.lat, archive.lon)}</p>
      <p className={cn('mt-3 font-display text-4xl font-bold', archive.status === 'fiction' ? 'text-hope' : 'text-gold')}>{archive.year}</p>
      <p className="mt-1 font-display text-xl font-bold">{archive.title}</p>
      <StatusBadge status={archive.status} className="mt-3" />
      <p className="mt-3 text-sm leading-relaxed text-mist">{archive.summary}</p>
      <Link
        href={`/exposition/${archive.id}`}
        className="mt-4 inline-flex min-h-11 items-center gap-2 font-mono text-xs uppercase tracking-widest text-cyan underline underline-offset-4 hover:text-ink"
      >
        Ouvrir l&apos;exposition <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  )
})

export function EarthExplorer({ regionPanels }: { regionPanels: Record<RegionId, ReactNode> }) {
  const uid = useId()
  const [regionId, setRegionId] = useState<RegionId>(DEFAULT_REGION)
  const [target, setTarget] = useState<GlobeTarget>({ rot: defaultNav.rot, n: 0 })
  const [theme, setTheme] = useState<RoomSlug | 'all'>('all')
  const [maxYear, setMaxYear] = useState(2046)
  const [lens, setLens] = useState(50)
  const [selectedId, setSelectedId] = useState<string | null>('hydrogene-nouakchott')
  const [openContinent, setOpenContinent] = useState<Continent | null>(defaultNav.continent)
  const [announce, setAnnounce] = useState('')
  const [Globe, setGlobe] = useState<ComponentType<EarthGlobeProps> | null>(null)
  const [globeFailed, setGlobeFailed] = useState(false)
  const slotRef = useRef<HTMLDivElement>(null)
  const armed = useRef(false)
  // EROOM : chargement automatique au niveau 0, ou au niveau 1 si le globe tient dans le budget ; sinon à la demande.
  const level = useEroomLevel()
  const [globeAsk, setGlobeAsk] = useState(false)
  const autoGlobe = useRef(false)

  const region = getRegionNav(regionId)
  const selected = selectedId ? (getArchive(selectedId) ?? null) : null

  const filtered = useMemo(() => filterArchives(ARCHIVES, { room: theme, maxYear }), [theme, maxYear])
  const markers = useMemo(() => markersFor(filtered), [filtered])
  const groups = useMemo(() => groupByContinent(filtered), [filtered])
  const description = useMemo(() => globeDescription(filtered), [filtered])

  /** Charge le module du globe (une seule fois). */
  const loadGlobe = useCallback(() => {
    if (armed.current) return
    armed.current = true
    setGlobeAsk(false)
    const release = eroom()?.hold(GLOBE_BYTES) ?? (() => {})
    import('./earth-globe').then(
      (m) => {
        release()
        setGlobe(() => m.default)
      },
      () => {
        release()
        setGlobeFailed(true)
      },
    )
  }, [])
  /** Préchargement au survol / focus d'une commande : seulement si le chargement automatique est permis. */
  const warmGlobe = useCallback(() => {
    if (autoGlobe.current) loadGlobe()
  }, [loadGlobe])

  // Chargement différé : quand l'emplacement approche de l'écran (marge 300 px), sinon à la première interaction.
  useEffect(() => {
    if (level === null) return
    autoGlobe.current = level === 0 || (level === 1 && (eroom()?.remaining() ?? Infinity) >= GLOBE_BYTES)
    if (!autoGlobe.current) {
      if (!armed.current) setGlobeAsk(true)
      return
    }
    const el = slotRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      loadGlobe()
      return
    }
    let idle: number | undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        // Après l'hydratation : le texte et les commandes passent avant le globe (inactivité, 1,5 s au plus).
        idle = window.requestIdleCallback ? window.requestIdleCallback(loadGlobe, { timeout: 1500 }) : window.setTimeout(loadGlobe, 300)
      },
      { rootMargin: '300px 0px' },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      if (idle !== undefined) (window.cancelIdleCallback ?? window.clearTimeout)(idle)
    }
  }, [loadGlobe, level])

  const selectRegion = useCallback((v: RegionNav, opts?: { hash?: boolean }) => {
    setRegionId(v.id)
    setTarget((t) => ({ rot: v.rot, n: t.n + 1 }))
    setOpenContinent(v.continent)
    if (opts?.hash !== false) history.replaceState(history.state, '', `#region-${v.id}`)
  }, [])

  const toggleContinent = useCallback(
    (c: Continent) => {
      const next = openContinent === c ? null : c
      setOpenContinent(next)
      setAnnounce(`${c} : liste ${next ? 'dépliée' : 'repliée'}`)
      history.replaceState(history.state, '', `#continent-${continentSlug(c)}`)
    },
    [openContinent],
  )

  const onSelect = useCallback((id: string) => setSelectedId(id), [])

  // Lien direct : #region-afrique (lentille) ou #continent-asie (liste). Lu au montage et à chaque hashchange.
  useEffect(() => {
    const apply = (initial: boolean) => {
      const h = decodeURIComponent(window.location.hash.slice(1))
      if (h.startsWith('region-')) {
        const v = REGION_NAV.find((r) => r.id === h.slice(7))
        if (v) {
          selectRegion(v, { hash: false })
          if (initial) document.getElementById('lentille')?.scrollIntoView({ block: 'start' })
        }
      } else if (h.startsWith('continent-')) {
        const c = CONTINENT_ORDER.find((x) => continentSlug(x) === h.slice(10))
        if (c) setOpenContinent(c)
      }
    }
    const t = window.setTimeout(() => apply(true), 0)
    const onHash = () => apply(false)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('hashchange', onHash)
    }
  }, [selectRegion])

  const sliderId = `${uid}-lens`

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-24 md:px-8">
      {/* Sans JavaScript : rien n'est caché (toutes les régions et tous les continents sont dépliés). */}
      <noscript>
        <style>{'[id^="panneau-"]{display:block!important}.max-md\\:hidden{display:block!important}.noscript-region{display:block!important}#liste-archives h3 button{display:none!important}#liste-archives h3 span.hidden{display:inline!important}'}</style>
      </noscript>
      <MissionTracker mission="earth" />
      <section className="pt-12 md:pt-16">
        <Eyebrow>Salle 07 · Cartographie temporelle</Eyebrow>
        <h1 className="mt-4 font-display text-5xl font-bold leading-[0.95] tracking-tight md:text-8xl">
          Terre <span className="text-cyan">2046</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-mist">
          Faites tourner le globe, filtrez les archives et faites glisser la Lentille temporelle pour comparer des faits
          datés d’aujourd’hui avec des futurs imaginés en 2046. Les premiers sont sourcés ; les seconds sont des scénarios
          fictifs, jamais des prévisions.
        </p>
        <a
          href="#liste-archives"
          className="mt-4 inline-flex min-h-11 items-center font-mono text-xs uppercase tracking-widest text-cyan underline underline-offset-4 hover:text-ink"
        >
          Aller à la liste des archives (sans carte)
        </a>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-mist" aria-label="Légende">
          <li>
            <span className="text-gold" aria-hidden="true">◆ </span>Fait sourcé · trait plein
          </li>
          <li>
            <span className="text-hope" aria-hidden="true">◇ </span>Scénario fictif · trait pointillé
          </li>
        </ul>
      </section>

      <section className="mt-10 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Centrer le globe sur une région">
            {REGION_NAV.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={regionId === v.id}
                onPointerEnter={warmGlobe}
                onFocus={warmGlobe}
                onClick={() => selectRegion(v)}
                className={cn(
                  'min-h-11 border px-4 py-2 font-mono text-[11px] uppercase tracking-wider',
                  regionId === v.id ? 'border-cyan bg-cyan text-void' : 'border-white/15 text-mist hover:text-ink',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>

          <div ref={slotRef}>
            {Globe ? (
              <Globe target={target} lens={lens} markers={markers} selectedId={selectedId} onSelect={onSelect} description={description} />
            ) : (
              <GlobePlaceholder description={description} failed={globeFailed} onAsk={globeAsk ? loadGlobe : undefined} />
            )}
          </div>

          <div className="mx-auto mt-4 max-w-[640px]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 font-mono text-[11px] uppercase tracking-widest text-mist">
              <label htmlFor={sliderId}>Lentille temporelle : 2026 vers 2046</label>
              <span className="text-cyan" aria-hidden="true">
                {lens} % en 2046 · {100 - lens} % en 2026
              </span>
            </div>
            <input
              id={sliderId}
              type="range"
              min={0}
              max={100}
              step={5}
              value={lens}
              aria-valuetext={lensValueText(lens)}
              onChange={(e) => setLens(Number(e.target.value))}
              onFocus={warmGlobe}
              onPointerDown={warmGlobe}
              className="mt-1 block h-11 w-full accent-[#54E6E7]"
            />
            <div className="flex justify-between font-mono text-[11px] uppercase tracking-widest text-mist" aria-hidden="true">
              <span>2026 · réel</span>
              <span>2046 · imaginé</span>
            </div>
          </div>

          <section id="lentille" className="mt-10 scroll-mt-24" aria-labelledby={`${uid}-lens-title`}>
            <h2 id={`${uid}-lens-title`} className="font-mono text-[11px] uppercase tracking-widest text-cyan">
              Lentille · {region.label}
            </h2>
            <p className="sr-only" role="status">
              Constats affichés pour : {region.label}
            </p>
            {/* Constats de toutes les régions : rendus côté serveur ; une seule région visible à la fois. */}
            {REGION_NAV.map((v) => (
              <div key={v.id} id={`panneau-${v.id}`} className={cn(v.id !== regionId && 'hidden')}>
                {regionPanels[v.id]}
              </div>
            ))}
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <div className="border border-white/10 bg-void/80 p-5">
            <h2 className="font-mono text-[11px] uppercase tracking-widest text-mist">Filtres</h2>
            <label className="mt-4 block text-sm">
              Thème
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as RoomSlug | 'all')}
                className="mt-1 block h-11 w-full border border-white/15 bg-deep px-3"
              >
                <option value="all">Toutes les salles</option>
                {ROOMS.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.name} — {r.domain}
                  </option>
                ))}
              </select>
            </label>
            <label className="mt-4 block text-sm">
              Jusqu&apos;à l&apos;année <span className="font-mono text-cyan">{maxYear}</span>
              <input
                type="range"
                min={2006}
                max={2046}
                value={maxYear}
                onChange={(e) => setMaxYear(Number(e.target.value))}
                className="mt-1 block h-11 w-full accent-[#E9C77B]"
              />
            </label>
            <p className="mt-3 font-mono text-[11px] text-mist" role="status">
              {filtered.length} archives sur {TOTAL_ARCHIVES}
            </p>
          </div>

          {selected && <SelectedArchive archive={selected} />}
        </aside>
      </section>

      <section id="liste-archives" className="mt-16 scroll-mt-24" aria-labelledby={`${uid}-list-title`}>
        <h2 id={`${uid}-list-title`} className="font-display text-3xl font-bold md:text-4xl">
          Liste des archives
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-mist">
          Équivalent du globe, navigable au clavier : mêmes archives, mêmes filtres, classées par continent, avec un lien vers
          chaque exposition. ◆ fait historique · ◇ scénario fictif.<span className="md:hidden"> Un continent à la fois : touchez un continent pour déplier ou replier sa liste.</span>
        </p>
        <p className="sr-only" role="status">
          {announce}
        </p>
        <ArchiveGroups groups={groups} open={openContinent} onToggle={toggleContinent} />
      </section>
    </div>
  )
}
