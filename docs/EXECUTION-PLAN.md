# CHRONOS 2046 — Plan d'exécution consolidé

- **Version** : 1.1, 2026-12-02. Plan **approuvé** : identifiants de tâches, propriété des modules, worktrees git, portes G0–G5. Les décisions v1.1 sont reportées dans docs/01, 03, 04, 07, 08, 10, 12, 13, 15, 16, AGENTS et CLAUDE.
- **Sources rapprochées** : Blueprint v1.0 (README, AGENTS, CLAUDE, TASKS, docs/01–17), audit technique (`docs/AUDIT.md`), décisions approuvées lors de la revue de l'audit, code au commit `26004d4`, sujet PDF, maquettes Stitch.
- **Règle de priorité entre sources** : sujet officiel > décisions écrites du responsable > Blueprint > audit.

> **Statuts (v1.2, 2026-12-02)** : développement indépendant de l'application = **AUTORISÉ** (décision du responsable du projet) ; éligibilité au concours et réutilisation du prototype = **NON CONFIRMÉE** (B1). B1 ne bloque plus G0–G5 ; il bloque uniquement la soumission au concours. T00 reste ouvert pour l'éligibilité.

---

## 1. Vision retenue

Un musée numérique cinématographique, éducatif, accessible et sans compte, qui raconte les réussites de 2006–2046 et sépare explicitement les faits sourcés des futurs imaginés. On y trouve **six salles** : GAÏA, ENERGIA, VITA, NEXUS, HUMANIA et AQUA.

**Quatre expériences signature** sont non négociables :

| Signature | Exigences | État du prototype |
|---|---|---|
| **Portail temporel** | CHR-01 | Existe ; trop long (environ 20 s automatiques, pour ≤ 15 s exigées), sans pause, et il sature les lecteurs d'écran. |
| **Musée vivant** | CHR-07 (+ CHR-02) | Existe sous forme de variation continue ; les 5 états définis (0–24 / 25–49 / 50–74 / 75–99 / 100 %) manquent ; la progression est fausse (20 archives comptées sur un total de 18). |
| **Future Lab** | CHR-06 | Existe ; la simulation est mêlée au composant ; la mission est validée au premier mouvement de curseur ; la somme à 100 n'est pas exigée ; un « indice d'espérance » unique contredit doc 08. |
| **Memory Challenge** | **CHR-16 (nouveau)** | **Absent.** La restauration se fait en un clic. |

---

## 2. Réconciliation Blueprint ↔ audit ↔ code

### 2.1 Contradictions et leur résolution

