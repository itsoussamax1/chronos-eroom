# Inventaire Firebase en lecture seule — 2026-12-03

Périmètre : métadonnées de configuration de `limam-prod` (projet n° `341624285020`). Aucun document Firestore, compte utilisateur, secret ou donnée métier n’a été lu. Aucune ressource n’a été créée ou modifiée.

## Résultats

- Projet Firebase actif, hébergement existant `limam-prod`.
- Une Web App active, nommée `limam-prod`. Aucune application `chronos-2046` n’est enregistrée.
- 49 Cloud Functions V2 existantes, codebase `default` uniquement, dans `europe-west1` et `us-central1`. Aucun nom `chronos*`, aucun codebase `chronos` : les onze noms réservés sont libres.
- Base Firestore `(default)`, mode Native, édition Standard, région multi-zone `eur3`.
- 49 index composites et 2 surcharges de champs ; aucun index `chronos_*`.
- Règles actives lues : lectures publiques seulement sur des collections explicitement nommées ; accès SHF conditionné par claim et profil ; règle finale `/{document=**}` = refus lecture/écriture. Aucun motif `chronos_*` : les nouvelles collections seraient refusées côté client.
- Auth : email/mot de passe activé ; anonyme et téléphone désactivés ; MFA désactivé. Domaines autorisés : `localhost`, `limam-prod.firebaseapp.com`, `limam-prod.web.app`, `fonds-sante-famille.web.app`.
- App Check : Firestore, Authentication et Storage en `UNENFORCED` (observation) ; configurations web reCAPTCHA v3 et Enterprise présentes pour l’application existante.

## Décisions d’isolation

- Codebase Functions dédié `chronos`, onze exports préfixés `chronos`.
- Huit collections `chronos_*`, accès client refusé ; l’Admin SDK est protégé par les contrôles de chaque endpoint.
- Aucun fournisseur Auth, domaine autorisé, enforcement App Check global, IAM, règle ou index de production n’est modifié.
- La configuration source des déploiements existants n’est pas récupérable par Firebase CLI ; l’inventaire se limite aux ressources effectivement déployées et aux APIs de configuration en lecture seule.

Les règles et index de `backend/firestore/` sont exclusivement destinés à l’émulateur et à la revue. Ils ne figurent pas dans `firebase.json`, afin qu’un déploiement `functions:chronos` ne puisse pas écraser les règles partagées.

## Addendum 2026-12-03 (relecture en lecture seule)

- La Web App **`chronos-2046`** existe désormais (`1:341624285020:web:43aec6e8d2d7888544c399`) ; l'application `limam-prod` reste présente. App Check : configs présentes mais **sans clé de site** pour `chronos-2046` (non enregistrée).
- Authentification : e-mail/mot de passe, **anonyme et Google activés** ; téléphone et MFA désactivés ; domaines autorisés inchangés (aucun domaine Vercel). Clé API navigateur sans restriction de référent.
- Toujours 49 fonctions (codebase `default`, sans label de codebase), 49 index, aucun nom/index `chronos*`, App Check `UNENFORCED` pour Firestore, Authentication et Storage.
- Règles Firestore (version du 2026-11-08) et Storage relues : aucun accès basé sur « connecté » seul ; refus par défaut.
- Secret Manager et Billing Budgets : **API désactivées**. Compte de service d'exécution des fonctions existantes : compte Compute par défaut, rôle `Editor`.
- **Décisions d'architecture approuvées (2026-12-03)** : base Firestore dédiée `chronos`, compte de service `chronos-runtime`, App Check reCAPTCHA Enterprise, secret `CHRONOS_CURSOR_SECRET`. Aucune de ces ressources n'existe encore en production (relevé en lecture seule : une seule base `(default)`, un seul compte de service Firebase Admin, aucun rôle personnalisé).
- Les anciennes sections « collections `chronos_*` » ci-dessus décrivent l'inventaire initial ; les huit collections vivent désormais **dans la base `chronos`**, pas dans `(default)`, et les règles/index de la base par défaut ne sont jamais modifiés.
- Analyse complète, checklist et recommandations : [RELEASE-READINESS.md](RELEASE-READINESS.md).
