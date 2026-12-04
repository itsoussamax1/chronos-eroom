'use client'

import Link from '@/eroom/link'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Lock } from 'lucide-react'
import type { Capsule } from '@/lib/progress'
import { RETENTION_NOTE, SECTIONS, SYMBOLIC_NOTE, exportFileName, formatCapsuleText, formatDate, openingDate, personalLine } from './capsule-text'

type Feedback = { kind: 'ok' | 'error'; text: string } | null

type Props = {
  capsule: Capsule
  /** Donne le focus au titre à l'affichage (après scellement), jamais au simple rechargement. */
  focusOnMount: boolean
  headingRef: React.RefObject<HTMLHeadingElement | null>
  announce(message: string): void
  onNew(): void
  onErase(): void
}

export function CapsuleView({ capsule, focusOnMount, headingRef, announce, onNew, onErase }: Props) {
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [manual, setManual] = useState(false)
  const manualRef = useRef<HTMLTextAreaElement>(null)
  const text = formatCapsuleText(capsule)
  const personal = personalLine(capsule)

  useEffect(() => {
    if (focusOnMount) headingRef.current?.focus()
  }, [focusOnMount, headingRef])

  useEffect(() => {
    if (manual) {
      manualRef.current?.focus()
      manualRef.current?.select()
    }
  }, [manual])

  const say = (f: NonNullable<Feedback>) => {
    setFeedback(f)
    announce(f.text)
  }

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('presse-papiers indisponible')
      await navigator.clipboard.writeText(text)
      setManual(false)
      say({ kind: 'ok', text: 'Texte de la capsule copié dans le presse-papiers.' })
    } catch {
      setManual(true)
      say({
        kind: 'error',
        text: 'La copie automatique a échoué. Le texte est affiché ci-dessous, sélectionné : copiez-le avec Ctrl+C ou Cmd+C.',
      })
    }
  }

  const download = () => {
    try {
      const url = URL.createObjectURL(new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' }))
      const a = document.createElement('a')
      a.href = url
      a.download = exportFileName(capsule)
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      say({ kind: 'ok', text: `Fichier ${exportFileName(capsule)} enregistré sur votre appareil.` })
    } catch {
      setManual(true)
      say({
        kind: 'error',
        text: 'Le téléchargement a échoué. Le texte est affiché ci-dessous : copiez-le dans un fichier de votre choix.',
      })
    }
  }

  const btn =
    'inline-flex min-h-11 items-center gap-2 border border-white/20 px-5 py-2.5 font-mono text-xs uppercase tracking-widest hover:border-cyan hover:text-cyan'

  return (
    <div className="mx-auto max-w-3xl animate-enter">
      <article aria-labelledby="capsule-titre" className="relative overflow-hidden border border-gold/40 bg-deep p-6 sm:p-8 md:p-12">
        {/* sceau et anneaux : décor, rappel de la cérémonie */}
        <svg aria-hidden="true" focusable="false" viewBox="0 0 120 120" className="absolute -right-6 -top-6 h-20 w-20 sm:-right-4 sm:-top-4 sm:h-36 sm:w-36">
          <circle cx="60" cy="60" r="56" fill="none" strokeWidth="1" strokeDasharray="2 6" className="stroke-cyan/50" />
          <circle cx="60" cy="60" r="42" fill="none" strokeWidth="1" className="stroke-gold/40" />
          <circle cx="60" cy="60" r="26" className="fill-gold" />
          <text x="60" y="64" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-void font-mono">
            CHR
          </text>
        </svg>
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-hope">
          <span aria-hidden="true">✓ </span>Temps 5 sur 5 · Capsule scellée
        </p>
        <h2
          id="capsule-titre"
          ref={headingRef}
          tabIndex={-1}
          className="mt-6 font-display text-4xl font-bold leading-tight outline-none sm:pr-32 md:text-5xl"
        >
          Votre message est scellé. <span className="text-gold">Rendez-vous en 2046.</span>
        </h2>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed">
          {personal.who ? (
            <>
              <span className="font-semibold">{personal.who}</span>, vous
            </>
          ) : (
            'Vous'
          )}{' '}
          avez choisi d&apos;agir dès aujourd&apos;hui :{' '}
          <span data-testid="personal-quote" className="text-gold">
            « {personal.quote} »
          </span>
        </p>

        <dl className="mt-8 grid gap-6 border-y border-white/10 py-6 font-mono text-xs sm:grid-cols-3">
          <div>
            <dt className="uppercase tracking-widest text-mist">Code</dt>
            <dd className="mt-1 break-all text-base text-gold">{capsule.code}</dd>
          </div>
          <div>
            <dt className="uppercase tracking-widest text-mist">Scellée le</dt>
            <dd className="mt-1 text-base text-ink">{formatDate(capsule.sealedAt)}</dd>
          </div>
          <div>
            <dt className="uppercase tracking-widest text-mist">Ouverture symbolique</dt>
            <dd className="mt-1 text-base text-ink">{openingDate(capsule.sealedAt)}</dd>
          </div>
        </dl>

        <dl className="mt-10 space-y-8">
          {SECTIONS(capsule).map(([k, v]) => (
            <div key={k} className="border-l border-gold/40 pl-5">
              <dt className="font-mono text-[11px] uppercase tracking-widest text-gold">{k}</dt>
              <dd className="mt-2 whitespace-pre-wrap break-words text-lg leading-relaxed">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 break-words border-t border-white/10 pt-6 font-display text-xl text-ink">
          <span className="font-mono text-xs text-mist">Signé : </span>
          {capsule.signature}
        </p>
      </article>

      <section aria-labelledby="capsule-local" className="mt-8 border border-hope/40 bg-hope/5 p-6">
        <h3 id="capsule-local" className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.25em] text-hope">
          <Lock className="h-4 w-4" aria-hidden="true" />
          Où est votre capsule ?
        </h3>
        <p className="mt-3 text-ink">
          Sur cet appareil, et nulle part ailleurs : elle n&apos;a été envoyée à personne et le musée n&apos;en garde aucune copie.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-mist">{RETENTION_NOTE}</p>
        <p className="mt-2 text-sm leading-relaxed text-mist">{SYMBOLIC_NOTE}</p>
      </section>

      <section aria-labelledby="capsule-export" className="mt-8 border border-white/10 p-6">
        <h3 id="capsule-export" className="font-mono text-xs uppercase tracking-[0.25em] text-mist">
          Garder une copie
        </h3>
        <p className="mt-2 text-sm text-mist">Le texte est préparé dans votre navigateur : rien n&apos;est envoyé en ligne.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={copy} className={btn}>
            <Copy className="h-4 w-4" aria-hidden="true" />
            Copier le texte
          </button>
          <button type="button" onClick={download} className={btn}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Télécharger (.txt)
          </button>
        </div>
        {feedback && (
          // Visible ; l'annonce vocale est faite une fois par la zone role=status du parent.
          <p
            aria-hidden={feedback.kind === 'ok' ? true : undefined}
            className={`mt-4 flex items-start gap-2 border-l-2 pl-3 text-sm ${feedback.kind === 'ok' ? 'border-hope text-ink' : 'border-anomaly text-anomaly'}`}
          >
            {feedback.kind === 'ok' && <Check className="mt-0.5 h-4 w-4 shrink-0 text-hope" aria-hidden="true" />}
            {feedback.text}
          </p>
        )}
        {manual && (
          <textarea
            ref={manualRef}
            readOnly
            rows={10}
            value={text}
            aria-label="Texte de la capsule à copier à la main"
            className="mt-4 w-full border border-mist/60 bg-void px-4 py-3 font-mono text-sm leading-relaxed"
          />
        )}
      </section>

      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link
          href="/passeport"
          className="inline-flex min-h-11 items-center bg-gold px-6 py-3 font-mono text-xs uppercase tracking-widest text-void hover:bg-ink"
        >
          Voir mon passeport
        </Link>
        <button type="button" onClick={onNew} className={btn}>
          Écrire une nouvelle capsule
        </button>
        <button
          type="button"
          onClick={onErase}
          className="inline-flex min-h-11 items-center border border-white/20 px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-mist hover:border-anomaly hover:text-anomaly"
        >
          Effacer ma capsule
        </button>
      </div>
    </div>
  )
}
