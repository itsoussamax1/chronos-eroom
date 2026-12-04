# Exploitation de la communauté CHRONOS

> **Référence de production : [RELEASE-READINESS.md](RELEASE-READINESS.md)** (décision GO/NO-GO, checklist numérotée, smoke tests, retour arrière, budget). Ce document couvre le développement local et l'exploitation courante.

## Architecture (approuvée 2026-12-03)

- Projet partagé `limam-prod` ; **base Firestore dédiée `chronos`** (jamais la base par défaut) ; compte de service d'exécution **`chronos-runtime`** ; codebase Functions `chronos` (11 fonctions `chronos*`, `europe-west1`) ; App Check reCAPTCHA Enterprise ; secret `CHRONOS_CURSOR_SECRET` ; frontend Vercel.
- Les collections sont les huit `chronos_*` de `src/constants.ts`. Tout accès aux données passe par `db()` (`backend/functions/src/database.ts`) ; un test interdit tout autre appel à `getFirestore`.
- Accès client refusé partout (`backend/firestore/chronos.rules`) ; seules les Functions (Admin SDK) lisent et écrivent.

## Développement local

Tests toujours sur un projet `demo-*` :

```bash
pnpm --dir backend/functions check          # typecheck, ESLint, tests unitaires, compile, assert-release
pnpm --dir backend/functions test:emulator  # + émulateurs Firestore/Auth : API complète sur la base `chronos`, règles
```

`scripts/assert-demo-project.mjs` refuse `limam-prod`. Le test d'intégration `api.emulator.test.ts` vérifie, sur la base nommée de l'émulateur : écriture dans `chronos` et **rien** dans la base par défaut, idempotence, limitation de débit (5/h/IP, non contournable par des comptes anonymes ni par un `X-Forwarded-For` falsifié), mode démo, modération (non-modérateur et faux claim `admin` refusés), pagination signée. Les règles refusent tout accès client aux huit collections.

## Dépendances du backend

Cloud Build installe `backend/functions` avec **npm** à partir de `package-lock.json` (seul verrou du dossier, avec `.npmrc` `ignore-scripts=true`). Le développement local reste en pnpm. Après tout changement de `dependencies` ou `devDependencies` du backend : copier `package.json` dans un dossier temporaire vide, y lancer `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`, recopier `package-lock.json`, puis `pnpm --dir backend/functions check` et `npm ci --omit=dev && npm audit --omit=dev` dans une copie du dossier. Détails : RELEASE-READINESS § 4.1.

## Configuration

| Nom | Nature | Où | Rôle |
|---|---|---|---|
| `CHRONOS_CURSOR_SECRET` | **secret** | Secret Manager | HMAC des curseurs de pagination |
| `CHRONOS_ALLOWED_ORIGINS` | config | `backend/functions/.env.limam-prod` (non versionné) | origines CORS exactes, jamais `*` ; absent = tout refusé |
| `CHRONOS_APP_CHECK_APP_IDS` | config (publique) | idem | applications dont les jetons App Check sont acceptés ; absent = toute écriture refusée |
| `CHRONOS_CLIENT_IP_FROM_END` | config (optionnelle) | idem | position de l'IP client depuis la fin de `X-Forwarded-For` (1 à 5, défaut 1), à régler après le smoke test S-13 |
| `NEXT_PUBLIC_*` | publiques | Vercel | RELEASE-READINESS § 9, étape 18 |

## Modérateurs

Aucun utilisateur n'a le droit par défaut. Un modérateur = compte Authentication e-mail/mot de passe **et** document `chronos_moderators/{uid}` avec `active: true` **dans la base `chronos`**. Le claim `admin` des autres applications ne donne aucun droit ici. Révocation : `active=false`.

## Déploiement (sur autorisation uniquement)

```bash
firebase deploy --only firestore --config firebase.firestore-chronos.json --project limam-prod   # règles, index, TTL de la base chronos (la base doit exister)
firebase deploy --only functions:chronos --project limam-prod                                     # Functions
```

Ne jamais lancer `firebase deploy` sans `--only`, ni avec `--force`. `firebase.json` ne contient que le codebase `chronos` ; la configuration Firestore est dans un fichier séparé qui ne vise que la base `chronos`. La Firebase CLI **crée** une base absente lors d'un déploiement Firestore : créer la base d'abord (RELEASE-READINESS § 9, étape 5).

## Exploitation

- Surveiller : invocations des 11 fonctions, lectures et écritures de la base `chronos`, métriques App Check de `chronos-2046`, alertes de budget (5, 10 et 20 $).
- Ne pas relever `maxInstances` (3), la concurrence (40) ni les limites de débit sans mesures.
- Contenu indésirable : suppression par l'endpoint modérateur (journal conservé).
- Si le backend est indisponible : le musée, la progression et la capsule privée restent utilisables (aucune dépendance).
- Coupure d'urgence et retour arrière : RELEASE-READINESS § 11.

## Smoke tests de production

RELEASE-READINESS § 10 (S-1 à S-17). **S-13 (IP client et limitation derrière Cloud Run) est bloquant avant l'ouverture au public.**
