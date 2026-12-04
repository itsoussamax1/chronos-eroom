'use client'

import Link from '@/eroom/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react'
import { PortalCanvas, type Frame } from './portal-canvas'
import {
  AnomalyScene,
  AwakenScene,
  CONTROL_CLASS,
  Coordinates,
  EarthStage,
  FutureScene,
  MissionPanel,
  ReturningScreen,
  SKIP_CLASS,
  StaticIntro,
  TransmissionLines,
  WarpScene,
  markIntroDone,
  readEntry,
} from './intro-panels'
import { TITLES, TRANSMISSION } from './narrative'
import {
  AUTO_TOTAL_MS,
  GATE_MS,
  STEP_COUNT,
  TICK_MS,
  linesAt,
  sceneAt,
  sceneProgress,
  stepNumber,
  yearAt,
  type Scene,
} from './timeline'
import { useReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useEroomLevel } from '@/eroom/use-eroom'

const KEYFRAMES = `
@keyframes intro-letter{from{opacity:0;transform:translateY(.4em);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}
@keyframes intro-zoom{from{transform:scale(1.22)}to{transform:scale(1)}}
@keyframes intro-year{0%{transform:scale(.72);opacity:.95}78%{opacity:.95}100%{transform:scale(1.45);opacity:0}}
@keyframes intro-veil{from{opacity:1}to{opacity:0}}
@keyframes intro-warm{0%{opacity:0}35%{opacity:1}100%{opacity:0}}
@keyframes intro-sun{0%{opacity:0;transform:scale(.25)}45%{opacity:1}100%{opacity:.75;transform:scale(1.1)}}
@keyframes intro-streak{0%{opacity:0;transform:scaleX(0)}40%{opacity:.8}100%{opacity:.25;transform:scaleX(1)}}
@keyframes intro-hide{to{opacity:0}}
@keyframes intro-tint{0%{opacity:0}18%{opacity:.2}100%{opacity:.06}}
@keyframes intro-jitter{0%{transform:translate(0)}20%{transform:translate(-.025em,.01em)}40%{transform:translate(.02em,-.01em)}60%{transform:translate(-.012em,0)}80%{transform:translate(.018em,.008em)}100%{transform:none}}
@keyframes intro-leave{from{opacity:0}to{opacity:1}}
`

const noopSubscribe = () => () => {}

export function IntroExperience() {
  // Faux côté serveur / vrai après hydratation : évite tout écart de balisage avec le contenu dépendant du navigateur.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false)
  const reduced = useReducedMotion()
  // EROOM : à partir du niveau 3, la séquence animée laisse place à la version texte (même récit, sans canevas).
  const sober = (useEroomLevel() ?? 0) >= 3
  const [entry] = useState(readEntry)
  const [returning, setReturning] = useState(entry.seen && !entry.replay)
  const [textMode, setTextMode] = useState(false)
  const [run, setRun] = useState(0)

  if (!hydrated) {
    return (
      <main className="relative h-dvh w-full overflow-hidden bg-void text-ink">
        <h1 className="sr-only">CHRONOS 2046 — Introduction temporelle</h1>
        <div className="absolute right-4 top-4 md:right-8">
          <Link href="/musee" className={SKIP_CLASS}>
            Passer l&apos;introduction
          </Link>
        </div>
      </main>
    )
  }

  const replay = () => {
    setReturning(false)
    setTextMode(false)
    setRun((r) => r + 1)
  }

  if (returning) return <ReturningScreen onReplay={replay} />
  if (reduced || sober) return <StaticIntro />
  if (textMode) return <StaticIntro onReplay={replay} />
  return <Sequence key={run} onReplay={replay} onText={() => setTextMode(true)} />
}

