'use client'

import { demoActions } from '@/lib/progress'

/**
 * Bandeau du mode démonstration (CHR-17). Affiché partout où l'état de démonstration remplace
 * l'état réel : le visiteur sait toujours qu'il regarde une démonstration et peut en sortir en un geste.
 */
export function DemoBanner({ className }: { className?: string }) {
  return (
    <section
      aria-label="Mode démonstration"
      className={`flex flex-col gap-3 border border-dashed border-gold bg-deep px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${className ?? ''}`}
    >
      <p className="text-sm text-ink">
        <span className="mr-2 border border-gold px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-widest text-gold">Démo</span>
        <strong className="font-semibold">Mode démonstration</strong> — votre progression n&apos;est pas modifiée.
      </p>
      <button
        type="button"
        onClick={() => demoActions.reset()}
        className="min-h-11 shrink-0 border border-gold px-4 py-2 font-mono text-xs uppercase tracking-widest text-gold hover:bg-gold hover:text-void"
      >
        Quitter la démonstration
      </button>
    </section>
  )
}
