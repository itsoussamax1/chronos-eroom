import type { MetadataRoute } from 'next'

// Déjà statique en build normal ; explicite pour l'export statique (Firebase Hosting, scripts/build-firebase.mjs).
export const dynamic = 'force-static'

/** Origine publique facultative (jamais inventée) : `NEXT_PUBLIC_SITE_URL`, sinon l'hôte de production Vercel. */
function origine(): string | undefined {
  const brut = process.env.NEXT_PUBLIC_SITE_URL
  if (brut) {
    try {
      return new URL(brut).origin
    } catch {
      return undefined
    }
  }
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return vercel ? `https://${vercel}` : undefined
}

export default function robots(): MetadataRoute.Robots {
  const base = origine()
  return {
    rules: { userAgent: '*', allow: '/' },
    // Sans origine connue, la ligne Sitemap est omise (elle exige une URL absolue).
    ...(base ? { sitemap: `${base}/sitemap.xml` } : {}),
  }
}
