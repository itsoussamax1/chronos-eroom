# CHRONOS 2046 — Audit technique du prototype

- **Date** : 2026-12-02
- **Périmètre** : prototype v0 (commit `0e3eea1`), sujet Nuit de l'Info 2026, maquettes Google Stitch.
- **Nature** : audit en lecture seule. Aucune modification du code n'a été faite pour le produire.
- **Suite** : réconcilié avec le Blueprint v1.0 dans [EXECUTION-PLAN.md](EXECUTION-PLAN.md), qui fait foi pour les priorités et les identifiants de tâches.

## 0. Réconciliation avec la documentation du projet

| Document attendu | Trouvé ? | Remarque |
|---|---|---|
| Development Blueprint | **Non** | Introuvable dans le projet, `~/Downloads` et le reste du disque. Ses spécifications n'ont **pas** été réinventées. |
| AGENTS.md, CLAUDE.md, README.md, TASKS.md | Non | — |
| START-PROMPT.md | Oui, hors dépôt (`~/Downloads/START-PROMPT.md`) | Il s'agit du prompt de l'audit initial. Aucune exigence P0/P1/P2 n'y figure. |
| docs/, STATUS.md | Non | Créés par ce commit (AUDIT.md, STATUS.md). |
| Sujet officiel | Oui (`~/Downloads/La Nuit de l'Info 2026 - Sujet.pdf`) | Musée des réussites de l'humanité 2006–2046, ouvert et accessible au plus grand nombre. |
| Références Stitch | Oui (`stitch_chronos_2046_digital_museum(1).zip`) | 11 écrans et `chronos_2046_design_system.md`. |

**Contradictions relevées**

- Le design system Stitch prescrit des icônes Material Symbols ; le code utilise lucide-react. C'est acceptable, mais à documenter.
- Stitch déconseille l'usage excessif de `backdrop-blur` ; le code en contient 6.
- Stitch préconise des rayons d'angle de 2 à 12 px ; le code utilise des angles vifs.
- En l'absence de Blueprint, la liste P0/P1/P2 ci-dessous vient de cet audit. Elle a été approuvée avec des amendements (section 5).

## 1. Commandes lancées (copie isolée, sans secret, sans déploiement)

| Commande | Résultat |
|---|---|
| `pnpm install --frozen-lockfile --ignore-scripts` (pnpm 12.3.4) | ✅ OK |
| `tsc --noEmit` | ✅ 0 erreur |
| `next build` (Next 16.4.6, Turbopack) | ✅ 37 pages statiques |
| `pnpm audit --prod` | ⚠️ 31 vulnérabilités : 1 critique, 2 hautes, 24 modérées, 4 basses. **Toutes** passent par `shadcn`. |

