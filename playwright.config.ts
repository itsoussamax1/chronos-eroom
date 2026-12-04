import { defineConfig, devices } from '@playwright/test'

// Port propre à chaque répertoire de travail (worktrees en parallèle) : un test ne vise jamais le build d'un autre.
const hash = [...process.cwd()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
const PORT = Number(process.env.PW_PORT) || 3200 + (hash % 700)
const crossBrowserProjects = process.env.PW_CROSS_BROWSER === '1'
  ? [
      { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
      { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    ]
  : []
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  webServer: {
    command: `pnpm build && pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Permet au lead de réutiliser un build de production déjà lancé pour la
    // régression complète et les preuves visuelles. En CI, Playwright lance
    // toujours la commande quand aucun serveur ne répond sur ce port.
    reuseExistingServer: true,
    timeout: 240_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    ...crossBrowserProjects,
  ],
})
