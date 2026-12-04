# CHRONOS 2046 — Development Blueprint
Version 1.0 — 2 décembre 2026

Dossier de spécifications, pas une application exécutable. Base cible : export v0 existant. Stitch est une référence visuelle, pas une seconde base à fusionner.

## Installation du dossier
Extraire le projet v0 dans un dépôt de travail autorisé. Copier AGENTS.md, CLAUDE.md et docs/ à sa racine. Conserver les prototypes et le PDF dans un dossier de références externe ou non déployé. Ne pas écraser une documentation existante sans comparaison. Vérifier le règlement de la compétition avant toute préparation ou réutilisation de code.

## Démarrage
Ouvrir Codex ou Claude Code dans le dépôt puis transmettre START-PROMPT.md. Phase initiale en lecture seule : inventaire, comparaison des exigences, état du build, plan. Ne lancer le développement qu'après autorisation et validation du périmètre.

## Ordre de lecture
01–05 : produit et design ; 06–10 : architecture et données ; 11–14 : qualité et livraison ; 15–16 : coordination et jury. 17 : audit des exports et décisions ouvertes.

Le sujet fourni est une page intitulée Sujet 2026. Son authenticité et les modalités des deux anciens sujets ne sont pas confirmées indépendamment. Aucun build ni rendu navigateur n'a été exécuté lors de la rédaction de ce dossier.

## Défi EROOM — « Vous connaissez la loi de Moore ? découvrez EROOM !! »

