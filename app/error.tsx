'use client'

import Link from '@/eroom/link'
import { useEffect, useRef } from 'react'
import { ChronosMark, Eyebrow, Motif, Portal } from '@/components/chronos/primitives'

/**
 * Boundary d'erreur du musée. Le message d'erreur et le digest ne sont jamais affichés au visiteur
 * (Next les journalise côté serveur). La progression (localStorage) n'est jamais touchée.
 */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const titre = useRef<HTMLHeadingElement>(null)
  // Le contenu est remplacé dynamiquement : le focus va au titre pour que la situation soit annoncée.
  useEffect(() => {
    titre.current?.focus()
  }, [])

  return (
    <div className="relative min-h-dvh bg-void text-ink">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-cyan focus:px-4 focus:py-2 focus:text-void"
      >
        Aller au contenu
      </a>
      <header className="border-b border-white/5">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center px-4 md:px-8">
          <Link href="/musee" className="flex min-h-11 items-center gap-3 text-gold">
            <ChronosMark className="h-8 w-8" />
            <span className="font-display text-sm font-bold tracking-[0.2em] text-ink">
              CHRONOS<span className="text-cyan"> 2046</span>
            </span>
          </Link>
        </div>
      </header>

      <main id="contenu" className="relative isolate flex min-h-[calc(100dvh-4rem)] flex-col justify-center overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_70%_40%,black_20%,transparent_75%)]"
        >
          <Motif motif="rays" color="#F87171" className="absolute inset-0 h-full w-full opacity-50" />
        </div>
        <Portal
          intensity={0.1}
          state={0}
          className="pointer-events-none absolute -right-24 top-6 -z-10 w-72 opacity-60 sm:w-96 lg:right-8 lg:top-1/2 lg:w-[30rem] lg:-translate-y-1/2"
        />

        <div className="mx-auto w-full max-w-[1440px] px-4 py-14 md:px-8 md:py-20">
          <Eyebrow className="text-anomaly">Anomalie temporelle</Eyebrow>
          <h1
            ref={titre}
            tabIndex={-1}
            className="mt-4 max-w-3xl font-display text-4xl font-bold leading-[1.02] tracking-tight text-balance outline-none sm:text-5xl md:text-7xl"
          >
            Le musée a perdu <span className="text-gold">le fil du temps.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/90">
            Un incident est survenu pendant l&apos;affichage de cette salle. Rien de grave : vos archives restaurées
            n&apos;ont pas été touchées.
          </p>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-mist">
            Réessayez, ou revenez au hall. Votre progression reste enregistrée sur cet appareil.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={reset}
              className="flex min-h-11 items-center justify-center border border-cyan bg-cyan px-5 py-3 font-mono text-xs uppercase tracking-widest text-void hover:bg-transparent hover:text-cyan"
            >
              Réessayer
            </button>
            <Link
              href="/musee"
              className="flex min-h-11 items-center justify-center border border-white/25 px-5 py-3 font-mono text-xs uppercase tracking-widest text-ink hover:border-cyan hover:text-cyan"
            >
              Retourner au hall du musée
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
