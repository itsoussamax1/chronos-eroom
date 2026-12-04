import type { MetadataRoute } from 'next'

// Déjà statique en build normal ; explicite pour l'export statique (Firebase Hosting, scripts/build-firebase.mjs).
export const dynamic = 'force-static'
import { ARCHIVES, ROOMS } from '@/lib/museum-data'

/** Origine publique facultative (jamais inventée) : `NEXT_PUBLIC_SITE_URL`, sinon l'hôte de production Vercel. */
function origine(): string {
  const brut = process.env.NEXT_PUBLIC_SITE_URL
  if (brut) {
    try {
      return new URL(brut).origin
    } catch {
      return ''
    }
  }
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  // Repli : chemins relatifs, sans domaine inventé.
  return vercel ? `https://${vercel}` : ''
}

const ROUTES_STATIQUES = [
  '/',
  '/musee',
  '/flux',
  '/labo',
  '/terre',
  '/archives-humaines',
  '/catalogue',
  '/batisseurs',
  '/capsule',
  '/passeport',
  '/final',
]

export default function sitemap(): MetadataRoute.Sitemap {
  const base = origine()
  const chemins = [
    ...ROUTES_STATIQUES,
    ...ROOMS.map((r) => `/salles/${r.slug}`),
    ...ARCHIVES.map((a) => `/exposition/${a.id}`),
  ]
  return chemins.map((chemin) => ({ url: `${base}${chemin}` }))
}
