import type { EroomConfig } from './config'

/** Une page de la session : u = chemin, l = niveau, b = octets transférés, x = requêtes externes non mesurables,
 *  c = ressources servies par le cache (0 octet), k = type d'arrivée (h = chargement complet, s = navigation interne,
 *  b = restauration bfcache). */
export type EroomPage = { u: string; l: number; b: number; x: number; c: number; k: string }

export type EroomApi = {
  floor: number
  readonly pages: EroomPage[]
  readonly level: number
  readonly budget: number
  readonly used: number
  /** Niveau à appliquer au rendu d'un chemin : celui de la page courante, ou celui de la prochaine étape. */
  levelFor(path: string): number
  /** Octets encore disponibles pour la page du chemin donné (réservations déduites). La route suivante est rendue
   *  AVANT le changement d'adresse : pour elle, budget = max(plancher, 2/3 x page actuelle). */
  remaining(path?: string): number
  /** Réserve des octets pour la page du chemin donné avant un chargement optionnel ; renvoie la fonction de libération. */
  hold(bytes: number, path?: string): () => void
  on(fn: () => void): () => void
  /** Tableau du parcours en Markdown (preuve pour le README). */
  md(): string
  reset(): void
}

/**
 * Script d'amorçage EROOM, injecté tel quel (Function.prototype.toString) dans le <head> de app/layout.tsx.
 * Il doit rester AUTONOME : aucune référence au reste du module, aucun import.
 *
 * 1. Lit l'état de session (sessionStorage) et ouvre une nouvelle étape AVANT le chargement des ressources lourdes ;
 *    pose html[data-eroom-level] (CSS) et window.EROOM (composants React).
 * 2. Mesure les octets transférés (PerformanceObserver navigation + resource, en continu : ressources différées comprises).
 * 3. Détecte les changements de page de l'application (clic sur un lien, pushState/replaceState, popstate, bfcache) :
 *    les octets sont rattachés à la page dont le début précède la requête.
 * 4. Affiche l'indicateur (Shadow DOM, hors de l'arbre React) sur toutes les pages.
 */
