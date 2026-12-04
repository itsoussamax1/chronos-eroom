'use client'

import Link from '@/eroom/link'
import { useRef, useState, useSyncExternalStore } from 'react'
import { ARCHIVES, ROOMS, getArchive, getRoom } from '@/lib/museum-data'
import { demoActions, progressActions, useDemoMode, useProgress, type MissionId } from '@/lib/progress'
import { ChronosMark, Eyebrow } from '@/components/chronos/primitives'
import { Dialog } from '@/components/chronos/dialog'
import { DemoBanner } from '@/components/passport/demo-banner'
import { MISSION_IDS } from '@/lib/progress-core'
import { cn } from '@/lib/utils'

// Clés réellement utilisées par lib/progress.ts (affichées pour que le visiteur sache où sont ses données).
const PROGRESS_KEY = 'chronos-2046:progress:v1'
const LEGACY_PROGRESS_KEY = 'chronos-2046-progress'
const DEMO_KEY = 'chronos-2046:demo:v1'

const MISSIONS: { id: MissionId; title: string; text: string; href: string }[] = [
  { id: 'intro', title: 'Premier saut', text: 'Traverser le portail vers 2046', href: '/' },
  { id: 'timeline', title: 'Navigateur du flux', text: 'Remonter la rivière du temps', href: '/flux' },
  { id: 'lab', title: 'Architecte des futurs', text: 'Simuler un futur au Future Lab', href: '/labo' },
  { id: 'earth', title: 'Cartographe', text: 'Explorer la Terre de 2046', href: '/terre' },
  { id: 'humans', title: 'Gardien des visages', text: 'Visiter les archives humaines', href: '/archives-humaines' },
  { id: 'capsule', title: 'Messager', text: 'Envoyer une capsule à 2046', href: '/capsule' },
]

let storageProbe: boolean | undefined
/** Le stockage local est-il utilisable en écriture ? (navigation privée, quota, stockage bloqué). Résultat mis en cache. */
function probeStorage() {
  if (storageProbe === undefined) {
    try {
      const k = 'chronos-2046:probe'
      window.localStorage.setItem(k, '1')
      window.localStorage.removeItem(k)
      storageProbe = true
    } catch {
      storageProbe = false
    }
  }
  return storageProbe
}
const noopSubscribe = () => () => {}
const useStorageAvailable = () => useSyncExternalStore(noopSubscribe, probeStorage, () => true)