| # | Contradiction | Sources | Résolution |
|---|---|---|---|
| C1 | Le Blueprint compte 3 signatures (doc 01) ; la direction en impose 4 avec Memory Challenge. Aucun identifiant CHR ne couvre le Memory Challenge. | doc 01, doc 03, décision du responsable | Création de **CHR-16 Memory Challenge, P0** (la décision écrite prime). ✅ **Approuvé** ; doc 01 et doc 03 mises à jour en v1.1. |
| C2 | Nombre d'archives : 12 (TASKS T03), objectif 24 (CHR-03), 20 réelles. | TASKS, doc 03, doc 10, code | Minimum P0 = 12, **atteint** ; objectif P1 = 24 (+4). Validation par test d'invariants, pas par un nombre écrit en dur. |
| C3 | Couleurs des salles (doc 04) : VITA turquoise, NEXUS bleu, HUMANIA terracotta. Le code donne VITA corail, NEXUS cyan, HUMANIA or ; ENERGIA et HUMANIA sont identiques. | doc 04, `museum-data.ts` | ✅ **Approuvé** : palette fixée dans doc 04 § Couleurs des salles (contrastes calculés, à valider en navigateur) ; mise en œuvre en T03 (données) et T05a (rendu). |
| C4 | CHR-01 exige ≤ 15 s hors attente volontaire ; la séquence automatique dure environ 19,4 s (3,8 + 3,6 + 5,2 + 2,8 + transmission). | doc 03, `intro-experience.tsx:51-65` | T06 : séquence ≤ 15 s, pause, saut, alternative statique. |
| C5 | CHR-12 exige une conclusion courte accessible à tous ; le code bloque l'épilogue tant que le total n'est pas de 100 %. | doc 03, `final-experience.tsx` | ✅ **Approuvé** : épilogue court pour tous, épilogue complet comme accomplissement supplémentaire (T05c). |
| C6 | CHR-09 exige des histoires reliées aux expositions ; aucun lien n'existe. | doc 03, `human-archives.tsx` | T09 (P1). |
| C7 | doc 08 veut des allocations entières de 0 à 100 avec une somme exactement égale à 100 ; le code limite chaque curseur à 60 (pas de 5) et autorise l'enregistrement dès que la somme est > 0. | doc 08, `future-lab.tsx:123,197` | ✅ **Approuvé** : allocations individuelles de 0 à 100, budget global = 100 (T07). |
| C8 | doc 08 : « ne pas prétendre qu'un score unique résume l'avenir » ; le code affiche un « Indice d'espérance /100 ». | doc 08, `future-lab.tsx:163` | ✅ **Approuvé** : score global retiré ; six indicateurs avec compromis expliqués (doc 08, T07). |
| C9 | doc 10 interdit d'inventer une citation réelle ; la citation de Katalin Karikó paraît inventée, est écrite à la première personne et classée « historique ». | doc 10, `museum-data.ts:101,716` | ✅ **Approuvé (T03, P0)** : citation retirée, sauf source faisant autorité consignée au registre (doc 10). |
| C10 | Les illustrations de personnes réelles (portrait associé à Karikó) ne sont signalées « illustration » qu'en texte caché (`sr-only`). | doc 10, `human-archives.tsx:44` | ✅ **Approuvé** : mention visible sur toutes les illustrations artistiques ou générées (doc 04) ; origine et licence au registre (T03 et T09). |
| C11 | doc 09 prévoit `/api/health` en P1 ; la direction a décidé « Firebase plus tard » et un cœur sans backend. | doc 09, décision | API **reportée** après la porte G5 ; capsule locale uniquement. |
| C12 | doc 14 et TASKS T08 incluent un déploiement en P0 ; la direction interdit de déployer sans autorisation. Le règlement exige un dépôt sur le « site pérenne ». | doc 14, décision, règlement | Le déploiement reste P0 mais demande une **autorisation explicite** (blocage B3). |
| C13 | doc 17 indique « aucun build exécuté » ; l'audit a depuis exécuté installation, typecheck et build (OK). | doc 17, `AUDIT.md` | `AUDIT.md` fait foi pour les résultats ; doc 17 reste la trace historique. |
| C14 | Identifiants de tâches : TASKS (T00–T13) contre audit (T0–T8). | TASKS, `AUDIT.md` | Les **identifiants du Blueprint sont canoniques** ; ceux de l'audit sont rattachés (section 4). |
| C15 | doc 13 demande « lint si outillage configuré » : aucun ESLint n'est installé, et Next 16 ne fournit plus `next lint`. | doc 13, `package.json` | T02a : ESLint 9 (flat config) et `eslint-config-next` en devDependencies, version figée dans le lockfile. |
| C16 | doc 11 exige CSP, `nosniff` et `Referrer-Policy` ; aucun header n'est configuré. | doc 11, `next.config.mjs` | T02a. La CSP doit être testée : Next injecte des scripts inline (nonce ou `unsafe-inline` à arbitrer et documenter). |
| C17 | doc 04 et Stitch prescrivent Material Symbols ; le code utilise lucide. | Stitch, code | Garder lucide (cohérent, déjà livré). Écart documenté, aucune action. |
| C18 | Les coordonnées affichées d'AQUA sont « -33.92°S » (double négation). | `museum-data.ts:166` | ✅ **Approuvé** : format unique défini en doc 04 § Coordonnées (T03). |

### 2.2 Exigences manquantes dans le Blueprint (ajoutées)

