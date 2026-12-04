import { test as base } from '@playwright/test'

export * from '@playwright/test'

/**
 * Défi EROOM : le site devient plus sobre à chaque changement de page de la session (niveaux 0 à 4).
 * Les tests fonctionnels vérifient l'expérience complète : chaque chargement de page (page.goto, reload) repart donc
 * d'une session EROOM neuve, au niveau 0, comme avant le défi. La progression elle-même est vérifiée par eroom.spec.ts
 * (qui importe @playwright/test directement, sans cette remise à zéro).
 */
export const test = base.extend({
  context: async ({ context }, provide) => {
    await context.addInitScript(() => {
      try {
        sessionStorage.removeItem('eroom')
      } catch {
        /* stockage indisponible : rien à remettre à zéro */
      }
    })
    await provide(context)
  },
})
