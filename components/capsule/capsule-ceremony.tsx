'use client'

import { useEffect, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import type { Capsule } from '@/lib/progress'
import { CEREMONY_MS, CEREMONY_STARTS, CEREMONY_STEPS, LOCAL_STRIP, OPENING_YEAR, stepOfPhase } from './capsule-text'
import { cn } from '@/lib/utils'

type Phase = 0 | 1 | 2

// Géométrie de la scène (unités du viewBox 320 × 440) : cible 2046 en haut, capsule en bas.
const TARGET = { x: 160, y: 72 }
const CAPSULE = { x: 160, y: 320 }
// Trois logements dans la capsule (centre y) et départ de chaque tuile (relatif au centre de la capsule).
const SLOTS = [
  { y: -50, label: 'PROBLÈME', from: 'translate(-125px, -170px) rotate(-10deg)' },
  { y: 0, label: 'INNOVATION', from: 'translate(130px, -120px) rotate(8deg)' },
  { y: 50, label: 'ACTION', from: 'translate(-115px, -50px) rotate(-6deg)' },
] as const
// Anneaux temporels traversés par la capsule, étoiles discrètes de chaque côté.
const RINGS = [250, 200, 150] as const
const STARS = [
  [40, 120], [284, 150], [70, 215], [262, 235], [32, 290], [292, 320], [96, 160], [232, 110],
] as const

const ease = 'cubic-bezier(.4,0,.2,1)'

/**
 * Cérémonie de scellement (temps 2 à 4 de l'expérience) : assemblage, scellement, transmission SYMBOLIQUE vers 2046.
 * Purement décorative : la capsule est déjà enregistrée sur l'appareil, rien n'est envoyé. Elle dure ≈ 4,4 s, se saute d'un geste
 * et n'est jamais rendue avec « réduire les animations » (le parent affiche directement la confirmation).
 * L'annonce vocale est faite une seule fois par le parent (role=status) ; le décor est masqué aux lecteurs d'écran,
 * le texte d'étape reste lisible.
 */
export function SealingCeremony({ capsule, onDone }: { capsule: Capsule; onDone(): void }) {
  const [phase, setPhase] = useState<Phase>(0)
  const [assembled, setAssembled] = useState(false)
  const skipRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const doneRef = useRef(onDone)
  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    // Le formulaire vient de disparaître : on cadre la scène depuis son titre d'étape, puis le focus reste dans la page.
    rootRef.current?.scrollIntoView({ block: 'start' })
    skipRef.current?.focus({ preventScroll: true })
    const timers = [
      setTimeout(() => setAssembled(true), 80),
      setTimeout(() => setPhase(1), CEREMONY_STARTS[1]),
      setTimeout(() => setPhase(2), CEREMONY_STARTS[2]),
      setTimeout(() => doneRef.current(), CEREMONY_MS),
    ]
    return () => timers.forEach(clearTimeout)
  }, [])

  const step = stepOfPhase(phase)
  const sealed = phase >= 1
  const flying = phase >= 2

  return (
    <div ref={rootRef} className="mx-auto flex max-w-md scroll-mt-24 flex-col items-center" data-testid="ceremony" data-phase={phase}>
      {/* Temps courant : texte lisible, barre décorative */}
      <div className="w-full" data-testid="ceremony-step" data-step={step}>
        <div aria-hidden="true" className="flex gap-1">
          {CEREMONY_STEPS.map((s, i) => (
            <div key={s.id} className={cn('h-1 flex-1 transition-colors duration-500', i + 1 <= step ? 'bg-cyan' : 'bg-white/15')} />
          ))}
        </div>
        <p className="mt-3 font-mono text-xs uppercase tracking-[0.25em] text-cyan">
          Temps {step} sur 5 · {CEREMONY_STEPS[step - 1].label}
        </p>
        <p className="mt-1 min-h-12 text-mist">{CEREMONY_STEPS[step - 1].text}</p>
      </div>

      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 320 440"
        className="mt-2 h-auto max-h-[46dvh] w-full max-w-[320px] overflow-visible"
      >
        {/* étoiles : discrètes, elles s'allument pendant la transmission */}
        {STARS.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i % 3 === 0 ? 2 : 1.4}
            className="fill-ink"
            style={{ opacity: flying ? 0.85 : 0.18, transition: `opacity 0.8s ease ${flying ? 0.15 * i : 0}s` }}
          />
        ))}

        {/* trajectoire symbolique */}
        <line
          x1={CAPSULE.x}
          y1={CAPSULE.y - 96}
          x2={TARGET.x}
          y2={TARGET.y + 64}
          pathLength={1}
          strokeDasharray="1"
          className="stroke-cyan/60"
          strokeWidth={1}
          style={{ strokeDashoffset: flying ? 0 : 1, opacity: flying ? 1 : 0, transition: `opacity 0.3s ease, stroke-dashoffset 1.4s ${ease}` }}
        />

        {/* anneaux temporels traversés */}
        {RINGS.map((y, i) => (
          <ellipse
            key={y}
            cx={160}
            cy={y}
            rx={54}
            ry={11}
            fill="none"
            strokeWidth={1.2}
            className="stroke-cyan/60"
            style={{
              transformBox: 'fill-box',
              transformOrigin: 'center',
              transform: `scale(${flying ? 1 : 0.5})`,
              opacity: flying ? 0.9 : 0,
              transition: `opacity 0.5s ease ${0.25 * i}s, transform 0.9s ease ${0.25 * i}s`,
            }}
          />
        ))}

        {/* cible : 2046 au centre d'anneaux concentriques */}
        <g style={{ opacity: flying ? 1 : 0.4, transition: 'opacity 1s ease 0.2s' }}>
          {[26, 46, 66].map((r, i) => (
            <circle
              key={r}
              cx={TARGET.x}
              cy={TARGET.y}
              r={r}
              fill="none"
              strokeWidth={1.2}
              strokeDasharray={i === 0 ? undefined : i === 1 ? '3 5' : '1 7'}
              className={i === 0 ? 'stroke-cyan' : 'stroke-cyan/60'}
              style={{
                transformBox: 'fill-box',
                transformOrigin: 'center',
                transform: `rotate(${flying ? (i % 2 ? -120 : 120) : 0}deg)`,
                transition: `transform 1.8s ${ease}`,
              }}
            />
          ))}
          <text
            x={TARGET.x}
            y={TARGET.y + 6}
            textAnchor="middle"
            className="fill-cyan font-mono"
            fontSize={18}
            fontWeight={700}
            letterSpacing={1}
          >
            {OPENING_YEAR}
          </text>
        </g>

        {/* la capsule, avec ses trois réponses */}
        <g
          style={{
            transform: flying ? `translate(${TARGET.x}px, ${TARGET.y}px) scale(0.14)` : `translate(${CAPSULE.x}px, ${CAPSULE.y}px) scale(1)`,
            opacity: flying ? 0 : 1,
            transition: flying ? `transform 1.7s ${ease}, opacity 0.5s ease 1.25s` : 'none',
          }}
        >
          <rect x={-46} y={-86} width={92} height={172} rx={46} className="fill-void stroke-gold" strokeWidth={2} />
          {SLOTS.map((s, i) => (
            <g
              key={s.label}
              style={{
                transform: assembled ? `translate(0px, ${s.y}px) rotate(0deg)` : `translate(0px, ${s.y}px) ${s.from}`,
                // une fois scellées, les réponses s'effacent derrière le sceau : leur contenu est désormais « à l'intérieur »
                opacity: assembled ? (sealed ? 0.35 : 1) : 0,
                transition: `transform 0.8s ${ease} ${sealed ? 0 : 0.25 * i}s, opacity 0.5s ease ${sealed ? 0.2 : 0.25 * i}s`,
              }}
            >
              <rect x={-34} y={-17} width={68} height={34} className="fill-deep stroke-gold/60" strokeWidth={1} />
              <text x={-28} y={-4} className="fill-ink font-mono" fontSize={7.5}>
                {s.label}
              </text>
              <rect x={-28} y={4} width={50} height={2} className="fill-mist/50" />
              <rect x={-28} y={10} width={32} height={2} className="fill-mist/50" />
            </g>
          ))}
          {/* sceau */}
          <g style={{ transform: `scale(${sealed ? 1 : 0.2})`, opacity: sealed ? 1 : 0, transition: 'transform 0.6s cubic-bezier(.3,1.5,.5,1), opacity 0.3s ease' }}>
            <circle r={22} className="fill-gold" />
            <circle r={17} fill="none" className="stroke-void" strokeWidth={1} strokeDasharray="2 3" />
            <text textAnchor="middle" y={4} className="fill-void font-mono" fontSize={11} fontWeight={700}>
              CHR
            </text>
          </g>
        </g>

        {/* code : reste auprès du visiteur, c'est la seule chose qui ne « part » pas */}
        <text
          x={160}
          y={430}
          textAnchor="middle"
          className="fill-gold font-mono"
          fontSize={15}
          letterSpacing={1}
          style={{ opacity: sealed ? 1 : 0, transition: 'opacity 0.6s ease 0.3s' }}
        >
          {capsule.code}
        </text>
      </svg>

      <p className="mt-4 flex items-start gap-2 text-center font-mono text-xs text-hope">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {LOCAL_STRIP}
      </p>
      <button
        ref={skipRef}
        type="button"
        onClick={() => doneRef.current()}
        className="mt-6 min-h-11 border border-white/20 px-5 py-2.5 font-mono text-xs uppercase tracking-widest text-ink hover:border-cyan hover:text-cyan"
      >
        Passer l&apos;animation
      </button>
    </div>
  )
}