export function eroomBoot(cfg: EroomConfig): void {
  const w = window as unknown as { EROOM?: EroomApi }
  if (w.EROOM) return
  const d = document
  const P = performance
  const FLOOR = cfg.floor
  const MAX = cfg.maxLevel
  let pages: EroomPage[] = []
  try {
    const v = JSON.parse(sessionStorage.getItem(cfg.key) || '[]')
    if (Array.isArray(v)) pages = v
  } catch {
    /* stockage indisponible : session limitée à ce document */
  }
  // Pages ouvertes dans CE document (indice dans pages, début sur l'horloge performance) et octets déjà comptés.
  let starts: { i: number; t: number }[] = []
  let ents: { t: number; b: number; x: number; c: number; i: number }[] = []
  // Une même entrée peut être livrée deux fois (Chrome : l'entrée « navigation » du tampon, puis à la fin du
  // chargement). Clé = type + URL + instant de départ : une entrée relivrée remplace sa valeur, elle ne s'ajoute pas.
  let seen = new Map<string, { t: number; b: number; x: number; c: number; i: number }>()
  const holds = new Set<{ n: number; p: string }>()
  let cand: { p: string; t: number } | null = null
  const subs = new Set<() => void>()

  const last = () => pages.length - 1
  const budgetOf = (i: number) => (i <= 0 ? Infinity : Math.max(FLOOR, (2 / 3) * pages[i - 1].b))
  // Ko = 1 000 octets (kilooctet SI), la même unité que les « kB » de DevTools.
  const kb = (b: number) => (b / 1000).toFixed(b < 10000 ? 1 : 0) + ' Ko'
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => '&#' + ch.charCodeAt(0) + ';')

  function begin(path: string, t: number, kind: string) {
    const prev = last()
    pages.push({ u: path, l: Math.min(MAX, pages.length), b: 0, x: 0, c: 0, k: kind })
    const i = last()
    starts.push({ i, t })
    // Requêtes du document courant parties après la frontière (ex. données de la route demandées au clic) : nouvelle page.
    for (const e of ents) {
      if (e.i !== prev || e.t < t) continue
      e.i = i
      pages[prev].b -= e.b; pages[prev].x -= e.x; pages[prev].c -= e.c
      pages[i].b += e.b; pages[i].x += e.x; pages[i].c += e.c
    }
    d.documentElement.setAttribute('data-eroom-level', String(pages[i].l))
    changed()
  }

  function add(list: PerformanceEntryList) {
    for (const en of list as PerformanceResourceTiming[]) {
      let k = starts.length - 1
      while (k > 0 && starts[k].t > en.startTime) k--
      if (k < 0) continue
      const i = starts[k].i
      const b = en.transferSize || 0
      const cross = en.name.indexOf('http') === 0 && en.name.indexOf(location.origin + '/') !== 0
      // Ressource externe sans Timing-Allow-Origin : octets invisibles, signalés au lieu d'être comptés 0 en silence.
      const x = cross && !b ? 1 : 0
      const c = !cross && !b && en.decodedBodySize > 0 ? 1 : 0
      const key = en.entryType + ' ' + en.name + ' ' + en.startTime
      const old = seen.get(key)
      if (old) {
        pages[old.i].b += b - old.b; pages[old.i].x += x - old.x; pages[old.i].c += c - old.c
        old.b = b; old.x = x; old.c = c
        continue
      }
      const e = { t: en.startTime, b, x, c, i }
      seen.set(key, e)
      ents.push(e)
      pages[i].b += b; pages[i].x += x; pages[i].c += c
    }
    changed()
  }

  function nav() {
    const p = location.pathname
    if (!pages.length || p === pages[last()].u) return
    const t = cand && cand.p === p && P.now() - cand.t < 30000 ? cand.t : P.now()
    cand = null
    begin(p, t, 's')
  }

  // ---- Indicateur ----
  let host: HTMLElement | null = null
  let line: HTMLElement | null = null
  let spoken: HTMLElement | null = null
  let panel: HTMLElement | null = null
  let toggle: HTMLElement | null = null
  let timer = 0
  let notifying = false

  function mount() {
    if (host && host.isConnected) return
    if (!d.body) return
    host = d.createElement('eroom-bar')
    const root = host.attachShadow({ mode: 'open' })
    root.innerHTML =
      '<style>' +
      '.b{position:fixed;left:0;right:0;bottom:0;z-index:2147483646;display:flex;gap:10px;align-items:center;min-height:28px;padding:2px 10px;box-sizing:border-box;background:#06261c;border-top:1px solid #50c99a;color:#f4f5f7;font:12px/1.3 system-ui,sans-serif;white-space:nowrap;overflow-x:auto}' +
      'button{font:inherit;color:#9ff0cf;background:none;border:1px solid #50c99a;min-height:24px;padding:0 8px;cursor:pointer}' +
      'button:focus-visible{outline:2px solid #54e6e7;outline-offset:2px}' +
      '#p{position:fixed;left:8px;bottom:34px;z-index:2147483646;max-width:calc(100vw - 16px);max-height:60vh;overflow:auto;background:#06261c;color:#f4f5f7;border:1px solid #50c99a;padding:8px;font:12px/1.4 system-ui,sans-serif}' +
      'table{border-collapse:collapse}th,td{padding:2px 8px;text-align:right}th:nth-child(2),td:nth-child(2){text-align:left}' +
      '.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
      '</style>' +
      // Région nommée, consultable à la demande : AUCUNE annonce automatique. Le site garantit une seule région
      // role="status" par page (docs/12) ; l'indicateur ne doit pas couvrir les messages de la page.
      '<div class="b" role="region" aria-label="Indicateur EROOM"><span id="l" aria-hidden="true"></span>' +
      '<span id="s" class="sr"></span>' +
      '<button type="button" id="t" aria-expanded="false" aria-controls="p">Parcours</button></div>' +
      '<div id="p" role="region" aria-label="Parcours EROOM de la session" hidden></div>'
    line = root.getElementById('l')
    spoken = root.getElementById('s')
    panel = root.getElementById('p')
    toggle = root.getElementById('t')
    toggle!.addEventListener('click', () => {
      const open = panel!.hidden
      panel!.hidden = !open
      toggle!.setAttribute('aria-expanded', String(open))
      draw()
    })
    panel!.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).getAttribute('data-a')
      if (a === 'copy') navigator.clipboard?.writeText(api.md()).catch(() => {})
      if (a === 'reset') api.reset()
    })
    d.body.appendChild(host)
  }

  function draw() {
    timer = 0
    mount()
    if (!line || !pages.length) return
    const i = last()
    const p = pages[i]
    const g = budgetOf(i)
    const ok = p.b <= g
    const total = pages.reduce((s, q) => s + q.b, 0)
    line.textContent =
      '🌱 EROOM · Étape ' + (i + 1) + ' · Sobriété ' + p.l + '/' + MAX +
      ' · Page ' + kb(p.b) + (g === Infinity ? ' (référence)' : ' / budget ' + kb(g) + ' ' + (ok ? '✅' : '⚠️')) +
      ' · Session ' + kb(total) + ' · Plancher ' + kb(FLOOR) +
      (p.c ? ' · ' + p.c + ' en cache' : '') + (p.x ? ' · ⚠️ ' + p.x + ' req. externe(s) non mesurée(s)' : '')
    if (panel && !panel.hidden) {
      let rows = ''
      pages.forEach((q, j) => {
        const gj = budgetOf(j)
        rows += '<tr><td>' + (j + 1) + '</td><td>' + esc(q.u) + '</td><td>' + q.l + '</td><td>' + kb(q.b) + '</td><td>' +
          (gj === Infinity ? 'référence' : kb(gj)) + '</td><td>' + (q.b <= gj ? '✅' : '⚠️') + '</td></tr>'
      })
      panel.innerHTML =
        '<table><caption>Parcours de la session (règle : poids ≤ max(' + kb(FLOOR) + ', 2/3 × page précédente))</caption>' +
        '<thead><tr><th>Étape</th><th>Page</th><th>Niveau</th><th>Poids</th><th>Budget</th><th>OK</th></tr></thead><tbody>' +
        rows + '</tbody></table><p><button type="button" data-a="copy">Copier en Markdown</button> ' +
        '<button type="button" data-a="reset">Nouvelle session</button></p>'
    }
    // Équivalent textuel pour les lecteurs d'écran (sans émoji), lu quand le visiteur parcourt la région.
    if (spoken) spoken.textContent = 'Étape ' + (i + 1) + ', sobriété ' + p.l + ' sur ' + MAX + ' : page de ' + kb(p.b) +
      (g === Infinity ? ', page de référence' : ' pour un budget de ' + kb(g) + (ok ? ', conforme' : ', budget dépassé')) +
      '. Session : ' + kb(total) + '. Plancher : ' + kb(FLOOR) + '.'
  }

  function changed() {
    try {
      sessionStorage.setItem(cfg.key, JSON.stringify(pages))
    } catch {
      /* quota ou stockage désactivé */
    }
    if (!timer) timer = window.setTimeout(draw, 250)
    // Notification différée : Next appelle history.pushState pendant un useInsertionEffect de React, où aucune mise
    // à jour ne doit être planifiée. Le niveau d'une route est déjà lu au rendu (levelFor) ; ceci ne fait que le rafraîchir.
    if (!notifying) {
      notifying = true
      queueMicrotask(() => {
        notifying = false
        subs.forEach((f) => f())
      })
    }
  }

  const api: EroomApi = {
    floor: FLOOR,
    get pages() { return pages },
    get level() { return pages[last()].l },
    get budget() { return budgetOf(last()) },
    get used() { return pages[last()].b },
    levelFor: (path) => (path === pages[last()].u ? pages[last()].l : Math.min(MAX, pages.length)),
    remaining(path) {
      const i = last()
      const p = path || pages[i].u
      let r = p === pages[i].u ? budgetOf(i) - pages[i].b : Math.max(FLOOR, (2 / 3) * pages[i].b)
      holds.forEach((h) => { if (h.p === p) r -= h.n })
      return r
    },
    hold(bytes, path) {
      const h = { n: bytes, p: path || pages[last()].u }
      holds.add(h)
      return () => { holds.delete(h) }
    },
    on(fn) {
      subs.add(fn)
      return () => { subs.delete(fn) }
    },
    md() {
      let s = '| Étape | Page | Niveau | Poids | Budget | OK |\n|---|---|---|---|---|---|\n'
      pages.forEach((q, j) => {
        const gj = budgetOf(j)
        s += '| ' + (j + 1) + ' | ' + q.u + ' | ' + q.l + ' | ' + kb(q.b) + ' | ' + (gj === Infinity ? '— (référence)' : kb(gj)) + ' | ' + (q.b <= gj ? '✅' : '❌') + ' |\n'
      })
      return s
    },
    reset() {
      try { sessionStorage.removeItem(cfg.key) } catch { /* rien */ }
      location.reload()
    },
  }
  w.EROOM = api

  // 1. Nouvelle étape pour ce document (chargement complet).
  begin(location.pathname, 0, 'h')

  // 2. Mesure continue.
  try {
    P.setResourceTimingBufferSize(2000)
  } catch {
    /* tampon par défaut (250 entrées) : les observateurs reçoivent quand même chaque entrée */
  }
  try {
    new PerformanceObserver((l) => add(l.getEntries())).observe({ type: 'navigation', buffered: true })
    new PerformanceObserver((l) => add(l.getEntries())).observe({ type: 'resource', buffered: true })
  } catch {
    /* navigateur sans PerformanceObserver : l'indicateur reste à 0, sans planter la page */
  }

  // 3. Changements de page de l'application (Next.js App Router).
  d.addEventListener('click', (ev) => {
    if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return
    const a = (ev.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
    const u = new URL(a.href, location.href)
    if (u.origin === location.origin && u.pathname !== location.pathname) cand = { p: u.pathname, t: P.now() }
  }, true)
  const patch = (m: 'pushState' | 'replaceState') => {
    const orig = history[m]
    history[m] = function (this: History, data: unknown, unused: string, url?: string | URL | null) {
      const r = orig.call(this, data, unused, url)
      nav()
      return r
    }
  }
  patch('pushState')
  patch('replaceState')
  addEventListener('popstate', nav)
  // bfcache : la page revient sans rechargement ; c'est un changement de page, compté comme une étape (≈ 0 octet).
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return
    try {
      const v = JSON.parse(sessionStorage.getItem(cfg.key) || '[]')
      if (Array.isArray(v)) pages = v
    } catch { /* rien */ }
    starts = []
    ents = []
    seen = new Map()
    begin(location.pathname, P.now(), 'b')
  })
  addEventListener('pagehide', () => {
    try { sessionStorage.setItem(cfg.key, JSON.stringify(pages)) } catch { /* rien */ }
  })

  // 4. Indicateur dès que <body> existe.
  if (d.body) mount()
  else d.addEventListener('DOMContentLoaded', () => draw())
}
