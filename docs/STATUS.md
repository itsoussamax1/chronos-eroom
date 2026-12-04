# CHRONOS 2046 — État du projet

_Mis à jour le 2026-12-03._

## Statuts du projet (v1.2, 2026-12-02)

| Sujet | Statut |
|---|---|
| **Développement indépendant de l'application** | ✅ **AUTORISÉ** par le responsable du projet : code, dépendances, serveurs locaux, tests navigateur, sous-agents, worktrees et branches, commits locaux, sécurité, tests, performance |
| **Éligibilité au concours et réutilisation du prototype (B1)** | ⚠ **NON CONFIRMÉE** : problème ouvert, ne bloque plus le développement |
| Push, déploiement public, soumission au concours | ⛔ Interdits sans autorisation explicite ; la soumission exige que B1 soit établi |

**Preuves de conformité conservées** (lues le 2026-12-02 sur https://www.nuitdelinfo.com/ et /faq/) :

- La Nuit a lieu du **jeudi 3 décembre 2026 à 16h39 au vendredi 4 décembre 2026 à 8h01**.
- « Le sujet reste secret jusqu'au démarrage de la Nuit : ni le thème ni le partenaire porteur ne sera dévoilé avant cette date. »
- Objectif : « réaliser une application informatique avec votre équipe en une nuit », « dans un site mis à disposition par votre campus ».
- « Le vendredi matin, au lever du Soleil, les développements sont figés. »
- Aucune règle explicite sur le code préexistant ou les outils d'IA ; liste des « outils autorisés » non publiée ; règlements des défis partenaires indisponibles.
- Point ouvert : le dépôt contient un prototype construit sur le sujet 2026 avant sa publication officielle.

Aucun accord des organisateurs n'a été obtenu ni supposé. Pour lever B1, consigner ici la date, l'interlocuteur, la décision et le périmètre. Si la réutilisation est refusée, l'équipe suivra les instructions des organisateurs ; l'historique git n'est pas réécrit.

## Tâches

Le Blueprint v1.0 a été intégré par l'équipe (commit `26004d4`) et réconcilié avec l'audit dans [EXECUTION-PLAN.md](EXECUTION-PLAN.md). Le backlog de référence est désormais [TASKS.md](../TASKS.md), avec les identifiants du Blueprint.

| Tâche | État | Notes |
|---|---|---|
| T00 Règlement et périmètre (éligibilité) | ⚠ Non confirmée | B1 ouvert ; ne bloque pas le développement |
| T01 Audit et build initial | ✅ Terminé | `docs/AUDIT.md` ; build OK en copie isolée |
| Git et commit de référence | ✅ Terminé | `0e3eea1`, prototype non modifié, aucun secret détecté |
| Intégration du Blueprint | ✅ Terminé | `26004d4` (équipe) |
| Réconciliation et plan d'exécution | ✅ Terminé | `docs/EXECUTION-PLAN.md`, `TASKS.md` v1.1 (`c8e44b0`) |
| DOC-11 Synchronisation documentaire v1.1 | ✅ Terminé | voir le journal ci-dessous |
| T01b à T15 | ▶ Autorisées | développement indépendant ; voir TASKS.md |

## Blocages ouverts

Le détail est dans la section 8 d'EXECUTION-PLAN.md.

- **B1** Éligibilité au concours (sujet, réutilisation du prototype, début, IA, outils autorisés) : **non bloquant pour le développement, bloquant pour la soumission**.
- **B2** Équipe et propriétaires.
- **B3** Déploiement Vercel autorisé.
- **B4** Défis partenaires.
- **B5** Licences des images.
- **B6** Arbitrage visuel en navigateur.
- ~~**B7** Citation de Karikó~~ : levé le 2026-12-02 (citation retirée sauf source faisant autorité).

## Résultats de référence (copie isolée, 2026-12-02)

- `pnpm install --frozen-lockfile --ignore-scripts` : OK
- `tsc --noEmit` : 0 erreur
- `next build` : OK, 37 pages
- `pnpm audit --prod` : 31 vulnérabilités (1 critique, 2 hautes), toutes via `shadcn`
- lint et tests : non configurés

## Installation reproductible

```bash
corepack enable   # ou : npx pnpm@<version> …
pnpm install --frozen-lockfile
pnpm build
```

La version de pnpm est fixée par `packageManager` (`pnpm@12.3.4`) dans `package.json`.

## Décisions approuvées

Retenues lors de la revue de l'audit :

- Conserver Next, React, TypeScript, Tailwind et le prototype v0 ; Stitch sert de référence artistique.
- Monolithe modulaire, sans backend obligatoire, sans authentification obligatoire.
- Firebase plus tard, pour les fonctions communautaires.
- Retirer Vercel Analytics de la version initiale.
- Mode jury conservé, mais isolé : il ne doit jamais modifier la progression réelle.
- Expériences signature : Portail temporel, Musée vivant, Future Lab, Memory Challenge.

Décisions v1.1, approbation du plan d'exécution (2026-12-02) :

- **D-01** CHR-16 Memory Challenge approuvé en P0.
- **D-02** CHR-17 mode démonstration isolé approuvé.
- **D-03** Citation attribuée à Karikó retirée, sauf source faisant autorité.
- **D-04** Mention visible sur les illustrations artistiques ou générées.
- **D-05** Format des coordonnées corrigé (docs/04).
- **D-06** Introduction automatique ≤ 15 s.
- **D-07** Épilogue court pour tous ; restauration complète conservée comme accomplissement supplémentaire.
- **D-08** Score global unique retiré du Future Lab ; indicateurs multiples avec compromis expliqués.
- **D-09** Allocations individuelles de 0 à 100 sous budget global de 100.
- **D-10** Couleurs des salles alignées (docs/04).
- **D-11** 20 archives conservées sous réserve de vérification ; objectif 24.
- **D-12** Firebase différé jusqu'à stabilité du frontend.
- **D-13** Les identifiants d'EXECUTION-PLAN.md font référence.

## Journal des tâches

Format pour chaque tâche : identifiant, résumé, fichiers, critères d'acceptation, résultats de tests réels, problèmes restants, commit, prochaine tâche éligible. Statuts de vérification : **implémenté**, **testé**, **partiellement testé**, **non vérifié**.

### DOC-11 — Synchronisation documentaire v1.1 (2026-12-02)

- **Résumé** : report des décisions D-01 à D-13 dans les documents de référence, sans supprimer le texte d'origine du Blueprint. Les ajouts sont marqués « v1.1 ».
- **Fichiers** : AGENTS.md, CLAUDE.md, TASKS.md, docs/01, 03, 04, 07, 08, 10, 12, 13, 15, 16, docs/EXECUTION-PLAN.md, docs/STATUS.md.
- **Critères d'acceptation** : chaque décision apparaît dans le document thématique concerné ; aucune contradiction restante entre TASKS, EXECUTION-PLAN et les spécifications ; historique et backlog v1.0 conservés.
- **Tests** : sans objet (documentation uniquement). Les contrastes de doc 04 ont été calculés par formule WCAG avec Node ; ils ne sont **pas vérifiés en navigateur**.
- **Problèmes restants** : B1 à B6.
- **Commit** : voir `git log` (commit « docs: synchronisation v1.1 »).
- **Prochaine tâche éligible** : aucune tant que B1 n'est pas levé ; ensuite T01b (G0), puis la vague 1 de G1 (T02a, T03, T02c).


### T02a — Outillage et intégrité du build (2026-12-02)

- **Résumé** : `ignoreBuildErrors` retiré ; scripts `typecheck`, `lint`, `test`, `test:e2e` ; ESLint 9 (flat config, eslint-config-next 16.4.6), Vitest 3, Playwright + axe (devDependencies) ; headers de sécurité (CSP, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy) ; `tsconfig.tsbuildinfo` ignoré.
- **Fichiers** : package.json, pnpm-lock.yaml, pnpm-workspace.yaml (`esbuild: false`, binaire fourni par dépendance optionnelle), next.config.mjs, eslint.config.mjs, vitest.config.ts, playwright.config.ts, tests/smoke.test.ts, .gitignore.
- **Tests réels** : `pnpm typecheck` 0 erreur ; `pnpm lint` 0 erreur, 5 avertissements ; `pnpm test` 1/1 ; `pnpm build` OK (37 pages, sans `ignoreBuildErrors`) ; `curl -I /musee` sur `next start` : les 5 headers présents. **Playwright et rendu navigateur : non vérifiés** (navigateurs pas encore installés).
- **Décisions** : CSP avec `script-src 'unsafe-inline'` (inline de Next ; nonce à étudier plus tard, documenté dans next.config.mjs). Règles React Compiler `set-state-in-effect` et `refs` en **avertissement** : 5 occurrences dans museum-shell (T02c), final-experience (T05c), intro-experience et particle-field (T06) ; à repasser en erreur à G3.
- **Problèmes restants** : la CSP n'est pas encore validée dans un vrai navigateur (aucune erreur console vérifiée).
- **Prochaine tâche éligible** : T02b, T03, T02c, T01b.

### T02b — Dépendances et confidentialité (2026-12-02)

- **Résumé** : retrait de `shadcn`, `@vercel/analytics`, `@base-ui/react`, `class-variance-authority`, de `components/ui/` (button non utilisé), de `components.json`, des composants `<Analytics/>` et de l'import `shadcn/tailwind.css` (seulement variantes et keyframes de composants shadcn inutilisés). `.claude/worktrees/` ignoré par git, ESLint, Vitest et tsc.
- **Tests réels** : `pnpm audit --prod` : « No known vulnerabilities found » (avant : 31 dont 1 critique et 2 hautes) ; typecheck 0 erreur ; lint 0 erreur ; build OK.
- **Problèmes restants** : « rendu identique avant/après » **non vérifié visuellement** (pas encore de rendu navigateur) ; à confirmer dans T01b/T08. Les polices Google passent par `next/font` (téléchargées au build, auto-hébergées).
- **Prochaine tâche éligible** : T04 (après T03), T01b.

### T04 — Contrat de progression (2026-12-02) — partiellement terminé

- **Résumé** : cœur pur `lib/progress-core.ts` (schéma v1, assainissement, migration v0, `livingStateFor` à 5 paliers, `derive`) ; `lib/progress.ts` en couche hook : `useProgress()` expose `restoredCount`, `total`, `remaining`, `percent`, `livingState`, `isRestored`, `roomProgress` ; `progressActions.restore` renvoie un booléen ; `useDemoMode()` / `demoActions` isolés (sessionStorage, clé distincte, jamais fusionnés). Nouvelle clé `chronos-2046:progress:v1` ; l'ancienne `chronos-2046-progress` est lue pour migration et jamais supprimée. Stockage indisponible ou JSON corrompu : état vide, sans exception.
- **Fichiers** : lib/progress-core.ts, lib/progress.ts, tests/progress.test.ts.
- **Tests réels** : `pnpm test` 26/26 (doublons, inconnus, types invalides, JSON corrompu, bornes, 5 paliers, capsule) ; typecheck 0 erreur ; lint 0 erreur. Reload e2e et `localStorage` en navigateur : **non vérifiés**.
- **Restant** : (1) brancher `TOTAL` sur `TOTAL_ARCHIVES`/`roomTotal` de T03 à la fusion ; (2) `progressActions.restoreAll` laissé en `@deprecated` car utilisé par passeport et épilogue : retrait en T05c.
- **Prochaine tâche éligible** : fusion T03 et T02c, puis T05a/b/c, T06, T07, T15.

### T02c — Dialog et mouvement communs (2026-12-02) — implémenté, partiellement testé

- **Résumé** : `components/chronos/dialog.tsx` (portail, `aria-modal`, nom accessible, piège de focus, Échap, restitution du focus, verrou de scroll, `inert` sur le reste, pile), `lib/motion.ts` (`useReducedMotion`), menu de `museum-shell.tsx` migré (avertissement ESLint supprimé). Branche `feat/T02c` fusionnée.
- **Tests réels** : typecheck 0 erreur ; lint 0 erreur, 4 avertissements (final, intro ×2, particle-field) ; `pnpm test` 40/40 (dont 14 jsdom sur le Dialog) ; build OK. **e2e Playwright écrit mais non exécuté** (Chromium en cours d'installation) ; rendu visuel du menu non vérifié.
- **Écarts de contrat** : `initialFocus: RefObject<HTMLElement | null>` ; pas de prop `id`.
- **À migrer** : museum-hall.tsx:199 (T05a), time-stream.tsx:259 (T05b ; variante panneau latéral à arbitrer), `useReducedMotion` dupliqué dans intro-experience, final-experience, exhibition-view, time-capsule.

### T03 — Données et intégrité (2026-12-02) — testé (tests unitaires)

- **Résumé** : `TOTAL_ARCHIVES`, `roomTotal`, `formatCoords` ; citation Karikó retirée (paraphrase sourcée) ; témoignage VITA devenu fiction étiquetée (`story.fictional`) ; `imageAlt`/`imageKind`/`imageNote` sur toutes les images ; couleurs des salles de doc 04 ; coordonnées corrigées (AQUA `33.92°S · 18.42°E`) ; `docs/SOURCES.md` (registre). Affirmations contredites ou non étayées retirées (ex. « 11 pays », « 196 pays », « 400 000 morts », « millions de vies »).
- **Tests réels** : `pnpm test` 104/104 (25 pour les données) ; typecheck 0 ; lint 0 erreur ; build OK ; `pnpm audit --prod` aucune vulnérabilité.
- **Restant** : pages Nobel, ONU, Safaricom, EUR-Lex et UNFCCC illisibles par l'outil (statut « extrait ») : à rouvrir à la main avant toute soumission. Mauritanie/GMV et chiffres du Cap à vérifier. `portrait-scientist.png` (badge « ROSTOVA ») sur la carte d'une personne réelle : à remplacer (T09/T15). Origine/licence des 10 images : à confirmer.

### T07 — Future Engine (2026-12-02) — testé (unitaire, e2e desktop)

- **Résumé** : `lib/future-engine.ts` pur et versionné (`ENGINE_VERSION`), six indicateurs sans score global, `validateAllocation` (entiers 0–100, somme = 100), `compare` ; `future-lab.tsx` réécrit (budget global, enregistrement explicite, mission validée seulement après simulation enregistrée, un seul `role="status"`), `world-visual.tsx`.
- **Tests réels** : 39 tests moteur (99/100/101, invalides, déterminisme, bornes, immutabilité) ; e2e Playwright Chromium desktop 7/7 (320 px et cibles 44 px inclus) ; mobile (Pixel 7) non lancé ; axe et lecteur d'écran non faits.
- **Restant** : futurs enregistrés non persistés (en mémoire du composant).

### T01b — Captures de référence (2026-12-02) — partiel

- 13 routes × desktop (1440×900) et mobile (Pixel 7) capturées par `scripts/capture.mjs` ; **aucune violation de CSP**, aucune erreur console sauf 404 attendu sur `/inexistante` ; **aucun débordement horizontal**. Un avertissement `interest-cohort` (Permissions-Policy) corrigé.
- Constat visuel : identité forte (sombre, typographie, hall circulaire). Défauts visibles : « 0/3 » et « 18 FRAGMENTS PERDUS » faux (20 archives) → T05a ; la page 404 n'est pas en français → T11.

### Intégration G1 (2026-12-02)

- Fusions : T02c, T07, T03 ; T04 branché sur `TOTAL_ARCHIVES`/`roomTotal`.
- **G1 : validé sur les commandes** (install, typecheck, lint, test, build, audit prod, headers, Dialog en e2e navigateur). **Réserve** : les « 18 » et « /3 » écrits en dur subsistent dans passeport, épilogue, hall, exposition et intro ; leur correction est portée par T05a/T05c/T06 (critères de G2). Les captures avant/après de T02b n'ont pas été comparées.
- **Prochaines tâches** : T05a, T05b, T05c, T06 (vague 2) ; T15 en cours ; puis T14.

### T15 — Performance des images (2026-12-02) — testé (mesures de laboratoire)

- **Résumé** : WebP/AVIF (960/640 px) générés par `scripts/optimize-images.mjs` (60 fichiers) ; optimiseur d'images Next activé (`formats` avif/webp, `deviceSizes`) ; `docs/PERF.md`, `scripts/measure-lcp.mjs`.
- **Mesures réelles** (docs/PERF.md) : héros 12 957 374 o (PNG) → 747 320 o (WebP, ÷17) / 471 726 o (AVIF, ÷27). LCP de laboratoire, médiane de 5 exécutions, Chromium 159, Pixel 7, CPU ×4, 1,6 Mbit/s, 150 ms, `next start` local : `/salles/gaia` 10 768 → 1 572 ms ; `/salles/aqua` 11 824 → 1 996 ms ; exposition 10 844 → 1 588 ms.
- **Non mesuré** : LCP de `/`, Lighthouse, desktop, terrain, comportement et quotas Vercel (transformation d'images).

### T05b — Timeline (2026-12-02) — testé

- Passé (« Faits vérifiés ») et futur (« Scénarios fictifs ») distincts par texte, trait et bordure ; filtres salle/nature (`aria-pressed`) ; aperçu sur `Dialog` ; bandeau unique sans recouvrement ; totaux dérivés. 11 tests unitaires + 12 e2e (320 et 1440 px, clavier, mouvement réduit). Limite : un test e2e 44 px avec tolérance sous-pixel (43,9). Axe et lecteur d'écran non faits.

### T05c — Passeport, épilogue, démo (2026-12-02) — testé

- Compteurs dérivés ; épilogue court dès 0 %, complet à 100 % ; mode démo isolé (`demoActions`, bandeau explicite, clé réelle strictement inchangée, vérifié en e2e) ; reset par `Dialog` ; données locales expliquées ; `humans/` : blockquote conditionnel, `imageNote` et sources visibles. 13 e2e. **Limites** : la démo ne s'applique qu'au passeport et à `/final` (hall et salles lisent la progression réelle) ; zoom 200 %, axe, lecteur d'écran non faits.

### T06 — Portail temporel (2026-12-02) — testé

- Séquence 19,4 s → 13,2 s (mesure temps réel 13,1–13,8 s) ; Passer en premier Tab, Échap, Pause/Reprendre, version texte, mouvement réduit ; un seul `role="status"` ; visiteur de retour (`chronos-2046:intro-seen`, `?intro=1`) ; TOTAL_ARCHIVES ; erreurs ESLint corrigées. 10 tests unitaires + 18 e2e (axe : aucune violation critique/sérieuse sur l'écran de mission). **Non mesuré** : fluidité (fps), lecteur d'écran. Le hall n'a pas de lien « Revoir l'introduction » (à ajouter en T05a/T11).

### Intégrité des contenus (2026-12-02)

- `portrait-scientist.png` (badge « ROSTOVA », sur la carte de Karikó) **supprimé** et remplacé par `illustration-mrna.png`, illustration abstraite dessinée en code (`scripts/make-mrna-illustration.mjs`), étiquetée comme telle. Aucune citation attribuée à une personne réelle (tests de données).
- `progressActions.restoreAll` supprimé ; `reset()` efface aussi la clé v0.
- **Liste de vérification manuelle** (SOURCES.md) : pages Nobel, ONU, Safaricom, EUR-Lex, UNFCCC (illisibles par l'outil) ; participation de la Mauritanie à la Grande Muraille Verte ; chiffres du Cap (source secondaire) ; origine/licence des illustrations des salles (« à confirmer, v0 probable »).

### Régression après intégration (T15, T05b, T05c, T06) — 2026-12-02

- `pnpm typecheck` 0 erreur ; `pnpm lint` 0 erreur, 1 avertissement (`final-experience.tsx:26`, corrigé par T05c selon l'agent, à revérifier) ; `pnpm test` **125/125** ; `pnpm exec playwright test` (desktop + mobile, serveur propre) **88/88**.
- Premier passage : 4 échecs — 2 tests e2e périmés après le changement d'image de Karikó (corrigés), 2 par arrondi sous-pixel (43,99997 px) — pas de régression produit.
- **T05a (hall, salles, expositions) toujours en cours** ; **G2 non validé** tant qu'il n'est pas intégré. Tests e2e Lab et Dialog inclus dans les 88.

### T05a — Hall, salles, expositions, musée vivant (2026-12-02) — testé

- **Résumé** : hall en nef (6 portes voûtées autour du portail, colonnade ≥ 1280 px, lignes en dessous) ; **5 paliers visuels** distincts (halo, voile, faisceaux, anneaux, particules, texte « Palier n/5 ») ; visite guidée sur `Dialog` ; `imageNote` visible, `alt` des données, un seul `priority` par route ; étiquette « Témoignage fictif » ; couleurs de salle de `room.accent` sur plaque opaque ; plus aucun total en dur (hall « 0/3 », VITA et NEXUS « /4 », « 20 fragments perdus » avec accord singulier/pluriel).
- **Tests réels** : 11 e2e `museum.spec.ts` (parcours intro → hall → VITA → exposition → restauration → rechargement, compteurs, 5 paliers, 6 portes au clavier, visite guidée, images, 320 px).
- **Vérifié visuellement par le lead** : captures du hall à 0 % et 100 % en 1440 px (rendu cohérent, lisible).
- **Non vérifié** : contraste calculé par formule, pas mesuré en rendu ; axe et lecteur d'écran (G5) ; captures 390 px des paliers 25/75/100 %. Le hall n'a toujours pas de lien « Revoir l'introduction ».

### T14a — Moteur et contenu du Memory Challenge (2026-12-02) — testé (unitaire)

- `lib/challenges.ts` (moteur pur : `evaluate`, `isAnswerComplete`, `emptyAnswer`, `presentationOrder`, …) et `lib/challenge-data.ts` : **27 défis** couvrant les 20 archives, 5 types (fait ou fiction 6, fragments 5, frise 5, innovation 5, décision 6) ; essais illimités, sans pénalité ; chaque nombre d'un défi doit figurer dans les fiches sources (test) ; aucune citation. 113 tests.
- **Limites** : solutions dans le bundle client (inévitable sans backend) ; `items` révèle les éléments faux après un échec (choix pédagogique) ; **contenu à relire par un humain** avant soumission.

### Porte G2 — résultats (2026-12-02)

- Après fusion de T05a, T14a (et T15, T05b, T05c, T06 plus tôt) : `pnpm typecheck` 0 erreur ; `pnpm lint` 0 erreur, 1 avertissement ; `pnpm test` **238/238** ; `pnpm build` OK ; `pnpm exec playwright test` desktop + mobile **110/110**.
- Critères G2 : parcours hall → salle → exposition → restauration → reload ✅ ; compteurs VITA/NEXUS ✅ ; 5 états ✅ ; timeline à 320 px ✅ (e2e) ; démo isolée ✅ ; persistance du passeport ✅ (e2e).
- **Réserves** : axe/lecteur d'écran/zoom 200 % non faits (G5) ; vérification humaine du contraste en navigateur non faite ; un seul navigateur (Chromium).
- **Prochaines tâches** : T14b (interface du Memory Challenge) ; puis T08 (qualité), T09–T11 (P1).

### T11a — 404, erreurs, métadonnées, navigation (2026-12-02) — testé

- 404 en français (deux : adresse inconnue et salle/exposition inconnue, un seul `<main>`/skip link chacune), `error.tsx` et `global-error.tsx` (aucun détail interne affiché, progression intacte), métadonnées OpenGraph/Twitter sans image, `robots.ts`/`sitemap.ts` (origine via `NEXT_PUBLIC_SITE_URL`), lien « Revoir l'introduction » dans le hall. 20 e2e `errors.spec.ts`.
- **Non vérifié** : `global-error.tsx` jamais déclenché ; `error.tsx` vérifié à la main (routes temporaires) sans test e2e ; sitemap sans variable d'environnement = URL relatives (définir `NEXT_PUBLIC_SITE_URL` au déploiement) ; le titre de la 404 d'exposition inconnue reste « Exposition · CHRONOS 2046 ».

### Mesures Lighthouse (2026-12-02) — build de production local, Lighthouse 12, Chromium 159

| Route | Profil | Perf | Access. | Bonnes prat. | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| /musee | mobile | 65 | 100 | 100 | 100 | 2,9 s | 2 830 ms | 0 |
| /musee | desktop | 100 | 100 | 100 | 100 | 0,7 s | 30 ms | 0 |
| /salles/gaia | mobile | 67 | 100 | 100 | 100 | 3,7 s | 1 030 ms | 0 |
| /exposition/grande-muraille-verte | mobile | 81 | 96 | 100 | 100 | 3,3 s | 460 ms | 0 |
| /flux | mobile | 67 | 100 | 100 | 100 | 2,9 s | 2 230 ms | 0 |
| /labo | mobile | 84 | 100 | 100 | 100 | 3,1 s | 420 ms | 0 |

- **⚠ CORRECTION (2026-12-02, après T15b)** : les valeurs de TBT de ce tableau (460 à 2 830 ms) et les scores de performance mobile (65 à 84) **sont des artefacts de charge machine** : elles ont été mesurées pendant que cinq agents tournaient en parallèle (charge 10 à 24 sur 12 cœurs). En mode simulé, Lighthouse enregistre la trace sans ralentissement puis la multiplie ×4 : la charge fait exploser le TBT. Trois exécutions successives du même build ont donné perf 93 / 72 / 58 (TBT 82 / 1 370 / 2 298 ms). **Ne pas utiliser ce tableau.** Mesures fiables : section suivante. Seule la mesure desktop (perf 100) et les scores d'accessibilité/bonnes pratiques/SEO restent valables.
- L'accessibilité 96 de l'exposition correspond au contraste des numéros (en cours de correction par T14b).

### T10 — Capsule temporelle locale (2026-12-02) — testé (e2e Chromium, axe)

- Formulaire accessible (limites 500/60 car., erreurs textuelles), scellement `CHR-XXXX-2046` (`crypto.getRandomValues`), cérémonie ≈ 3,8 s sautable (aucune en mouvement réduit), exports presse-papiers et fichier `.txt` (`Blob`), stockage indisponible non bloquant, aucune requête sortante (testé), contenus échappés. Textes réécrits : la capsule reste sur l'appareil, l'« envol » est symbolique.
- **Lead** : `progressActions.clearCapsule()` ajouté (+ test unitaire) ; effacer la capsule conserve archives, salles et autres missions (e2e). 19 e2e capsule × 2 projets + axe sur 4 états.
- **Non vérifié** : lecteur d'écran, zoom 200 %, Firefox/WebKit. Le mode démo n'affecte pas la capsule (elle écrit toujours dans la progression réelle, action volontaire du visiteur).

### T09 — Terre 2046 (2026-12-02) — testé (unitaire, e2e, axe)

- Constats par région dans `components/earth/earth-data.ts` : **faits** (≥ 1 source, URL, consultée le 2026-12-02) ou **« Scénario fictif »** sans chiffre (testé) ; liste alternative par continent (clavier) équivalente au globe ; lentille = `input range` nommé avec `aria-valuetext` ; pivot sans rotation automatique ; 320 px sans débordement. Constats sans source de l'ancienne version supprimés (« Amazonie protégée à 80 % », etc.). 9 tests unitaires + 7 e2e × 2 projets.
- **Sources lues le 2026-12-02** : CNULCD (GMV : 2007, 100 M ha, 22 pays ; communiqué du 23/04/2024), AIE (600 M d'Africains sans électricité en 2023, 15/11/2024 ; chaîne d'approvisionnement PV 2022), Vodafone (M-Pesa 2007), CNIL (RGPD), LLNL (ignition 05/12/2022), CDB (cadre mondial, COP15), OMM (27/08/2024). **À relire par un humain avant soumission** : Accord de Paris (page UNFCCC illisible, non utilisée), date d'application du RGPD (non lue), fiabilité du résumé AIE PV.
- **Limites** : marqueurs du globe qui se chevauchent en Mauritanie (la liste est l'accès fiable) ; globe sous la ligne de flottaison (intro longue).

### Relecture factuelle des 27 défis (2026-12-02) — vérifiée en partie par sources consultées

- Relecteur indépendant (agent) : **8 OK, 17 corrigés, 2 à relire par un humain** (n° 18 `droit-eau--fragments`, n° 26 `odd-2030--fragments`). Corrections de fond : « record » (fusion) retiré, « premier vaccin » remplacé, Casgevy précisé « autorisée aux États-Unis », affirmations de fiction ancrées pour ne pas passer pour des faits, indices qui donnaient la réponse reformulés. Détail, sources et statut « page lue » / « extrait » / « jugement éditorial » : `docs/CHALLENGE-REVIEW.md`.
- **Lead** : fiches d'archives ajustées de façon conservatrice (CRISPR « autorisée aux États-Unis », RGPD « pour les infractions les plus graves », GMV sans « millions de personnes » non sourcé, ODD « souvent traités séparément »). 250/250 tests verts après correction.
- **Reste à faire par un humain** : liste de vérification manuelle en fin de `docs/SOURCES.md`.

### T14b — Interface du Memory Challenge (2026-12-02) — testé (e2e Chromium desktop + mobile, axe, jsdom)

- `components/challenge/*` : une interface distincte par type (fait ou fiction : cartes + radios natives ; fragments : récit à trous ; fil du temps : Monter/Descendre sans drag ; innovation : `select` natifs ; décision : choix + valeur, compromis dévoilés après réussite), région `aria-live` unique, retours texte + icône, plaque opaque à la couleur de la salle + Motif, lueur à la réussite.
- **Restauration** : `progressActions.restore` seulement à la réussite du défi principal (ou à l'affichage de la solution) ; exposition **toujours lisible** avant le défi ; essais illimités, sans pénalité ; indice à la demande ; « Voir la réponse et restaurer » disponible dès l'ouverture (mis en avant après 3 essais) pour ne jamais bloquer un visiteur ; sur un bonus, « Voir la réponse » ne restaure rien. L'ancien délai de 1,4 s avant restauration est supprimé.
- **Lead** : accroche honnête (« Pas encore » à 0 bonne réponse, « Presque » seulement à total−1, « En bonne voie » sinon) au lieu d'un « Presque » trompeur ; contraste des numéros d'exposition corrigé (`text-cyan/60`) ; test e2e de couleur de salle rendu stable (réessai).
- **Non vérifié** : lecteur d'écran réel (risque de double lecture : panneau focalisé et région live), zoom 200 %, Firefox/WebKit ; l'archive déjà restaurée ne rejoue plus son défi principal (seuls les bonus) ; les bonus ne gardent pas d'état.
- `tests/e2e/challenge-helpers.ts` (hors périmètre initial, validé : un `.spec` ne peut pas en importer un autre).

### Porte G3 — résultats (2026-12-02)

- Après intégration de T14b : `pnpm typecheck` 0 erreur ; `pnpm lint` 0 erreur, 1 avertissement (`scripts/make-mrna-illustration.mjs`) ; `pnpm test` **254/254** ; `pnpm audit --prod` aucune vulnérabilité ; `pnpm exec playwright test` desktop + mobile **249 réussis, 2 ignorés (clavier, réservés au desktop), 0 échec** après correction d'un test instable (voir ci-dessus).
- Critères G3 : portail 13,2 s mesuré, pause/saut ✅ ; mouvement réduit (émulation) ✅ ; Future Engine 99/100/101, invalides, déterminisme ✅ ; mission du Lab seulement par simulation enregistrée ✅ ; Memory Challenge 27 défis, réussite et nouvel essai en e2e et au clavier ✅ ; poids des images mesuré ✅ (docs/PERF.md).
- **Réserves** : LCP mobile hors objectif (voir Lighthouse ; T15b en cours) ; vérifications humaines non faites (lecteur d'écran, zoom 200 %, autres navigateurs).

### T15b — Performance mobile (2026-12-02) — mesuré

- **Changements** (agent, fusionnés) : particules visibles seulement et limitées à 16 sur mobile, `contain` sur l'atmosphère du hall, entrée de page en opacité + transform (plus de `blur`), `backdrop-blur` réservé à md+, grain masqué sur mobile, SVG du portail et des motifs fusionnés (72 `<line>` → 2 `<path>`), lignes de la timeline mémoïsées, visite guidée en `next/dynamic`. Mesuré (Pixel 7, CPU ×1, repos, `/musee`) : nœuds DOM 792 → 427 (−46 %) ; animations infinies au palier 0 : 44 → 10 ; thread principal au repos 80 → 53 ms/s. Comparaison de pixels avant/après : desktop identique, mobile écart moyen ≤ 1,4/255 ; les 5 paliers restent distincts. Risques visuels mobiles subtils : halo du portail plus resserré, en-tête plus opaque, grain absent, particules des paliers hauts immobiles.
- **Non retenu** : `content-visibility:auto` (rogne les anneaux de focus, fausse `scrollIntoView`), `will-change` (aucun gain mesuré).

### Mesures Lighthouse fiables (2026-12-02) — porte G5 partielle

Conditions : build de production local, Lighthouse 12, Chromium 159, mobile, **machine au repos** (charge < 1,5), **médiane de 3 exécutions**, `scripts/lighthouse-run.mjs`. Détail : `artifacts/lighthouse/summary.json`.

| Route | Simulé : Perf / LCP / TBT | Devtools : Perf / LCP / TBT | A11y | Bonnes prat. | SEO | CLS |
|---|---|---|---|---|---|---|
| /musee | 92 / 3,21 s / 133 ms | 97 / 1,87 s / 146 ms | 100 | 100 | 100 | 0 |
| /salles/gaia | 93 / 3,14 s / 64 ms | 96 / 1,85 s / 134 ms | 100 | 100 | 100 | 0 |
| /exposition/grande-muraille-verte | 92 / 3,27 s / 66 ms | 98 / 1,87 s / 114 ms | 100 | 100 | 100 | 0 |
| /flux | 92 / 3,25 s / 68 ms | 95 / 1,87 s / 224 ms | 100 | 100 | 100 | 0 |
| /labo | 93 / 3,03 s / 120 ms | 98 / 1,90 s / 92 ms | 100 | 100 | 100 | 0 |
| /terre | **80 / 3,80 s / 366 ms** | 95 / 1,98 s / 211 ms | 100 | 100 | 100 | 0 |
| /capsule | 91 / 3,10 s / 182 ms | 98 / 1,84 s / 101 ms | 100 | 100 | 100 | 0 |

- **Objectif LCP ≤ 2,5 s** : **atteint avec la limitation devtools** (1,8 à 2,0 s), **non atteint en mode simulé** (3,0 à 3,8 s, plancher ≈ 3,0 s quelle que soit la page : ≈ 320 Ko critiques dont 94 Ko de polices et 190 Ko de JavaScript). Pistes (non mesurées) : docs/PERF.md § 7.2 (réduction des polices, JS du framework). `/terre` est la plus lourde (d3-geo + world-atlas) : chargement différé à envisager.
- **Accessibilité Lighthouse 100 sur les 7 routes** (l'exposition, à 96 auparavant, est corrigée). Cela ne remplace ni axe sur les états interactifs, ni les vérifications humaines.
- Ni mesure sur appareil réel ni mesure de terrain.

### T08 — Qualité locale et revue visuelle finale (2026-12-02) — testé, vérifications manuelles partielles

- **Commit qualité** : `61f02a8` (`test: close local G5 verification gaps`).
- **Intégration revue** : T14b, T09, T10 et T11a sont fusionnés ; leurs critères d'acceptation, tests et réserves sont consignés ci-dessus. Aucun travail actif d'un autre agent n'a été effacé ou réinitialisé.
- **Build de production** : `pnpm build` (Next webpack) réussi, TypeScript inclus, **39/39 pages** générées. Le script de build utilise explicitement webpack car Turbopack tente d'ouvrir un port interdit dans l'environnement d'exécution ; `experimental.useTypeScriptCli=false` évite le processus TypeScript détaché défaillant avec Node 24 et `webpackBuildWorker=false` rend les erreurs de build visibles.
- **Régression automatisée complète** : `tsc --noEmit` réussi ; ESLint **0 erreur, 0 avertissement** ; Vitest **254/254** ; Playwright Chromium desktop + mobile **250 réussis, 8 ignorés intentionnellement, 0 échec**. Les exclusions correspondent à 6 tests de génération de preuves conditionnels et 2 doublons clavier mobiles couverts sur desktop.
- **Contrôles G5 automatisés** : axe sur les états interactifs ; navigation clavier ; persistance et progression ; mode démo isolé ; mouvement réduit ; contraste des numéros d'exposition ; CSP et en-têtes sur cinq routes ; agrandissement CSS du texte à 200 % sans débordement horizontal sur cinq routes ; interface, erreur et réussite du Memory Challenge ; 27 défis couverts par données/tests ; Future Lab avant/après simulation.
- **Sécurité** : `pnpm audit --prod` exécuté avec accès réseau, résultat **aucune vulnérabilité connue** ; recherche locale de motifs de secrets sans résultat ; CSP sans violation console dans le parcours automatisé. Cela n'est pas un audit de sécurité externe.
- **Lighthouse** : résultats fiables détaillés dans la section précédente et `artifacts/lighthouse/summary.json` : accessibilité **100** sur 7 routes, performance mobile simulée **80–93**, mode devtools **95–98**. LCP ≤ 2,5 s en devtools seulement ; aucune mesure terrain ou appareil réel.
- **Relecture des 27 défis** : 8 acceptés, 17 corrigés, 2 nécessitent une validation humaine (`droit-eau--fragments`, `odd-2030--fragments`). Exactitude, clarté, réponses, explications, difficulté et cohérence avec les expositions sont détaillées dans `docs/CHALLENGE-REVIEW.md`. Les citations inventées attribuées à des personnes réelles sont interdites et testées absentes.
- **Revue créative** : **66 captures** desktop/mobile dans `artifacts/visual-review/`, dont Musée vivant à 0/25/50/75/100 %, Future Lab avant/après et Memory Challenge initial/incorrect/réussi. Rapport : `artifacts/visual-review/REPORT.md`. Les indicateurs du Lab ont été simplifiés en liste éditoriale pour éviter un motif de cartes génériques.
- **Vérification visuelle manuelle sur captures** : hiérarchie, différenciation des salles, répétition, densité, typographie, effets, espacement et expérience mobile inspectés. Points P1 : longueur de Terre et du Lab sur mobile, densité du Passeport.
- **Non vérifié manuellement** : aucun lecteur d'écran réel n'a été utilisé ; le zoom natif du navigateur à 200 % n'a pas été testé ; Firefox, WebKit et appareils physiques non testés. Le test automatisé d'agrandissement à 200 % est une approximation de reflow, pas une validation du zoom navigateur.
- **État G5** : qualité locale et préparation de production terminées. G5 reste **partielle** tant que les contrôles humains lecteur d'écran/zoom et le premier déploiement autorisé ne sont pas réalisés. Aucun déploiement public, push, dépense ou soumission au concours n'a été effectué.
- **Conformité** : B1 reste ouvert et séparé — l'éligibilité au concours et la réutilisation du prototype ne sont pas confirmées. Cela ne remet pas en cause le développement indépendant autorisé.
- **Prochaines tâches éligibles** : contrôle humain lecteur d'écran + zoom 200 % ; éventuellement allègement P1 de Terre 2046 ; T13 seulement après autorisation explicite de déploiement/démonstration.

### Passe finale d’excellence créative et complétion produit (2026-12-03) — intégrée et testée

- **Périmètre livré** : Portail cinématographique (`49be5e8`) ; Musée vivant à 100 % (`10067d1`) ; Future Lab et quatre missions (`1fe563a`) ; cinq familles du Memory Challenge (`840691d`) ; Capsule en cinq temps (`040c401`) ; vérification ONU des deux défis incertains (`6896f6d`) ; catalogue (`ffe04ef`) ; Terre 2046 performance/mobile (`ed14bac`). Fusions séquentielles sur `main`, sans réécriture des routes ni de l’architecture.
- **Portail** : six scènes, fragments temporels et passage dimensionnel en Canvas/SVG léger. Mesures réelles Playwright : **13 630 à 13 737 ms**, plafond 15 s. Pause, reprise, saut, Échap, version texte, clavier et mouvement réduit préservés.
- **Musée vivant** : séquence 100 % de 4 à 6 s, non modale, sautable, jouée une fois puis rejouable volontairement. Les six salles s’éclairent successivement ; le portail se scelle et propose l’épilogue. Progression réelle et mode démo restent isolés ; le reset efface aussi la clé de cérémonie.
- **Future Lab** : diorama réactif couvrant énergie, environnement, eau, santé, éducation et technologie ; résumé gains/pertes ; détails natifs repliables ; quatre missions facultatives (planète, eau, santé, inclusion) déterministes. Aucun score global ni prétention prédictive.
- **Memory Challenge** : scanner de réalité à divulgation progressive, archive lacunaire, reconnexion du fil du temps, schéma relationnel d’innovation, conseil du futur avec conséquences et pluralité des choix. Animation de restauration courte, unique et non bloquante ; équivalent statique en mouvement réduit.
- **Capsule** : écriture, assemblage, scellement, transmission symbolique, confirmation personnalisée. Stockage local et absence d’envoi explicités à chaque étape ; aucune requête sortante ; aucune promesse de conservation permanente ou de livraison future.
- **Terre 2046** : globe/d3/world-atlas différés ; géométrie partagée et mémoïsée ; rendu serveur de tous les constats ; liste mobile par continent avec `aria-expanded`. Mesures entrelacées détaillées dans `docs/PERF.md` : HTML gzip 131 257 → 17 817 o, JS initial propre 62 006 → 7 866 o gzip, pas de lentille 170 → 14 ms, LCP simulé amélioré d’environ 0,4–0,5 s. LCP simulé reste supérieur à 2,5 s ; aucune mesure appareil réel.
- **Catalogue T11b** : `/catalogue` liste les 20 expositions avec recherche, tris, filtres salle/statut, état de restauration, liens et rendu serveur sans JavaScript. Les quatre missions Lab et le catalogue terminent T11 ; l’objectif de 24 archives n’est pas poursuivi faute de quatre contenus supplémentaires dont l’intégrité serait garantie.
- **Contenu** : `droit-eau--fragments` et `odd-2030--fragments` sont **résolus** à partir des textes officiels ONU lus. La formulation juridique catégorique sur la résolution 64/292 a été retirée ; l’Agenda 2030 reprend « intégrés et indissociables » et le bilan officiel 2026. `docs/CHALLENGE-REVIEW.md` et `docs/SOURCES.md` consignent textes, pages et limites.
- **Automatisé — statique/unitaire** : TypeScript réussi ; ESLint **0 erreur, 0 avertissement** ; Vitest **307/307** ; build production **40/40 pages** ; `pnpm audit --prod` : **aucune vulnérabilité connue**.
- **Automatisé — Chromium** : Playwright production desktop/mobile **400 réussis, 18 ignorés conditionnellement, 0 échec** en 4,1 min. Axe, clavier, reflow automatisé 200 %, mouvement réduit, CSP, persistance, démo, restauration, catalogue, globe différé et absence de réseau Capsule inclus.
- **Automatisé — moteurs alternatifs** : Firefox **14/14 parcours critiques** réussis sur les sept expériences modifiées. WebKit : **non exécuté** ; ses 14 lancements échouent avant navigation faute de bibliothèques système (`libevent`, `libavif`, `libmanette`, `gstreamer-libav`). `playwright install-deps webkit` tenté, bloqué par l’authentification `sudo` de l’hôte. Ce n’est pas un échec produit.
- **Preuves visuelles** : 66 captures avant et **96 captures après** dans `artifacts/visual-review/{before,after}`. Inspection réelle des rendus Portail, Lab, Terre mobile, Capsule, Catalogue et Memory Challenge ; identité approuvée préservée. Rapport actualisé : `artifacts/visual-review/REPORT.md`.
- **Non vérifié manuellement** : lecteur d’écran réel, zoom natif 200 %, appareil physique et WebKit. Ne pas assimiler axe/ARIA/reflow à ces vérifications humaines.
- **État** : P0 local et T11 terminés. G5 demeure partielle pour les contrôles humains et le déploiement. Aucun push, déploiement public, dépense ni soumission au concours. B1 reste ouvert et distinct.
- **Worktrees préservés** : `/tmp/chronos-t16`, `/tmp/chronos-t17` et `/tmp/chronos-t18` contiennent des modifications non engagées produites par trois agents interrompus par leur limite d’usage. Elles doublonnent les modules ensuite intégrés par les branches `feat/portal-cinema`, `feat/lab-visual` et `feat/earth-perf` ; elles n’ont été ni fusionnées, ni effacées, ni réinitialisées.

### T12 — Backend communautaire Firebase (2026-12-03) — implémenté et testé localement, non déployé

- **Inventaire production en lecture seule** : projet, Web App, 49 fonctions/codebase `default`, régions, Firestore `eur3`, 49 index, règles actives, Auth et App Check vérifiés sans lire de comptes ni documents métier. Aucun conflit `chronos*`. Détail : `docs/FIREBASE-INVENTORY.md`.
- **Backend** : 11 Functions V2 exactes dans le codebase `chronos`, région `europe-west1`, min 0/max 3, 256 MiB, 30 s, concurrence 40. Zod, taille 8 Kio, CORS allowlist, ID token, App Check sur écritures, modérateur applicatif, rate limit Firestore, idempotence, curseurs HMAC, modération préalable, audit et statistiques atomiques. Collections limitées aux huit préfixes approuvés.
- **Isolation** : `firebase.json` ne référence que `functions:chronos`. Règles/index dans `backend/firestore/` réservés à l’émulateur et non déployables par la commande Functions. Projet de test `demo-chronos-2046` obligatoire ; `limam-prod` explicitement refusé par le garde-fou.
- **Frontend** : `/batisseurs` (capsules approuvées, engagements, scénarios, statistiques réelles, signalement, consentement explicite, états vide/erreur/hors ligne) et `/administration/chronos` (Auth + droit `chronos_moderators`). Capsule locale privée inchangée. Aucun faux contenu/statistique. Mode démo bloque toute écriture avant même la résolution de l’URL API.
- **Automatisé backend** : TypeScript, ESLint et build réussis ; 6 tests unitaires réussis ; émulateur Firestore/Auth **7/7 réussis**, dont refus des huit collections pour client anonyme et utilisateur authentifié avec faux rôle admin.
- **Automatisé frontend** : TypeScript réussi ; ESLint 0 erreur/0 avertissement ; Vitest **310/310** ; build production **42/42 pages** ; Playwright ciblé Chromium desktop/mobile **6/6** (résilience, absence de faux chiffres, démo sans écriture, reflow 320 px).
- **Régression complète** : Chromium desktop/mobile **406 réussis, 18 ignorés conditionnellement, 0 échec** en 5,3 min. Après ajout de `/batisseurs` aux matrices axe/CSP/reflow, un landmark `<main>` imbriqué a été détecté puis corrigé ; relance ciblée desktop/mobile : **3 réussis, 1 ignoré intentionnellement** (test 200 % réservé au profil desktop).
- **Dépendances** : Firebase web 13.4.0, Functions 7.4.0, Admin 14.5.1, Zod 4.6.7 validés sur le registre et verrouillés. Scripts postinstall `@firebase/util`/`protobufjs` inspectés puis désactivés par politique pnpm. L’audit a d’abord détecté `@grpc/grpc-js` 1.9.16 (haute) via Firestore web ; override 1.14.7 appliqué, puis `pnpm audit --prod` : **aucune vulnérabilité connue**.
- **Non vérifié / bloqué par autorisation** : aucune Web App `chronos-2046` n’existe ; aucune configuration Vercel/secret/origine/modérateur de production ; aucun smoke test réel ; aucune règle/index/IAM/Auth/App Check modifié ; aucun déploiement. Checklist et rollback : `docs/COMMUNITY-OPERATIONS.md`.
- **Commande préparée mais non exécutée** : `firebase deploy --only functions:chronos --project limam-prod`.
- **Conformité** : B1 reste ouvert et séparé. Aucun push, déploiement public, dépense ou soumission au concours.

### Sécurité finale et préparation de la production — architecture approuvée (2026-12-03) — implémenté et testé localement ; **déploiement NO-GO tant que la checklist n'est pas exécutée sur autorisation**

- **Livrable** : [RELEASE-READINESS.md](RELEASE-READINESS.md) v2 (décision, validation des défauts, base dédiée, IAM minimal, authentification, constats F-01 à F-21, **checklist numérotée de 21 étapes**, smoke tests S-1 à S-17, retour arrière, budget). [COMMUNITY-OPERATIONS.md](COMMUNITY-OPERATIONS.md) mis à jour.
- **Architecture approuvée implémentée** : base Firestore dédiée **`chronos`** sans repli sur la base par défaut (`db()` seul accès ; tests d'architecture ; mutation détectée) ; compte de service **`chronos-runtime`** fixé dans le code et vérifié dans le manifeste ; règles de refus total, **7 index + TTL** dans `backend/firestore/chronos.*` ; configuration de déploiement Firestore séparée qui ne vise que la base `chronos` ; `firebase.json` ne contient que le codebase `chronos`.
- **Défauts de l'audit précédent validés par tests** (6/6) et **deux nouveaux trouvés et corrigés** : `firebase.json` excluait `lib/` (le code compilé n'aurait pas été envoyé — confirmé par simulation du paquetage de la CLI) ; lecture de l'IP client non fiable. Contrôles par mutation : uid dans la clé de limitation, première entrée d'`X-Forwarded-For`, base par défaut — tous détectés.
- **Tests réels** : racine typecheck 0, lint 0, Vitest 314/314 ; backend `check` vert ; émulateurs **47/47** (API complète sur la base nommée, projet `demo-chronos-2046`) ; Playwright Chromium desktop + mobile **409 réussis, 19 ignorés conditionnellement, 0 échec** ; clone propre `--frozen-lockfile` + build de production OK ; `pnpm audit --prod` sans vulnérabilité (racine et backend) ; historique Git (97 commits) sans secret.
- **Authentification** : CHRONOS n'utilise **ni Anonymous ni Google** (e-mail/mot de passe pour les modérateurs seulement). Les frontends SHF hébergés (35 fichiers JS lus) n'y recourent pas non plus (jeton personnalisé). Le frontend de l'application « tournoi » n'est pas hébergé sur ce projet : **sa méthode de connexion est inconnue**, donc la désactivation reste une décision de son propriétaire. Rien modifié.
- **Commits locaux** (non poussés) : `9644ef7` CSP, `a116343` garde Vercel, `a121f9c` packaging, `64ad9e1` base dédiée + App Check + IP, un commit de test, un commit de documentation.
- **Non vérifié (production)** : tout test de production ; acceptation des index ; **lecture de l'IP client derrière Cloud Run (S-13, bloquant avant ouverture)** ; permission `firebaseauth.users.get` suffisante (S-12) ; build Vercel avec `pnpm@12.3.4` ; comportement du premier commit contenant `vercel.json`. Firefox/WebKit, lecteur d'écran et zoom natif non faits.
- **Aucune action de production** : aucun déploiement, push, ressource créée, API activée, IAM ou paramètre Authentication modifié ; inspection en lecture seule uniquement. **B1 reste ouvert et distinct** : aucune soumission au concours.
- **Prochaine étape** : le responsable autorise et exécute la checklist § 9 de RELEASE-READINESS (budget, base, règles/index, compte de service, secret, App Check, Vercel, déploiement, smoke tests).

### Reproductibilité des dépendances du backend (2026-12-03) — corrigé et validé localement, non déployé

- **Constat** : Cloud Build installe `backend/functions` (seul dossier envoyé) avec le gestionnaire détecté par buildpack (`yarn.lock` > `pnpm-lock.yaml` > bun > `package-lock.json`, npm par défaut). Le `pnpm-lock.yaml` racine n'est pas envoyé : l'installation était sans verrou et sans l'override `@grpc/grpc-js`. Version de pnpm du buildpack et prise en compte de `packageManager` : non documentées.
- **Correctif** : `backend/functions/package-lock.json` (npm, 445 entrées avec intégrité), `overrides` npm `@grpc/grpc-js` 1.14.7, `.npmrc` `ignore-scripts=true`, script `build` renommé `compile` (aucun `build`/`gcp-build` : Cloud Build n'exécute rien après `npm ci`). L'espace de travail pnpm est inchangé.
- **Validation** : simulation du paquet envoyé puis `npm ci --omit=dev` (213 paquets), `npm audit --omit=dev` 0 vulnérabilité, 11 fonctions découvertes ; suites complètes sur l'arbre npm (42 tests, `assert-release`, émulateurs 47/47) ; 6 tests de cohérence du verrou. Détails : RELEASE-READINESS § 4.1 (F-11 et R-4 résolus).
- **Résiduel** : vulnérabilités de l'outillage de test (hors paquet envoyé) ; comportement réel de Cloud Build non observable hors déploiement. Aucun déploiement, push ni paramètre de production modifié. B1 inchangé.

### EROOM — Défi « Vous connaissez la loi de Moore ? découvrez EROOM !! » (2026-12-03) — implémenté et testé localement

- **Résumé** : indicateur de poids (page + session) sur toutes les pages ; règle `poids(n) ≤ max(50 Ko, 2/3 × poids(n-1))` tenue à chaque changement de page ; niveaux de sobriété 0 à 4 selon l'étape de la session, et réservation de budget pour chaque ressource optionnelle. Détails, justification du plancher et parcours mesurés : README § « Défi EROOM ».
- **Fichiers ajoutés** : `eroom/` (boot.ts, config.ts, script.ts, use-eroom.ts, eroom-image.tsx, link.tsx, image-weights.json), `scripts/eroom-image-weights.mjs`, `scripts/eroom-path.mjs`, `tests/eroom.test.ts`, `tests/e2e/eroom.spec.ts`, `tests/e2e/fixtures.ts`.
- **Fichiers modifiés** : `app/layout.tsx` (script inline du `<head>`, `suppressHydrationWarning` sur `<html>`, IBM Plex Mono 500 retirée), `app/globals.css` (polices système dès le niveau 2, décor et animations figés dès le niveau 3, place de la barre), `components/rooms/room-view.tsx`, `components/exhibition/exhibition-view.tsx`, `components/humans/human-archives.tsx`, `components/intro/intro-panels.tsx` (images via `EroomImage`), `components/intro/intro-experience.tsx` (version texte dès le niveau 3), `components/earth/earth-explorer.tsx` (globe automatique au niveau 0, ou 1 s'il tient dans le budget ; sinon bouton), `components/hall/hall-atmosphere.tsx`, `components/chronos/museum-shell.tsx` (classe `eroom-deco`), 21 fichiers : `next/link` remplacé par `@/eroom/link` (préchargement désactivé), 16 fichiers de `tests/e2e/` (specs et aide) : import de `./fixtures`.
- **Décision d'accessibilité (validée par le responsable, option 1)** : l'indicateur est une région nommée « Indicateur EROOM » (équivalent textuel sans émoji, bouton « Parcours »), **sans `role="status"` ni annonce automatique** : le site garantit une seule région `role="status"` par page. Une première version avec `role="status"` faisait échouer environ 45 tests e2e (capsule, catalogue, Future Lab, défis, bâtisseurs).
- **Décision de test** : dans les specs fonctionnelles, chaque chargement complet repart d'une session EROOM neuve (`tests/e2e/fixtures.ts`) : elles vérifient l'expérience complète (niveau 0), comme avant. Sans cela, les tests qui enchaînent plusieurs `page.goto` voyaient légitimement un site plus sobre (ex. `intro.spec.ts:165`, `museum.spec.ts:250`). La progression est vérifiée par `eroom.spec.ts`.
- **Non retenu** : sortir `lib/museum-data.ts` du shell (la page `/` l'importe elle-même : aucun gain sur la page 1).
- **Environnement de build** : Next 16.4 échoue à compiler `robots.ts`/`sitemap.ts` quand le chemin du projet contient une apostrophe (« Nuit de l'info ») ; builds et mesures faits dans une copie au chemin sans apostrophe. Aucun changement de code pour ce défaut.
- **Tests réellement exécutés (2026-12-03, Windows 11, Chrome 158 via `channel: 'chrome'`, build de production)** : typecheck 0 erreur ; lint 0 ; Vitest **325 réussis, 1 ignoré** (dont 12 tests EROOM) ; Playwright desktop + mobile, 2 workers : **410 réussis, 19 ignorés (conditionnels, inchangés), 1 échec**.
- **Le seul échec est antérieur à EROOM** : `earth.spec.ts:169` (CLS 0 exigé ; mesuré 0,007 à 0,018), dû au remplacement des polices de secours de Windows par les polices web (libellés à chasse fixe). Reproduit à l'identique (0,01797) sur le build **non modifié** de l'archive d'avant EROOM sur la même machine. Non corrigé ici ; vert sous Linux d'après les entrées précédentes.
- **Preuves EROOM** : `scripts/eroom-path.mjs` (profil neuf, clics) : parcours de revisites 11/11 conformes, parcours du pire cas 16/16 conformes (première visite de chaque page et de chaque famille de défis au plancher), aucune erreur de console ; indicateur et Chrome (CDP) concordent à 3 % près sur la session. Données : `artifacts/eroom/path.json`, `artifacts/eroom/path-coverage.json`. Vérifications manuelles (panneau navigateur) : indicateur sur la 404, rechargement et retour arrière comptés, salle au niveau 3 (sans bandeau, polices système), portraits au niveau 4 (texte alternatif + bouton, octets comptés au clic).
- **Non vérifié** : Firefox, Safari, lecteur d'écran réel, EcoIndex, Lighthouse de `/`, déploiement Vercel (en-têtes de cache réels). Mesures faites sur `next start` local.
- **Prochaine étape** : aucune action requise pour le défi ; le CLS Windows de `/terre` peut faire l'objet d'une tâche séparée (polices de secours ajustées).
- **Précision de la mesure (2026-12-04)**, à la demande du responsable (écart d'environ 2 Ko par page observé dans DevTools) :
  - **Bogue corrigé** : le document HTML était compté deux fois à chaque chargement complet (Chrome livre l'entrée `navigation` deux fois) ; la page 1 et les rechargements étaient surestimés de 10 à 25 Ko. Dédoublonnage par entrée, test unitaire ajouté. Vérifié : `/musee` 308 508 octets pour le navigateur et pour l'indicateur.
  - **Bogue corrigé** : notification de React pendant `history.pushState` (appelé par Next dans un `useInsertionEffect`) → avertissement « useInsertionEffect must not schedule updates » en développement ; notification différée en microtâche, test ajouté.
  - **Unité** : Ko = 1 000 octets (SI, comme les kB de DevTools) au lieu de 1 024 ; plancher = 50 000 octets (plus strict).
  - **En-têtes HTTP allégés** (`next.config.mjs`, option validée par le responsable) : CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy conservés sur tous les documents HTML, retirés des fichiers statiques et des réponses RSC (sans effet hors document) ; `nosniff` conservé partout ; icône d'onglet en cache une semaine. En-têtes d'un fichier JS 812 → 407 octets.
  - **Écart restant avec DevTools** : Chrome donne à la page des en-têtes fixes de 300 octets ; DevTools voit la taille réelle. Navigation vers `/salles/gaia` : écart 2 799 → 449 octets ; chargement complet de `/musee` : 0,8 %. Non réductible depuis la page (en-têtes standard du serveur Next).
  - **Tests** : Vitest 327 réussis, 1 ignoré (dont 14 EROOM), typecheck 0, lint 0 ; Playwright complet après l'allègement des en-têtes : 410 réussis, 19 ignorés, 1 échec (CLS `/terre`, antérieur) ; après le dédoublonnage : `eroom.spec.ts` + `g5-quality.spec.ts` (en-têtes de sécurité) 11 réussis, 0 échec. Parcours de preuve remesurés : 11/11 et 16/16 conformes (`artifacts/eroom/`).
- **Déploiement Firebase Hosting (2026-12-04)**, demandé par le responsable sur son compte personnel : nouveau projet **`chronos-2046-mf6jt`** (créé par CLI, plan gratuit), Hosting seul, export statique → https://chronos-2046-mf6jt.web.app. **`limam-prod` non touché** (projet partagé, autre application SHF ; backend CHRONOS jamais déployé). Fichiers : `scripts/build-firebase.mjs` (cible figée), `firebase.hosting.json`, mode `CHRONOS_STATIC_EXPORT=1` dans `next.config.mjs`, `<picture>` AVIF/WebP au niveau 0 en export (`eroom/eroom-image.tsx`, `eroom/image-weights.json`), `export const dynamic = 'force-static'` sur `robots.ts`/`sitemap.ts`, gardes ajoutées dans `tests/deploy-guards.test.ts`. Vérifié : émulateur Hosting (le parcours, mais l'émulateur n'applique pas les en-têtes), puis canal de prévisualisation `eroom-verif` (expire le 2026-12-05) et site en ligne : en-têtes conformes, parcours 11/11 et 16/16, indicateur = somme du navigateur à l'octet, écart DevTools 0,5 %. Limite : `/batisseurs` sans backend (état « service indisponible »).
- **Domaine (2026-12-04)** : site Hosting `chronos-eroom` créé dans `chronos-2046-mf6jt` → **https://chronos-eroom.web.app** (adresse principale, `NEXT_PUBLIC_SITE_URL` du sitemap et de robots.txt). L'adresse du projet `chronos-2046-mf6jt.web.app` redirige en 301 (règle dédiée pour `/`, que `/:path*` ne couvre pas : 404 constaté en ligne puis corrigé). Vérifié en ligne : pages, 404, en-têtes, redirections (`/`, `/musee`, `/exposition/crispr`), parcours de preuve 11/11 conforme, indicateur à 0,4 % de DevTools.
