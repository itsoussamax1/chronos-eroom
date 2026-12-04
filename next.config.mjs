function origin(value) {
  if (!value) return ''
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.origin : ''
  } catch { return '' }
}

const communityOrigin = origin(process.env.NEXT_PUBLIC_CHRONOS_API_BASE_URL)
const firebaseEnabled = Boolean(process.env.NEXT_PUBLIC_FIREBASE_APP_ID)
// Hôtes réellement utilisés par le SDK Firebase 13 (vérifiés dans node_modules et en navigateur, docs/RELEASE-READINESS.md) :
// échange App Check = content-firebaseappcheck.googleapis.com ; reCAPTCHA (v3 ou Enterprise) = www.google.com/recaptcha/
// (script api.js | enterprise.js, iframe, XHR) et www.gstatic.com/recaptcha/. Chemins restreints, aucun hôte entier.
const connectSources = ["'self'", communityOrigin, ...(firebaseEnabled ? ['https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://content-firebaseappcheck.googleapis.com', 'https://www.google.com/recaptcha/'] : [])].filter(Boolean)
const scriptSources = ["'self'", "'unsafe-inline'", ...(process.env.NODE_ENV === 'development' ? ["'unsafe-eval'"] : []), ...(firebaseEnabled ? ['https://www.google.com/recaptcha/', 'https://www.gstatic.com/recaptcha/'] : [])]

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  {
    // Next injects inline bootstrap scripts; 'unsafe-inline' for scripts is the documented trade-off
    // (docs/11-SECURITY.md) until a nonce-based CSP is adopted. No third-party origins are allowed.
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `script-src ${scriptSources.join(' ')}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      `connect-src ${connectSources.join(' ')}`,
      ...(firebaseEnabled ? ["frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/"] : []),
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
  },
]

// Export statique pour Firebase Hosting (`pnpm build:firebase`) : aucun serveur Next, donc ni optimiseur d'images
// ni headers() ; les en-têtes équivalents sont dans firebase.hosting.json. Les autres modes (next start, Vercel)
// sont inchangés.
const staticExport = process.env.CHRONOS_STATIC_EXPORT === '1'

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(staticExport ? { output: 'export' } : {}),
  env: { NEXT_PUBLIC_STATIC_IMAGES: staticExport ? '1' : '' },
  // Next 16.4 active le CLI TypeScript par défaut. Sous Node 24, son processus
  // détaché peut terminer avant que `--showConfig` ait vidé stdout, ce qui fait
  // échouer le build webpack alors que `tsc --noEmit` est vert. L'API du
  // TypeScript 5.7.3 verrouillé fournit le même contrôle sans ce défaut.
  experimental: {
    useTypeScriptCli: false,
    // Le worker webpack masque ses diagnostics et peut être bloqué dans les
    // environnements CI/sandbox. Le build reste parallèle au niveau webpack.
    webpackBuildWorker: false,
  },
  // T15 : l'optimiseur Next est actif (hébergement Vercel / `next start`, pas d'export statique :
  // docs/14-DEPLOYMENT.md). Les sources (public/images/*.png, 1376-1408 px de large) sont servies en
  // AVIF puis WebP à la largeur demandée. Si un export statique devenait nécessaire, remettre
  // `unoptimized: true` et référencer les .webp/.avif pré-générés par scripts/optimize-images.mjs
  // (voir docs/PERF.md). Les largeurs dépassant celle des sources (1408) ne sont jamais agrandies.
  images: {
    // Export statique : variantes AVIF/WebP pré-générées, choisies par eroom/eroom-image.tsx (pas d'optimiseur).
    ...(staticExport ? { unoptimized: true } : {}),
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1440],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    if (staticExport) return []
    return [
      // Documents HTML : en-têtes de sécurité complets (inchangés). Défi EROOM : ils ne sont plus répétés sur les
      // fichiers statiques (JS, CSS, polices, images, icône) ni sur les réponses de données RSC des navigations
      // internes, où CSP, X-Frame-Options, Referrer-Policy et Permissions-Policy n'ont aucun effet (un navigateur
      // ne les applique qu'au document) : ≈ 430 octets de moins par fichier, pour chaque visiteur.
      {
        source: '/((?!_next/static/|_next/image|images/|icon\\.svg|apple-icon\\.png).*)',
        missing: [{ type: 'header', key: 'rsc' }],
        headers: securityHeaders,
      },
      // Tous les fichiers gardent nosniff : il protège justement les scripts et feuilles de style (type MIME strict).
      { source: '/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }] },
      // Icône d'onglet : le navigateur la redemandait à chaque navigation interne (304, ≈ 0,7 Ko, deux fois).
      { source: '/icon.svg', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
    ]
  },
}

export default nextConfig
