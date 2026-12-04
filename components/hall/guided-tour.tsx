'use client'

import Link from '@/eroom/link'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { ROOMS } from '@/lib/museum-data'
import { Dialog } from '@/components/chronos/dialog'

const TOUR = [
  {
    title: 'Le portail central',
    text: "Presque éteint au départ, il s'illumine au fil de vos restaurations : le musée passe par cinq paliers de lumière. Quand il sera complet, l'épilogue complet s'ouvrira.",
  },
  {
    title: `Les ${ROOMS.length} salles`,
    text: `${ROOMS.map((r) => r.name).join(', ')}. Chaque salle réunit des faits historiques et des scénarios fictifs imaginés pour 2046.`,
  },
  {
    title: 'Fait ou fiction ?',
    text: 'Le losange plein ◆ doré signale un fait historique sourcé. Le losange vide ◇ vert signale un scénario fictif imaginé pour 2046.',
  },
  {
    title: 'Le Flux temporel et la Terre',
    text: 'Parcourez 40 ans d’archives sur la rivière du temps, puis explorez leur géographie sur le globe de 2046.',
  },
  {
    title: 'À vous de construire',
    text: 'Au Future Lab, vous répartissez des ressources pour imaginer votre 2046. Puis vous laissez un message dans la Capsule temporelle.',
  },
]

const FIRST_ROOM = ROOMS[0]

/** Visite guidée du hall (CHR-13), sur le Dialog commun : piège et restitution du focus, Échap, aria-modal. */
export function GuidedTour({ open, onClose }: { open: boolean; onClose(): void }) {
  const [step, setStep] = useState(0)
  const primary = useRef<HTMLElement | null>(null)
  const last = step === TOUR.length - 1

  const close = () => {
    setStep(0)
    onClose()
  }

  // Si l'élément focalisé disparaît ou devient inactif au changement d'étape, le focus passe à l'action principale.
  useEffect(() => {
    if (!open) return
    const active = document.activeElement
    if (!active || active === document.body || (active instanceof HTMLButtonElement && active.disabled)) {
      primary.current?.focus()
    }
  }, [step, open])

  const initialFocus = primary as React.RefObject<HTMLElement | null>

  return (
    <Dialog open={open} onClose={close} labelledBy="tour-title" initialFocus={initialFocus}>
      <div
        className="flex min-h-dvh items-end justify-center p-4 md:items-center"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="w-full max-w-lg border border-cyan/30 bg-deep p-6 md:p-8">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] uppercase tracking-widest text-cyan">
              Étape {step + 1}/{TOUR.length}
            </p>
            <button
              type="button"
              onClick={close}
              aria-label="Fermer la visite guidée"
              className="-m-2 flex h-11 w-11 items-center justify-center text-mist hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div aria-live="polite">
            <h2 id="tour-title" className="mt-4 font-display text-3xl font-bold">
              {TOUR[step].title}
            </h2>
            <p className="mt-3 leading-relaxed text-mist">{TOUR[step].text}</p>
          </div>
          <div className="mt-8 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
              className="min-h-11 font-mono text-xs uppercase tracking-widest text-mist hover:text-ink disabled:opacity-40"
            >
              ← Précédent
            </button>
            {!last ? (
              <button
                key="next"
                type="button"
                ref={(el) => {
                  primary.current = el
                }}
                onClick={() => setStep(step + 1)}
                className="min-h-11 bg-cyan px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-void"
              >
                Suivant →
              </button>
            ) : (
              <Link
                key="start"
                ref={(el) => {
                  primary.current = el
                }}
                href={`/salles/${FIRST_ROOM.slug}`}
                onClick={close}
                className="flex min-h-11 items-center bg-gold px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-void"
              >
                Commencer par {FIRST_ROOM.name}
              </Link>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
