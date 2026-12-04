'use client'

import Link from '@/eroom/link'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowUpRight, Radio, ShieldCheck, Sparkles } from 'lucide-react'
import { communityApi, communityConfigured, demoActive } from '@/lib/community/api'
import type { CapsulePublic, CommitmentPublic, CommunityStats, ScenarioPublic } from '@/lib/community/contracts'
import { ReportControl } from './report-control'

type Data = { capsules: CapsulePublic[]; commitments: CommitmentPublic[]; scenarios: ScenarioPublic[]; stats: CommunityStats | null }
const empty: Data = { capsules: [], commitments: [], scenarios: [], stats: null }

function Empty({ children }: { children: React.ReactNode }) { return <p className="border-l border-dashed border-white/25 py-4 pl-5 text-sm text-mist">{children}</p> }
function Field({ label, name, max = 280, area = false, required = true }: { label: string; name: string; max?: number; area?: boolean; required?: boolean }) {
  const classes = 'min-h-12 w-full border border-white/20 bg-void/80 px-4 py-3 text-ink outline-none focus:border-cyan'
  return <label className="grid gap-2 text-sm text-mist">{label}{area ? <textarea required={required} name={name} maxLength={max} rows={4} className={classes} /> : <input required={required} name={name} maxLength={max} className={classes} />}</label>
}

