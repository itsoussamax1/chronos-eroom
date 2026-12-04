import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('garde-fous de publication', () => {
  it('vercel.json désactive tout déploiement Git automatique', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8'))
    expect(config.git).toEqual({ deploymentEnabled: false })
  })

  it('Firebase Hosting : configuration séparée, Hosting seul, projet personnel figé (jamais limam-prod)', () => {
    const hosting = JSON.parse(readFileSync('firebase.hosting.json', 'utf8'))
    expect(Object.keys(hosting)).toEqual(['hosting'])
    // Deux sites du projet personnel : chronos-eroom (le site) et l'adresse du projet, qui y redirige (301).
    const [main, alias] = hosting.hosting
    expect(main.site).toBe('chronos-eroom')
    expect(main.public).toBe('out')
    expect(alias.site).toBe('chronos-2046-mf6jt')
    expect(alias.ignore).toEqual(['**'])
    // La racine « / » a sa propre règle : `/:path*` ne la couvre pas sur Firebase Hosting (vérifié en ligne : 404).
    expect(alias.redirects).toEqual([
      { source: '/', destination: 'https://chronos-eroom.web.app/', type: 301 },
      { source: '/:path*', destination: 'https://chronos-eroom.web.app/:path', type: 301 },
    ])
    expect(hosting.hosting).toHaveLength(2)
    const script = readFileSync('scripts/build-firebase.mjs', 'utf8')
    expect(script).toContain("const PROJECT = 'chronos-2046-mf6jt'")
    expect(script).toContain("const SITE_URL = 'https://chronos-eroom.web.app'")
    expect(script).toContain("'--only', 'hosting'")
    expect(script).toContain("'--config', 'firebase.hosting.json'")
    expect(script).not.toMatch(/limam-prod'|--only', 'functions|firestore/)
    // Le firebase.json du backend ne gagne pas de section Hosting (un `firebase deploy` y viserait limam-prod).
    expect(JSON.parse(readFileSync('firebase.json', 'utf8')).hosting).toBeUndefined()
  })

  it('Firebase Hosting : même CSP que next.config.mjs sur les documents', async () => {
    const config = (await import('../next.config.mjs')).default
    const rules = await config.headers!()
    const csp = rules[0]!.headers.find((h) => h.key === 'Content-Security-Policy')!.value
    const hosting = JSON.parse(readFileSync('firebase.hosting.json', 'utf8'))
    const doc = hosting.hosting[0].headers.find((r: { regex?: string }) => r.regex)
    expect(doc.headers.find((h: { key: string }) => h.key === 'Content-Security-Policy').value).toBe(csp)
  })

  it.skipIf(!existsSync('.git'))('aucun fichier d’environnement ni secret n’est suivi par Git', async () => {
    const { execFileSync } = await import('node:child_process')
    const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n')
    expect(tracked.filter((file) => /(^|\/)\.env(\.|$)|\.pem$|\.p12$|service-?account.*\.json$|\.runtimeconfig\.json$/i.test(file))).toEqual([])
  })
})