function Sequence({ onReplay, onText }: { onReplay: () => void; onText: () => void }) {
  const [t, setT] = useState(0)
  const [paused, setPaused] = useState(false)
  const [activated, setActivated] = useState(false)
  const [skipped, setSkipped] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const router = useRouter()
  // Horloge de la séquence côté mutable : le canevas la lit à chaque image (60 i/s) sans repasser par React (16 i/s).
  const tRef = useRef(0)
  const clockRef = useRef({ at: 0, running: false, activated: false, skipped: false })
  const mainRef = useRef<HTMLElement>(null)
  const activateRef = useRef<HTMLButtonElement>(null)
  const lastScene = useRef<Scene>('awaken')

  const scene: Scene = skipped ? 'mission' : sceneAt(t, activated)
  const running = !paused && scene !== 'mission'
  const lines = linesAt(t)
  const canActivate = scene === 'transmission' && lines >= TRANSMISSION.length

  // Horloge unique de la séquence. Gelée en pause, hors onglet visible et tant que le portail attend le visiteur.
  useEffect(() => {
    const clock = clockRef.current
    clock.activated = activated
    clock.skipped = skipped
    clock.running = running
    if (!running) return
    let last = performance.now()
    clock.at = last
    const id = setInterval(() => {
      const now = performance.now()
      const dt = Math.min(now - last, 120)
      last = now
      clock.at = now
      if (document.hidden) return
      tRef.current = Math.min(tRef.current + dt, activated ? AUTO_TOTAL_MS : GATE_MS)
      setT(tRef.current)
    }, TICK_MS)
    return () => {
      clearInterval(id)
      clock.running = false
    }
  }, [running, activated, skipped])

  // Image courante pour le canevas : l'horloge est prolongée entre deux pas de 60 ms pour une animation fluide.
  const getFrame = useCallback((): Frame => {
    const c = clockRef.current
    let t = tRef.current
    if (c.running && !document.hidden) t += Math.min(performance.now() - c.at, TICK_MS * 1.5)
    t = Math.min(t, c.activated ? AUTO_TOTAL_MS : GATE_MS)
    return { t, scene: c.skipped ? 'mission' : sceneAt(t, c.activated) }
  }, [])

  // Échap : passage immédiat.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSkipped(true)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Arrivée : mission « intro » (seule écriture dans la progression) et mémorisation du passage.
  useEffect(() => {
    if (scene === 'mission') markIntroDone()
  }, [scene])

  // Focus à chaque étape : titre de la scène, sauf si le visiteur est sur la barre de contrôles.
  useEffect(() => {
    if (lastScene.current === scene) return
    lastScene.current = scene
    // À l'arrivée les contrôles disparaissent : le focus doit alors aller au titre de la mission.
    if (scene !== 'mission' && document.activeElement?.closest('[data-intro-controls]')) return
    mainRef.current?.querySelector<HTMLElement>('[data-intro-heading]')?.focus({ preventScroll: true })
  }, [scene])

  // Quand le portail est prêt, le bouton d'activation reçoit le focus si le visiteur n'est pas ailleurs.
  useEffect(() => {
    if (!canActivate) return
    const a = document.activeElement
    if (a === document.body || a?.hasAttribute('data-intro-heading')) activateRef.current?.focus({ preventScroll: true })
  }, [canActivate])

  const activate = () => {
    tRef.current = Math.max(tRef.current, GATE_MS)
    setActivated(true)
    setT(tRef.current)
  }

  // Transition douce vers le hall : voile de lumière verte (le musée), puis navigation. Clic modifié = comportement natif.
  const enter = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (leaving) return
    setLeaving(true)
    window.setTimeout(() => router.push('/musee'), 420)
  }

  const year = yearAt(t, scene)
  const showEarth = scene === 'transmission' || scene === 'warp' || scene === 'future' || scene === 'anomaly'
  const earthVisible = scene === 'future' || scene === 'anomaly'

  return (
    <main
      ref={mainRef}
      className={cn(
        'relative h-dvh w-full overflow-hidden bg-void text-ink [&_[data-intro-heading]]:outline-none',
        paused && '[&_*]:[animation-play-state:paused]!',
      )}
    >
      <style>{KEYFRAMES}</style>
      <h1 className="sr-only">CHRONOS 2046 — Introduction temporelle</h1>
      <p role="status" className="sr-only">
        {`Étape ${stepNumber(scene)} sur ${STEP_COUNT} : ${TITLES[scene]}`}
      </p>

      {showEarth && (
        <div
          className={cn('absolute inset-0 z-[5] overflow-hidden', earthVisible ? 'visible' : 'invisible')}
          aria-hidden={scene !== 'future'}
        >
          <EarthStage scene={scene} />
        </div>
      )}

      <PortalCanvas getFrame={getFrame} paused={paused} scene={scene} />

      {leaving && (
        <div
          className="pointer-events-none absolute inset-0 z-40"
          style={{
            background: 'radial-gradient(circle at 50% 55%, rgba(80,201,154,0.26), #080D16 72%)',
            animation: 'intro-leave 0.42s ease-in both',
          }}
          aria-hidden="true"
        />
      )}

      <div className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-4 md:px-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-mist" aria-hidden="true">
          Séquence {stepNumber(scene)}/{STEP_COUNT}
        </p>
        <div className="flex flex-wrap gap-2" data-intro-controls>
          {scene !== 'mission' && (
            <>
              <button type="button" onClick={() => setSkipped(true)} className={SKIP_CLASS} aria-label="Passer l'introduction">
                <span className="sm:hidden" aria-hidden="true">Passer</span>
                <span className="hidden sm:inline" aria-hidden="true">Passer l&apos;introduction</span>
              </button>
              <button type="button" onClick={() => setPaused((p) => !p)} className={CONTROL_CLASS}>
                {paused ? 'Reprendre' : 'Pause'}
              </button>
              <button type="button" onClick={onText} className={CONTROL_CLASS}>
                Version texte
              </button>
            </>
          )}
        </div>
      </div>

      {scene === 'awaken' && <AwakenScene />}

      {scene === 'transmission' && (
        <section className="absolute inset-0 z-10 flex items-center justify-center px-4">
          <div className="w-full max-w-2xl border border-cyan/30 bg-void/85 animate-enter">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan/20 px-4 py-2 font-mono text-[11px] uppercase tracking-widest">
              <h2 data-intro-heading tabIndex={-1} className="flex items-center gap-2 font-mono text-[11px] font-normal uppercase tracking-widest text-cyan">
                <span className="h-2 w-2 rounded-full bg-cyan animate-pulse-soft" aria-hidden="true" />
                Transmission · 2046
              </h2>
              <Coordinates t={t} />
            </div>
            <div className="min-h-56 space-y-3 p-5 font-mono text-sm leading-relaxed md:p-8 md:text-base">
              <TransmissionLines lines={lines} />
            </div>
            <div className="flex flex-col items-start gap-3 border-t border-cyan/20 p-5 md:flex-row md:items-center md:justify-between md:p-8">
              <p className="text-sm text-mist">Destination : 2046 · Durée estimée : 20 ans</p>
              <button
                ref={activateRef}
                type="button"
                onClick={activate}
                disabled={!canActivate}
                className={cn(
                  'bg-cyan px-6 py-3 font-display text-sm font-bold uppercase tracking-[0.2em] text-void transition disabled:opacity-30',
                  canActivate && 'animate-pulse-soft shadow-[0_0_32px_rgba(84,230,231,0.45)]',
                )}
              >
                Activer le portail
              </button>
            </div>
          </div>
        </section>
      )}

      {scene === 'warp' && <WarpScene year={year} progress={sceneProgress(t, 'warp')} />}
      {scene === 'future' && <FutureScene />}
      {scene === 'anomaly' && <AnomalyScene year={year} />}

      {scene === 'mission' && (
        <section className="absolute inset-0 z-10 overflow-y-auto">
          <MissionPanel onReplay={onReplay} onEnter={enter} />
        </section>
      )}
    </main>
  )
}
