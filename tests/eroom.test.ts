// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { eroomBoot, type EroomApi } from '@/eroom/boot'
import { EROOM_CONFIG } from '@/eroom/config'
import { EROOM_INLINE_SCRIPT } from '@/eroom/script'

const KB = 1000
type Entry = { name: string; startTime: number; transferSize: number; decodedBodySize: number; entryType?: string }
let observers: ((entries: Entry[]) => void)[] = []
let now = 0

/** Simule l'arrivée d'entrées Resource Timing (tous les observateurs, comme le navigateur). */
const emit = (...entries: Partial<Entry>[]) =>
  observers[1]?.(entries.map((e) => ({ name: `${location.origin}/x.js`, startTime: now, transferSize: 0, decodedBodySize: 1, ...e })))

const api = () => (window as unknown as { EROOM: EroomApi }).EROOM

function boot() {
  delete (window as unknown as { EROOM?: unknown }).EROOM
  observers = []
  eroomBoot(EROOM_CONFIG)
}

/** Navigation interne : clic sur un lien (frontière), puis changement d'adresse (comme le routeur Next). */
function clickNav(path: string, clickAt: number, pushAt = clickAt + 50) {
  const a = document.createElement('a')
  a.href = path
  document.body.appendChild(a)
  now = clickAt
  a.addEventListener('click', (e) => e.preventDefault())
  a.click()
  a.remove()
  now = pushAt
  history.pushState(null, '', path)
}

// Isolation : chaque test a sa propre instance (le script modifie history et pose des écouteurs globaux).
const origPush = history.pushState
const origReplace = history.replaceState
let added: [EventTarget, string, EventListenerOrEventListenerObject, boolean | AddEventListenerOptions | undefined][] = []