La loi de Moore a rendu le logiciel paresseux. EROOM (Moore à l'envers, [Boavizta](https://boavizta.org/eroom)) propose l'inverse : optimiser le logiciel plutôt qu'attendre le matériel. Nous l'appliquons à CHRONOS 2046 : **chaque clic allège le site d'au moins un tiers, jusqu'à notre plancher de 50 Ko**, et la barre en bas de l'écran le prouve en direct. Plus la visite avance, plus le musée devient sobre, sans jamais cesser d'être utile.

### Notre engagement

- **Plancher (seuil minimal) : 50 Ko par page** (1 Ko = 1 000 octets, l'unité SI, la même que les « kB » de DevTools). Règle appliquée à chaque changement de page : `poids(n) ≤ max(50 Ko, 2/3 × poids(n-1))`, où `poids(n-1)` est le poids **réellement mesuré** de la page précédente.
- **Pourquoi 50 Ko** : au plancher, une page de CHRONOS donne toujours l'essentiel du sujet : textes, navigation, archives, sources, étiquettes fait/fiction, défis du Memory Challenge, globe remplacé par la liste complète des archives. Les mesures (ci-dessous) donnent 8 à 44 Ko par page à ce niveau. Plus bas (14 Ko, règle du premier aller-retour TCP), la première visite d'une exposition ne tiendrait pas : le code de ses défis pèse à lui seul environ 30 Ko compressés, et le supprimer retirerait le cœur pédagogique du sujet. Nous préférons un engagement tenu partout à un chiffre spectaculaire tenu nulle part.
- **Définition du poids d'une page** : octets transférés sur le réseau (compressés, en-têtes compris : `transferSize` de Resource Timing, tel que le navigateur le donne à la page) pour le document et **toutes** les ressources chargées pendant que la page est affichée, ressources différées comprises (mesure continue par `PerformanceObserver`). Pour une navigation interne (Next.js), la page commence au clic sur le lien : données de la route, code de la route, images. - **Écart avec DevTools, mesuré et expliqué** : l'indicateur affiche exactement la somme que le navigateur donne à la page, vérifié octet par octet : chargement complet de `/musee`, 308 508 octets pour le navigateur comme pour l'indicateur ; navigation vers `/salles/gaia`, 41 189 octets des deux côtés. (Une première version comptait deux fois le document HTML, que Chrome livre deux fois ; corrigé et couvert par un test.) DevTools affiche un peu plus, pour une seule raison : par protection de la vie privée, Chrome compte pour la page des en-têtes HTTP **fixes de 300 octets** par requête, alors que DevTools voit leur taille réelle. Pour réduire cet écart, nous avons allégé les en-têtes eux-mêmes (section suivante). Mesure sur une navigation vers `/salles/gaia` (6 requêtes) : écart **2 799 octets avant, 449 octets après** (−84 %). Le reste (≈ 130 à 175 octets par fichier) vient des en-têtes standard du serveur Next (`Date`, `ETag`, `Last-Modified`, `Vary`…), impossibles à retirer depuis la configuration. En production (HTTP/2 ou HTTP/3), les en-têtes sont compressés et descendent souvent sous 300 octets : l'écart y devient négligeable, voire inversé.

### Fonctionnement

Tout le code est dans `eroom/` ; le reste du site n'en touche que des points d'appel.

| Fichier | Rôle |
|---|---|
| `eroom/boot.ts` | Script inline du `<head>` (≈ 3 Ko compressés), exécuté pendant l'analyse du HTML, **avant** toute ressource lourde : lit la session (`sessionStorage`), ouvre une nouvelle étape, pose `html[data-eroom-level]` et `window.EROOM`, mesure les octets, détecte les changements de page (clic, `pushState`/`replaceState`, `popstate`, bfcache), dessine l'indicateur. Autonome : sérialisé par `Function.prototype.toString`. |
| `eroom/script.ts` | Chaîne inline injectée par `app/layout.tsx`. |
| `eroom/use-eroom.ts` | `useEroomLevel()` : niveau de la route rendue. La route suivante est rendue **avant** le changement d'adresse : elle reçoit déjà le niveau de l'étape suivante. |
| `eroom/eroom-image.tsx` | Image selon le niveau, **avec réservation de budget** : une image optionnelle ne se charge que si son poids exact tient dans ce qui reste du budget de la page. |
| `eroom/link.tsx` | Lien du site sans préchargement (Next préchargeait 15 à 73 Ko de pages que personne n'avait demandées). |
| `eroom/image-weights.json` | Poids exacts des variantes AVIF 640 px (`node scripts/eroom-image-weights.mjs`). |
| `scripts/eroom-path.mjs` | Parcours de preuve dans un profil neuf, en cliquant sur les liens. |
| `tests/eroom.test.ts`, `tests/e2e/eroom.spec.ts` | Règles (14 tests unitaires) et parcours de 10 pages dans le navigateur. |

**Indicateur** (toutes les pages, y compris 404) : `🌱 EROOM · Étape 4 · Sobriété 3/4 · Page 9.0 Ko / budget 50 Ko ✅ · Session 241 Ko · Plancher 50 Ko`. Bouton « Parcours » : tableau de toutes les étapes de la session, copie en Markdown, « Nouvelle session ». Vanilla JS dans un Shadow DOM, hors de l'arbre React. Accessibilité : région nommée « Indicateur EROOM » avec un équivalent textuel sans émoji (« Étape 4, sobriété 3 sur 4 : page de 9 Ko pour un budget de 50 Ko, conforme… »), consultable à la demande ; bouton « Parcours » au clavier ; contraste ≥ 4,5:1. **Aucune annonce automatique** : le site garantit une seule région `role="status"` par page (ses propres messages : capsule, catalogue, Future Lab, défis), et l'indicateur ne doit jamais les couvrir. Les requêtes externes sans `Timing-Allow-Origin` (Firebase sur `/batisseurs` si activé) sont **signalées** (« ⚠️ n req. externe(s) non mesurée(s) ») au lieu d'être comptées 0 en silence.

### Échelle de sobriété

Le niveau suit l'**étape** de la session, pas la page : `niveau = min(4, étape − 1)`. Revenir au hall à l'étape 5 donne un hall plus sobre qu'à l'étape 2. Chaque ressource optionnelle vérifie en plus le budget restant : la règle tient quel que soit le parcours.

| Niveau | Étape | Ce qui change |
|---|---|---|
| 0 — Complet | 1 | Expérience d'origine : 3 polices, images AVIF/WebP responsives (optimiseur Next), introduction animée, globe 3D, atmosphères |
| 1 — Images légères | 2 | Images en variante AVIF 640 px au poids connu, seulement si elles tiennent dans le budget ; globe chargé seulement s'il tient (54 Ko) |
| 2 — Sans police web | 3 | Polices du système ; images de décor (bandeaux des salles, Terre de l'introduction) retirées ; portraits encore chargés s'ils tiennent |
| 3 — À la demande | 4 | Images de contenu remplacées par leur texte alternatif et un bouton « Afficher l'image (≈ 23 Ko) » ; globe sur bouton ; animations figées, particules retirées ; introduction en version texte |
| 4 — Essentiel (plancher) | 5+ | Texte, navigation, archives, sources, défis ; tout le reste à la demande, avec le poids affiché et un avertissement si le budget restant est dépassé |

Un clic sur « Afficher l'image » ajoute ses octets à la page courante : ils sont comptés et visibles, jamais cachés.

### Preuve que la page 1 n'est pas gonflée

La page 1 est la référence haute : elle charge toute l'expérience, mais rien d'inutile. Inventaire mesuré de `/` (introduction), build de production, profil Chrome neuf, cache vide, 2026-12-03 :

| Ressource | Transféré | Pourquoi elle est là |
|---|---|---|
| JS du framework (React 19, routeur Next) : 2 fichiers | 131,9 Ko | Interface interactive (portail, défis, Future Lab, progression locale) |
| Police Inter (variable, sous-ensemble latin, WOFF2) | 48,7 Ko | Texte courant |
| Police Space Grotesk (variable, latin, WOFF2) | 22,6 Ko | Titres |
| Police IBM Plex Mono 400 (latin, WOFF2) | 10,3 Ko | Libellés techniques (une seule graisse : la 500 a été retirée) |
| CSS (Tailwind, purgé à la compilation) | 15,5 Ko | Toute la mise en page |
| Code de l'introduction (portail en canevas, récit) | 15,4 Ko | Le portail temporel, signature du sujet |
| Modules partagés (progression, dialogues, utilitaires, amorce webpack) : 6 fichiers | 35,8 Ko | Progression locale, menu, mouvement réduit |
| HTML prérendu (dont script EROOM ≈ 3 Ko) | 10,0 Ko | Contenu servi sans attendre le JS |
| Pages d'erreur et icône : 4 fichiers | 6,7 Ko | 404, erreur, icône |
| **Total, 18 requêtes, toutes sur la même origine** | **297 Ko** (indicateur : 297 Ko) | |
| Image « Terre 2046 » (AVIF par l'optimiseur), quand la séquence atteint la scène du futur | + ≈ 70 Ko | Illustration du récit ; mesurée dans le parcours (étape 1 : 366 Ko) |

Ce qui a été fait pour que cette page soit honnête et sobre :

- **Aucune ressource externe** : polices auto-hébergées par `next/font` (sous-ensemble latin), aucun CDN, aucun traceur, aucune analytique (CSP `default-src 'self'`).
- **Images** : AVIF/WebP responsives, 17,4 Mo de PNG ramenés à des fichiers de 11 à 72 Ko (`docs/PERF.md`).
- **Préchargement des liens désactivé** : Next préchargeait 15 à 73 Ko de pages non demandées par page vue (mesuré avant EROOM).
- **En-têtes HTTP allégés** (`next.config.mjs`) : les en-têtes de sécurité (CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy) restent **tous** sur les pages HTML, mais ne sont plus répétés sur les fichiers statiques (JS, CSS, polices, images, icône) ni sur les données des navigations internes, où un navigateur ne les applique pas. `X-Content-Type-Options: nosniff` reste sur tout (il protège justement scripts et styles). Gain : ≈ 430 octets par fichier, pour chaque visiteur (en-têtes d'un fichier JS : 812 → 407 octets).
- **Icône d'onglet mise en cache une semaine** : Chrome la redemandait deux fois à chaque navigation interne (deux réponses 304).
- **Graisse 500 d'IBM Plex Mono retirée**.
- **Mesure avant/après** (même méthode, Resource Timing, cache vide, Ko = 1 000 octets) : `/` ≈ 291 → 297 Ko hors image (inchangée à 2 % près : l'introduction n'a pas de liens à précharger, et le script EROOM ajoute ≈ 3 Ko) ; `/musee` 385 → 309 Ko (−20 % : préchargement supprimé, en-têtes allégés). Rien n'a été ajouté à la page 1 pour gonfler la référence.
- Non retenu : sortir `lib/museum-data.ts` du shell (la page `/` l'importe elle-même : aucun gain sur la page 1).
- Scores Lighthouse des autres routes (`/musee` 92, `/salles/gaia` 93, `/flux` 92, `/labo` 93 en mode mobile simulé ; accessibilité 100) : `docs/PERF.md`, `artifacts/lighthouse/summary.json`.

### Parcours mesurés

Mesures du 2026-12-04 : build de production, Chrome 158, profil neuf (cache vide), navigation **par clics sur les liens du site** (`scripts/eroom-path.mjs`), chaque page défilée jusqu'en bas pour compter les ressources différées. Données brutes : `artifacts/eroom/path.json` et `path-coverage.json`. La colonne « Chrome » est une contre-mesure indépendante (octets reçus vus par le protocole DevTools, découpés par clic).

**Parcours A : revisites** (`/` trois fois, `/musee` trois fois)

| Étape | Page | Niveau | Poids | Budget | OK | Chrome |
|---|---|---|---|---|---|---|
| 1 | / | 0 | 366 Ko | — (référence) | ✅ | 369 Ko |
| 2 | /musee | 1 | 27,5 Ko | 244 Ko | ✅ | 28,1 Ko |
| 3 | /salles/gaia | 2 | 16,4 Ko | 50 Ko (plancher) | ✅ | 16,7 Ko |
| 4 | / | 3 | 8,2 Ko | 50 Ko | ✅ | 8,3 Ko |
| 5 | /musee | 4 | 8,6 Ko | 50 Ko | ✅ | 8,8 Ko |
| 6 | /terre | 4 | 20,7 Ko | 50 Ko | ✅ | 21,0 Ko |
| 7 | / | 4 | 8,2 Ko | 50 Ko | ✅ | 8,3 Ko |
| 8 | /musee | 4 | 8,6 Ko | 50 Ko | ✅ | 8,8 Ko |
| 9 | /labo | 4 | 26,8 Ko | 50 Ko | ✅ | 27,2 Ko |
| 10 | /archives-humaines | 4 | 13,4 Ko | 50 Ko | ✅ | 13,7 Ko |
| 11 | /exposition/grande-muraille-verte | 4 | 44,2 Ko | 50 Ko | ✅ | 44,6 Ko |

Session : 549 Ko (indicateur) / 555 Ko (Chrome : la différence est celle des en-têtes HTTP que Chrome ne donne pas à la page, voir « Écart avec DevTools »). Aucune erreur de console.

**Parcours B : pire cas**, toutes les autres pages et les 5 familles de défis ouvertes **pour la première fois** au plancher (page 1 différente : `/musee`)

| Étape | Page | Niveau | Poids | Budget | OK |
|---|---|---|---|---|---|
| 1 | /musee | 0 | 309 Ko | — (référence) | ✅ |
| 2 | /salles/aqua | 1 | 49 Ko | 206 Ko | ✅ |
| 3 | /flux | 2 | 19,7 Ko | 50 Ko | ✅ |
| 4 | /catalogue | 3 | 13,0 Ko | 50 Ko | ✅ |
| 5 | /exposition/cadre-kunming-montreal (fait ou fiction) | 4 | 44,3 Ko | 50 Ko | ✅ |
| 6 | /catalogue | 4 | 8,9 Ko | 50 Ko | ✅ |
| 7 | /exposition/canopee-sahelienne (décision) | 4 | 9,4 Ko | 50 Ko | ✅ |
| 8 | /catalogue | 4 | 8,9 Ko | 50 Ko | ✅ |
| 9 | /exposition/accord-de-paris (frise) | 4 | 9,5 Ko | 50 Ko | ✅ |
| 10 | /catalogue | 4 | 8,9 Ko | 50 Ko | ✅ |
| 11 | /exposition/ignition-fusion (innovation) | 4 | 9,4 Ko | 50 Ko | ✅ |
| 12 | /passeport | 4 | 16,7 Ko | 50 Ko | ✅ |
| 13 | /capsule | 4 | 21,9 Ko | 50 Ko | ✅ |
| 14 | /final | 4 | 15,1 Ko | 50 Ko | ✅ |
| 15 | /batisseurs | 4 | 15,7 Ko | 50 Ko | ✅ |
| 16 | /salles/vita | 4 | 9,3 Ko | 50 Ko | ✅ |

La page la plus proche du plancher est la **première** exposition visitée (44,3 Ko : le code commun des cinq familles de défis est téléchargé une fois) ; les suivantes coûtent moins de 10 Ko. Cas limites vérifiés à part : rechargement complet au plancher (étape comptée, 16 fichiers servis par le cache), retour arrière (8,9 Ko), page 404 (indicateur présent, session poursuivie), clic sur « Afficher l'image » au plancher (13 → 36 Ko, compté et affiché).

### Limites et choix

- **Cache** : une ressource servie par le cache du navigateur compte 0 octet transféré. C'est une pratique d'écoconception (code et polices aux noms hachés, cache d'un an) et nous l'affichons (« n en cache »). Pour une démonstration honnête : profil neuf, sans extension, sans « Disable cache ».
- **Nouvel onglet = nouvelle session** (`sessionStorage` est propre à l'onglet) : le visiteur qui ouvre un onglet repart d'une page de référence au niveau 0.
- **Rechargement complet** : compte comme une étape. Les fichiers déjà en cache ne coûtent rien ; une page atteinte par navigation interne puis rechargée télécharge une fois son HTML (≈ 22 Ko pour `/labo`), sous le plancher.
- **bfcache (retour/avance du navigateur)** : une page restaurée sans rechargement **compte comme une étape** (c'est un changement de page vu par le visiteur), de poids ≈ 0. Retour/avance dans l'application (`popstate`) : idem, et seules les données éventuellement redemandées sont comptées.
- **Rendu serveur** : les pages sont statiques et le serveur ne connaît pas l'étape de la session. Les images optionnelles ne sont donc émises qu'après l'hydratation, une fois le niveau connu (l'image principale d'une salle apparaît un peu plus tard qu'avant au premier chargement ; aucun octet n'est téléchargé avant la décision).
- **Rendu côté serveur par cookie (option C du guide) écarté** : il aurait rendu chaque page dynamique et supprimé le cache statique, plus lourd au total.
- **Non mesuré** : EcoIndex (service en ligne, non sollicité depuis le poste de développement), Lighthouse de la page `/` (les scores Lighthouse des autres routes sont dans `docs/PERF.md` et `artifacts/lighthouse/summary.json`), Firefox et Safari.

### Site en ligne (Firebase Hosting) : https://chronos-eroom.web.app

Déployé le 2026-12-04 sur un projet Firebase **personnel et dédié** (`chronos-2046-mf6jt`, site Hosting `chronos-eroom` ; l'ancienne adresse https://chronos-2046-mf6jt.web.app redirige en 301 vers la même page du nouveau site), en **export statique** : aucun serveur, aucune fonction, aucune base de données, aucune requête vers un autre domaine. Il ne touche ni au projet partagé `limam-prod` ni à son backend (jamais déployé). Sans backend, tout le parcours fonctionne (progression enregistrée dans le navigateur) ; seule la page communautaire `/batisseurs` affiche son état « service indisponible ».

- `firebase.hosting.json` (séparé du `firebase.json` du backend) : en-têtes de sécurité complets sur les pages, `nosniff` partout, cache d'un an pour `/_next/static`, une semaine pour l'icône ; les PNG sources (jamais servis) ne sont pas envoyés.
- En export statique, le niveau 0 sert les variantes AVIF/WebP pré-générées (640 / 960 / pleine largeur) par `<picture>`, l'optimiseur Next n'existant pas sans serveur.
- Firebase compresse en Brotli et sert en HTTP/2 / HTTP/3 : les pages y sont plus légères qu'en local (`/musee` : 270 Ko au lieu de 309 Ko).

**Mesures en ligne** (Chrome, profil neuf, clics sur les liens ; données : `artifacts/eroom/path-firebase.json`, `path-coverage-firebase.json`) :

| Vérification | Résultat |
|---|---|
| Parcours A (revisites), 11 étapes | 11/11 conformes ; page 1 : 341,5 Ko ; plancher : 7,0 à 39,3 Ko |
| Parcours B (pire cas), 16 étapes | 16/16 conformes ; première exposition au plancher : 39,4 Ko |
| Indicateur = somme donnée à la page par le navigateur | identique à l'octet (chargement complet `/musee` : 269 850 octets) |
| Écart avec DevTools (en-têtes réels) | 0,5 % (chargement complet), 278 octets (navigation interne), session 502,1 / 504,2 Ko |
| Erreurs de console | aucune |

Redéployer (depuis un dossier **sans apostrophe** dans le chemin, voir limites) :

```
pnpm deploy:firebase
```

Le script `scripts/build-firebase.mjs` fige la cible (`--only hosting --project chronos-2046-mf6jt`) : il ne peut viser ni `limam-prod` ni un autre projet (test `tests/deploy-guards.test.ts`).

### Reproduire

```
pnpm build && pnpm start -p 3210
node scripts/eroom-path.mjs http://localhost:3210
pnpm test -- eroom && PW_PORT=3210 pnpm exec playwright test eroom
```
