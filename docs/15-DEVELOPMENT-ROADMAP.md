# Roadmap et coordination
Gate 0 : règles confirmées, audit, choix visuels et responsabilités. Gate 1 : build propre, contrats et navigation. Gate 2 : hall, 6 salles, ≥12 archives, timeline. Gate 3 : portail, progression, Living Museum, Future Lab. Gate 4 : P1 si capacité. Gate 5 : tests, sécurité, accessibilité, déploiement, démonstration.
| Module | Fichiers propriétaires indicatifs | Dépendances |
|---|---|---|
| Core | app/layout, globals.css, components/chronos | aucune |
| Data | lib/museum-data, registre sources | aucune |
| Portal | components/intro, app/page | Core |
| Museum | components/hall, rooms, exhibition | Core, Data, Progress |
| Timeline | components/timeline | Core, Data |
| Lab | components/lab, lib/future-engine | Core, Progress |
| Progress | lib/progress, passport, final | Data |
| World/Human | components/earth, humans | Data, Core |
| Community | components/capsule, backend/ | Core, Progress |
| Quality | tests, CI | contrats stabilisés |
v1.1 : les identifiants de tâches, la propriété des fichiers, les vagues parallèles (worktrees git isolés) et les preuves exigées à chaque porte sont définis dans docs/EXECUTION-PLAN.md, qui fait référence. Le module Exhibits possède en plus lib/challenges.ts, lib/challenge-data.ts et components/challenge (CHR-16).
Une personne peut tenir plusieurs modules ; nombre de membres inconnu. Le coordinateur attribue noms et branches, fixe interfaces avant parallélisation, fait revue et intégration régulière. Temps indicatif : fondations 10%, musée 25%, signatures 25%, bonus 15%, qualité 15%, livraison 10%. Si retard, couper P2 puis P1 ; protéger P0. Premier déploiement autorisé dès parcours fonctionnel. Aucun agent ne modifie le même fichier partagé sans coordination.
