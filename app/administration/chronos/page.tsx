import type { Metadata } from 'next'
import Link from '@/eroom/link'
import { ModerationConsole } from '@/components/community/moderation-console'

export const metadata: Metadata = { title: 'Modération CHRONOS', robots: { index: false, follow: false } }

export default function ModerationPage() {
  return <main id="contenu" className="min-h-dvh bg-void px-5 py-16 text-ink sm:px-8"><div className="mx-auto max-w-5xl"><Link href="/batisseurs" className="text-cyan underline">← Retour à l’agora</Link><p className="mt-12 font-mono text-xs uppercase tracking-[.3em] text-coral">Accès restreint</p><h1 className="mt-4 font-display text-5xl">Modération CHRONOS</h1><p className="mb-12 mt-4 max-w-2xl text-mist">L’authentification Firebase ne suffit pas : le backend vérifie aussi un droit actif dans <code>chronos_moderators</code>.</p><ModerationConsole /></div></main>
}
