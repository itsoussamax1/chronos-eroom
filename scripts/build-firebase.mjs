// Export statique de CHRONOS pour Firebase Hosting, et déploiement facultatif (--deploy).
// Cible FIGÉE : le projet personnel chronos-2046-mf6jt, Hosting uniquement (aucune fonction, aucune base).
// Ne vise jamais limam-prod (projet partagé, autre application) ni un autre projet.
//
//   pnpm build:firebase      → dossier out/ (site statique)
//   pnpm deploy:firebase     → build puis `firebase deploy --only hosting` vers chronos-2046-mf6jt
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const PROJECT = 'chronos-2046-mf6jt'
// Adresse principale : site Hosting chronos-eroom ; l'adresse du projet (chronos-2046-mf6jt.web.app) y redirige (301).
const SITE_URL = 'https://chronos-eroom.web.app'

// Next 16 ne compile pas robots.ts / sitemap.ts quand le chemin contient une apostrophe (ex. « Nuit de l'info »).
if (process.cwd().includes("'")) {
  console.error(
    `Chemin non pris en charge par Next 16 (apostrophe) : ${process.cwd()}\n` +
      'Copier le projet dans un dossier sans apostrophe, par exemple :\n' +
      '  robocopy "<ce dossier>" C:\\chronos /MIR /XD node_modules .next out test-results\n',
  )
  process.exit(1)
}

const run = (cmd, args, env = {}) => {
  // Commande et arguments sont des constantes de ce fichier (aucune donnée extérieure) : une seule chaîne pour le shell.
  const r = spawnSync([cmd, ...args].join(' '), { stdio: 'inherit', shell: true, env: { ...process.env, ...env } })
  if (r.status !== 0) process.exit(r.status ?? 1)
}

run('npx', ['next', 'build', '--webpack'], {
  CHRONOS_STATIC_EXPORT: '1',
  NEXT_PUBLIC_SITE_URL: SITE_URL,
  // Aucun backend communautaire : /batisseurs reste dans son état « service indisponible », sans requête externe.
  NEXT_PUBLIC_CHRONOS_API_BASE_URL: '',
  NEXT_PUBLIC_FIREBASE_APP_ID: '',
})
if (!existsSync('out/index.html')) {
  console.error('Export introuvable : out/index.html')
  process.exit(1)
}
console.log(`\nExport prêt dans out/ (site : ${SITE_URL}).`)

if (process.argv.includes('--deploy')) {
  run('npx', ['--yes', 'firebase-tools@latest', 'deploy', '--only', 'hosting', '--config', 'firebase.hosting.json', '--project', PROJECT])
}
