import type { Metadata, Viewport } from 'next'
import { Inter, Space_Grotesk, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'
import { EROOM_INLINE_SCRIPT } from '@/eroom/script'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' })
// EROOM : une seule graisse de la police à chasse fixe (la 500 n'apportait qu'une nuance sur quelques libellés).
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-plex-mono',
})

/** URL publique du site, facultative : `NEXT_PUBLIC_SITE_URL` (aucun domaine n'est supposé). */
function siteUrl(): URL | undefined {
  const brut = process.env.NEXT_PUBLIC_SITE_URL
  if (!brut) return undefined
  try {
    return new URL(brut)
  } catch {
    return undefined
  }
}

const TITRE = 'CHRONOS 2046 — Le Musée de Demain'
const DESCRIPTION =
  "Une aventure temporelle immersive : restaurez les mémoires de l'humanité entre 2006 et 2046. Le futur ne se prédit pas. Il se construit."

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: TITRE,
    template: '%s · CHRONOS 2046',
  },
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'fr_FR',
    siteName: 'CHRONOS 2046',
    title: TITRE,
    description: DESCRIPTION,
  },
  twitter: { card: 'summary', title: TITRE, description: DESCRIPTION },
  generator: 'v0.app',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#080D16',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${spaceGrotesk.variable} ${plexMono.variable} bg-void`}
      // Le script EROOM pose data-eroom-level sur <html> avant l'hydratation.
      suppressHydrationWarning
    >
      <head>
        {/* EROOM : étape, niveau de sobriété, mesure et indicateur, avant le chargement des ressources lourdes. */}
        <script dangerouslySetInnerHTML={{ __html: EROOM_INLINE_SCRIPT }} />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
