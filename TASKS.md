# Backlog consolidé

Version 1.3 du 2026-12-02 (décisions D-01 à D-13 dans docs/STATUS.md), établie à partir du backlog initial v1.0 du Blueprint. Le détail de chaque tâche (fichiers possédés, contrats, portes qualité) est dans [docs/EXECUTION-PLAN.md](docs/EXECUTION-PLAN.md).

Les identifiants du Blueprint sont canoniques. Ajouts de cette version : les sous-tâches T02a, T02b, T02c, T05a, T05b, T05c, et les tâches T14 (Memory Challenge) et T15 (images).

> **v1.2** : développement indépendant AUTORISÉ ; éligibilité au concours NON CONFIRMÉE (T00/B1, non bloquant pour le développement, bloquant pour la soumission).

| ID | Prio | Porte | Tâche | Dépend de | Propriétaire (module) | Validation | État |
|---|---|---|---|---|---|---|---|
| T00 | P0 | G0 | Confirmer règlement et périmètre (réutilisation du prototype, date de début, IA, outils, défis) | — | Coordinateur | Décision écrite documentée dans STATUS | ⚠ Éligibilité non confirmée (ne bloque pas le développement) |
| T01 | P0 | G0 | Audit et build initial | T00 | Lead | `docs/AUDIT.md`, preuves de build | ✅ Fait (statique et build) |
| T01b | P0 | G0 | Rendu navigateur v0 / Stitch, captures de référence | T00 | Lead | Captures et décisions visuelles | 🟡 Captures de référence faites ; arbitrage v0/Stitch à finaliser |
| T02a | P0 | G1 | Outillage : scripts typecheck/lint/test/e2e, sans `ignoreBuildErrors`, headers de sécurité | T00 | Core | Typecheck, lint, tests, build verts | ✅ Fait (voir STATUS) |
| T02b | P0 | G1 | Dépendances : retrait de `shadcn` en dépendance d'exécution, nettoyage de `ui/`, retrait de Vercel Analytics | T02a | Core | Audit prod : 0 haute ou critique ; rendu inchangé | ✅ Fait (rendu non comparé en navigateur) |
| T02c | P0 | G1 | Dialog accessible commun et `useReducedMotion` ; menu migré | T00 | Core | Clavier, focus, Échap testés en navigateur | 🟡 Fusionné ; tests jsdom OK, e2e navigateur non exécuté |
| T03 | P0 | G1 | Données : invariants, registre des sources, intégrité (retrait de la citation Karikó, mention visible des illustrations, format des coordonnées, couleurs des salles, vérification des 20 archives) | T00 | Data | Tests des données, `docs/SOURCES.md` | ✅ Fait (faits à rouvrir à la main avant soumission) |
| T04 | P0 | G1 | Progression robuste : schéma v1, migration, bornes, 5 états du musée vivant, démo isolée | T03 | Progress | Tests unitaires (doublons, inconnus, corruption, reload) | ✅ Branché sur `TOTAL_ARCHIVES` ; retrait de `restoreAll` en T05c |
| T05a | P0 | G2 | Hall, salles, expositions : compteurs dérivés, musée vivant, visite guidée sur Dialog | T02c, T03, T04 | Museum | E2E hall → exposition → restauration → reload | ✅ Fait (11 e2e) |
| T05b | P0 | G2 | Timeline : Dialog, filtres, liens, mobile | T02c, T03 | Timeline | E2E et 320 px | ✅ Fait (e2e desktop + mobile, 320 px) |
| T05c | P0 | G2 | Passeport et épilogue : compteurs, épilogue court pour tous et complet à 100 %, mode démo isolé (CHR-17) | T04 | Progress | E2E | ✅ Fait (13 e2e passeport, démo isolée) |
| T06 | P0 | G3 | Portail accessible : ≤ 15 s, pause et saut, `aria-live`, alternative statique | T02c | Portal | Skip, mobile, mouvement réduit | ✅ Fait (13,2 s mesuré ; e2e desktop + mobile) |
| T07 | P0 | G3 | Extraire et tester le Future Engine ; allocations de 0 à 100, somme = 100 ; pas de score global unique ; sémantique de la mission | T02a, T04 | Lab | Budget, déterminisme, 99/100/101 | ✅ Fait (e2e Chromium desktop 7/7 ; mobile non lancé) |
| T14 | P0 | G3 | **Memory Challenge** : restauration par défi éducatif (explication, nouvel essai) | T05a, T04, T03 | Exhibits | Tests unitaires et e2e, clavier | ✅ Moteur + 27 défis relus (T14a), interface 5 types, e2e desktop + mobile, axe |
| T15 | P0 | G3 | Performance des images et du mobile | T02a | Quality/Core | Poids et LCP mesurés | ✅ Fait (voir docs/PERF.md) ; usages `<Image>` à ajuster |
| T08 | P0 | G5 | Qualité (E2E, axe, Lighthouse mesuré) et premier déploiement **sur autorisation** | T05, T06, T07, T14, T15 | Quality | Qualité locale validée ; lecteur d'écran/zoom manuels et déploiement autorisé restent ouverts | 🟡 |
| T09 | P1 | G4 | Globe (lentille sourcée) et archives humaines reliées | T03 | World/Human | Liste alternative, sources | ✅ Fait (Terre T09 : e2e + axe ; archives humaines T05c) |
| T10 | P1 | G4 | Passeport, final, capsule locale (finitions) | T04 | Community | Persistance, conclusion | ✅ Fait (capsule T10 : 19 e2e, axe, aucune requête réseau) |
| T11 | P1 | G4 | Visite guidée, missions et 4 défis du Lab, catalogue, objectif de 24 archives, 404 en français | T05, T07 | Museum/Lab/Data | Parcours testés | ✅ Catalogue, 4 missions Lab, visite guidée et erreurs terminés ; 20 archives conservées par décision qualité (aucun ajout non vérifié pour atteindre 24) |
| T12 | P2 | — | Partage communautaire Firebase : salle, API, modération et exploitation | T08, T10 | Community | Sécurité, émulateur, build et parcours locaux | 🟡 Implémenté/testé localement ; Web App `chronos-2046` enregistrée ; déploiement non autorisé (voir T12b) |
| T12b | P2 | — | **Porte finale de production** : architecture approuvée (base `chronos`, compte `chronos-runtime`, App Check Enterprise), correctifs, tests d'intégration émulateur, `docs/RELEASE-READINESS.md` (checklist numérotée) | T12 | Lead | Suites locales vertes ; checklist § 9 exécutée sur autorisation ; smoke tests S-1 à S-17 dont S-13 | 🟡 Code et documentation terminés et testés localement (commits locaux, non poussés) ; verrou npm du backend ajouté (RELEASE-READINESS § 4.1) ; **déploiement NO-GO** tant que les étapes manuelles et autorisations sont en attente |
| T13 | P0 | G5 | Démo finale et vérification de l'URL | T08 | Coordinateur | Répétition et preuve | ⏸ |

