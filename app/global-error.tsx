'use client'

/**
 * Dernier filet de sécurité : remplace le layout racine, donc ni polices ni feuilles de style du musée.
 * Styles en ligne volontaires (palette docs/04). Aucun détail technique affiché ; la progression
 * (localStorage) n'est jamais touchée.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const bouton = {
    minHeight: 44,
    padding: '12px 20px',
    font: '600 12px ui-monospace, monospace',
    letterSpacing: '0.15em',
    textTransform: 'uppercase' as const,
    cursor: 'pointer',
    textDecoration: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    border: '1px solid #54E6E7',
  }
  return (
    <html lang="fr" style={{ background: '#080D16' }}>
      <head>
        <title>Anomalie temporelle · CHRONOS 2046</title>
      </head>
      <body
        style={{
          margin: 0,
          background: '#080D16',
          color: '#F4F5F7',
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <main
          id="contenu"
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '48px 24px',
            maxWidth: 720,
            margin: '0 auto',
            boxSizing: 'border-box',
          }}
        >
          <p
            style={{
              font: '12px ui-monospace, monospace',
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              color: '#F87171',
              margin: 0,
            }}
          >
            Anomalie temporelle
          </p>
          <h1 style={{ fontSize: 'clamp(2rem, 8vw, 3.5rem)', lineHeight: 1.05, margin: '16px 0 0' }}>
            Le musée a perdu le fil du temps.
          </h1>
          <p style={{ fontSize: 18, lineHeight: 1.6, color: '#E2E8F0', margin: '24px 0 0' }}>
            Un incident est survenu. Vos archives restaurées n&apos;ont pas été touchées : votre progression reste
            enregistrée sur cet appareil.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 32 }}>
            <button type="button" onClick={reset} style={{ ...bouton, background: '#54E6E7', color: '#080D16' }}>
              Réessayer
            </button>
            {/* Lien natif volontaire : rechargement complet, le routeur pouvant être dans un état invalide. */}
            <a
              href="/musee"
              style={{ ...bouton, background: 'transparent', color: '#F4F5F7', borderColor: 'rgba(255,255,255,0.25)' }}
            >
              Retourner au hall du musée
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
