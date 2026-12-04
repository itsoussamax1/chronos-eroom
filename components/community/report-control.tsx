'use client'

import { useState } from 'react'
import { communityApi } from '@/lib/community/api'
import type { ContributionKind } from '@/lib/community/contracts'

export function ReportControl({ kind, id }: { kind: ContributionKind; id: string }) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('')
  return (
    <div className="mt-4 text-xs">
      {!open ? (
        <button type="button" className="min-h-11 text-mist underline underline-offset-4 hover:text-ink" onClick={() => setOpen(true)}>Signaler ce contenu</button>
      ) : (
        <form className="flex flex-wrap items-end gap-3" onSubmit={async (event) => {
          event.preventDefault(); setStatus('Envoi…')
          const data = new FormData(event.currentTarget)
          try {
            await communityApi.report({ kind, contributionId: id, reason: data.get('reason') })
            setStatus('Signalement transmis à la modération.'); setOpen(false)
          } catch (error) { setStatus(error instanceof Error ? error.message : 'Échec du signalement.') }
        }}>
          <label className="grid gap-1 text-mist">Motif
            <select name="reason" className="min-h-11 border border-white/20 bg-void px-3 text-ink">
              <option value="personal-data">Donnée personnelle</option><option value="hate">Propos haineux</option><option value="harassment">Harcèlement</option><option value="misinformation">Information trompeuse</option><option value="spam">Spam</option><option value="other">Autre</option>
            </select>
          </label>
          <button className="min-h-11 border border-coral/60 px-4 text-coral" type="submit">Transmettre</button>
          <button className="min-h-11 px-2 text-mist" type="button" onClick={() => setOpen(false)}>Annuler</button>
        </form>
      )}
      <p role="status" className="mt-2 text-mist">{status}</p>
    </div>
  )
}
