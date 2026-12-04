import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DATABASE_ID } from '../src/database.js'
import { COLLECTIONS, FUNCTION_OPTIONS } from '../src/constants.js'

const read = (path: string) => readFileSync(path, 'utf8')
const json = (path: string) => JSON.parse(read(path))
const sources = readdirSync('src').filter((file) => file.endsWith('.ts'))

describe('isolation : base Firestore dédiée, aucun repli sur (default)', () => {
  it('la base est `chronos`', () => expect(DATABASE_ID).toBe('chronos'))

  it('`getFirestore` n’est appelé que dans database.ts, et toujours avec DATABASE_ID', () => {
    for (const file of sources) {
      const text = read(`src/${file}`)
      const calls = text.match(/getFirestore\s*\(/g) ?? []
      if (file === 'database.ts') expect(text).toMatch(/getFirestore\(DATABASE_ID\)/)
      else expect(calls, `${file} ne doit pas appeler getFirestore`).toHaveLength(0)
    }
  })

  it('aucune chaîne « (default) » dans le code source', () => {
    for (const file of sources) expect(read(`src/${file}`), file).not.toContain('(default)')
  })

  it('firebase.json (déploiement Functions) ne déclare ni Firestore, ni Storage, ni Hosting', () => {
    const config = json('../../firebase.json')
    expect(Object.keys(config)).toEqual(['functions'])
    expect(config.functions).toHaveLength(1)
    expect(config.functions[0].codebase).toBe('chronos')
  })

  it('la configuration Firestore de déploiement ne vise que la base `chronos`', () => {
    const config = json('../../firebase.firestore-chronos.json')
    expect(Object.keys(config)).toEqual(['firestore'])
    expect(config.firestore).toHaveLength(1)
    expect(config.firestore[0]).toMatchObject({ database: DATABASE_ID, location: 'eur3', rules: 'backend/firestore/chronos.rules', indexes: 'backend/firestore/chronos.indexes.json' })
  })
})

describe('règles Firestore de la base chronos', () => {
  const rules = read('../firestore/chronos.rules')
  it('refus total : aucun `allow` ne peut être vrai', () => {
    const allows = rules.match(/allow [^;]*;/g) ?? []
    expect(allows.length).toBeGreaterThan(0)
    for (const rule of allows) expect(rule).toMatch(/if false;$/)
    expect(rules).not.toMatch(/request\.auth/)
  })
  it('règle finale de refus et huit collections nommées', () => {
    expect(rules).toMatch(/match \/\{document=\*\*\} \{\s*allow read, write: if false;/)
    for (const name of Object.values(COLLECTIONS)) expect(rules).toContain(`match /${name}/`)
  })
})

describe('index Firestore (sept index composites + TTL)', () => {
  const config = json('../firestore/chronos.indexes.json')
  const key = (index: { collectionGroup: string; fields: Array<{ fieldPath: string; order: string }> }) =>
    `${index.collectionGroup}:${index.fields.map((field) => `${field.fieldPath} ${field.order}`).join(',')}`
  const keys = config.indexes.map(key).sort()

  it('couvre exactement les requêtes du backend', () => {
    const expected = ['chronos_capsules', 'chronos_commitments', 'chronos_future_scenarios'].flatMap((name) => [
      `${name}:status ASCENDING,publishedAt DESCENDING`,
      `${name}:status ASCENDING,createdAt ASCENDING`,
    ]).concat('chronos_reports:status ASCENDING,createdAt ASCENDING').sort()
    expect(keys).toEqual(expected)
    expect(keys).toHaveLength(7)
  })

  it('le tri explicite par identifiant suit le sens du dernier champ indexé (sinon index __name__ manquant)', () => {
    const repository = read('src/repository.ts')
    expect(repository).toContain(".orderBy('publishedAt', 'desc').orderBy(FieldPath.documentId(), 'desc')")
    expect(repository).not.toMatch(/orderBy\(FieldPath\.documentId\(\)\)/)
  })

  it('politique TTL sur chronos_rate_limits.expiresAt', () => {
    expect(config.fieldOverrides).toEqual([expect.objectContaining({ collectionGroup: 'chronos_rate_limits', fieldPath: 'expiresAt', ttl: true })])
  })
})

describe('Functions : compte de service dédié et plafonds', () => {
  it('chronos-runtime, jamais le compte par défaut', () => {
    expect(FUNCTION_OPTIONS.serviceAccount).toBe('chronos-runtime@limam-prod.iam.gserviceaccount.com')
  })
  it('région et plafonds de coût approuvés', () => {
    expect(FUNCTION_OPTIONS).toMatchObject({ region: 'europe-west1', minInstances: 0, maxInstances: 3, memory: '256MiB', timeoutSeconds: 30, concurrency: 40 })
  })
})

describe('reproductibilité des dépendances au déploiement (Cloud Build installe avec npm)', () => {
  // Doc buildpacks Node.js : ordre de détection yarn.lock > pnpm-lock.yaml > bun.lock(b) > package-lock.json, npm par défaut.
  const pkg = json('package.json')
  const lock = json('package-lock.json')

  it('package-lock.json est le seul fichier de verrouillage du dossier envoyé (un autre aurait la priorité)', () => {
    const files = readdirSync('.')
    expect(files).toContain('package-lock.json')
    for (const other of ['yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'bun.lockb', 'npm-shrinkwrap.json']) expect(files, other).not.toContain(other)
  })

  it('le verrou correspond à package.json (dépendances directes exactes, mêmes versions)', () => {
    expect(lock.lockfileVersion).toBe(3)
    const root = lock.packages['']
    expect(root.dependencies).toEqual(pkg.dependencies)
    expect(root.devDependencies).toEqual(pkg.devDependencies)
    for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
      expect(version, `${name} doit être figé`).toMatch(/^\d+\.\d+\.\d+$/)
      expect(lock.packages[`node_modules/${name}`]?.version, name).toBe(version)
    }
  })

  it('chaque paquet verrouillé a une URL résolue et une empreinte d’intégrité', () => {
    const entries = Object.entries(lock.packages as Record<string, { resolved?: string; integrity?: string; link?: boolean }>).filter(([path]) => path !== '')
    expect(entries.length).toBeGreaterThan(100)
    for (const [path, entry] of entries) {
      if (entry.link) continue
      expect(entry.resolved, path).toMatch(/^https:\/\/registry\.npmjs\.org\//)
      expect(entry.integrity, path).toMatch(/^sha(256|384|512)-/)
    }
  })

  it('le correctif @grpc/grpc-js 1.14.7 (override de pnpm-workspace.yaml) est aussi appliqué côté npm', () => {
    expect(pkg.overrides).toEqual({ '@grpc/grpc-js': '1.14.7' })
    const versions = Object.entries(lock.packages as Record<string, { version: string }>).filter(([path]) => path.endsWith('node_modules/@grpc/grpc-js')).map(([, entry]) => entry.version)
    expect(versions.length).toBeGreaterThan(0)
    expect(new Set(versions)).toEqual(new Set(['1.14.7']))
  })

  it('Cloud Build n’a rien à exécuter après l’installation : pas de script build ni gcp-build, scripts d’installation désactivés', () => {
    expect(pkg.scripts.build).toBeUndefined()
    expect(pkg.scripts['gcp-build']).toBeUndefined()
    expect(read('.npmrc')).toMatch(/^ignore-scripts=true$/m)
  })

  it('l’envoi contient le code compilé et le verrou, jamais node_modules ni les sources de test', () => {
    const ignore: string[] = json('../../firebase.json').functions[0].ignore
    for (const excluded of ['node_modules', 'src', 'test', 'scripts']) expect(ignore).toContain(excluded)
    for (const kept of ['lib', 'package.json', 'package-lock.json', '.npmrc']) expect(ignore, kept).not.toContain(kept)
    expect(pkg.main).toBe('lib/index.js')
  })
})