export function CommunityMuseum() {
  const [data, setData] = useState<Data>(empty)
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>(communityConfigured() ? 'loading' : 'unavailable')
  const [notice, setNotice] = useState('')

  const refresh = async () => {
    if (!communityConfigured()) { setState('unavailable'); return }
    setState('loading')
    try {
      const [stats, capsules, commitments, scenarios] = await Promise.all([communityApi.stats(), communityApi.capsules(), communityApi.commitments(), communityApi.scenarios()])
      setData({ stats, capsules: capsules.items, commitments: commitments.items, scenarios: scenarios.items }); setState('ready')
    } catch { setState('unavailable') }
  }
  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0)
    return () => window.clearTimeout(timer)
  }, [])

  const submit = (kind: 'capsule' | 'commitment' | 'scenario') => async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setNotice('Transmission sécurisée…')
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form))
    try {
      if (kind === 'capsule') await communityApi.createCapsule({ title: values.title, message: values.message, signature: values.signature || undefined, consent: values.consent === 'yes' })
      if (kind === 'commitment') await communityApi.createCommitment({ commitment: values.commitment, horizon: values.horizon, signature: values.signature || undefined, consent: values.consent === 'yes' })
      if (kind === 'scenario') {
        const keys = ['energy', 'environment', 'water', 'health', 'education', 'technology'] as const
        const allocations = Object.fromEntries(keys.map((key) => [key, Number(values[key])]))
        await communityApi.shareScenario({ title: values.title, summary: values.summary, allocations, consent: values.consent === 'yes' })
      }
      form.reset(); setNotice('Contribution reçue. Elle restera invisible jusqu’à sa validation humaine.')
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Transmission impossible.') }
  }

  return (
    <div className="min-h-dvh overflow-hidden bg-void text-ink">
      <section className="relative border-b border-white/10 px-5 py-20 sm:px-8 md:py-28">
        <div className="pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" style={{ backgroundImage: 'radial-gradient(circle at 78% 18%, rgba(84,230,231,.18), transparent 24%), linear-gradient(115deg, transparent 45%, rgba(233,199,123,.08) 45.2%, transparent 45.5%)' }} />
        <div className="relative mx-auto max-w-6xl">
          <p className="font-mono text-xs uppercase tracking-[.35em] text-cyan">Salle 13 · Agora temporelle</p>
          <h1 className="mt-5 max-w-4xl font-display text-5xl font-semibold leading-[.95] sm:text-7xl md:text-8xl">Les bâtisseurs<br /><span className="text-gold">de demain</span></h1>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-mist">Un espace collectif où les intentions de 2026 attendent la lumière de la modération avant de rejoindre la mémoire publique.</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <a href="#contribuer" className="inline-flex min-h-12 items-center gap-2 bg-cyan px-6 font-mono text-xs uppercase tracking-widest text-void">Déposer une trace <ArrowUpRight className="size-4" aria-hidden="true" /></a>
            <Link href="/capsule" className="inline-flex min-h-12 items-center border border-white/20 px-6 text-sm text-ink">Ma capsule privée reste sur cet appareil</Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        {demoActive() && <div role="note" className="mb-10 border border-gold/50 bg-gold/5 p-5 text-sm"><strong className="text-gold">Mode démonstration</strong> — consultation seulement, aucune écriture réseau.</div>}
        {state === 'loading' && <p role="status" className="mb-10 animate-pulse text-mist">Synchronisation de l’agora…</p>}
        {state === 'unavailable' && <div role="status" className="mb-12 border-l-2 border-coral bg-coral/5 p-5"><p className="font-semibold">L’agora en ligne est momentanément silencieuse.</p><p className="mt-2 text-sm text-mist">Le musée, les défis et votre capsule privée continuent de fonctionner. Aucun contenu de remplacement n’est inventé.</p><button type="button" onClick={() => void refresh()} className="mt-3 min-h-11 text-cyan underline">Réessayer</button></div>}

        {data.stats && <dl aria-label="Statistiques communautaires vérifiées" className="mb-20 grid grid-cols-3 border-y border-white/10 py-6">
          {([['Capsules', data.stats.capsules], ['Engagements', data.stats.commitments], ['Scénarios', data.stats.scenarios]] as const).map(([label, value]) => <div key={label} className="border-r border-white/10 px-3 last:border-r-0 sm:px-8"><dt className="font-mono text-[10px] uppercase tracking-widest text-mist">{label}</dt><dd className="mt-2 font-display text-3xl text-gold sm:text-5xl">{value}</dd></div>)}
        </dl>}

        <section aria-labelledby="capsules-titre" className="mb-24 grid gap-10 md:grid-cols-[.7fr_1.3fr]">
          <div><Radio className="size-7 text-cyan" aria-hidden="true" /><h2 id="capsules-titre" className="mt-4 font-display text-4xl">Capsules collectives</h2><p className="mt-3 text-mist">Messages approuvés, adressés à 2046.</p></div>
          <div className="divide-y divide-white/10 border-t border-white/20">{data.capsules.length ? data.capsules.map((item) => <article key={item.id} className="py-7"><p className="font-mono text-xs uppercase tracking-widest text-gold">{item.title}</p><blockquote className="mt-3 text-xl leading-relaxed">{item.message}</blockquote>{item.signature && <p className="mt-3 text-sm text-mist">— {item.signature}</p>}<ReportControl kind="capsule" id={item.id} /></article>) : <Empty>Aucune capsule approuvée pour le moment.</Empty>}</div>
        </section>

        <section aria-labelledby="engagements-titre" className="mb-24">
          <h2 id="engagements-titre" className="font-display text-4xl">Mur des engagements</h2>
          <div className="mt-8 grid gap-px bg-white/10 md:grid-cols-2">{data.commitments.length ? data.commitments.map((item, index) => <article key={item.id} className="relative bg-deep p-6 sm:p-8"><span className="absolute right-5 top-4 font-mono text-5xl text-white/5">{String(index + 1).padStart(2, '0')}</span><p className="font-mono text-xs text-hope">Horizon {item.horizon}</p><p className="mt-5 text-xl leading-relaxed">{item.commitment}</p><ReportControl kind="commitment" id={item.id} /></article>) : <Empty>Aucun engagement approuvé pour le moment.</Empty>}</div>
        </section>

        <section aria-labelledby="scenarios-titre" className="mb-24 border-y border-white/10 py-14">
          <div className="flex items-center gap-3"><Sparkles className="text-gold" aria-hidden="true" /><h2 id="scenarios-titre" className="font-display text-4xl">Futurs partagés</h2></div>
          <div className="mt-8 space-y-8">{data.scenarios.length ? data.scenarios.map((item) => <article key={item.id} className="grid gap-5 md:grid-cols-[1fr_1.2fr]"><h3 className="font-display text-2xl text-cyan">{item.title}</h3><div><p className="leading-relaxed text-mist">{item.summary}</p><p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-mist">Scénario imaginé · pas une prédiction</p><ReportControl kind="scenario" id={item.id} /></div></article>) : <Empty>Aucun scénario approuvé pour le moment.</Empty>}</div>
        </section>

        <section id="contribuer" aria-labelledby="contribuer-titre" className="scroll-mt-24">
          <div className="max-w-3xl"><ShieldCheck className="text-hope" aria-hidden="true" /><h2 id="contribuer-titre" className="mt-4 font-display text-4xl">Confier une trace</h2><p className="mt-4 text-mist">Le partage est facultatif. Votre texte sera envoyé pour modération, séparément de votre capsule privée locale. Ne partagez aucune donnée personnelle.</p></div>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            <Contribution title="Capsule publique" onSubmit={submit('capsule')}><Field label="Titre" name="title" max={80} /><Field label="Message à 2046" name="message" max={600} area /><Field label="Signature facultative" name="signature" max={60} required={false} /></Contribution>
            <Contribution title="Engagement" onSubmit={submit('commitment')}><Field label="Mon engagement" name="commitment" max={280} area /><label className="grid gap-2 text-sm text-mist">Horizon<select name="horizon" className="min-h-12 border border-white/20 bg-void px-4 text-ink"><option>2030</option><option>2040</option><option>2046</option></select></label><Field label="Signature facultative" name="signature" max={60} required={false} /></Contribution>
            <Contribution title="Scénario Future Lab" onSubmit={submit('scenario')}><Field label="Titre" name="title" max={80} /><Field label="Résumé" name="summary" max={500} area /><div className="grid grid-cols-2 gap-2">{['energy', 'environment', 'water', 'health', 'education', 'technology'].map((key) => <label key={key} className="text-xs text-mist">{key}<input required name={key} type="number" min="0" max="100" defaultValue={key === 'energy' || key === 'water' ? 20 : 15} className="mt-1 min-h-11 w-full border border-white/20 bg-void px-2 text-ink" /></label>)}</div></Contribution>
          </div>
          <p role="status" className="mt-6 min-h-6 text-sm text-cyan">{notice}</p>
        </section>
      </div>
    </div>
  )
}

function Contribution({ title, onSubmit, children }: { title: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; children: React.ReactNode }) {
  return <form onSubmit={onSubmit} className="flex flex-col gap-4 border-t-2 border-cyan bg-deep p-5 sm:p-6"><h3 className="font-display text-2xl">{title}</h3>{children}<label className="flex gap-3 text-xs leading-relaxed text-mist"><input required type="checkbox" name="consent" value="yes" className="mt-1 size-4 accent-cyan" />J’accepte explicitement l’envoi et la modération de cette contribution pour une éventuelle publication.</label><button type="submit" className="mt-auto min-h-12 bg-ink px-5 font-mono text-xs uppercase tracking-widest text-void hover:bg-cyan">Envoyer pour modération</button></form>
}