- **CHR-16 Memory Challenge (P0, ✅ approuvé)** : restauration par une interaction éducative. Types possibles : fait ou fiction, connexion temporelle, fragment manquant, décision responsable, compréhension d'une innovation. Chaque défi donne une explication constructive, permet de réessayer sans pénalité bloquante, fonctionne au clavier et respecte le mouvement réduit.
- **CHR-17 Mode démonstration jury (P1, ✅ approuvé)** : explicitement identifié, isolé, sans aucune écriture dans la progression normale ni dans des statistiques. Il remplace les boutons `restoreAll` exposés aujourd'hui.
- **Exigence transversale « confidentialité » (P0)** : pas d'analytics ; ce que contient le stockage local est expliqué au visiteur ; reset confirmé.

### 2.3 Écarts de l'audit couverts par le Blueprint

P0-1 à P0-3 → CHR-07 et doc 07. P0-4 et P0-5 → doc 12. P0-6 et P0-7 → doc 13, AGENTS. P0-8 → doc 13. Restauration (P0-9) → CHR-16. Missions (P0-10) → doc 08. Images (P0-11) → doc 04, doc 13. Contenu (P0-12) → doc 10. Confidentialité (P0-13) → doc 11.

---

## 3. Priorités consolidées

### P0 : obligatoire pour la compétition

| ID | Exigence | Tâches |
|---|---|---|
| CHR-01 | Portail ≤ 15 s, saut immédiat, pause, alternative statique, annonces accessibles | T06 |
| CHR-02 | Hall : 6 salles accessibles au clavier et sur mobile, progression visible et juste | T05a |
| CHR-03 | Au moins une archive réelle et une fiction par salle ; minimum 12 (atteint avec 20) | T03 |
| CHR-04 | Exposition complète ; restauration unique | T05a, T14 |
| CHR-05 | Timeline 2006–2046, filtres, liens valides, passé et futur distincts | T05b |
| CHR-06 | Future Lab : une mission complète, 100 points exactement, moteur déterministe, mission validée seulement après une simulation valide enregistrée | T07 |
| CHR-07 | Musée vivant : 5 états, progression persistée, versionnée, bornée | T04, T05a |
| CHR-16 | Memory Challenge : au moins un défi par archive, explication, nouvel essai | T14 |
| Transverse | Intégrité des faits (sources, citations, images) | T03 |
| Transverse | Accessibilité WCAG 2.2 AA visée (dialogs, focus, mouvement réduit, 320 px, zoom 200 %) | T02c, T06, T08 |
| Transverse | Performance des images et du mobile (LCP ≤ 2,5 s visé) | T15 |
| Transverse | Confidentialité : retrait de Vercel Analytics | T02b |
| Transverse | Sécurité : headers, 0 vulnérabilité haute ou critique en prod, pas de secret, pas de HTML injecté | T02a, T02b |
| Transverse | Build intègre : sans `ignoreBuildErrors`, typecheck, lint, tests | T02a |
| Livraison | Déploiement autorisé et démonstration | T08, T13 |

### P1 : si la capacité le permet après la porte G3

CHR-08 Terre (sourcer les constats de la lentille), CHR-09 Archives humaines reliées, CHR-10 Capsule locale (existe ; finitions), CHR-11 Passeport, CHR-12 conclusion pour tous (petite, traitée en T05c), CHR-13 Visite guidée (existe ; dialog), CHR-17 mode démo, 4 défis du Future Lab, objectif de 24 archives, catalogue des expositions, 404 et page d'erreur en français. (Les couleurs des salles sont traitées en T03 et T05a ; le retour direct au hall pour un visiteur déjà venu en T06.)

### P2 : uniquement après validation des P0 (AGENTS)

CHR-14 Guide IA, CHR-15 Galerie et API communautaire (Firebase), anglais, arabe et RTL complet, images de partage (OG), export du passeport, son optionnel.

---

## 4. Feuille de route définitive (portes du Blueprint, doc 15)

Correspondance avec l'audit : T1 de l'audit → T03 + T04 ; T2 → T02a + T02b ; T3 → T02c (+ T06).