**Non lancé** : lint et tests (aucun n'est configuré), serveur de dev, tests navigateur et mobile, axe, Lighthouse, lecteur d'écran, scripts postinstall (désactivés).

Détail de l'audit, par chemin d'origine :

- **critique** `cross-spawn`, via `shadcn > @dotenvx/dotenvx > execa`
- **haute** `zod`, via `shadcn`
- **haute** `body-parser`, via `shadcn > @modelcontextprotocol/sdk > express-rate-limit > express`
- **modérées et basses** `hono`, `@hono/node-server`, `qs`, `minimatch`, `postcss-selector-parser`, toutes via `shadcn`

## 2. Ce qui existe et fonctionne (vérifié dans le code)

- **11 routes** : `/`, `/musee`, `/salles/[slug]` ×6, `/exposition/[id]` ×20, `/flux`, `/labo`, `/terre`, `/archives-humaines`, `/capsule`, `/passeport`, `/final`.
- **Contenu** (`lib/museum-data.ts`) : 6 salles et **20 archives**. Les 14 archives historiques ont toutes une source. Les 6 fictions se répartissent une par salle. Répartition : GAÏA 3, ENERGIA 3, **VITA 4**, **NEXUS 4**, HUMANIA 3, AQUA 3.
- **Distinction fait / fiction** : badge `StatusBadge` et mention « scénario prospectif » sur chaque fiction.
- **Progression** : localStorage via `useSyncExternalStore` (`lib/progress.ts`), sans compte.
- **Future Lab** : simulation déterministe, budget de 100 plafonné, avertissement pédagogique, comparaison de deux futurs.
- **Terre 2046** : globe d3 orthographique navigable au clavier, lentille 2026/2046, liste textuelle accessible.
- **Accessibilité de base** : `lang="fr"`, lien d'évitement, `prefers-reduced-motion` global, bouton « Passer l'introduction ».

## 3. Écarts

### P0

| # | Écart | Emplacement |
|---|---|---|
| P0-1 | Total « 18 » écrit en dur alors qu'il y a 20 archives. Le hall peut afficher « -2 FRAGMENTS PERDUS ». | `intro-experience.tsx:207`, `museum-hall.tsx:44`, `exhibition-view.tsx:121`, `museum-passport.tsx:58,75`, `final-experience.tsx:32,77,125` |
| P0-2 | « 3 archives par salle » écrit en dur, alors que VITA et NEXUS en ont 4. | `room-view.tsx:20,59`, `museum-hall.tsx:13,77,279` |
| P0-3 | Progression persistée non validée : le ratio peut dépasser 1. | `lib/progress.ts:34-41` |
| P0-4 | Modales sans piège ni restitution du focus ; l'aperçu du flux n'a pas `aria-modal`. | `museum-shell.tsx:94`, `museum-hall.tsx:197`, `time-stream.tsx:239` |
| P0-5 | Intro : `aria-live` mis à jour toutes les 140 ms, `role="alert"`, avance automatique sans pause. | `intro-experience.tsx:131,164` |
| P0-6 | `ignoreBuildErrors: true` | `next.config.mjs` |
| P0-7 | `shadcn` (outil en ligne de commande) déclaré en dépendance d'exécution, ce qui produit 31 vulnérabilités. `button.tsx` est inutilisé (avec `@base-ui/react` et `cva`). | `package.json`, `globals.css:3` |
| P0-8 | Pas de dépôt git, de documentation, de lint ni de tests. | racine |

### Promus en P0 par la revue

Leur mise en œuvre est prévue dans la phase appropriée.

| # | Écart | Emplacement |
|---|---|---|
| P0-9 (ex P1-1) | La restauration d'une archive se fait en un seul clic, sans interaction pédagogique (futur Memory Challenge). | `exhibition-view.tsx:22` |
| P0-10 (ex P1-2) | Missions validées par une simple visite ; le Lab est validé dès le premier curseur bougé. | `trackers.tsx`, `future-lab.tsx:63,71,139` |
| P0-11 (ex P1-3) | 10 PNG de 1,6 à 2,1 Mo (environ 18 Mo), `images.unoptimized`, `priority` sur les héros. | `public/images/`, `next.config.mjs` |
| P0-12 (ex P1-8) | Les constats 2026 de la lentille de Terre 2046 ne sont pas sourcés. Le texte de la visite guidée contredit les données. | `earth-explorer.tsx:29`, `museum-hall.tsx:13` |
| P0-13 (ex P1-7) | `@vercel/analytics` est actif en production, en contradiction avec « aucune donnée ». | `app/layout.tsx:47` |

### P1

| # | Écart | Emplacement |
|---|---|---|
| P1-4 | `/` rejoue l'intro à chaque visite ; le paramètre `?intro=1` n'est pas lu. | `app/page.tsx`, `museum-shell.tsx:13` |
| P1-5 | Pas de catalogue des expositions. | `museum-shell.tsx:17` |
| P1-6 | Pas de 404 ni de page d'erreur en français. | `app/` |
| P1-9 | Textes de 9 à 11 px ; détection de `matchMedia('prefers-reduced-motion')` dupliquée dans 4 composants. | divers |
| P1-10 | Recouvrement probable des deux bandeaux fixes du flux sur mobile (**non vérifié visuellement**). | `time-stream.tsx:182` |
| P1-11 | « Mode jury : tout restaurer » écrit dans la progression réelle du visiteur. Doit devenir un mode démo isolé. | `museum-passport.tsx:390`, `final-experience.tsx:142` |

### P2 (bonus)

Alignement fin sur Stitch, images de partage (OG) et métadonnées (retrait de `generator: v0.app`), multilingue FR/AR/EN, persistance des futurs comparés, export du passeport, ambiance sonore optionnelle.

## 4. Contrats partagés (possédés par le lead)

- **`lib/museum-data.ts`** : types inchangés, plus `TOTAL_ARCHIVES` et `roomTotal(slug)`. Invariants à tester :
  - archive historique : année ≤ 2026 et au moins une source ;
  - fiction : année > 2026 ;
  - tous les `related` existent ;
  - lat/lon valides ;
  - chaque salle a au moins une fiction.
- **`lib/progress.ts`** : schéma versionné (`version: 1`), nettoyage au chargement (identifiants inconnus et doublons filtrés), sélecteurs centralisés (`restoredCount`, `total`, `remaining`, `percent`, `roomProgress(slug)`), mode démo isolé.
- **`components/chronos/dialog.tsx`** : composant modal unique.
- **`lib/motion.ts`** : `useReducedMotion()` unique.

## 5. Plan de tâches et propriété des fichiers

| Tâche | Dépend de | Fichiers possédés |
|---|---|---|
| T0 Fondation | — | racine, `docs/`, `package.json` (scripts) |
| T1 Contrats données et progression | T0 | `lib/museum-data.ts`, `lib/progress.ts`, tests, puis les 7 composants qui affichent des compteurs |
| T2 Dépendances et intégrité du build | T0 | `package.json` (dépendances), `pnpm-lock.yaml`, `next.config.mjs`, `app/globals.css`, `components/ui/`, `app/layout.tsx` |
| T3 Dialog et motion | T0, contrats T1 | `components/chronos/dialog.tsx`, `lib/motion.ts`, `museum-shell.tsx`, `intro-experience.tsx`, `time-stream.tsx` |

**Chevauchement à surveiller** : T1 et T3 touchent tous deux `museum-hall.tsx` (compteurs pour T1, dialog de la visite pour T3). Intégration séquentielle : T1 d'abord, puis T3.
