'use client'

import Link from '@/eroom/link'
import { usePathname } from 'next/navigation'
import { memo, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { ChronosMark } from './primitives'
import { Dialog } from './dialog'
import { useProgress } from '@/lib/progress'
import { ARCHIVES, ROOMS } from '@/lib/museum-data'
import { cn } from '@/lib/utils'

export const NAV = [
  { n: '01', label: 'Introduction', href: '/?intro=1' },
  { n: '02', label: 'Hall du musée', href: '/musee' },
  { n: '03', label: 'Salles thématiques', href: '/salles/gaia' },
  { n: '04', label: 'Flux temporel', href: '/flux' },
  { n: '05', label: 'Expositions', href: '/exposition/grande-muraille-verte' },
  { n: '06', label: 'Future Lab', href: '/labo' },
  { n: '07', label: 'Terre 2046', href: '/terre' },
  { n: '08', label: 'Archives humaines', href: '/archives-humaines' },
  { n: '09', label: 'Capsule temporelle', href: '/capsule' },
  { n: '10', label: 'Passeport', href: '/passeport' },
  { n: '11', label: 'Épilogue', href: '/final' },
  { n: '12', label: 'Catalogue', href: '/catalogue' },
  { n: '13', label: 'Bâtisseurs de demain', href: '/batisseurs' },
]

export function MuseumShell({ children }: { children: React.ReactNode }) {
  const { ratio, restoredCount, total, percent } = useProgress()
  const pathname = usePathname()
  // Le menu est ouvert pour un chemin donné : toute navigation de route le referme sans effet.
  const [openedAt, setOpenedAt] = useState<string | null>(null)
  const open = openedAt === pathname
  const close = () => setOpenedAt(null)

  return (
    <div className="relative min-h-dvh" style={{ ['--r' as string]: ratio }}>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-cyan focus:px-4 focus:py-2 focus:text-void"
      >
        Aller au contenu
      </a>
      <LivingAmbient ratio={ratio} />

      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-void/90 md:bg-void/70 md:backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 md:px-8">
          <Link href="/musee" className="flex min-h-11 items-center gap-3 text-gold">
            <ChronosMark className="h-8 w-8" />
            <span className="font-display text-sm font-bold tracking-[0.2em] text-ink">
              CHRONOS<span className="text-cyan"> 2046</span>
            </span>
          </Link>

          <Link
            href="/passeport"
            className="hidden min-h-11 items-center gap-3 md:flex"
          >
            <span className="font-mono text-[11px] uppercase tracking-widest text-mist">Mémoire restaurée</span>
            <span className="flex gap-0.5" aria-hidden="true">
              {ARCHIVES.map((a, i) => (
                <span
                  key={a.id}
                  className={cn(
                    'h-3 w-1.5 transition-colors duration-700',
                    i < restoredCount ? 'bg-gold' : 'bg-white/10',
                  )}
                />
              ))}
            </span>
            <span className="font-mono text-xs text-gold">{percent}%</span>
            <span className="sr-only">
              , {restoredCount} archives sur {total}. Ouvrir le passeport.
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setOpenedAt(pathname)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="flex min-h-11 min-w-11 items-center gap-2 border border-white/15 px-3 py-2 font-mono text-xs uppercase tracking-widest text-ink hover:border-cyan hover:text-cyan"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            Explorer
          </button>
        </div>
      </header>

      <Dialog open={open} onClose={close} labelledBy="menu-chronos-titre">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 md:px-8">
          <p id="menu-chronos-titre" className="font-mono text-xs uppercase tracking-[0.25em] text-mist">
            Navigation du musée
          </p>
          <button
            type="button"
            onClick={close}
            className="flex min-h-11 min-w-11 items-center gap-2 border border-white/15 px-3 py-2 font-mono text-xs uppercase tracking-widest text-ink hover:border-cyan hover:text-cyan"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Fermer
          </button>
        </div>
        <nav aria-label="Menu principal" className="mx-auto grid max-w-[1440px] gap-10 px-4 pb-16 md:grid-cols-[1.4fr_1fr] md:px-8">
          <ol className="flex flex-col">
            {NAV.map((item) => {
              const active =
                item.href.split('?')[0] === pathname ||
                (item.n === '03' && pathname.startsWith('/salles')) ||
                (item.n === '05' && pathname.startsWith('/exposition'))
              return (
                <li key={item.n} className="border-b border-white/5">
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group flex items-baseline gap-4 py-3 font-display text-2xl font-medium transition-colors md:text-4xl',
                      active ? 'text-cyan' : 'text-ink hover:text-gold',
                    )}
                  >
                    <span className="font-mono text-xs text-mist">{item.n}</span>
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ol>
          <div>
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-mist">Salles du musée</p>
            <ul className="grid grid-cols-2 gap-px bg-white/5">
              {ROOMS.map((r) => (
                <li key={r.slug} className="bg-void">
                  <Link
                    href={`/salles/${r.slug}`}
                    onClick={close}
                    className="flex min-h-11 flex-col gap-1 p-4 hover:bg-deep"
                    style={{ borderLeft: `2px solid ${r.accent}` }}
                  >
                    <span className="font-display text-lg font-bold tracking-wider">{r.name}</span>
                    <span className="text-xs text-mist">{r.domain}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-8 max-w-sm text-sm leading-relaxed text-mist">
              Votre progression est conservée sur cet appareil uniquement. Aucun compte n&apos;est nécessaire
              pour explorer le musée.
            </p>
          </div>
        </nav>
      </Dialog>

      <main id="contenu" className="relative z-10 pt-16">
        {children}
      </main>
    </div>
  )
}

const LivingAmbient = memo(function LivingAmbient({ ratio }: { ratio: number }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0 transition-[background] duration-[2000ms]"
        style={{
          background: `radial-gradient(ellipse 80% 60% at 50% 0%, rgba(84,230,231,${0.03 + ratio * 0.1}), transparent 60%), radial-gradient(ellipse 60% 50% at 85% 100%, rgba(80,201,154,${ratio * 0.12}), transparent 60%), radial-gradient(ellipse 50% 40% at 0% 70%, rgba(233,199,123,${0.02 + ratio * 0.08}), transparent 60%)`,
        }}
      />
      <div
        className="absolute inset-0 transition-opacity duration-[2000ms]"
        style={{
          opacity: 0.15 + ratio * 0.35,
          backgroundImage:
            'linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)',
          backgroundSize: '96px 96px',
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)',
        }}
      />
      <svg className="absolute inset-0 h-full w-full transition-opacity duration-[2000ms]" style={{ opacity: 0.5 * (1 - ratio) }}>
        <line x1="12%" y1="0" x2="28%" y2="100%" stroke="#F87171" strokeOpacity="0.08" />
        <line x1="70%" y1="0" x2="58%" y2="100%" stroke="#F87171" strokeOpacity="0.06" />
        <line x1="0" y1="40%" x2="100%" y2="62%" stroke="#94A3B8" strokeOpacity="0.05" strokeDasharray="6 14" />
      </svg>
      <div className="eroom-deco grain absolute inset-0 opacity-[0.04] max-md:hidden" />
    </div>
  )
})
