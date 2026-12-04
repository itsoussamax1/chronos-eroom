# CHRONOS 2046 — Release Readiness Gate (production)

_Version 2 — 2026-12-03 — équipe Ashnan Devs — dépôt `Eboubekrine/chronos-2046`, branche `main` — projet Firebase partagé `limam-prod` (Blaze)._

> **Garanties de cet audit.** Production inspectée **en lecture seule** ; vérifications **locales** (tests, émulateurs, clone propre, navigateur). **Aucun déploiement, aucun push, aucune ressource créée ou modifiée** (ni IAM, ni API, ni Authentication, ni règles, ni index, ni App Check), aucun identifiant exposé. Statuts : **testé** (exécuté, résultat réel), **partiellement testé**, **non vérifié** (impossible sans toucher à la production). **Aucun test de production n'a été exécuté.**
>
> **B1 (éligibilité au concours, réutilisation du prototype) reste ouvert et distinct** : cette décision technique ne vaut pas autorisation de soumettre.

## 1. Architecture approuvée (et implémentée)

| Élément | Valeur | État dans le code |
|---|---|---|
| Projet | `limam-prod` (partagé, ne pas modifier l'existant) | — |
| Base Firestore | **`chronos`** (dédiée, `eur3`, Native) | `src/database.ts` : **seul** accès, sans repli sur la base par défaut ; garde-fous par test |
| Compte de service d'exécution | **`chronos-runtime`** | fixé dans `src/constants.ts` ; vérifié dans le manifeste des 11 fonctions |
| Codebase Functions | `chronos` (11 fonctions `chronos*`, `europe-west1`, min 0 / max 3, 256 MiB, 30 s, concurrence 40) | `firebase.json` ne contient **que** ce codebase |
| App Check | reCAPTCHA Enterprise | frontend par défaut ; backend : liste `CHRONOS_APP_CHECK_APP_IDS` |
| Secret | `CHRONOS_CURSOR_SECRET` (Secret Manager) | `defineSecret`, 3 fonctions de liste |
| Frontend | Vercel (déploiements Git automatiques **désactivés** : `vercel.json`) | — |
| Budget | alertes à 5 $, 10 $ et 20 $ | procédure § 9 |

## 2. Décision GO / NO-GO

| | Décision |
|---|---|
| **Code et configuration locale** | **GO** — les 6 défauts de l'audit précédent sont validés par des tests, 2 défauts supplémentaires de packaging/isolation ont été trouvés et corrigés (§ 4), toutes les suites locales sont vertes (§ 3). |
| **Déploiement en production** | **NO-GO tant que les étapes manuelles de la checklist § 9 ne sont pas exécutées avec autorisation explicite** (base `chronos`, index, compte de service et IAM, Secret Manager, App Check, variables, modérateur, Vercel, budget). Aucun de ces éléments n'existe en production aujourd'hui. |
| **Ouverture au public** | **GO conditionnel** à la réussite des smoke tests S-1 à S-16 (§ 10), en particulier **S-13 (IP client et limitation de débit derrière Cloud Run, non vérifiable hors production)**. |
| Soumission au concours | Hors périmètre technique : **bloquée par B1** |

## 3. Résultats des suites locales (exécutées)

| Contrôle | Résultat |
|---|---|
| `pnpm typecheck` / `pnpm lint` (racine) | 0 erreur / 0 erreur, 0 avertissement |
| `pnpm test` (Vitest racine) | **314/314** dans le dépôt (313 + 1 garde-fou qui exige un dépôt Git, ignoré dans le clone propre : 313 réussis, 1 ignoré) |
| Backend `pnpm --dir backend/functions check` (typecheck, ESLint `--max-warnings=0`, tests unitaires, `compile`, `assert-release`) | vert : 42 tests unitaires réussis (11 ignorés : ceux qui exigent les émulateurs), `compile`, `assert-release` (11 fonctions, entrée `lib/index.js`, compte `chronos-runtime`) |
| Émulateurs Firestore + Auth (`test:emulator`, projet `demo-chronos-2046`) | **47/47** (9 fichiers) : règles, API complète sur la base `chronos`, unitaires |
| `pnpm exec playwright test` (Chromium desktop + mobile, build de production) | **409 réussis, 19 ignorés conditionnellement, 0 échec** (4,3 min) |
| Build de production, clone propre `--frozen-lockfile` (avec variables Firebase factices) | OK, depuis `git archive HEAD` du dernier commit (installation figée, compilation et pages statiques) |
| `pnpm audit --prod` (racine et backend) | « No known vulnerabilities found » (racine et backend) |
| **Reproductibilité des dépendances du backend** : simulation de Cloud Build (paquet envoyé reconstitué comme la Firebase CLI le fait, puis `npm ci --omit=dev`) | **213 paquets installés depuis `package-lock.json`, `npm audit --omit=dev` : 0 vulnérabilité, `@grpc/grpc-js` 1.14.7, 11 fonctions découvertes** (compte `chronos-runtime`, `europe-west1`, min 0 / max 3, secret sur les 3 listes) ; arbre complet `npm ci` : typecheck, ESLint, 42 tests unitaires, compilation, `assert-release` et **47/47 en émulateurs** ; 6 tests de cohérence du verrou (mutations détectées) |
| Historique Git (97 commits) : secrets | 0 secret réel (motifs : clés privées, comptes de service, `AIza…`, jetons GitHub/AWS/Slack/OpenAI/OAuth, JWT, affectations) ; `HEAD` = `origin/main` avant ce travail |
| Non exécutés | Firefox/WebKit, lecteur d'écran, zoom natif, **tout test de production** |

## 4. Validation des défauts de l'audit précédent

| # | Défaut | Correctif | Validation exécutée |
|---|---|---|---|
| 1 | CSP bloquait reCAPTCHA/App Check (toute écriture refusée) | hôtes restreints aux chemins du SDK Firebase 13 | `tests/csp-config.test.ts` ; sonde Chromium réelle sur un build de production : **avant** violation `script-src-elem` sur `www.google.com/recaptcha/enterprise.js`, **après** 0 violation et chaîne reCAPTCHA complète chargée ; test e2e des en-têtes |
| 2 | Les Functions ne se chargeaient pas (`main` erroné) | `tsconfig.build.json` (sortie `lib/index.js`), `main: lib/index.js`, script `assert-release.mjs` dans `check` (donc dans le `predeploy`) | reproduit (`Cannot find module`) puis corrigé ; **découverte des 11 fonctions** vérifiée, compte de service et région contrôlés |
| 3 | Jetons App Check d'**autres applications du projet** acceptés | `assertAllowedAppId` appliqué dans `requireAppCheck`, liste `CHRONOS_APP_CHECK_APP_IDS`, fermée par défaut | 8 tests : absence de jeton, jeton invalide, **jeton valide d'une autre application → 401**, bonne application → accepté, liste vide → refus |
| 4 | Pagination incompatible avec l'index prévu ; 7 index absents | tri `__name__ desc` aligné sur l'index ; 7 index dans `backend/firestore/chronos.indexes.json` | test d'architecture (ensemble exact des 7 index, sens du tri) ; pagination vérifiée en émulateur (3 pages, ex æquo, `pending` exclu, curseur falsifié refusé). **Non vérifié** : acceptation par Firestore de production (l'émulateur n'impose pas les index) → S-5 |
| 5 | Limitation de débit contournable (clé avec `uid`) | clé = application + IP ; `expiresAt` pour TTL | test d'intégration : 5 « comptes anonymes » successifs puis le 6ᵉ → **429** ; **mutation** (uid remis dans la clé) : le test échoue |
| 6 | Déploiements Git Vercel automatiques possibles | `vercel.json` : `git.deploymentEnabled: false` | test unitaire ; **non vérifié** : comportement du tout premier commit introduisant ce fichier (non documenté) → le projet Vercel est créé **sans** connecter GitHub (§ 9, étape 11) |
| 7 *(nouveau)* | `firebase.json` ignorait `lib` : **le code compilé n'aurait pas été envoyé** | liste d'exclusion corrigée (`test`, `scripts`, `*.log`…) | simulation du paquetage de la Firebase CLI 15.27.0 : `lib/index.js` envoyé, aucun test envoyé |
| 8 *(nouveau)* | Lecture de l'IP par `req.ip` (non documentée derrière Cloud Run) | `src/client-ip.ts` : lit `X-Forwarded-For` **depuis la fin**, valide l'IP, repli sur le socket, saut réglable `CHRONOS_CLIENT_IP_FROM_END` | 5 tests unitaires ; test d'intégration : falsifier le début de l'en-tête ne change pas le compteur ; **mutation** (première entrée) : 3 tests échouent. **Non vérifié en production** → S-13 |
| 9 *(nouveau)* | **Dépendances du backend non reproductibles** : aucun verrou dans le dossier envoyé, installation flottante, override `@grpc/grpc-js` absent | **`backend/functions/package-lock.json`** (npm, lockfileVersion 3, 445 entrées avec URL et intégrité) ; `overrides` npm = override pnpm ; `.npmrc` `ignore-scripts=true` ; script `build` renommé `compile` ; envoi réduit à `lib/`, `package.json`, `package-lock.json`, `.npmrc` | voir § 4.1 |

Mutations de contrôle (réintroduction volontaire du défaut, tests lancés, sources restaurées) : uid dans la clé, première entrée d'`X-Forwarded-For`, base par défaut — **les trois sont détectées**.

### 4.1 Dépendances du backend : gestionnaire utilisé par Cloud Build et verrou

**Gestionnaire.** Documentation des buildpacks Node.js ([buildpacks](https://docs.cloud.google.com/docs/buildpacks/nodejs), [dépendances Cloud Run functions](https://docs.cloud.google.com/functions/docs/writing/specifying-dependencies-nodejs)) : le verrou est détecté dans l'ordre `yarn.lock` > `pnpm-lock.yaml` > `bun.lock(b)` > `package-lock.json` ; **npm est le défaut**. Le dossier envoyé est uniquement `backend/functions` : le `pnpm-lock.yaml` de la racine n'en fait pas partie, donc **avant ce correctif l'installation était sans verrou** (`npm install` sur des versions transitives flottantes, sans l'override `@grpc/grpc-js`). La documentation **ne précise pas** la version de pnpm utilisée par le buildpack ni si le champ `packageManager` est honoré, et ne mentionne pas `overrides` : un `pnpm-lock.yaml` de pnpm 12 dans le dossier envoyé aurait donc été un pari ; **npm + `package-lock.json`** est le seul choix entièrement documenté.

**Compatibilité avec l'espace de travail pnpm.** Le développement reste en pnpm (`pnpm-lock.yaml` racine inchangé, `pnpm install --frozen-lockfile` inchangé) ; `package-lock.json` n'est lu que par npm, donc par Cloud Build. Garde-fous (tests `architecture.test.ts`) : aucun autre fichier de verrouillage dans `backend/functions` (il aurait la priorité), verrou identique à `package.json` (versions directes figées), URL résolue et intégrité sur chaque entrée, `@grpc/grpc-js` partout en 1.14.7, aucun script `build` ni `gcp-build` (la documentation indique que `npm run build` est lancé automatiquement s'il existe ; le script de compilation s'appelle donc `compile` : `lib/` est compilé par le `predeploy` et envoyé), `.npmrc` avec `ignore-scripts=true` (même politique que `allowBuilds: false` du workspace : `@firebase/util` et `protobufjs` n'exécutent rien), paquetage sans `node_modules`, `src`, `test`.

**Versions.** Le verrou npm fige 445 entrées ; quelques versions de patch diffèrent de celles résolues par pnpm (par ex. `@firebase/app` 0.16.2 contre 0.16.7). C'est pourquoi la validation porte sur **l'arbre npm lui-même** : mêmes suites (unitaires, ESLint, typecheck, `assert-release`, émulateurs 47/47) exécutées sur un `npm ci` du verrou, et audit de production à 0.

**Régénérer le verrou** (à chaque changement de dépendance du backend), dans un dossier propre pour ne pas lire `node_modules` de pnpm : copier `package.json` dans un dossier temporaire, `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`, recopier `package-lock.json`, relancer `check`, `npm ci --omit=dev` et `npm audit --omit=dev`.

**Résiduel (non déployé).** `npm audit` / `pnpm audit` sur l'arbre **complet** signalent des vulnérabilités dans l'outillage de test (`vitest`, `minimatch`, `tinypool`…, 10 avec 2 ou 3 critiques selon l'outil) : **aucune n'est dans le paquet envoyé** (audit de production : 0). À traiter en maintenance, hors de cette porte.

## 5. Base dédiée `chronos` — implémentation et validation

- **Code** : `db()` (`src/database.ts`) est le seul appel à `getFirestore`, avec l'identifiant `chronos` codé en dur. Test d'architecture : aucun autre fichier n'appelle `getFirestore`, aucune chaîne « (default) » dans `src/`.
- **Validation d'exécution** (émulateur, base nommée prise en charge) : après une création, **1 document dans `chronos`, 0 document dans la base par défaut, pour les 8 collections** ; **mutation** (`getFirestore()`) : 3 tests échouent.
- **Règles** : `backend/firestore/chronos.rules` — refus total (aucun `allow` vrai, aucun `request.auth`). Rejouées dans l'émulateur : accès client refusé aux 8 collections, anonyme ou avec faux claim `admin`.
- **Index** : 7 composites + politique TTL `chronos_rate_limits.expiresAt` dans `backend/firestore/chronos.indexes.json`.
- **Déploiement isolé** : `firebase.firestore-chronos.json` ne vise que la base `chronos` ; `firebase.json` ne contient **que** `functions`. La commande Functions ne peut pas toucher aux règles/index, et la commande Firestore ne peut pas toucher `(default)`.
- ⚠ **Piège de la CLI (lu dans `firebase-tools/lib/deploy/firestore/prepare.js`)** : `firebase deploy --only firestore` **crée la base si elle n'existe pas** (région de la config, protection de suppression désactivée). La base doit donc être créée à la main **avant** (étape 3) ; l'étape 4 contrôle son existence.

## 6. Compte de service `chronos-runtime` — permissions minimales

Les 49 fonctions existantes tournent avec le compte Compute par défaut, rôle **Editor** sur tout le projet : CHRONOS ne l'utilise pas. Besoins réels du code, un par un :

| Besoin du code | Permission accordée | Portée |
|---|---|---|
| Lire/écrire la base `chronos` (transactions, requêtes) | `roles/datastore.user` | **conditionnée à la base** : `resource.name == "projects/limam-prod/databases/chronos"` — aucun accès à la base par défaut |
| Vérifier les ID tokens avec révocation (`verifyIdToken(…, true)` → `getUser`) | rôle personnalisé `chronosAuthLookup` = **`firebaseauth.users.get`** uniquement | projet (la permission n'existe pas à un niveau plus fin) |
| Écrire les journaux | `roles/logging.logWriter` | projet |
| Lire `CHRONOS_CURSOR_SECRET` | `roles/secretmanager.secretAccessor` | **sur ce seul secret** (ajouté par la CLI au déploiement ; à vérifier) |
| Vérifier les jetons App Check | aucune (clés publiques JWKS) | — |

**Jamais** : `roles/editor`, `roles/owner`, `roles/firebase.admin`, `roles/datastore.owner`, `roles/storage.*`, `roles/firebaseauth.admin`. Le rôle `firebaseauth.viewer` n'est volontairement pas utilisé : il donne aussi `firebaseauth.configs.get` et la lecture de toutes les fiches utilisateurs d'autres applications ; la permission unique suffit à l'appel utilisé (**non vérifié en production** : S-12). Si le premier déploiement ou S-12 révèle une permission manquante, l'ajouter à ce rôle personnalisé, jamais un rôle large.

## 7. Authentification : exigences et désactivation d'Anonymous/Google

**Exigences de CHRONOS (vérifiées dans le code).** Visiteurs : **aucune authentification** (les contributions publiques sont protégées par App Check, limitation de débit, consentement, modération). Modérateurs : **e-mail/mot de passe uniquement** (`signInWithEmailAndPassword`), plus un document actif dans `chronos_moderators` de la base `chronos`. **Ni Anonymous, ni Google ne sont utilisés par CHRONOS.**

**Usage par les autres applications (lecture seule, sans lire de comptes).**
- Les deux sites Hosting existants (`limam-prod.web.app`, `fonds-sante-famille.web.app`, même application SHF Angular ; un troisième site est vide) : leurs 35 fichiers JavaScript (≈ 2,2 Mo) ne contiennent **aucune** référence à `signInAnonymously`, `GoogleAuthProvider`, `signInWithPopup/Redirect`, `signInWithEmailAndPassword` ni `createUserWithEmailAndPassword` ; ils utilisent `signInWithCustomToken` (connexion par code PIN). Les fonctions SHF valident `shf_role` + profil serveur.
- **Le frontend de l'application « tournoi » (callables `createGoal`, `savePrediction`…) n'est pas hébergé sur ce projet** : sa méthode de connexion est **inconnue**. `savePrediction`/`getMyPredictions` exigent « un utilisateur connecté ».

**Conclusion.**
1. **CHRONOS peut fonctionner avec Anonymous et Google désactivés.**
2. **Je ne peux pas affirmer que la désactivation est sans risque pour toutes les applications** : si le frontend du tournoi utilise Google ou l'anonyme, la désactivation casserait ses connexions. Aucun réglage n'a été modifié.
3. **Désactivation sûre = le propriétaire de l'application tournoi confirme** (a) la méthode utilisée et (b) l'absence d'usage d'Anonymous/Google. Pas de lecture des comptes : la répartition des fournisseurs n'est pas consultable sans lire des données utilisateur.
4. Si confirmé : console Firebase → *Authentication* → *Sign-in method* → désactiver **Anonymous** et **Google** ; **ne pas toucher** à E-mail/mot de passe (modérateurs). Retour arrière : réactiver. Comptes existants : non supprimés ; effet exact sur les sessions déjà ouvertes **non vérifié** → faire hors heures d'usage.
5. Quel que soit ce choix, **l'isolation tient** : aucune règle ni fonction ne donne d'accès à un simple utilisateur connecté (règles Firestore/Storage lues ; fonctions : `requireAdmin` = claim `admin`, SHF = profil + `shf_role`). Résiduel hors CHRONOS : inscription ouverte (clé API sans restriction de référent, e-mail activé de longue date) et `savePrediction` accessible à tout compte connecté.

## 8. Constats de sécurité (états actuels)

### Critique — aucun.
### Élevé
| ID | Constat | État |
|---|---|---|
| F-01 | CSP incompatible avec App Check | **Corrigé, validé** (§ 4-1) |
| F-02 | Functions non chargeables (`main`) | **Corrigé, validé** (§ 4-2) |
| F-02b | Code compilé exclu de l'envoi (`ignore: lib`) | **Corrigé, validé** (§ 4-7) |
| F-03 | Jetons App Check d'autres applications acceptés | **Corrigé, validé** ; **[Manuel]** renseigner `CHRONOS_APP_CHECK_APP_IDS` |
| F-04 | Index absents / tri incompatible | Tri **corrigé** ; index **[Manuel]** (étape 4) ; acceptation par la production **non vérifiée** (S-5) |
| F-05 | Compte de service par défaut en rôle Editor | **Résolu dans le code** (`chronos-runtime`) ; compte et IAM **[Manuel]** (étape 5) |
### Moyen
| ID | Constat | État |
|---|---|---|
| F-06 | Limitation de débit contournable par `uid` | **Corrigé, validé** |
| F-07 | Provenance de l'IP derrière Cloud Run non documentée ([doc Google](https://docs.cloud.google.com/functions/docs/reference/headers) : la première entrée de `X-Forwarded-For` est « généralement » le client, nombre de sauts non précisé, rien sur la falsification) | Lecture depuis la fin + saut réglable ; **non vérifié en production** → **S-13 bloquant avant ouverture** |
| F-08 | Inscription ouverte à l'échelle du projet ; `savePrediction` pour tout compte connecté | **Hors périmètre CHRONOS**, décision du propriétaire (§ 7) ; rien modifié |
| F-09 | Secret Manager désactivé sur `limam-prod` | **[Manuel]**, autorisation requise (étape 6) |
| F-10 | Pas de budget visible ; chaque lecture publique écrit un compteur ; `no-store` | Plafonds en place (3 × 40) ; budget **[Manuel]** (étape 2) |
| F-11 | Dépendances du backend non reproductibles au déploiement | **Corrigé, validé** (§ 4.1) |
| F-12 | CORS fermé par défaut | **Validé** (5 tests : refus par défaut, origine exacte, voisins refusés, préconnexion) ; **[Manuel]** `CHRONOS_ALLOWED_ORIGINS` |
### Faible
F-13 `stats` sans limitation ; F-14 pas de purge des compteurs → TTL dans le fichier d'index ; F-15 pas de sauvegardes/PITR → la base `chronos` est neuve, protection de suppression recommandée (étape 3) ; F-16 MFA indisponible → mot de passe fort pour les modérateurs ; F-17 CSP `unsafe-inline` (compromis documenté) ; F-18 nom d'affichage de la Web App avec tabulation en tête ; F-19 hygiène Git (`.env*` ignorerait un `.env.example`, PNG de revue suivis, anciens artefacts `lib/` dans l'historique, sans secret) ; F-20 Vercel : `ENABLE_EXPERIMENTAL_COREPACK=1` requis pour `pnpm@12.3.4` ([doc](https://vercel.com/docs/package-managers)) ; F-21 `set-admin.js` dans le paquet des fonctions existantes (non examiné).

## 9. Checklist de production numérotée

Rien ci-dessous n'a été exécuté. Chaque étape **modifiant la production exige une autorisation explicite**. Remplacer `<VERCEL_DOMAIN>` (sans `https://`) et `<DEPLOYEUR>` (compte qui déploie, dont l'e-mail n'est pas consigné ici).

### A. Pré-vol local (aucune modification distante)
1. `git status` propre ; `git log --oneline -8` : les commits de ce travail sont présents ; `pnpm install --frozen-lockfile`.
2. `pnpm typecheck && pnpm lint && pnpm test && pnpm --dir backend/functions check && pnpm --dir backend/functions test:emulator && pnpm exec playwright test && pnpm audit --prod` : tout vert.
3. **Push** : **sur autorisation uniquement** — `git push origin main`, puis `git tag pre-chronos-deploy && git push origin pre-chronos-deploy`.

### B. Ressources Firebase / Google Cloud (autorisation requise)
4. **Budget** (console Google Cloud → Facturation → Budgets et alertes → *Créer un budget*) : portée = projet `limam-prod`, montant **20 $**, seuils **25 % (5 $), 50 % (10 $), 100 % (20 $)** — réel et, si disponible, prévisionnel ; notifier par e-mail les propriétaires de facturation. Un budget **alerte, il ne coupe pas** ; il couvre tout le projet (pas seulement CHRONOS).
5. **Base `chronos`** : `gcloud firestore databases create --database=chronos --location=eur3 --type=firestore-native --edition=standard --delete-protection --project=limam-prod` ; contrôle : `gcloud firestore databases list --project=limam-prod --format='table(name.basename(),locationId,type,deleteProtectionState)'` → `(default)` **et** `chronos`.
6. **Règles, index, TTL de `chronos`** (ne touche pas `(default)`) : `firebase deploy --only firestore --config firebase.firestore-chronos.json --project limam-prod`. Lire la sortie : elle ne doit mentionner que la base `chronos`. Attendre les 7 index `READY` : `gcloud firestore indexes composite list --database=chronos --project=limam-prod --format='table(name.basename(),collectionGroup,state)'`. Contrôle du TTL : `gcloud firestore fields ttls list --database=chronos --project=limam-prod`.
7. **Compte de service et IAM** :
   ```
   gcloud iam service-accounts create chronos-runtime --display-name="CHRONOS Functions runtime" --project=limam-prod
   SA=chronos-runtime@limam-prod.iam.gserviceaccount.com
   gcloud iam roles create chronosAuthLookup --project=limam-prod --title="CHRONOS auth lookup" \
     --description="Lecture d'un utilisateur par uid (verifyIdToken avec révocation)" \
     --permissions=firebaseauth.users.get --stage=GA
   gcloud projects add-iam-policy-binding limam-prod --member=serviceAccount:$SA \
     --role=roles/datastore.user \
     --condition='title=chronos-database-only,expression=resource.name == "projects/limam-prod/databases/chronos"'
   gcloud projects add-iam-policy-binding limam-prod --member=serviceAccount:$SA \
     --role=projects/limam-prod/roles/chronosAuthLookup --condition=None
   gcloud projects add-iam-policy-binding limam-prod --member=serviceAccount:$SA \
     --role=roles/logging.logWriter --condition=None
   ```
   Contrôle : `gcloud projects get-iam-policy limam-prod --flatten='bindings[].members' --filter="bindings.members:chronos-runtime@" --format='table(bindings.role,bindings.condition.title)'` → exactement ces 3 rôles ; **aucun** `editor`/`owner`. Le compte `<DEPLOYEUR>` doit pouvoir agir en tant que ce compte : `gcloud iam service-accounts add-iam-policy-binding $SA --member=user:<DEPLOYEUR> --role=roles/iam.serviceAccountUser --project=limam-prod` (inutile s'il est propriétaire du projet).
8. **Secret Manager** (autoriser l'activation de l'API `secretmanager.googleapis.com`, aujourd'hui désactivée) : `openssl rand -base64 48 | firebase functions:secrets:set CHRONOS_CURSOR_SECRET --data-file - --project limam-prod` (la valeur ne transite ni par l'historique du shell ni par l'écran). Après le déploiement, contrôle : `gcloud secrets get-iam-policy CHRONOS_CURSOR_SECRET --project=limam-prod` → `chronos-runtime` en `secretAccessor`.
9. **App Check (reCAPTCHA Enterprise)** — *après l'étape 11 (domaine connu)* : console Google Cloud → *reCAPTCHA Enterprise* → **Créer une clé** → *Site Web* → domaines : `<VERCEL_DOMAIN>` (ajouter `localhost` seulement pour le développement) → pas de case à cocher → noter l'**ID de clé**. Console Firebase → *App Check* → *Applications* → `chronos-2046` → *reCAPTCHA Enterprise* → coller l'ID, TTL du jeton **1 jour** → **Enregistrer**. **Ne pas cliquer sur « Appliquer »** (ni l'application, ni Firestore/Authentication/Storage) : l'enforcement global reste désactivé.
10. **Authentication** : aucun changement requis par CHRONOS. Domaines autorisés : **aucun ajout prévu** (la connexion e-mail/mot de passe n'utilise ni popup ni redirection) ; si S-12 échoue avec `auth/unauthorized-domain`, ajouter `<VERCEL_DOMAIN>` (liste partagée : autorisation requise). Anonymous/Google : décision § 7.

### C. Vercel (création sans déploiement)
11. `pnpm dlx vercel@latest login` puis `pnpm dlx vercel@latest link --yes --project chronos-2046` : crée le projet **sans déployer** et **sans connecter GitHub**. Relever le domaine de production (`pnpm dlx vercel@latest project inspect chronos-2046`). Réglages : Framework *Next.js* ; Install `pnpm install --frozen-lockfile` ; Build `pnpm build` ; Root `.` ; **Node.js 24.x**. Connecter GitHub **plus tard et seulement sur autorisation** (`vercel.json` bloque ensuite les déploiements Git).

### D. Fonctions (autorisation requise)
12. **Variables d'exécution** : créer `backend/functions/.env.limam-prod` (ignoré par Git via `.env*`) :
    ```
    CHRONOS_ALLOWED_ORIGINS=https://<VERCEL_DOMAIN>
    CHRONOS_APP_CHECK_APP_IDS=1:341624285020:web:43aec6e8d2d7888544c399
    ```
    Origines exactes, **jamais `*`**, sans barre finale ; les domaines `*.vercel.app` de prévisualisation sont volontairement refusés. Optionnel après S-13 : `CHRONOS_CLIENT_IP_FROM_END=2` (1 à 5 ; défaut 1).
13. **Avant de déployer** : `firebase functions:list --project limam-prod | grep -ci chronos` → `0`.
14. **Déploiement** : `firebase deploy --only functions:chronos --project limam-prod` (jamais sans `--only`, jamais `--force`). Il exécute le `predeploy` (`check` : typecheck, lint, tests, build, `assert-release`). Vérifier dans la sortie : 11 fonctions créées, **aucune** suppression/mise à jour d'une fonction existante. `firebase deploy --dry-run` n'est **pas** recommandé avant l'étape 8 : la préparation peut activer des API. Contenu envoyé (vérifié par simulation) : `lib/`, `package.json`, `package-lock.json`, `.npmrc` (+ `.env.limam-prod`) ; Cloud Build exécute `npm ci` sur le verrou puis rien d'autre (aucun script `build`).
15. **Contrôles post-déploiement** : `firebase functions:list --project limam-prod | grep -c chronos` → 11 ; `gcloud functions describe chronosHealthCheck --gen2 --region=europe-west1 --project=limam-prod --format='value(serviceConfig.serviceAccountEmail,serviceConfig.maxInstanceCount)'` → `chronos-runtime@…` et `3` ; les 49 fonctions existantes inchangées (`firebase functions:list` → 60 au total).
16. **Smoke tests backend S-1 à S-9 et S-13** (§ 10).
17. **Modérateur** : console Firebase → *Authentication* → *Utilisateurs* → **Ajouter** : adresse dédiée + mot de passe fort (jamais un compte administrateur d'une autre application) ; copier l'UID. *Firestore* → **sélectionner la base `chronos`** (pas `(default)`) → *Démarrer une collection* `chronos_moderators` → ID du document = UID → champs `active` (booléen) `true`, `createdAt` (horodatage), `note` (texte). Révocation : `active` = `false` et désactiver l'utilisateur.

### E. Frontend
18. **Variables Vercel (production)** — toutes **publiques** (inlinées dans le JavaScript), à définir **avant** le build : `pnpm dlx vercel@latest env add NOM production` pour chacune :

    | Variable | Valeur |
    |---|---|
    | `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` de `firebase apps:sdkconfig web 1:341624285020:web:43aec6e8d2d7888544c399 --project limam-prod` (publique) |
    | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `limam-prod.firebaseapp.com` |
    | `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `limam-prod` |
    | `NEXT_PUBLIC_FIREBASE_APP_ID` | `1:341624285020:web:43aec6e8d2d7888544c399` |
    | `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY` | ID de la clé reCAPTCHA (étape 9) |
    | `NEXT_PUBLIC_CHRONOS_API_BASE_URL` | `https://europe-west1-limam-prod.cloudfunctions.net` |
    | `NEXT_PUBLIC_SITE_URL` | `https://<VERCEL_DOMAIN>` |
    | `ENABLE_EXPERIMENTAL_COREPACK` | `1` |

    **Jamais dans Vercel ni dans Git** : `CHRONOS_CURSOR_SECRET`, clés de compte de service, secret reCAPTCHA. `NEXT_PUBLIC_FIREBASE_APPCHECK_PROVIDER` : **ne pas définir** (Enterprise par défaut).
19. **Déploiement manuel** : `pnpm dlx vercel@latest deploy --prod`.
20. **Smoke tests frontend S-10 à S-16** (§ 10).
21. **Observation** : 24 h de métriques (invocations, lectures/écritures Firestore de la base `chronos`, jetons App Check valides/invalides) avant toute décision d'enforcement ; décision Anonymous/Google (§ 7) ; commit des éventuels ajustements (`CHRONOS_CLIENT_IP_FROM_END`).

## 10. Smoke tests de production (aucun n'a été exécuté)

`API=https://europe-west1-limam-prod.cloudfunctions.net` · `O=https://<VERCEL_DOMAIN>`

| # | Test | Attendu |
|---|---|---|
| S-1 | `curl -s $API/chronosHealthCheck` | `{"ok":true,"data":{"service":"chronos-community","status":"ok","region":"europe-west1"}}` |
| S-2 | idem avec `-H "Origin: $O"` (`-si`) | 200, `Access-Control-Allow-Origin: $O`, `Vary: Origin` |
| S-3 | `Origin: https://exemple.invalid` | 403 `origin_forbidden` |
| S-4 | `GET $API/chronosGetCommunityStats` | compteurs à 0 |
| S-5 | `GET $API/chronosGetPublicCapsules?limit=12` | `{"items":[],"nextCursor":null}` — **valide les index** (un 500 `internal` et `FAILED_PRECONDITION` dans les journaux = index absent/non `READY`) |
| S-6 | `?limit=25` ; `?cursor=forge.forge` | 400 `invalid_input` ; 400 `invalid_cursor` |
| S-7 | `POST $API/chronosCreateCapsule` (corps valide, `Idempotency-Key` de 16+ caractères) sans App Check | 401 `app_check_required` |
| S-8 | idem avec `X-Firebase-AppCheck: faux` | 401 `invalid_app_check` |
| S-9 | `GET $API/chronosModerateContribution` sans jeton | 401 `auth_required` |
| S-10 | `$O/batisseurs` : console sans violation CSP ; échange App Check (`content-firebaseappcheck.googleapis.com`) en 200 | ✔ |
| S-11 | Envoyer une capsule depuis le site (consentement coché), rejouer | `pending`, rejeu = `duplicate`, rien de public avant approbation |
| S-12 | `/administration/chronos` : modérateur → approuver → la capsule apparaît, compteur +1 ; compte non modérateur → 403 ; document `active=false` → 403 | ✔ — valide aussi le rôle `chronosAuthLookup` |
| **S-13** | **IP client et limitation (bloquant avant ouverture).** Depuis un réseau A : `for i in $(seq 1 125); do curl -s -o /dev/null -w '%{http_code}\n' -H "Origin: $O" -H "X-Forwarded-For: 198.51.100.$i" "$API/chronosGetPublicCapsules"; done \| sort \| uniq -c` | **200 × 120 puis 429** (le 121ᵉ) malgré les en-têtes variables → la dernière entrée n'est pas falsifiable. Puis, **depuis un réseau B** (autre accès Internet, par ex. téléphone) : `curl -s -o /dev/null -w '%{http_code}\n' "$API/chronosGetPublicCapsules"` → **200** |
| S-13b | Lecture des résultats de S-13 | **Pas de 429 du tout** : on lit une valeur falsifiable → ne pas ouvrir, corriger. **429 immédiat depuis le réseau B** : tous les visiteurs partagent une entrée de l'infrastructure → régler `CHRONOS_CLIENT_IP_FROM_END=2` (puis 3) dans `.env.limam-prod`, **redéployer**, rejouer S-13. Attendre 1 h ou changer de réseau entre deux essais (les compteurs durent 1 h) |
| S-14 | Signalement d'une contribution approuvée ; suppression par le modérateur | contenu retiré, compteur −1, journal conservé |
| S-15 | Mode démo actif : aucune requête d'écriture | ✔ (couvert en e2e local) |
| S-16 | API injoignable (retirer la variable côté test local) : musée, progression, capsule privée utilisables ; message « silencieuse » | ✔ |
| S-17 | **Nettoyage** : supprimer toutes les contributions de test via la console modérateur ; consigner les résultats réels dans `STATUS.md` | ✔ |

Non couvert en production par prudence : preuve qu'un jeton d'une *autre* application est refusé (il faudrait enregistrer un jeton de débogage sur l'application existante, donc modifier la configuration App Check partagée). Couvert par 8 tests dont le chemin complet de `requireAppCheck`.

## 11. Retour arrière

| Situation | Action | Réversible |
|---|---|---|
| Frontend défectueux | Vercel → *Deployments* → déploiement précédent → **Instant Rollback** ; ou retirer `NEXT_PUBLIC_CHRONOS_API_BASE_URL` et redéployer (la communauté passe en état « hors ligne », le reste du site fonctionne) | oui |
| Coupure immédiate du backend (abus, coût) | Retirer l'invocation publique **sans supprimer** : pour chaque service `S` ∈ {`chronoshealthcheck`, `chronoscreatecapsule`, `chronosgetpubliccapsules`, `chronoscreatecommitment`, `chronosgetcommitments`, `chronossharescenario`, `chronosgetpublicscenarios`, `chronosgetcommunitystats`, `chronosreportcontribution`, `chronosmoderatecontribution`, `chronosdeletecontribution`} : `gcloud run services remove-iam-policy-binding S --region=europe-west1 --member=allUsers --role=roles/run.invoker --project=limam-prod` ; rétablir avec `add-iam-policy-binding` | oui |
| Code backend défectueux | revenir au dernier commit sain puis `firebase deploy --only functions:chronos --project limam-prod` ; ou `gcloud run services update-traffic S --to-revisions=<REVISION_PRECEDENTE>=100 --region=europe-west1 --project=limam-prod` | oui |
| Secret compromis | nouvelle version (`functions:secrets:set`) et redéploiement ; seuls les curseurs en cours sont invalidés | oui |
| Modérateur compromis | `active=false` dans `chronos_moderators/{uid}` (base `chronos`) et désactiver l'utilisateur Auth | oui |
| Contenu indésirable | suppression par l'endpoint modérateur (journal conservé) | non (données) |
| Règles/index de `chronos` | redéployer une version précédente de `chronos.rules` / `chronos.indexes.json` avec la même commande (étape 6) | oui |
| Compte de service / IAM | retirer les 3 liaisons (`remove-iam-policy-binding`) — les fonctions CHRONOS cesseront de fonctionner, **aucune autre application n'est concernée** | oui |
| Retrait complet de CHRONOS | **Destructif, autorisation distincte** : 11 fonctions `chronos*`, puis la base `chronos` (protection de suppression à lever), le compte `chronos-runtime`, le rôle `chronosAuthLookup`, le secret. **Rien de tout cela ne touche aux 49 fonctions, à `(default)`, aux règles ou index existants** | non |

Les règles et index de `(default)`, Authentication, App Check global et IAM existants ne sont modifiés par **aucune** étape : aucun retour arrière à prévoir sur eux. Ajouts (tous additifs) : base `chronos`, ses règles/index/TTL, compte et rôle, secret et API Secret Manager, budget.

## 12. Budget et limites de facturation

Tarifs et quotas gratuits **non re-vérifiés** (consulter les grilles avant lancement) : Cloud Functions/Cloud Run, Firestore `eur3` (la base `chronos` est facturée à l'usage ; vérifier si le quota gratuit quotidien s'applique à une seule base du projet), Secret Manager, reCAPTCHA Enterprise (quota gratuit d'évaluations mensuel, partagé avec l'application existante), Artifact Registry, Cloud Build, Vercel.

| Risque | Mécanisme | Limite en place | Contrôle recommandé |
|---|---|---|---|
| Abus des lectures publiques | chaque `GET` liste = 1 transaction de compteur (lecture + **écriture**) + ≤ 13 lectures ; `no-store` | 120 requêtes/h/IP ; `maxInstances` 3 × concurrence 40 | **budget 5/10/20 $** ; coupure § 11 ; cache court des `GET` publics à étudier plus tard |
| Abus des écritures | 5 créations/h/type/IP, 10 signalements/h ; corps ≤ 8 Kio ; App Check requis | idem | ne pas relever sans mesures |
| IP mal lue (F-07) | blocage de tous (disponibilité) ou contournement (coût) | lecture depuis la fin | **S-13** |
| Croissance de la base | compteurs et clés d'idempotence | TTL `expiresAt` (24 h après la fenêtre) | vérifier le TTL (étape 6) |
| reCAPTCHA Enterprise | une évaluation par échange de jeton | TTL 1 jour | surveiller le compteur d'évaluations |
| Fonctions | `minInstances=0`, 256 MiB, 30 s | `maxInstances=3` | ne rien augmenter avant observation |

Le budget n'empêche pas la dépense : c'est une alerte. Seule la coupure d'invocation (§ 11) arrête réellement le trafic.

## 13. Risques résiduels et blocages

| ID | Élément | Type |
|---|---|---|
| R-1 | Aucune ressource de production n'existe encore (base, index, compte, rôle, secret, App Check, Vercel, budget, modérateur) : checklist § 9, **autorisation explicite** | Bloquant déploiement |
| R-2 | **S-13** : IP client derrière Cloud Run non vérifiable hors production | Bloquant ouverture |
| R-3 | Acceptation des 7 index par Firestore (S-5) ; permission `firebaseauth.users.get` suffisante (S-12) ; build Vercel avec `pnpm@12.3.4` + Corepack (F-20) | À valider au premier passage |
| R-4 | ~~Verrouillage des dépendances backend~~ | **Résolu** (§ 4.1) ; à relancer à chaque changement de dépendance |
| R-5 | Anonymous/Google : décision du propriétaire de l'application tournoi (§ 7) | Hors CHRONOS |
| R-6 | Push GitHub non autorisé ; commits locaux seulement | Autorisation |
| R-7 | Sauvegardes/PITR de `chronos` non activés (coût) | Décision |
| B1 | Éligibilité au concours | **Distinct, non technique** |