## Annexe : backlog initial v1.0 (Blueprint, inchangé)

| ID | Priorité | Tâche | Dépendance | Validation |
|---|---|---|---|---|
| T00 | P0 | Confirmer règlement et périmètre | — | Décision équipe documentée |
| T01 | P0 | Audit et build initial | T00 | Rapport avec preuves |
| T02 | P0 | Corriger TypeScript, contrats et shell | T01 | Typecheck/build |
| T03 | P0 | Vérifier 12 archives et liens | T01 | Registre sources et tests |
| T04 | P0 | Progression robuste et musée vivant | T02,T03 | Tests uniques, reload, états |
| T05 | P0 | Hall, salles, expositions, timeline | T02,T03,T04 | E2E complet |
| T06 | P0 | Portail accessible | T02 | Skip, mobile, reduced motion |
| T07 | P0 | Extraire et tester Future Engine | T02,T04 | Budget et déterminisme |
| T08 | P0 | Qualité et premier déploiement | T05,T06,T07 | Smoke tests autorisés |
| T09 | P1 | Globe et archives humaines | T03 | Liste alternative, sources |
| T10 | P1 | Passeport, final, capsule locale | T04 | Persistance, conclusion |
| T11 | P1 | Visite guidée et missions supplémentaires | T05,T07 | Parcours testés |
| T12 | P2 | Partage communautaire/IA | T08,T10 | Sécurité et budget approuvés |
| T13 | P0 | Démo finale et vérification URL | T08 | Répétition et preuve |
