'use client'

import { useState, type FormEvent } from 'react'
import { communityApi, demoActive } from '@/lib/community/api'
import { firebaseConfigured, signInModerator } from '@/lib/community/firebase'
import type { OpenReport, PendingContribution } from '@/lib/community/contracts'

export function ModerationConsole() {
  const [items, setItems] = useState<PendingContribution[]>([])
  const [reports, setReports] = useState<OpenReport[]>([])
  const [message, setMessage] = useState('')
  const [authenticated, setAuthenticated] = useState(false)

  const load = async () => {
    const data = await communityApi.moderation()
    setItems(data.items); setReports(data.reports); setAuthenticated(true)
  }
  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setMessage('Vérification…')
    const data = new FormData(event.currentTarget)
    try { await signInModerator(String(data.get('email')), String(data.get('password'))); await load(); setMessage('Session CHRONOS vérifiée.') }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Authentification impossible.') }
  }
  const decide = async (item: PendingContribution, decision: 'approved' | 'rejected') => {
    try { await communityApi.moderate({ kind: item.kind, contributionId: item.id, decision }); await load(); setMessage(`Contribution ${decision === 'approved' ? 'approuvée' : 'rejetée'}.`) }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Action impossible.') }
  }
  const remove = async (kind: string, id: string) => {
    try { await communityApi.delete({ kind, contributionId: id, reason: 'Suppression après signalement et revue humaine.' }); await load(); setMessage('Contribution supprimée et action journalisée.') }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Suppression impossible.') }
  }

  if (!firebaseConfigured()) return <p role="alert" className="border-l-2 border-coral p-5">Console inactive : aucune application Firebase CHRONOS n’est configurée dans cet environnement.</p>
  if (demoActive()) return <p role="alert" className="border-l-2 border-gold p-5">La modération est désactivée en mode démonstration.</p>
  return <div>
    {!authenticated && <form onSubmit={login} className="grid max-w-md gap-4" aria-label="Authentification de modération">
      <label className="grid gap-2">Adresse autorisée<input required name="email" type="email" autoComplete="username" className="min-h-12 border border-white/20 bg-void px-4" /></label>
      <label className="grid gap-2">Mot de passe<input required name="password" type="password" autoComplete="current-password" className="min-h-12 border border-white/20 bg-void px-4" /></label>
      <button className="min-h-12 bg-cyan px-5 text-void">Ouvrir la console protégée</button>
    </form>}
    {authenticated && <>
      <section aria-labelledby="attente"><h2 id="attente" className="font-display text-3xl">En attente</h2>
        {items.length === 0 ? <p className="mt-4 text-mist">Aucune contribution en attente.</p> : <ul className="mt-5 divide-y divide-white/10">{items.map((item) => <li key={`${item.kind}:${item.id}`} className="py-6"><p className="font-mono text-xs uppercase text-cyan">{item.kind} · {item.id}</p><p className="mt-3 max-w-3xl break-words">{String(item.title ?? item.message ?? item.commitment ?? item.summary ?? '')}</p><div className="mt-4 flex gap-3"><button onClick={() => void decide(item, 'approved')} className="min-h-11 bg-hope px-4 text-void">Approuver</button><button onClick={() => void decide(item, 'rejected')} className="min-h-11 border border-coral px-4 text-coral">Rejeter</button></div></li>)}</ul>}
      </section>
      <section aria-labelledby="signalements" className="mt-14"><h2 id="signalements" className="font-display text-3xl">Signalements ouverts</h2>
        {reports.length === 0 ? <p className="mt-4 text-mist">Aucun signalement ouvert.</p> : <ul className="mt-5 divide-y divide-white/10">{reports.map((report) => <li key={report.id} className="py-5"><p>{report.reason} · {report.kind} · {report.contributionId}</p>{report.details && <p className="mt-2 text-mist">{report.details}</p>}<button onClick={() => void remove(report.kind, report.contributionId)} className="mt-3 min-h-11 border border-coral px-4 text-coral">Supprimer le contenu signalé</button></li>)}</ul>}
      </section>
    </>}
    <p role="status" className="mt-8 text-cyan">{message}</p>
  </div>
}