beforeEach(() => {
  history.replaceState(null, '', '/')
  sessionStorage.clear()
  added = []
  for (const target of [window, document] as EventTarget[]) {
    const orig = target.addEventListener.bind(target)
    vi.spyOn(target, 'addEventListener').mockImplementation((type, fn, opts) => {
      if (fn) added.push([target, type, fn, opts])
      orig(type, fn, opts)
    })
  }
  now = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.stubGlobal(
    'PerformanceObserver',
    class {
      constructor(private cb: (l: { getEntries: () => Entry[] }) => void) {}
      observe() {
        observers.push((entries) => this.cb({ getEntries: () => entries }))
      }
    },
  )
})
afterEach(() => {
  for (const [target, type, fn, opts] of added) target.removeEventListener(type, fn, opts)
  history.pushState = origPush
  history.replaceState = origReplace
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('EROOM : script d’amorçage', () => {
  it('est autonome et sérialisable (injecté tel quel dans <head>)', () => {
    expect(EROOM_INLINE_SCRIPT.startsWith('(function')).toBe(true)
    expect(EROOM_INLINE_SCRIPT).toContain('"floor":50000')
    expect(() => new Function(EROOM_INLINE_SCRIPT)).not.toThrow()
  })

  it('première page : niveau 0, page de référence, budget infini', () => {
    boot()
    expect(api().level).toBe(0)
    expect(api().budget).toBe(Infinity)
    expect(document.documentElement.getAttribute('data-eroom-level')).toBe('0')
    emit({ transferSize: 300 * KB, startTime: 0 })
    expect(api().used).toBe(300 * KB)
  })

  it('navigation interne : nouvelle étape, budget = 2/3 de la page précédente, octets rattachés par instant de départ', () => {
    boot()
    emit({ transferSize: 300 * KB, startTime: 10 })
    // Données de la route demandées au clic (t = 1000), avant le changement d'adresse (t = 1050).
    now = 1010
    emit({ transferSize: 8 * KB, startTime: 1010, name: `${location.origin}/musee?_rsc=1` })
    clickNav('/musee', 1000)
    expect(api().pages).toHaveLength(2)
    expect(api().level).toBe(1)
    expect(api().used).toBe(8 * KB)
    expect(api().pages[0].b).toBe(300 * KB)
    expect(api().budget).toBeCloseTo(200 * KB)
    // Ressource différée de la page précédente (partie avant la frontière) : reste à la page précédente.
    emit({ transferSize: 5 * KB, startTime: 900 })
    expect(api().pages[0].b).toBe(305 * KB)
  })

  it('applique le plancher : budget = max(50 Ko, 2/3 x précédente)', () => {
    boot()
    emit({ transferSize: 30 * KB, startTime: 0 })
    clickNav('/flux', 100)
    expect(api().budget).toBe(EROOM_CONFIG.floor)
  })

  it('le niveau suit l’étape et plafonne à 4 ; revisiter une page la rend plus sobre', () => {
    boot()
    const path = ['/musee', '/', '/terre', '/', '/musee', '/labo']
    path.forEach((p, i) => clickNav(p, 100 * (i + 1)))
    expect(api().pages.map((q) => q.l)).toEqual([0, 1, 2, 3, 4, 4, 4])
    expect(api().pages[2]).toMatchObject({ u: '/', l: 2 })
    expect(api().pages[4]).toMatchObject({ u: '/', l: 4 })
  })

  it('levelFor : la route suivante est rendue au niveau de l’étape suivante', () => {
    boot()
    expect(api().levelFor('/')).toBe(0)
    expect(api().levelFor('/musee')).toBe(1)
  })

  it('remaining / hold : réservations par chemin, budget prévisionnel de la route suivante', () => {
    boot()
    emit({ transferSize: 90 * KB, startTime: 0 })
    expect(api().remaining('/musee')).toBeCloseTo(60 * KB)
    const release = api().hold(20 * KB, '/musee')
    expect(api().remaining('/musee')).toBeCloseTo(40 * KB)
    clickNav('/musee', 500)
    expect(api().remaining()).toBeCloseTo(40 * KB)
    release()
    expect(api().remaining()).toBeCloseTo(60 * KB)
  })

  it('un chargement complet (nouveau document) poursuit la session de l’onglet', () => {
    boot()
    emit({ transferSize: 300 * KB, startTime: 0 })
    clickNav('/musee', 100)
    emit({ transferSize: 40 * KB, startTime: 200 })
    window.dispatchEvent(new Event('pagehide'))
    boot()
    expect(api().pages).toHaveLength(3)
    expect(api().level).toBe(2)
    expect(api().budget).toBe(EROOM_CONFIG.floor)
  })

  it('compte les ressources en cache (0 octet) et signale les requêtes externes non mesurables', () => {
    boot()
    emit({ transferSize: 0, decodedBodySize: 5000 }, { name: 'https://cdn.example/x.js', transferSize: 0, decodedBodySize: 0 })
    expect(api().pages[0]).toMatchObject({ b: 0, c: 1, x: 1 })
  })

  it('ignore les clics modifiés et les ancres de la même page', () => {
    boot()
    const a = document.createElement('a')
    a.href = '/#section'
    document.body.appendChild(a)
    a.addEventListener('click', (e) => e.preventDefault())
    a.click()
    history.replaceState(null, '', '/#section')
    expect(api().pages).toHaveLength(1)
  })

  it('indicateur : région nommée, sans annonce automatique (une seule région role=status par page, docs/12)', () => {
    boot()
    const root = document.querySelectorAll('eroom-bar')
    const shadow = root[root.length - 1].shadowRoot!
    expect(shadow.querySelector('[role="region"][aria-label="Indicateur EROOM"]')).not.toBeNull()
    expect(shadow.querySelectorAll('[role="status"], [aria-live]')).toHaveLength(0)
    expect(shadow.querySelector('button#t')?.getAttribute('aria-expanded')).toBe('false')
  })

  it('ne notifie jamais React pendant pushState (appelé par Next dans un useInsertionEffect)', async () => {
    boot()
    const calls: string[] = []
    api().on(() => calls.push('notif'))
    clickNav('/musee', 100)
    calls.push('après pushState')
    expect(calls).toEqual(['après pushState'])
    await Promise.resolve()
    expect(calls).toEqual(['après pushState', 'notif'])
  })

  it('ne compte pas deux fois une entrée relivrée (navigation livrée par le tampon puis à la fin du chargement)', () => {
    boot()
    const nav = { name: `${location.origin}/`, startTime: 0, transferSize: 24 * KB, decodedBodySize: 1, entryType: 'navigation' }
    observers[0]?.([nav])
    observers[0]?.([{ ...nav, transferSize: 24 * KB }])
    expect(api().used).toBe(24 * KB)
    // Relivrée avec une valeur à jour : remplacée, jamais additionnée.
    observers[0]?.([{ ...nav, transferSize: 25 * KB }])
    expect(api().used).toBe(25 * KB)
    emit({ transferSize: 10 * KB, startTime: 5 })
    expect(api().used).toBe(35 * KB)
  })

  it('produit le tableau Markdown du parcours', () => {
    boot()
    emit({ transferSize: 300 * KB, startTime: 0 })
    clickNav('/musee', 100)
    emit({ transferSize: 40 * KB, startTime: 200 })
    const md = api().md()
    expect(md).toContain('| 1 | / | 0 | 300 Ko | — (référence) | ✅ |')
    expect(md).toContain('| 2 | /musee | 1 | 40 Ko | 200 Ko | ✅ |')
  })
})