| Porte | Tâche | Priorité | Module (propriétaire) | Dépend de | Fichiers possédés | Acceptation |
|---|---|---|---|---|---|---|
| **G0** | T00 Confirmer règlement et périmètre (éligibilité concours uniquement ; ne bloque plus le développement) | P0 | Coordinateur (humain) | — | `docs/STATUS.md` | Décision écrite de l'organisation : réutilisation du prototype, date de début, outils d'IA, défis choisis |
| G0 | T01 Audit et build initial | P0 | Lead | T00 | `docs/AUDIT.md` | ✅ Fait (statique et build). Reste T01b : comparaison v0 / Stitch en navigateur |
| **G1** | T02a Outillage et intégrité du build | P0 | Core | T00 | `package.json` (scripts, devDeps), `pnpm-lock.yaml`, `next.config.mjs`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts` | `typecheck`, `lint`, `test` et `build` verts ; sans `ignoreBuildErrors` ; headers présents |
| G1 | T02b Hygiène des dépendances et confidentialité | P0 | Core (après T02a, même fichier `package.json`) | T02a | `package.json` (deps), `pnpm-lock.yaml`, `app/globals.css`, `app/layout.tsx`, `components/ui/` | `pnpm audit --prod` : 0 haute ou critique ; analytics retiré ; rendu identique sur captures avant/après |
| G1 | T02c Dialog et mouvement communs | P0 | Core | T00 | `components/chronos/dialog.tsx` (nouveau), `lib/motion.ts` (nouveau), `components/chronos/museum-shell.tsx` | Menu migré ; piège de focus, Échap, restitution du focus, `aria-modal`, nom accessible ; test e2e au clavier |
| G1 | T03 Données et intégrité des contenus | P0 | Data | T00 | `lib/museum-data.ts`, `docs/SOURCES.md` (registre, nouveau), `tests/data.test.ts` | Invariants testés (doc 07) ; citation Karikó retirée ; mention visible des illustrations ; couleurs des salles (doc 04) ; registre complet (claim, source, consultée le, licence des médias) ; format des coordonnées corrigé ; 20 archives vérifiées ou requalifiées |
| G1 | T04 Contrat de progression | P0 | Progress | T03 (contrat `TOTAL`) | `lib/progress.ts`, `tests/progress.test.ts` | Schéma v1 migré depuis `chronos-2046-progress` ; identifiants inconnus et doublons filtrés ; JSON corrompu et stockage indisponible gérés ; bornes ; `livingState()` à 5 paliers ; démo isolée ; `restoreAll` retiré de l'API publique |
| **G2** | T05a Hall, salles, expositions (musée vivant) | P0 | Museum | T02c, T03, T04 | `components/hall/*`, `components/rooms/*`, `components/exhibition/*`, `components/chronos/primitives.tsx` | Plus aucun total ni « /3 » écrit en dur ; 5 états visibles ; visite guidée sur le Dialog ; couleurs des salles appliquées selon doc 04 |
| G2 | T05b Timeline | P0 | Timeline | T02c, T03 | `components/timeline/*` | Aperçu migré sur le Dialog ; filtres ; liens valides ; bandeaux fixes sans recouvrement à 320 px (vérifié en navigateur) |
| G2 | T05c Passeport, épilogue, compteurs | P0 / P1 | Progress | T04 | `components/passport/*`, `components/final/*` | Compteurs dérivés des données ; épilogue court accessible à 0 % et épilogue complet à 100 % (CHR-12) ; mode démo isolé et étiqueté (CHR-17) |
| **G3** | T06 Portail accessible | P0 | Portal | T02c (`lib/motion`) | `components/intro/*`, `app/page.tsx` | ≤ 15 s automatiques ; pause et saut ; `aria-live` limité aux étapes ; alternative statique ; visiteur déjà venu dirigé vers le hall, rejouer avec `?intro=1` |
| G3 | T07 Future Engine | P0 | Lab | T02a, T04 | `lib/future-engine.ts` (nouveau), `components/lab/*`, `tests/future-engine.test.ts` | Moteur pur et versionné ; entrées invalides refusées ; allocations individuelles de 0 à 100, somme = 100 exigée ; sommes 99/100/101 testées ; déterminisme ; **aucun score global unique**, six indicateurs avec compromis expliqués ; mission validée seulement par une simulation enregistrée |
| G3 | T14 Memory Challenge | P0 | Exhibits | T05a, T04, T03 | `lib/challenges.ts` (moteur pur, nouveau), `lib/challenge-data.ts` (contenu, nouveau), `components/challenge/*` (nouveau), `components/exhibition/exhibition-view.tsx` (après T05a) | Au moins un défi par archive (20) ; explication et nouvel essai ; restauration seulement après réussite ; clavier, lecteur d'écran, mouvement réduit ; tests unitaires et e2e |
| G3 | T15 Performance des images | P0 | Quality/Core | T02a | `public/images/*`, `next.config.mjs` (après T02a), usages d'`<Image>` coordonnés | Images en WebP/AVIF responsive ; poids total des héros divisé de plus de 5 ; un seul `priority` par route ; LCP mesuré (labo, environnement précisé) |
| **G4** | T09 Terre et archives humaines | P1 | World/Human | T03 | `components/earth/*`, `components/humans/*` | Constats de la lentille sourcés ; histoires liées aux expositions |
| G4 | T10 Passeport, final, capsule locale | P1 | Community/Progress | T04 | `components/capsule/*` | Persistance, reset, message de stockage non bloquant |
| G4 | T11 Visite guidée, missions, défis du Lab, catalogue, 24 archives, 404 en français | P1 | Museum/Lab/Data | T05, T07 | selon le module | Parcours testés en e2e |
| **G5** | T08 Qualité et premier déploiement | P0 | Quality | T05, T06, T07, T14, T15 | `tests/e2e/*`, CI | E2E du parcours principal ; axe sans erreur critique ; 320 px, zoom 200 %, clavier ; Lighthouse **mesuré** ; déploiement **sur autorisation** |
| G5 | T13 Démo finale et vérification de l'URL | P0 | Coordinateur | T08 | `docs/16-JURY-DEMO.md` (répétition) | Répétition de 3 minutes chronométrée ; URL vérifiée ; plan de secours |
| — | T12 Partage communautaire et IA | P2 | Community | T08, T10, budget | `backend/` | Sécurité et budget approuvés (doc 11, doc 14) |

---

## 5. Stratégie de développement parallèle

**Principes** (AGENTS, CLAUDE) :

- un module, un propriétaire, une branche courte ;
- le lead possède les contrats (`lib/museum-data.ts` pour les types, `lib/progress.ts`, `components/chronos/*`) et l'intégration ;
- les sous-agents reçoivent un **périmètre de fichiers fermé** et des critères d'acceptation, sans supposer qu'ils ont lu le contexte ;
- chaque agent travaille dans un **worktree git isolé** (`isolation: "worktree"`) sur sa branche `feat/<id>` ;
- le lead intègre par fusion séquentielle après revue et exécution des portes ;
- aucun push ni déploiement sans autorisation.

### Vagues

```
Vague 1 (G1)  ─ Lead/Core : T02a → T02b   (séquentiel, même package.json)
              ─ Agent Data      : T03      (lib/museum-data.ts, docs/SOURCES.md, tests/data)
              ─ Agent Core-a11y : T02c     (dialog.tsx, motion.ts, museum-shell.tsx)
              ─ Lead/Progress   : T04      (dès que T03 expose TOTAL ; contrat figé d'abord)
              ⇒ Porte G1
Vague 2 (G2+G3) ─ Agent Museum : T05a     ─ Agent Timeline : T05b
                ─ Agent Progress : T05c   ─ Agent Portal   : T06
                ─ Agent Lab : T07         ─ Agent Quality  : T15 (images)
              ⇒ Porte G2
Vague 3 (G3)  ─ Agent Exhibits : T14 (après fusion de T05a)
              ⇒ Porte G3
Vague 4 (G4/G5) ─ P1 selon la capacité, puis T08 et T13
```

### Points de chevauchement

Chacun est résolu par séquencement :

| Fichier | Tâches concernées | Règle |
|---|---|---|
| `package.json`, `pnpm-lock.yaml` | T02a, T02b, (T08 pour Playwright) | Un seul propriétaire (Core), séquentiel |
| `next.config.mjs` | T02a, T15 | T15 après la fusion de T02a |
| `components/exhibition/exhibition-view.tsx` | T05a, T14 | T14 après la fusion de T05a |
| `components/hall/museum-hall.tsx` | T05a (compteurs, dialog de la visite) | T05a seul ; consomme le Dialog de T02c déjà fusionné |
| `components/chronos/primitives.tsx` | T05a (états du portail) | T05a seul ; T02c crée de **nouveaux** fichiers |
| `lib/museum-data.ts` | T03, T11 (+4 archives), couleurs (T05a) | Toujours via l'agent Data ; T05a demande le changement de couleurs à l'agent Data |
| `app/layout.tsx` | T02b (analytics) | T02b seul |

### Contrats à figer avant la vague 2

Le lead les publie dans la PR de G1 :

```ts
// lib/museum-data.ts
export const TOTAL_ARCHIVES: number
export function roomTotal(slug: RoomSlug): number

// lib/progress.ts
export type LivingState = 0 | 1 | 2 | 3 | 4             // 0–24 / 25–49 / 50–74 / 75–99 / 100 %
export function useProgress(): {
  restoredCount: number
  total: number
  remaining: number
  percent: number
  livingState: LivingState
  isRestored(id: string): boolean
  roomProgress(slug: RoomSlug): { lit: number; total: number }
  visitedRooms: RoomSlug[]
  missions: MissionId[]
  capsule: Capsule | null
}
export const progressActions: {
  restore(id: string): boolean
  visitRoom(slug: string): void
  completeMission(id: MissionId): void
  sealCapsule(c: Capsule): void
  reset(): void
}
export function useDemoMode(): …   // état séparé, clé de stockage distincte, jamais fusionné

// lib/motion.ts
export function useReducedMotion(): boolean

// components/chronos/dialog.tsx
export function Dialog(props: {
  open: boolean
  onClose(): void
  labelledBy?: string
  label?: string
  initialFocus?: RefObject<HTMLElement>
  children: ReactNode
}): JSX.Element | null

// lib/future-engine.ts (T07)
export function validateAllocation(a: unknown): Result<Alloc>
export function simulate(a: Alloc): SimulationResult   // déterministe

// lib/challenges.ts (T14)
export type Challenge = …
export function evaluate(challenge: Challenge, answer: unknown): { correct: boolean; explanation: string }
```

---

## 6. Portes qualité

Elles sont cumulatives : chaque porte inclut les précédentes.

| Porte | Critères (preuves = sortie réelle des commandes) |
|---|---|
| **G0** | Développement indépendant autorisé (documenté) ; T00 (éligibilité) requis uniquement avant soumission ; propriétaires et branches attribués ; décisions visuelles (couleurs, arbitrage v0/Stitch) actées |
| **G1** | `pnpm install --frozen-lockfile` ; `pnpm typecheck` ; `pnpm lint` ; `pnpm test` ; `pnpm build` verts. `ignoreBuildErrors` absent. `pnpm audit --prod` : 0 haute ou critique (le reste documenté). `grep` : plus de « 18 » ni « /3 » écrits en dur. Tests d'invariants des données et de la progression verts. Dialog validé au clavier dans un vrai navigateur. Les 11 routes et 37 pages se construisent. |
| **G2** | E2E : intro sautée → hall → salle → exposition → restauration → rechargement (progression conservée). Compteurs justes pour VITA et NEXUS (4). 5 états du musée vivant observés. Timeline à 320 px vérifiée en navigateur. |
| **G3** | Portail ≤ 15 s mesuré ; pause et saut ; mouvement réduit vérifié (émulation `prefers-reduced-motion`). Tests du Future Engine (99/100/101, invalides, déterminisme). Mission lab validée uniquement par une simulation enregistrée. Memory Challenge : 20 défis, réussite et nouvel essai testés en e2e et au clavier. Poids des images mesuré. |
| **G4** | Critères des tâches P1 réalisées ; aucune régression G1–G3. |
| **G5** | axe sans erreur critique sur les routes majeures ; vérification manuelle au clavier et au lecteur d'écran (au moins une route), à 320 px et zoom 200 %. Lighthouse et LCP **mesurés**, environnement précisé, jamais estimés. Headers vérifiés. Scan de secrets. Déploiement autorisé, URL vérifiée, retour arrière connu. Démo répétée. |

---

## 7. Budget de temps (si le développement est limité à la Nuit)

La Nuit dure 15 h 22 (du jeudi 3/12 16h39 au vendredi 4/12 8h01). Répartition selon doc 15 :

| Bloc | Part | Durée | Contenu |
|---|---|---|---|
| Fondations | 10 % | ~1 h 30 | G1 |
| Musée | 25 % | ~3 h 50 | G2 |
| Signatures | 25 % | ~3 h 50 | G3 (portail, Lab, Memory Challenge, images) |
| Bonus | 15 % | ~2 h 20 | G4 (P1 seulement) |
| Qualité | 15 % | ~2 h 20 | G5 tests, accessibilité |
| Livraison | 10 % | ~1 h 30 | déploiement, démo |

En cas de retard : couper d'abord les P2, puis les P1. Ne jamais sacrifier le parcours P0 complet (doc 03).

---

## 8. Blocages restants

| # | Blocage | Bloque | Responsable |
|---|---|---|---|
| B1 | **Conformité.** Le site officiel indique que le sujet reste secret jusqu'au démarrage et que le projet est réalisé « en une nuit », sur site. Or le dépôt contient un prototype construit le 2/12 à partir du sujet 2026. Sont à confirmer par écrit : authenticité du sujet, réutilisation du prototype, travail avant 16h39 le 3/12, usage d'outils d'IA, liste des « outils autorisés ». | **Soumission au concours uniquement** (ne bloque plus le développement depuis v1.2) | Coordinateur ↔ organisation |
| B2 | Équipe : nombre de membres et noms (pour attribuer les propriétaires) | G0 | Coordinateur |
| B3 | Déploiement : compte et projet Vercel, autorisation, modalités du « site pérenne » | T08, T13 | Coordinateur |
| B4 | Défis partenaires visés et leurs règlements (choix à faire avant 22h55, **à confirmer**) | Priorisation P1 | Coordinateur |
| B5 | Licences et origine des 10 images (probablement générées par v0) | T03, T15 | Data |
| B6 | Arbitrage visuel v0 / Stitch : nécessite un rendu en navigateur (installation et serveur de dev, autorisés depuis v1.2) | T01b, couleurs | Lead |
| ~~B7~~ | ✅ Levé le 2026-12-02 : citation retirée sauf source faisant autorité | — | — |

---

## 9. Ordre d'implémentation recommandé

1. **T00** : éligibilité concours (B1) en parallèle, non bloquant ; B2 à B4 selon besoin.
2. **T01b** : rendu navigateur v0 / Stitch, captures de référence avant toute modification visuelle.
3. **T02a**, puis **T02b** (Core) ; en parallèle **T03** (Data) et **T02c** (Core-a11y).
4. **T04** (contrat de progression), puis le lead fige les contrats → **porte G1**.
5. En parallèle : **T05a**, **T05b**, **T05c**, **T06**, **T07**, **T15** → **porte G2**.
6. **T14** Memory Challenge (après la fusion de T05a) → **porte G3**.
7. **T08** qualité, puis le déploiement autorisé ; pendant ce temps, P1 selon la capacité (**T11**, **T09**, **T10**) → **porte G5**.
8. **T13** : répétition de la démo.
9. P2 uniquement après validation des P0.
