'use client'

import { useId } from 'react'
import { Scale } from 'lucide-react'
import { presentationOrder, type DecisionAnswer, type DecisionChallenge } from '@/lib/challenges'
import { ItemStatus, RadioChoice, type TypeProps } from './parts'

/**
 * Conseil du futur : une séance du Conseil. Le dossier expose le contexte ; le visiteur prend position (une option),
 * puis nomme la valeur qui l'explique. Aucune réponse « unique » n'est suggérée : le Conseil attend une décision
 * argumentée, cohérente avec le contexte. Après examen, la conséquence de la position retenue est affichée ; après
 * l'examen final, les compromis de toutes les options sont donnés (voir le panneau de résultat).
 */
export function DecisionUI({ challenge, answer, onChange, feedback, locked, accent }: TypeProps<DecisionChallenge, DecisionAnswer>) {
  const base = useId()
  const order = presentationOrder(challenge)
  const optionsLabel = `${base}-options`
  const criteriaLabel = `${base}-criteria`
  const dossierLabel = `${base}-dossier`
  const option = challenge.options.find((o) => o.id === answer.optionId)
  const criterion = challenge.criteria.find((k) => k.id === answer.criterionId)
  return (
    <div className="space-y-8">
      <section aria-labelledby={dossierLabel} className="border bg-void p-5 md:p-7" style={{ borderColor: `${accent}80` }}>
        <p id={dossierLabel} className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em]" style={{ color: accent }}>
          <Scale className="h-4 w-4" aria-hidden="true" />
          Dossier du Conseil · contexte
        </p>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed" data-testid="decision-context">
          {challenge.prompt}
        </p>
        <p className="mt-4 border-l-2 border-gold pl-4 text-sm leading-relaxed text-mist">
          Le Conseil n’attend pas une réponse unique : il attend une décision argumentée. Plusieurs positions peuvent se défendre, chacune avec ses
          gains et ses risques ; d’autres tiennent mal face à ce contexte. Après examen, les conséquences de chaque position te sont présentées.
        </p>
      </section>

      <div>
        <p id={optionsLabel} className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: accent }}>
          1 · Ton choix : la position que tu soutiens
        </p>
        <div role="radiogroup" aria-labelledby={optionsLabel} className="mt-3 space-y-2">
          {(order.options ?? []).map((id, i) => {
            const o = challenge.options.find((x) => x.id === id)
            if (!o) return null
            const fb = feedback[id]
            return (
              <div key={id}>
                <RadioChoice
                  name={`${base}-option`}
                  value={id}
                  checked={answer.optionId === id}
                  disabled={locked}
                  accent={accent}
                  onSelect={() => onChange({ ...answer, optionId: id })}
                >
                  <span className="text-base leading-snug">
                    <span aria-hidden="true" className="mr-2 font-mono text-xs" style={{ color: accent }}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    {o.text}
                  </span>
                </RadioChoice>
                {fb && (
                  <div className="mt-2 border-l-2 pl-3" style={{ borderColor: fb.ok ? '#50C99A' : '#E9C77B' }} data-testid={`decision-consequence-${id}`}>
                    <ItemStatus ok={fb.ok} okText="Choix argumenté" koText="Argument à revoir" />
                    {fb.message && (
                      <p className="mt-1 text-sm leading-relaxed text-ink/85">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-mist">Conséquence examinée · </span>
                        {fb.message}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div>
        <p id={criteriaLabel} className="font-mono text-xs uppercase tracking-[0.2em]" style={{ color: accent }}>
          2 · La valeur qui le justifie le mieux
        </p>
        <div role="radiogroup" aria-labelledby={criteriaLabel} className="mt-3 grid gap-2 md:grid-cols-3">
          {(order.criteria ?? []).map((id) => {
            const k = challenge.criteria.find((x) => x.id === id)
            if (!k) return null
            return (
              <RadioChoice
                key={id}
                name={`${base}-criterion`}
                value={id}
                checked={answer.criterionId === id}
                disabled={locked}
                accent={accent}
                onSelect={() => onChange({ ...answer, criterionId: id })}
              >
                <span className="text-base leading-snug">{k.text}</span>
              </RadioChoice>
            )
          })}
        </div>
      </div>
      <p className="border-t border-white/10 pt-4 text-sm leading-relaxed text-mist" data-testid="decision-recap">
        <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: accent }}>
          Ton arbitrage ·{' '}
        </span>
        {option && criterion
          ? `Tu soutiens « ${option.text} » au nom de la valeur « ${criterion.text} ».`
          : 'Choisis une position et la valeur qui l’explique : ton arbitrage s’écrira ici.'}
      </p>
    </div>
  )
}
