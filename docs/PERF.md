# PERF : performance des images (T15)

Toutes les valeurs ci-dessous ont été mesurées le 2026-12-02 dans ce dépôt (octets réels des fichiers, `curl` sur l'optimiseur Next, LCP de laboratoire via `scripts/measure-lcp.mjs`). Aucune valeur n'est estimée. Ce qui n'a pas été mesuré est indiqué « non mesuré ».

## 1. État initial (avant T15)

10 PNG dans `public/images/`, `images.unoptimized: true` : le navigateur reçoit le PNG brut, sans redimensionnement ni format moderne.

| Fichier | Dimensions | Octets (PNG) |
|---|---|---|
| earth-2046.png (héros du portail) | 1376x768 | 1 837 215 |
| room-aqua.png (héros) | 1408x768 | 2 097 700 |
| room-energia.png (héros) | 1408x768 | 1 920 885 |
| room-gaia.png (héros) | 1408x768 | 1 876 537 |
| room-humania.png (héros) | 1408x768 | 1 713 629 |
| room-nexus.png (héros) | 1408x768 | 1 872 568 |
| room-vita.png (héros) | 1408x768 | 1 638 840 |
| portrait-scientist.png | 1408x768 | 1 673 405 |
| portrait-students.png | 1408x768 | 1 808 706 |
| portrait-teacher.png | 1408x768 | 1 839 909 |

- Total des 10 images : **18 279 394 octets** (17,43 Mio).
- Total des 7 héros (6 salles + Terre 2046, utilisés avec `priority`) : **12 957 374 octets** (12,36 Mio).
- Les salles servent aussi de héros à `/exposition/[id]` (même fichier `room.image`).

## 2. Fichiers produits (`scripts/optimize-images.mjs`)

`node scripts/optimize-images.mjs` lit chaque PNG et écrit, à côté, WebP (qualité 75, effort 6) et AVIF (qualité 50, effort 6), largeur native, 960 px et 640 px (jamais d'agrandissement, ratio d'aspect conservé) : `nom.webp`, `nom.avif`, `nom-960.webp`, `nom-960.avif`, `nom-640.webp`, `nom-640.avif`. 60 fichiers, tous commités. `sharp` n'est pas ajouté à `package.json` : il est déjà présent de façon transitive (dépendance de Next) et le script le résout dans `node_modules/.pnpm`, sinon `npx --yes -p sharp node scripts/optimize-images.mjs`.

Poids réels, largeur native (octets) :

| Image | PNG | WebP | AVIF |
|---|---|---|---|
| earth-2046 | 1 837 215 | 110 388 | 76 734 |
| room-aqua | 2 097 700 | 160 856 | 95 083 |
| room-energia | 1 920 885 | 120 800 | 74 064 |
| room-gaia | 1 876 537 | 99 542 | 67 509 |
| room-humania | 1 713 629 | 79 268 | 49 530 |
| room-nexus | 1 872 568 | 128 066 | 73 264 |
| room-vita | 1 638 840 | 48 400 | 35 542 |
| portrait-scientist | 1 673 405 | 63 174 | 42 900 |
| portrait-students | 1 808 706 | 104 742 | 62 508 |
| portrait-teacher | 1 839 909 | 117 776 | 70 888 |

- 7 héros : PNG 12 957 374 -> WebP 747 320 (**divisé par 17,3**) -> AVIF 471 726 (**divisé par 27,5**).
- 10 images : PNG 18 279 394 -> WebP 922 624 (x19,8) -> AVIF 571 288 (x32,0).

Dégradation visuelle : PSNR contre le PNG mesuré sur 3 images (WebP / AVIF) : room-aqua 33,7 / 31,9 dB, portrait-teacher 34,4 / 33,5 dB, earth-2046 34,7 / 33,8 dB. Comparaison visuelle 1:1 d'un détail de room-aqua (PNG contre AVIF) : aucune différence évidente. Il s'agit de visuels générés avec beaucoup de textures fines ; la compression reste avec perte, pas de comparaison sur un panel de relecteurs. Les PNG sources sont conservés (encore référencés par `lib/museum-data.ts` et `intro-experience.tsx`).

## 3. Configuration `next.config.mjs` (section `images` uniquement)

```js
images: {
  formats: ['image/avif', 'image/webp'],
  deviceSizes: [360, 414, 640, 768, 1024, 1280, 1440],
  minimumCacheTTL: 60 * 60 * 24 * 30,
}
```

Décision : `unoptimized: true` retiré. Le projet n'utilise pas `output: 'export'` et le déploiement visé est Vercel (docs/14-DEPLOYMENT.md), qui exécute l'optimiseur d'images ; `next start` aussi. Avantages : aucune modification de chemin (`/images/*.png` dans `museum-data.ts` inchangé), srcset responsive par appareil, AVIF/WebP selon l'en-tête `Accept`. Limites : (a) le premier visiteur de chaque (image, largeur) paie l'encodage côté serveur (la première exécution de la mesure ci-dessous, 1 980 ms contre 1 564 ms, en porte probablement la trace ; cause non isolée) ; (b) Vercel facture ou plafonne les transformations d'images selon le forfait : à vérifier avant production (non vérifié ici) ; (c) à 75 de qualité par défaut, l'AVIF de l'optimiseur pèse un peu plus que les fichiers statiques à 50. Repli si un export statique ou un hébergement sans optimiseur s'impose : remettre `unoptimized: true` et remplacer les `src` par les `.webp` (ou une balise `<picture>` avec `.avif` et variantes `-640`/`-960`). Ce repli n'a pas été mesuré.

`deviceSizes` : dernière largeur 1440 (au-delà de 1408 px natifs, l'optimiseur n'agrandit pas). Le lot des `imageSizes` par défaut reste inchangé. Vérifié : `/_next/image?...&w=828` renvoie 400 (largeur non listée), `&w=1280`/`&w=1440` renvoie 200 `image/avif`.

Build : `pnpm build` vert, 37/37 pages statiques générées.

## 4. Mesures après T15 (optimiseur Next, qualité 75)

Octets réels reçus via `curl -H 'Accept: image/avif,...'` sur `/_next/image?url=/images/<nom>.png&w=<largeur>&q=75` (serveur `next start` local) :

| Héros | PNG d'origine | 1280 px AVIF | 1280 px WebP | 640 px AVIF | 640 px WebP |
|---|---|---|---|---|---|
| earth-2046 | 1 837 215 | 59 978 | 101 826 | 16 114 | 29 188 |
| room-aqua | 2 097 700 | 72 107 | 142 150 | 23 248 | 44 818 |
| room-energia | 1 920 885 | 58 862 | 106 200 | 18 745 | 34 600 |
| room-gaia | 1 876 537 | 52 459 | 90 050 | 16 395 | 29 570 |
| room-humania | 1 713 629 | 40 404 | 71 714 | 14 739 | 28 134 |
| room-nexus | 1 872 568 | 58 422 | 111 250 | 19 679 | 36 440 |
| room-vita | 1 638 840 | 28 987 | 44 810 | 11 025 | 17 576 |
| **Total 7 héros** | **12 957 374** | **371 219** (x34,9) | **668 000** (x19,4) | **119 945** (x108) | **220 326** (x58,8) |

## 5. LCP de laboratoire (mobile émulé)

Script : `node scripts/measure-lcp.mjs http://localhost:3100 /salles/gaia /salles/aqua /exposition/grande-muraille-verte --runs=5`, sur `pnpm build && pnpm start -p 3100`.

Environnement (laboratoire, pas de terrain) : Chromium 159.0.8154.6 (Playwright 1.65.2) sous Linux, machine locale du développeur, profil d'appareil Pixel 7 (viewport 412 px, DPR 2,625), CPU ralenti x4 (CDP), réseau émulé via CDP : 1,6 Mbit/s descendant, 750 kbit/s montant, latence 150 ms (valeurs du profil « Slow 4G » de Lighthouse), contexte neuf (cache vide) à chaque exécution, 5 exécutions par route, médiane retenue, LCP lu via `PerformanceObserver`. Serveur local, donc sans latence CDN ni TLS : les valeurs absolues ne se transposent pas à la production.

| Route | LCP avant (médiane) | LCP après (médiane) | Octets d'images transférés avant / après (médiane) | Élément LCP |
|---|---|---|---|---|
| /salles/gaia | 10 768 ms (10 764 à 10 776) | 1 572 ms (1 564 à 1 980) | 1 877 275 / 53 074 | `<img>` héros |
| /salles/aqua | 11 824 ms (11 808 à 11 832) | 1 996 ms (1 992 à 2 156) | 2 098 438 / 72 722 | `<img>` héros |
| /exposition/grande-muraille-verte | 10 844 ms (10 840 à 10 852) | 1 588 ms (1 580 à 1 728) | 1 877 275 / 53 074 | `<img>` héros (room-gaia) |

« Avant » : build avec `unoptimized: true` (PNG brut, 1,8 à 2,1 Mo). « Après » : build avec la configuration du § 3 (image servie `w=1280`, AVIF). Le critère LCP <= 2,5 s est donc atteint sur ces trois routes dans cet environnement émulé. La dispersion « avant » est faible parce que le débit émulé borne le transfert.

Non mesuré : LCP du portail `/` (l'image `earth-2046` n'apparaît qu'après les scènes d'animation, ce n'est pas un LCP au chargement), Lighthouse complet, desktop, terrain (RUM), les pages autres que celles ci-dessus, les temps d'encodage côté serveur à froid, le comportement sur Vercel.

## 6. Ajustements demandés aux autres modules (non réalisés ici)

Usages de `<Image>` (propriété d'autres agents) :

- `components/rooms/room-view.tsx:27-33` : héros de `/salles/[slug]`. `priority` correct (un seul par route). Ajouter `sizes="100vw"` explicite (le défaut de `fill` est déjà `100vw` ; explicite pour lisibilité). `alt=""` correct (image décorative, le titre est dans le h1).
- `components/exhibition/exhibition-view.tsx:38-44` : héros de `/exposition/[id]`. Même remarque : `priority` unique et correct, ajouter `sizes="100vw"`, `alt=""` correct.
- `components/intro/intro-experience.tsx:158-164` : image `earth-2046` dans la scène `future`. `priority` inefficace car l'image n'est montée qu'après les scènes précédentes (pas de préchargement au rendu serveur) : retirer `priority` et précharger l'image pendant l'animation (par exemple `<link rel="preload" as="image" imageSrcSet=... imageSizes="100vw">` ou `new Image()` dès le montage), ajouter `sizes="100vw"`. L'`alt` existant est descriptif, à conserver.
- `components/humans/human-archives.tsx:36` : portraits en `fill`, `sizes="(min-width: 768px) 50vw, 100vw"` déjà présent, pas de `priority` (lazy). Rien à changer ; `alt` fourni par `imageAlt` dans la donnée.

Références de chemin dans `lib/museum-data.ts` (propriété de T03) : **aucun changement requis** avec l'optimiseur actif (les chemins `/images/*.png` restent valides). Si le repli statique du § 3 est retenu, remplacer `.png` par `.webp` aux lignes 50, 73, 96, 119, 142, 165 (salles), 701, 714, 727 (portraits), et `/images/earth-2046.png` par `.webp` dans `intro-experience.tsx:159`. Les PNG ne pourront être supprimés qu'après ce changement.

Route avec plusieurs `priority` : aucune (une seule image `priority` par route dans le dépôt actuel).

## 7. T15b : performance mobile (hall, flux, salles)

Tâche T15b (agent Quality/Perf), mesures du 2026-12-02. Environnement : build de production local (`pnpm build && next start`), Chromium 159 (Playwright 1.65.2), Lighthouse 12.8.2 mobile émulé, machine de développement **partagée avec d'autres agents** (charge système de 10 à 24 sur 12 cœurs pendant la tâche). Aucune valeur estimée ; ce qui n'a pas été mesuré est signalé.

### 7.1 Constat : le TBT de 2 000 à 2 800 ms est un artefact de contention CPU

Lighthouse utilise par défaut le throttling **simulé** : la trace est enregistrée sans ralentissement puis les tâches sont multipliées par 4. Quand la machine est saturée (autres suites Playwright en parallèle), les tâches de la trace sont déjà allongées et le TBT simulé explose.

- Trois exécutions successives de `/musee` sur le **même build de départ**, en charge variable : perf 93 / 72 / 58, TBT 82 / 1 370 / 2 298 ms.
- Quatre exécutions de départ, machine moins chargée : `/musee` perf 91 à 96, TBT 61 à 174 ms ; `/flux` perf 92-93, TBT 54 à 75 ms ; `/salles/gaia` perf 93-94, TBT 59 à 74 ms.
- Trace CDP du thread principal avec CPU ×4 appliqué en vrai : `/musee` 2 tâches > 50 ms (TBT équivalent 88 ms), `/flux` 123 ms, `/salles/gaia` 87 ms. Les seules tâches longues sont l'évaluation de react-dom (`1ycwu…js`, environ 110 ms à ×4, hors périmètre) et la première mise en page (76 à 107 ms à ×4).
- Lighthouse avec throttling `devtools` (ralentissement réellement appliqué, reproductible d'une exécution à l'autre) : perf 98, TBT 72 à 97 ms sur les trois routes.

Conclusion : la cible TBT < 600 ms est **déjà atteinte au départ** (TBT 54 à 174 ms) dès que la mesure n'est pas faussée par la charge de la machine. Les valeurs de 2 230 à 2 830 ms rapportées au départ ne sont pas reproductibles sur une machine au repos et ne sont pas imputables au code du hall. Recommandation : mesurer avec `--throttling-method=devtools` ou sur une machine sans autre charge, et toujours sur au moins 3 exécutions.

### 7.2 LCP : plancher du mode simulé hors périmètre

LCP simulé médian, mêmes exécutions : `/musee` 3 181 ms, `/flux` 3 258 ms, `/salles/gaia` 3 131 ms. Pages les plus légères du site (`/capsule` 3 022 ms, `/passeport` 3 036 ms, 2 exécutions) : le plancher du mode simulé est donc d'environ **3,0 s quel que soit le contenu de la page**. Cause (lecture du code Lantern de Lighthouse 12) : le LCP pessimiste traite comme bloquantes toutes les ressources terminées avant le LCP observé, soit environ 320 Ko de transfert (21 Ko de HTML, 94 Ko de polices, 14 Ko de CSS, 190 Ko de JS dont react-dom 74 Ko et le client Next 47 Ko) sur le profil Slow 4G (1,6 Mbit/s, RTT 150 ms). Les polices (`app/layout.tsx`) et les chunks du framework ne font pas partie du périmètre T15b. Le code applicatif du hall pèse environ 17 Ko bruts, le shell 11 Ko, les primitives 31 Ko.

Cibles : **LCP simulé ≤ 2,5 s non atteint** (3,1 à 3,3 s, inchangé par T15b). LCP avec throttling `devtools` : 1,83 à 1,87 s sur les trois routes, soit **≤ 2,5 s atteint** (voir 7.5). Pistes hors périmètre pour descendre le LCP simulé sous 2,5 s : retirer la police IBM Plex Mono 500 et ne précharger que les graisses utilisées (`app/layout.tsx`, environ 10 Ko), sous-ensemble ou une seule police variable, réduire le JS partagé de `lib/museum-data.ts` (42 Ko bruts) chargé par le shell. Non mesuré : l'effet de chacune.

### 7.3 Causes de coût réel identifiées (preuves CDP)

Mesure : temps CPU des processus Chromium (`SystemInfo.getProcessInfo`), profil Pixel 7, au repos 8 s après `networkidle`, 3 exécutions, build de départ.

- 44 animations CSS infinies sur `/musee` au palier 0 (40 particules `animate-drift` dont 34 invisibles à opacité 0, une pulsation, deux rotations) ; 165 animations au palier 4 (transitions comprises). Désactiver toutes les animations fait tomber le thread principal de 130 ms/s à 2 ms/s et le processus GPU de 800 ms/s à 2 ms/s (rendu logiciel de Chromium sans GPU : valeurs absolues surestimées, rapports valables).
- 792 nœuds DOM dont environ 330 de motifs SVG (`Motif` : jusqu'à 98 `<circle>`/`<line>` par vitrail) et 72 `<line>` par portail.
- `animate-enter` (entrée de page, `filter: blur(6px)`) appliqué à tout le contenu de chaque route : animation non composée signalée par Lighthouse (« Filter-related property may move pixels »).
- `backdrop-blur` sur l'en-tête fixe et la barre de repères du flux, `blur-3xl` du halo du portail, couche de grain plein écran : coûts de composition par image au défilement sur mobile.
- Flux : chaque changement d'année au défilement re-rendait les 41 lignes et 20 cartes.
- Hall : l'ouverture de la visite guidée re-rendait tout le hall ; son code (3 Ko) était dans le chemin critique.

### 7.4 Changements (aspect perçu conservé)

| Changement | Fichiers |
|---|---|
| Seules les particules visibles dérivent ; sur mobile la dérive est limitée aux 16 premières (les autres restent immobiles, points de 4 à 12 px) ; `contain: layout paint style` sur l'atmosphère ; atmosphère mémoïsée | `components/hall/hall-atmosphere.tsx`, `app/globals.css` |
| Entrée de page en opacité + transform seulement (`animate-route-enter`, nouvelle classe ; `animate-enter` reste inchangée pour l'introduction et les dialogues) | `app/globals.css`, `app/(musee)/template.tsx` |
| En-tête : `backdrop-blur` réservé à md+ (fond plein à 90 % sur mobile) ; grain masqué sur mobile (opacité 4 %) ; ambiance vivante mémoïsée | `components/chronos/museum-shell.tsx` |
| Portail : 72 `<line>` remplacées par 2 `<path>`, halo flouté seulement à md+ ; motifs de salle : un `<path>` par famille d'éléments (rayons conservés en lignes) | `components/chronos/primitives.tsx` |
| Flux : lignes d'année et cartes mémoïsées, ensemble des archives restaurées stable, motifs d'onde calculés une fois, barre de repères sans `backdrop-blur` sur mobile | `components/timeline/time-stream.tsx` |
| Visite guidée : `next/dynamic` (`ssr: false`), chargée à la première ouverture, préchargée au survol ou au focus du bouton, état « ouvert » isolé du hall | `components/hall/museum-hall.tsx` |

Non retenu : `content-visibility: auto` sur les lignes du flux et les sections des salles. Le confinement de peinture rognerait l'anneau de focus (contour décalé de 3 px) des cartes et liens qui touchent le bord de leur conteneur, et fausserait `scrollIntoView` vers des années non encore rendues. `will-change` : non ajouté (les animations de `transform` sont déjà composées ; aucun gain mesuré).

### 7.5 Mesures avant / après

Lighthouse 12.8.2 mobile émulé (simulé), exécutions **entrelacées** avant/après (deux serveurs, même machine, mêmes minutes), 4 exécutions par cellule, médiane (plage). « Avant » : commit 1d75f74 ; « après » : branche `feat/T15b`.

| Route | Perf avant | Perf après | LCP avant | LCP après | TBT avant | TBT après | CLS |
|---|---|---|---|---|---|---|---|
| /musee | 93 (91-96) | 92 (90-92) | 3 181 ms | 3 184 ms | 110 ms (61-174) | 119 ms (110-181) | 0 / 0 |
| /flux | 93 (92-93) | 93 (92-97) | 3 258 ms | 3 262 ms | 60 ms (54-75) | 64 ms (55-80) | 0 / 0 |
| /salles/gaia | 93 (93-94) | 93 (93-93) | 3 131 ms | 3 178 ms | 70 ms (59-74) | 59 ms (55-63) | 0 / 0 |

Les écarts entre avant et après sont dans le bruit de mesure : **T15b ne modifie pas les scores Lighthouse simulés**. Aucune amélioration de ces scores n'est revendiquée.

Lighthouse avec throttling `devtools` (ralentissement appliqué), 3 exécutions entrelacées, médiane :

| Route | Perf avant / après | LCP avant / après | TBT avant / après | CLS |
|---|---|---|---|---|
| /musee | 98 / 98 | 1 870 / 1 854 ms | 94 / 92 ms | 0 / 0 |
| /flux | 98 / 98 | 1 865 / 1 838 ms | 77 / 83 ms | 0 / 0 |
| /salles/gaia | 98 / 98 | 1 839 / 1 832 ms | 72 / 83 ms | 0 / 0 |

Ce que T15b améliore de façon mesurée (profil Pixel 7, CPU 1x, temps CPU des processus Chromium, au repos, 2 à 3 exécutions) :

| Mesure `/musee` | Avant | Après |
|---|---|---|
| Nœuds DOM | 792 | 427 (-46 %) |
| Animations infinies, palier 0 / 4 | 44 / 44 | 10 / 19 |
| Thread principal au repos, palier 0 (ms de CPU par seconde) | 80 | 53 (-34 %) |
| Processus GPU au repos, palier 0 | 335 | 283 (-15 %) |
| Thread principal au repos, paliers 2 et 4 | 73 / 72 | 75 / 81 (inchangé, dans le bruit) |
| Processus GPU au repos, paliers 2 et 4 | 330 / 340 | 305 / 315 (-8 %) |

Le gain au repos est net uniquement aux paliers bas (6 particules animées au lieu de 40) ; aux paliers hauts le coût résiduel est surtout un coût fixe par image (désactiver les 16 dérives restantes ne retire que 20 ms/s). Non mesuré : appareil réel (aucun mobile physique), batterie, fluidité du défilement (images par seconde).

### 7.6 Vérification visuelle

Captures avant/après (`/musee` aux 5 paliers 0, 25, 50, 75, 100 % en bureau 1440 et mobile 390, mouvement réduit ; `/flux`, `/salles/gaia`, `/exposition/grande-muraille-verte` pleine page ; `/musee` palier 50 en mouvement normal), comparées par différence de pixels puis regardées : bureau identique (écart moyen ≤ 0,02/255, aucun pixel > 24, max 27 en mouvement normal : phase d'animation) ; mobile : écart moyen 0,3 à 1,4/255, max 24 : halo du portail un peu plus resserré (flou retiré), en-tête légèrement plus opaque, grain absent. Les cinq paliers restent distincts (pénombre dorée, lueurs, cyan, vert, musée illuminé). `scripts/capture.mjs` : aucun débordement horizontal, aucune erreur de console (hors 404 attendu de `/inexistante`). Mouvement réduit : les dérives restent désactivées (`reduced`), la règle globale `prefers-reduced-motion` est inchangée.

### 7.7 Tests

`pnpm typecheck` OK ; `pnpm lint` 0 erreur (1 avertissement préexistant dans `scripts/make-mrna-illustration.mjs`) ; `pnpm test` 238/238 ; `pnpm build` OK (39/39 pages) ; `pnpm exec playwright test` 150 réussis, 2 échecs : l'échec axe connu `color-contrast` sur `/exposition/grande-muraille-verte` (bureau et mobile, `components/exhibition/*`, hors périmètre, non corrigé ici).

## 8. Terre 2046 : performance et mobile (agent World/Perf)

Mesures du 2026-12-02/03, build de production local (`next build --webpack`), Chromium 159 (Playwright 1.65.2), Lighthouse 12 mobile. Machine **partagée avec d'autres agents** : charge système de 2 à 15 (12 cœurs) pendant les mesures, consignée ci-dessous. Les valeurs absolues ne sont donc pas celles d'une machine au repos (STATUS : /terre 80 / 3,80 s / 366 ms au repos) ; seules les comparaisons **entrelacées avant/après** (deux serveurs, mêmes minutes, mêmes conditions) sont fiables. « Avant » : commit `3a2fb28` ; « après » : branche `feat/earth-perf`.

### 8.1 Diagnostic (preuves)

| Constat | Preuve |
|---|---|
| Le globe, d3-geo, topojson et world-atlas sont dans le JS initial de la route | chunk partagé `780-*.js` : 138 438 o bruts / 51 979 o gzip (contient `countries-110m.json`) + chunk de page 29 579 o / 10 027 o : **168 017 o bruts / 62 006 o gzip** propres à /terre |
| HTML prérendu énorme | `.next/server/app/terre.html` : **398 741 o (131 257 o gzip), 379 `<path>`** : 177 pays rendus **deux fois** (une couche par ère) + graticule, chaînes à 3 décimales |
| Le curseur de lentille recalculait toute la géométrie | `path(f)` appelé pour 177 pays x 2 ères à chaque rendu : pas de `useMemo` sur les chemins, tout le composant (liste, constats) rendu à chaque pas. Mesuré (CPU x4, Pixel 7) : **170 ms de tâche principale par pas de curseur** (médiane de 4, plage 106-198), 342 ms par pivot |
| Tâches longues au chargement (CPU x4) | 4 à 7 tâches > 50 ms, TBT équivalent 362-1 695 ms selon la charge, temps de script 683-1 862 ms (médiane 1 258 ms) |
| Coût de la passe géométrique | micro-banc Node (30 rotations) : une passe d3 (graticule + 177 pays) = 8 à 14 ms ; `feature()` topojson = 1,3 ms. Test d'un filtrage des pays de l'hémisphère caché (centre + rayon angulaire) : -15 à -20 % seulement pour 22 ms de précalcul : **non retenu** |
| Aucune alternative texte différée | le texte était déjà prérendu (composant client rendu côté serveur) mais seule la région par défaut était dans le HTML ; sans JS, les autres régions étaient inaccessibles |

### 8.2 Changements (périmètre `components/earth/*`, `app/(musee)/terre/*`)

| Changement | Fichier |
|---|---|
| Le globe (d3-geo, topojson-client, world-atlas) devient un module séparé chargé par `import()` : quand son emplacement approche de l'écran (`IntersectionObserver`, marge 300 px, puis `requestIdleCallback`, 1,5 s au plus), ou dès le survol/focus d'un bouton de région ou du curseur. Emplacement de taille réservée (`aspect-square`, `contain`) : CLS 0 testé | `earth-explorer.tsx`, `earth-globe.tsx` |
| Géométrie calculée **une fois par rotation**, un seul `geoPath` à 1 décimale, partagée entre les deux ères par `<use>` (354 -> 196 `<path>` dans le DOM). Composant `GlobeLand` en `memo` : le curseur de lentille ne change que la largeur d'un `clipPath` et ne recalcule ni ne re-rend la géométrie (testé : nœud DOM identique et chaîne `d` identique après le curseur) | `earth-globe.tsx` |
| Glisser du globe : un seul rendu par image d'animation (`requestAnimationFrame`) | `earth-globe.tsx` |
| Logique pure sans les textes (`earth-logic.ts` : filtres, groupes, marqueurs, texte du curseur, `REGION_NAV`) chargée par le client ; les constats (`earth-data.ts`) ne sont plus importés par le client | `earth-logic.ts`, `earth-data.ts` |
| Constats fait/fiction de **toutes** les régions rendus côté serveur (composants serveur, aucun JS client), une région visible à la fois ; sans JavaScript, tout est visible (feuille `<noscript>`) | `earth-panels.tsx`, `app/(musee)/terre/page.tsx` |
| Liste des archives : sur mobile, un continent à la fois (bouton natif `aria-expanded`/`aria-controls`, annonce `role="status"`, 44 px), tout déplié sur bureau ; lien direct `#continent-<nom>` ; `#region-<id>` sélectionne la région (et met à jour l'adresse, `replaceState`) | `earth-explorer.tsx` |
| Liste et fiche sélectionnée en `memo` | `earth-explorer.tsx` |

Contenus conservés : sources, étiquettes fait/fiction, lentille `input range` avec `aria-valuetext`, mouvement réduit (pivot instantané), alternative liste complète, 320 px sans débordement, cibles >= 44 px. Aucun contenu éducatif supprimé : les continents repliés sur mobile restent dans le HTML et accessibles par leur bouton.

### 8.3 Taille (octets réels des fichiers de `.next`)

| Mesure | Avant | Après |
|---|---|---|
| HTML `/terre` | 398 741 o (131 257 gzip) | **117 207 o (17 817 gzip)** (-71 %, -86 % gzip) |
| `<path>` dans le HTML | 379 | 33 |
| JS propre à la route, chargé avec la page | 168 017 o (62 006 gzip) | **21 473 o (7 866 gzip)** (page 13 034 + chunk 8 439) |
| JS de toutes les balises `<script>` du HTML | 828 720 o (270 407 gzip), 14 fichiers | 682 747 o (216 352 gzip), 13 fichiers (équivalent à `/capsule` : 690 319) |
| JS du globe, **différé** | (dans le JS initial) | 143 730 o (53 945 gzip) : `625-*.js` 136 960 + `722-*.js` 6 770 |

Le globe est donc toujours téléchargé (il fait partie de la page), mais hors du chemin critique. Lighthouse le voit : octets de scripts transférés 253 648 (avant) / 255 284 (après).

### 8.4 Lighthouse mobile (3 exécutions entrelacées par manche, médiane ; plage entre crochets)

Manche 1, charge 5,5 à 11,3 (machine saturée) :

| Mode | Perf avant / après | LCP avant / après | TBT avant / après | FCP médian | CLS |
|---|---|---|---|---|---|
| simulé | 65 [65-73] / **80** [71-80] | 3 697 / 3 207 ms | 1 205 / 534 ms | 1 364 / 915 ms | 0 / 0 |
| devtools | 76 [74-77] / **94** [84-96] | 1 922 / 1 888 ms | 1 007 / 249 ms | 1 922 / 1 767 ms | 0 / 0 |

Manche 2 (build final), charge 2,1 à 5,9 :

| Mode | Perf avant / après | LCP avant / après | TBT avant / après | FCP médian | CLS |
|---|---|---|---|---|---|
| simulé | 80 [79-80] / **85** [76-89] | 3 599 / 3 139 ms | 431 / 370 ms | 1 361 / 913 ms | 0 / 0 |
| devtools | 84 [75-94] / **92** [92-97] | 1 915 / 1 863 ms | 566 / 284 ms | 1 890 / 1 829 ms | 0 / 0 |

Lecture honnête : le gain est net et constant sur le FCP (-33 %), le LCP simulé (-0,4 à -0,5 s) et le TBT sous charge ; en mode simulé, le TBT et la note dépendent encore beaucoup de la charge (plage après : 76 à 89), car le plancher (hydratation React, polices, JS du framework, § 7.2) n'est pas dans le périmètre. **LCP simulé <= 2,5 s non atteint** (3,1 à 3,2 s : plancher d'environ 3,0 s de § 7.2) ; atteint en devtools (1,86 s). Aucune valeur « au repos » n'a pu être obtenue (machine partagée) : les chiffres ci-dessus ne remplacent pas une mesure sur machine libre.

### 8.5 Interaction et tâches longues (Pixel 7, CPU x4, réseau Slow 4G, 4 exécutions entrelacées avant/après, médiane)

| Mesure | Avant | Après |
|---|---|---|
| Événement `load` | 2 937 ms | 2 020 ms |
| Somme des tâches longues (3 s après `load`) | 1 255 ms | 550 ms |
| Temps de script | 1 258 ms | 582 ms |
| TBT équivalent (tâches > 50 ms) | 955 ms | 343 ms |
| Tâche principale par pas de curseur de lentille | 170 ms | **14 ms** (-92 %) |
| Tâche principale par pivot (bouton flèche) | 342 ms | 148 ms |
| Nœuds DOM / `<path>` SVG une fois le globe chargé | 811 / 379 | 842 / 196 |

Charge machine : 3 à 6 pendant cette série. Une seconde comparaison, version « globe dès l'intersection » contre version finale « après inactivité » : écart dans le bruit (TBT équivalent 568 contre 877 ms, plages qui se chevauchent) ; l'inactivité est conservée par principe (le texte et les commandes passent avant le globe), **sans gain mesuré**.

### 8.6 Vérification visuelle

Avant : `artifacts/visual-review/before/{desktop,mobile}/page-terre-2046.png`. Après : `artifacts/visual-review/after/terre/` (bureau 1440 et mobile 390, état initial, Europe ouverte, lien direct Océanie avec lentille à 80 %, recadrage du globe). Différence de pixels du globe (bureau 640x641, avant contre après, meilleur décalage 1 px) : écart moyen 0,47/255, maximum 14, aucun pixel > 24 : visuellement identique (arrondi des chemins à 1 décimale, calque partagé par `<use>`). Hauteur de page mobile : environ 6 200 px CSS avant, 3 260 px (état initial) à 3 640 px (Europe dépliée) après (liste repliée par continent).

### 8.7 Limites

Appareil réel, lecteur d'écran réel, zoom navigateur 200 % et Firefox/WebKit non testés. Les spécifications `a11y.spec.ts` et `g5-quality.spec.ts` visent aussi `/terre` : non relancées ici (consigne : seul `earth.spec.ts`) ; à passer par le lead à l'intégration. Sans JavaScript, la bascule de région est impossible mais toutes les régions sont affichées ; le globe n'est pas disponible sans JavaScript (sa description et la liste complète le sont).
