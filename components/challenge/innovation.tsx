'use client'

import { useEffect, useId, useState } from 'react'
import { presentationOrder, type InnovationAnswer, type InnovationChallenge } from '@/lib/challenges'
import { cn } from '@/lib/utils'
import { ItemStatus, type TypeProps } from './parts'

const SPACING = 38
const X_FROM = 34
const X_TO = 206

/** Lien du schéma : le trait se trace à l'apparition (transition de `stroke-dashoffset`, immédiate en mouvement réduit). */
function SchemaLink({ id, d, color, glow, dashed, state }: { id: string; d: string; color: string; glow?: string; dashed: boolean; state: string }) {
  const [drawn, setDrawn] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={2.5}
      strokeLinecap="round"
      pathLength={1}
      strokeDasharray={dashed ? '0.03 0.025' : '1'}
      strokeDashoffset={drawn || dashed ? 0 : 1}
      data-link={id}
      data-link-state={state}
      style={{ transition: 'stroke-dashoffset 0.7s ease-out', filter: glow ? `drop-shadow(0 0 3px ${glow})` : undefined }}
    />
  )
}

/**
 * Découverte d'innovation : un mécanisme désassemblé. Chaque élément (lettre) se relie à un rôle (numéro) avec une
 * liste déroulante native ; le schéma SVG trace le lien dès qu'une association est choisie, en trait plein quand elle
 * est juste et en pointillé quand elle est à revoir. Un rôle ne relie qu'un seul élément : ceux déjà pris sont
 * indiqués et désactivés dans les autres listes. Le schéma est décoratif : tout est dit par les listes et les retours.
 */
export function InnovationUI({ challenge, answer, onChange, feedback, locked, accent, announce }: TypeProps<InnovationChallenge, InnovationAnswer>) {
  const base = useId()
  const order = presentationOrder(challenge)
  const comps = order.components ?? []
  const roles = order.roles ?? []
  const roleText = (id: string) => challenge.roles.find((r) => r.id === id)?.text ?? ''
  const used = new Map(Object.entries(answer).map(([comp, role]) => [role, comp]))
  const letter = (i: number) => String.fromCharCode(65 + i)
  const rows = Math.max(comps.length, roles.length)
  const height = rows * SPACING
  const yOf = (i: number, count: number) => (height / count) * (i + 0.5)
  const linked = Object.keys(answer).filter((c) => comps.includes(c)).length

  const choose = (compId: string, roleId: string) => {
    const next: InnovationAnswer = { ...answer }
    if (roleId) next[compId] = roleId
    else delete next[compId]
    onChange(next)
    announce(roleId ? `Élément relié à : ${roleText(roleId)}.` : 'Association retirée.')
  }

  return (
    <div>
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.24em] text-mist">Mécanisme désassemblé · reconnecte les fonctions</p>
      <div className="grid gap-6 md:grid-cols-[15rem_1fr] md:gap-8">
        <figure className="mx-auto w-full max-w-[15rem] self-start border bg-void p-3" style={{ borderColor: `${accent}66` }} data-testid="innovation-schema">
          <svg viewBox={`0 0 240 ${height}`} className="block h-auto w-full" aria-hidden="true" focusable="false">
            {comps.map((cid, i) => {
              const role = answer[cid]
              const j = role ? roles.indexOf(role) : -1
              if (j < 0) return null
              const y1 = yOf(i, comps.length)
              const y2 = yOf(j, roles.length)
              const f = feedback[cid]
              const bad = f ? !f.ok : false
              return (
                <SchemaLink
                  key={`${cid}-${role}`}
                  id={cid}
                  d={`M${X_FROM + 14} ${y1} C 120 ${y1}, 120 ${y2}, ${X_TO - 14} ${y2}`}
                  color={bad ? '#E9C77B' : accent}
                  glow={f?.ok ? accent : undefined}
                  dashed={bad}
                  state={f ? (f.ok ? 'ok' : 'ko') : 'chosen'}
                />
              )
            })}
            {comps.map((cid, i) => {
              const on = answer[cid] !== undefined
              const y = yOf(i, comps.length)
              return (
                <g key={cid}>
                  <circle cx={X_FROM} cy={y} r={14} fill={on ? accent : '#080D16'} stroke={accent} strokeWidth={2} />
                  <text x={X_FROM} y={y + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="monospace" fill={on ? '#080D16' : accent}>
                    {letter(i)}
                  </text>
                </g>
              )
            })}
            {roles.map((rid, j) => {
              const on = used.has(rid)
              const y = yOf(j, roles.length)
              return (
                <g key={rid}>
                  <rect x={X_TO - 14} y={y - 14} width={28} height={28} fill={on ? accent : '#080D16'} stroke={on ? accent : '#94A3B8'} strokeWidth={2} strokeDasharray={on ? undefined : '4 3'} />
                  <text x={X_TO} y={y + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="monospace" fill={on ? '#080D16' : '#94A3B8'}>
                    {j + 1}
                  </text>
                </g>
              )
            })}
          </svg>
          <figcaption className="mt-2 flex justify-between font-mono text-[11px] uppercase tracking-widest text-mist">
            <span>Éléments</span>
            <span data-testid="innovation-links">
              {linked}/{comps.length} liens
            </span>
            <span>Rôles</span>
          </figcaption>
        </figure>

        <ul className="space-y-3">
          {comps.map((cid, i) => {
            const comp = challenge.components.find((c) => c.id === cid)
            if (!comp) return null
            const fb = feedback[cid]
            const chosen = answer[cid] ?? ''
            const selectId = `${base}-${cid}`
            return (
              <li key={cid} className="bg-void p-4 md:p-5">
                <div className="grid gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 font-mono text-sm font-bold transition-colors duration-500')}
                      style={{ borderColor: accent, background: chosen ? accent : 'transparent', color: chosen ? '#080D16' : accent }}
                    >
                      {letter(i)}
                    </span>
                    <label htmlFor={selectId} className="text-lg leading-snug">
                      {comp.text}
                      <span className="sr-only"> : choisis son rôle</span>
                    </label>
                  </div>
                  <select
                    id={selectId}
                    value={chosen}
                    disabled={locked}
                    onChange={(e) => choose(cid, e.target.value)}
                    className="min-h-12 w-full border bg-deep px-3 py-2 text-base text-ink"
                    style={{ borderColor: chosen ? accent : 'rgba(148,163,184,0.5)' }}
                  >
                    <option value="">Choisir un rôle…</option>
                    {roles.map((rid, j) => {
                      const takenBy = used.get(rid)
                      const taken = takenBy !== undefined && takenBy !== cid
                      return (
                        <option key={rid} value={rid} disabled={taken}>
                          {j + 1} · {roleText(rid)}
                          {taken ? ' (déjà relié)' : ''}
                        </option>
                      )
                    })}
                  </select>
                </div>
                {fb && <ItemStatus className="mt-3" ok={fb.ok} okText="Bien relié" koText="À revoir" />}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