export function MuseumPassport() {
  const real = useProgress()
  const demo = useDemoMode()
  const storageOk = useStorageAvailable()
  const [confirmReset, setConfirmReset] = useState(false)
  const cancelRef = useRef<HTMLButtonElement>(null)

  // Mode démonstration : actif tant que l'état de session contient des archives restaurées.
  // L'état affiché est alors celui de la démonstration ; la progression réelle n'est jamais modifiée.
  const demoActive = demo.restoredCount > 0
  const { restored, restoredCount, total, remaining, visitedRooms, missions, capsule, percent, isRestored } = demoActive ? demo : real
  const recent = [...restored].reverse().slice(0, 4)
  const exploration = Math.round(
    ((total > 0 ? restoredCount / total : 0) * 0.6 +
      (visitedRooms.length / ROOMS.length) * 0.2 +
      (missions.length / MISSION_IDS.length) * 0.2) *
      100,
  )

  const doReset = () => {
    progressActions.reset()
    try {
      window.localStorage.removeItem(LEGACY_PROGRESS_KEY) // ancien schéma v0, lu pour migration : effacé aussi
    } catch {}
    setConfirmReset(false)
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-24 md:px-8">
      {demoActive && <DemoBanner className="mt-6" />}
      <section className="grid gap-8 pt-12 md:grid-cols-[1fr_auto] md:items-end md:pt-16">
        <div>
          <Eyebrow>Salle 10 · Document de voyage temporel</Eyebrow>
          <h1 className="mt-4 font-display text-5xl font-bold leading-[0.95] tracking-tight md:text-8xl">
            Passeport <span className="text-gold">temporel</span>
          </h1>
          <p className="mt-6 max-w-xl text-mist">
            Aucun compte requis : votre progression est conservée sur cet appareil, dans ce navigateur.
          </p>
        </div>
        <div className="text-left md:text-right">
          <p className="font-mono text-[11px] uppercase tracking-widest text-mist">Exploration globale</p>
          <p className="font-display text-7xl font-bold tabular-nums text-cyan">{exploration}%</p>
        </div>
      </section>

      <section className="mt-12 grid gap-px border border-gold/30 bg-gold/20 lg:grid-cols-[1fr_1.4fr]">
        <div className="relative overflow-hidden bg-deep p-5 sm:p-8">
          <div className="absolute inset-0 opacity-[0.04] [background:repeating-linear-gradient(45deg,#E9C77B_0_1px,transparent_1px_12px)]" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <ChronosMark className="h-10 w-10 shrink-0 text-gold" />
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-gold">République du Temps</p>
            </div>
            <dl className="mt-10 grid grid-cols-2 gap-6 font-mono text-sm">
              <div>
                <dt className="text-[10px] uppercase tracking-widest text-mist">Titulaire</dt>
                <dd className="mt-1 break-words">{demoActive ? 'Démonstration' : (capsule?.signature ?? 'Explorateur·rice 2026')}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-widest text-mist">Statut</dt>
                <dd className="mt-1 text-cyan">{percent === 100 ? 'Restaurateur·rice' : 'En mission'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-widest text-mist">Archives</dt>
                <dd className="mt-1">
                  {restoredCount}/{total}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-widest text-mist">Salles</dt>
                <dd className="mt-1">
                  {visitedRooms.length}/{ROOMS.length}
                </dd>
              </div>
            </dl>
            <p className="mt-10 break-all font-mono text-[11px] tracking-[0.2em] text-mist/70" aria-hidden="true">
              {'P<CHR<<2026<<2046<<'}
              {String(restoredCount).padStart(2, '0')}
              {'<<MEMOIRE<<HUMANITE<<<<<<'}
            </p>
          </div>
        </div>

        <div className="bg-void p-5 sm:p-8">
          <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-mist">Fragments de mémoire</h2>
          <ul className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3" aria-label={`${restoredCount} fragments restaurés sur ${total}`}>
            {ARCHIVES.map((a) => {
              const on = isRestored(a.id)
              const room = getRoom(a.room)!
              return (
                <li key={a.id}>
                  <Link
                    href={`/exposition/${a.id}`}
                    title={a.title}
                    className="group block aspect-square"
                    aria-label={`${a.title} — ${on ? 'restaurée' : 'non restaurée'}`}
                  >
                    <svg viewBox="0 0 40 40" className="h-full w-full transition group-hover:scale-110">
                      <polygon
                        points="20,2 36,14 30,36 10,36 4,14"
                        fill={on ? room.accent : 'transparent'}
                        fillOpacity={on ? 0.85 : 0}
                        stroke={on ? room.accent : '#94A3B8'}
                        strokeOpacity={on ? 1 : 0.3}
                        strokeDasharray={on ? undefined : '2 3'}
                        style={on ? { filter: `drop-shadow(0 0 6px ${room.accent})` } : undefined}
                      />
                    </svg>
                  </Link>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 font-mono text-[11px] text-mist">
            Plein = restauré · Pointillé = fragment perdu ·{' '}
            {remaining === 0 ? 'toutes les archives sont restaurées' : `${remaining} à restaurer`}
          </p>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-mist">Tampons des salles</h2>
        <ul className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
          {ROOMS.map((r, i) => {
            const v = visitedRooms.includes(r.slug)
            return (
              <li key={r.slug}>
                <Link href={`/salles/${r.slug}`} className="group flex flex-col items-center text-center">
                  <span
                    className={cn('flex aspect-square w-full max-w-36 items-center justify-center rounded-full border-2 transition', v ? '' : 'border-dashed')}
                    style={{ borderColor: v ? r.accent : 'rgba(148,163,184,0.45)', transform: `rotate(${(i % 3) * 7 - 7}deg)` }}
                  >
                    <span className="flex flex-col items-center">
                      <span className="font-display text-xl font-bold" style={{ color: v ? r.accent : '#94A3B8' }}>
                        {r.name}
                      </span>
                      <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-mist">{v ? 'Visitée' : 'À visiter'}</span>
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="mt-16 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-mist">Missions</h2>
          <ul className="mt-6 grid gap-px bg-white/10 sm:grid-cols-2">
            {MISSIONS.map((m) => {
              const done = missions.includes(m.id)
              return (
                <li key={m.id} className="bg-void">
                  <Link href={m.href} className="flex h-full min-h-11 items-start gap-4 p-5 hover:bg-deep">
                    <span className={cn('mt-1 h-3 w-3 shrink-0 rotate-45', done ? 'bg-hope' : 'border border-mist/50')} aria-hidden="true" />
                    <span>
                      <span className={cn('block font-display text-lg font-bold', done ? 'text-hope' : '')}>{m.title}</span>
                      <span className="text-sm text-mist">
                        {m.text} · {done ? 'accomplie' : 'à accomplir'}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
        <div>
          <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-mist">Mémoires récemment restaurées</h2>
          {recent.length === 0 ? (
            <p className="mt-6 text-mist">
              Aucune archive restaurée pour l&apos;instant.{' '}
              <Link href="/musee" className="inline-block py-2 text-cyan underline underline-offset-4">Retourner au hall</Link>
            </p>
          ) : (
            <ol className="mt-6 space-y-4">
              {recent.map((r) => {
                const a = getArchive(r.id)!
                return (
                  <li key={r.id} className="border-b border-white/10 pb-4">
                    <Link href={`/exposition/${a.id}`} className="group flex min-h-11 items-baseline gap-4">
                      <span className={cn('font-mono text-sm', a.status === 'fiction' ? 'text-hope' : 'text-gold')}>{a.year}</span>
                      <span className="flex-1 group-hover:text-cyan">{a.title}</span>
                      <time className="font-mono text-[11px] text-mist" dateTime={r.at}>
                        {new Date(r.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </time>
                    </Link>
                  </li>
                )
              })}
            </ol>
          )}
          {percent === 100 && (
            <div className="mt-10">
              <Link href="/final" className="inline-flex min-h-11 items-center bg-hope px-5 py-3 font-mono text-xs uppercase tracking-widest text-void">
                Ouvrir l&apos;épilogue
              </Link>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="stockage" className="mt-16 grid gap-8 border-t border-white/10 pt-12 lg:grid-cols-2">
        <div>
          <h2 id="stockage" className="font-mono text-xs uppercase tracking-[0.25em] text-mist">
            Vos données sur cet appareil
          </h2>
          <p className="mt-4 max-w-xl text-mist">
            Ce passeport n&apos;envoie aucune donnée à un serveur : rien ne quitte votre navigateur et aucun compte n&apos;existe. Voici tout ce qui est
            enregistré dans le stockage local de ce navigateur (clé <code className="break-all font-mono text-ink">{PROGRESS_KEY}</code>).
          </p>
          <dl className="mt-6 divide-y divide-white/10 border-y border-white/10 text-sm">
            <div className="flex justify-between gap-4 py-3">
              <dt>Archives restaurées (identifiant et heure)</dt>
              <dd className="font-mono tabular-nums">{real.restoredCount}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt>Salles visitées</dt>
              <dd className="font-mono tabular-nums">{real.visitedRooms.length}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt>Missions accomplies</dt>
              <dd className="font-mono tabular-nums">{real.missions.length}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3">
              <dt>Capsule temporelle (vos textes et votre signature)</dt>
              <dd className="font-mono">{real.capsule ? 'enregistrée' : 'aucune'}</dd>
            </div>
          </dl>
          {!storageOk && (
            <p role="status" className="mt-4 border border-anomaly/40 bg-anomaly/10 px-4 py-3 text-sm text-ink">
              Le stockage local de ce navigateur est indisponible (navigation privée ou stockage bloqué). Vous pouvez continuer la visite :
              votre progression ne sera conservée que jusqu&apos;à la fermeture de la page.
            </p>
          )}
          <div className="mt-6">
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-11 border border-white/20 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-mist hover:border-anomaly hover:text-anomaly"
            >
              Réinitialiser ma progression
            </button>
          </div>
        </div>

        <div id="demo" className="border border-dashed border-gold/50 p-5 sm:p-8">
          <h2 className="font-mono text-xs uppercase tracking-[0.25em] text-gold">Mode démonstration</h2>
          <p className="mt-4 text-mist">
            Pour présenter un musée restauré sans parcourir toutes les archives. La démonstration est{' '}
            <strong className="text-ink">séparée de votre progression</strong> : elle n&apos;utilise que le stockage de la session (
            <code className="break-all font-mono text-ink">{DEMO_KEY}</code>) et disparaît à la fermeture de l&apos;onglet.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {demoActive ? (
              <button
                type="button"
                onClick={() => demoActions.reset()}
                className="min-h-11 border border-gold px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-gold hover:bg-gold hover:text-void"
              >
                Quitter la démonstration
              </button>
            ) : (
              <button
                type="button"
                onClick={() => demoActions.restoreAll()}
                className="min-h-11 border border-gold px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-gold hover:bg-gold hover:text-void"
              >
                Lancer la démonstration
              </button>
            )}
            {demoActive && (
              <Link
                href="/final"
                className="inline-flex min-h-11 items-center border border-white/20 px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-cyan hover:text-cyan"
              >
                Voir l&apos;épilogue en démonstration
              </Link>
            )}
          </div>
        </div>
      </section>

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} labelledBy="reset-titre" initialFocus={cancelRef}>
        <div className="flex min-h-dvh items-center justify-center p-4">
          <div className="w-full max-w-md border border-white/15 bg-deep p-6 sm:p-8">
            <h2 id="reset-titre" className="font-display text-2xl font-bold">
              Réinitialiser votre progression ?
            </h2>
            <p className="mt-4 text-mist">
              Vos {real.restoredCount} archives restaurées, vos salles visitées, vos missions et votre capsule enregistrées sur cet appareil seront
              effacées. Cette action est définitive. La démonstration n&apos;est pas concernée.
            </p>
            <div className="mt-8 flex flex-wrap justify-end gap-3">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-11 border border-white/20 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-ink hover:border-cyan hover:text-cyan"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={doReset}
                className="min-h-11 bg-anomaly px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-void hover:bg-ink"
              >
                Tout effacer
              </button>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
