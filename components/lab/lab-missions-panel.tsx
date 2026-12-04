'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { CheckCircle2, Circle } from 'lucide-react'
import type { Alloc } from '@/lib/future-engine'
import { LAB_MISSIONS, evaluateMission, labMissionsStore, parseDone, type LabMission } from '@/components/lab/lab-missions'
import { cn } from '@/lib/utils'

const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan'
const signature = (a: Alloc) => Object.values(a).join('-')

/**
 * Missions du laboratoire : quatre défis calculés par le moteur à partir de la répartition courante.
 * Distinctes de la mission globale du musée (validée seulement par l'enregistrement d'un futur valide) : leur
 * réussite vit sous une clé locale dédiée et n'alimente jamais la progression du musée. Les annonces passent par
 * `onAnnounce` pour ne garder qu'une seule région role="status" dans la page.
 */
export function LabMissionsPanel({ alloc, onAnnounce }: { alloc: Alloc; onAnnounce: (text: string) => void }) {
  const raw = useSyncExternalStore(labMissionsStore.subscribe, labMissionsStore.getSnapshot, labMissionsStore.getServerSnapshot)
  const done = useMemo(() => parseDone(raw), [raw])
  const [feedback, setFeedback] = useState<{ id: string; sig: string; met: boolean; text: string } | null>(null)
  const sig = signature(alloc)

  const check = (m: LabMission) => {
    const ev = evaluateMission(m, alloc)
    if (ev.met) labMissionsStore.markDone(m.id)
    setFeedback({ id: m.id, sig, met: ev.met, text: ev.feedback })
    onAnnounce(
      ev.met
        ? `Mission « ${m.title} » réussie.`
        : ev.complete
          ? `Mission « ${m.title} » pas encore atteinte : le retour s’affiche sous le bouton.`
          : `Mission « ${m.title} » : budget à compléter avant de vérifier.`,
    )
  }

  return (
    <section aria-labelledby="lab-missions" className="mt-16 border-t border-white/10 pt-12">
      <h2 id="lab-missions" className="font-display text-3xl font-bold md:text-4xl">
        Missions du laboratoire
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist">
        Quatre défis facultatifs, évalués par le moteur sur votre répartition actuelle. Plusieurs solutions existent pour chacun.
        Ils ne modifient pas la progression du musée : seule l&apos;enregistrement d&apos;un futur valide accomplit la mission du Laboratoire.
      </p>
      <p className="mt-2 font-mono text-xs uppercase tracking-wider text-mist">
        {done.length} sur {LAB_MISSIONS.length} réussies
      </p>

      <ul className="mt-6 grid list-none gap-4 p-0 md:grid-cols-2">
        {LAB_MISSIONS.map((m) => {
          const ev = evaluateMission(m, alloc)
          const isDone = done.includes(m.id)
          const shown = feedback && feedback.id === m.id && feedback.sig === sig ? feedback : null
          return (
            <li key={m.id} data-mission={m.id} className="flex min-w-0 flex-col border border-white/10 bg-void/80 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-display text-xl font-bold">{m.title}</h3>
                {isDone && (
                  <span className="inline-flex items-center gap-1.5 border border-hope/50 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-hope">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Réussie
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-mist">{m.statement}</p>

              <ul className="mt-4 list-none space-y-1.5 p-0 text-sm" aria-label={`Critères : ${m.title}`}>
                {ev.criteria.map((c) => (
                  <li key={c.indicator} className="flex items-start gap-2">
                    {c.met ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-hope" aria-hidden="true" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-mist" aria-hidden="true" />
                    )}
                    <span className="min-w-0">
                      {c.label} : au moins {c.min}
                      <span className="font-mono text-xs tabular-nums text-mist">
                        {' '}
                        (actuellement {c.value}) · {c.met ? 'atteint' : 'pas encore'}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>

              <details className="group mt-3">
                <summary className={cn('flex min-h-11 cursor-pointer items-center gap-2 py-2 font-mono text-xs uppercase tracking-wider text-mist hover:text-ink', focusRing)}>
                  <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none">
                    ▸
                  </span>
                  Indice
                </summary>
                <p className="pb-2 text-sm leading-relaxed text-mist">{m.hint}</p>
              </details>

              <button
                type="button"
                onClick={() => check(m)}
                className={cn(
                  'mt-auto min-h-11 w-full border border-cyan/60 px-4 py-2 font-mono text-xs font-medium uppercase tracking-widest text-cyan hover:bg-cyan hover:text-void',
                  focusRing,
                )}
              >
                Vérifier ma répartition
              </button>
              <p className={cn('mt-3 min-h-5 text-sm leading-relaxed', shown?.met ? 'text-hope' : 'text-ink')} data-feedback={m.id}>
                {shown ? shown.text : ''}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
