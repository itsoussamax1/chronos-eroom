'use client'

import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { CHALLENGE_TYPE_LABELS, type Challenge } from '@/lib/challenges'
import type { Room } from '@/lib/museum-data'
import { cn } from '@/lib/utils'
import { MemoryChallenge } from './memory-challenge'

/** Défis bonus facultatifs d'une archive : repliés par défaut, sans effet sur la progression. */
export function BonusChallenges({ challenges, room }: { challenges: readonly Challenge[]; room: Room }) {
  const base = useId()
  const [open, setOpen] = useState<Record<string, boolean>>({})
  if (challenges.length === 0) return null
  return (
    <div className="mx-auto mt-12 max-w-4xl text-left" data-testid="bonus-challenges">
      <h3 className="font-mono text-xs uppercase tracking-[0.3em] text-mist">Défis bonus · facultatifs</h3>
      <p className="mt-2 text-sm text-mist">Pour aller plus loin. Ils ne changent rien à ta progression.</p>
      <ul className="mt-4 space-y-3">
        {challenges.map((c) => {
          const isOpen = !!open[c.id]
          const panelId = `${base}-${c.id}`
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen((o) => ({ ...o, [c.id]: !o[c.id] }))}
                data-testid={`bonus-toggle-${c.type}`}
                className="flex min-h-12 w-full items-center justify-between gap-4 border border-white/20 bg-deep px-4 py-3 text-left hover:border-white/50"
              >
                <span>
                  <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: room.accent }}>
                    Bonus ·{' '}
                  </span>
                  {CHALLENGE_TYPE_LABELS[c.type].label}
                </span>
                <ChevronDown className={cn('h-5 w-5 shrink-0 transition-transform', isOpen && 'rotate-180')} aria-hidden="true" />
              </button>
              <div id={panelId} hidden={!isOpen} className="mt-3">
                {isOpen && <MemoryChallenge challenge={c} room={room} mode="bonus" />}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
